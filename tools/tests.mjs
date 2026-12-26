// Runs only the tests that a change can break. `npm run test:changed`, see AGENTS.md. The full suite stays `npm test`.
//   node tools/tests.mjs [--list] [--since REVISION] [FILE...]
// Without files it takes what differs from main: commits of this branch, uncommitted and new files.
import {spawnSync,execFileSync} from 'node:child_process'
import {readFileSync,readdirSync,statSync} from 'node:fs'
import {dirname,join,normalize} from 'node:path'
import {fileURLToPath} from 'node:url'
import {parseArgs} from 'node:util'

const GAME=/^(src|packages|content|assets|public|tools|index\.html)/
const CODE=/\.(ts|mjs|js)$/
const TEST=/^tests\/[^/]+\.test\.mjs$/
// These can change any result, so they need the full suite.
const SHARED=/^(package-lock\.json|vite\.config\.\w+|tsconfig\.json|packages\/tsconfig\.json|tools\/chrome\.mjs)$/
// Over 20 s in the measurement of QA_36 with eight at a time, or tests that open Chrome through a helper. See tasks/evidence/QA_36.
// Each names the paths that it is about: a change there still runs it.
const SLOW={
  art_22:['src/life/gestures.ts'],capture:['tools/capture.mjs'],dcc_09:['src/cathedralModel/'],dcc_26:['tasks/evidence/DCC_26/'],
  eng_10:['tasks/evidence/ENG_10/'],eng_13:['src/engine/navigation/'],env_62:['src/interiors/'],env_87:['src/bolivar/'],gen_53:[],
  mod_17:['packages/','tools/modules/'],pedestrians:['src/pedestrians.ts'],rain:['src/rain.ts','src/rainfall.ts','src/rainVisibility.ts'],
}
const PACKAGES={'gen-core':'packages/gen-core/src/','world-builder':'packages/world-builder/src/'}

/** Paths written in a file as text: imports, modules loaded through Vite and files read. `folders` end in a slash. */
export function mentions(file,text,exists){
  const found=new Set()
  // Types are gone when the code runs. The type check covers them.
  const code=text.replace(/^\s*(import|export) type [^\n]*? from [^\n]*$/gm,'')
  // Many tests shorten it: load=name=>server.ssrLoadModule('/src/'+name+'.ts'). Their names are then relative to src.
  const short=/ssrLoadModule\('\/src\/'\+/.test(code)
  let named=false
  for(const line of code.split('\n')){
    for(const [,raw] of line.matchAll(/['"`]([\w@./-]+)(?:\?[\w&=-]*)?['"`]/g)){
      if(Object.hasOwn(PACKAGES,raw)){found.add(PACKAGES[raw]);continue}
      const path=/^\.\.?(\/|$)/.test(raw)?[join(dirname(file),raw),normalize(raw)]:[normalize(raw.replace(/^\//,''))]
      if(short){
        const hit=['src/'+raw,'src/'+raw+'.ts'].find(p=>exists(p)==='file')
        if(hit){found.add(hit);named=true}
        if(raw==='/src/' && /ssrLoadModule/.test(line))continue
      }
      for(const at of path){
        if(at.startsWith('..')||at==='.'||at==='./')continue
        const hit=[at,at+'.ts',at+'.mjs',at+'.js',at+'/index.ts'].find(p=>exists(p)==='file')
        if(hit)found.add(hit)
        else if(exists(at.replace(/\/$/,''))==='folder' && (raw.endsWith('/')||/readdir/.test(line)))found.add(at.replace(/\/?$/,'/'))
      }
    }
  }
  // Names put together in another way cannot be read here, so such a test follows all of src.
  if(short && (!named || /\bload\w*\(`/.test(code)))found.add('src/')
  found.delete(file)
  return found
}

/** Tests that reach a changed file, with the number of steps. `graph` maps each file to its mentions. */
export function select(changed,graph){
  const users=new Map()
  for(const [file,uses] of graph)for(const use of uses){
    if(!users.has(use))users.set(use,new Set())
    users.get(use).add(file)
  }
  const folders=[...users.keys()].filter(k=>k.endsWith('/'))
  const steps=new Map(),reached=new Map(changed.map(f=>[f,new Set()]))
  for(const start of changed){
    const seen=new Map([[start,0]]),queue=[start]
    for(const at of queue){
      const next=[...users.get(at)??[],...folders.filter(f=>at.startsWith(f)).flatMap(f=>[...users.get(f)])]
      for(const file of next)if(!seen.has(file)){seen.set(file,seen.get(at)+1);queue.push(file)}
    }
    for(const [file,n] of seen)if(TEST.test(file)){
      reached.get(start).add(file)
      steps.set(file,Math.min(n,steps.get(file)??Infinity))
    }
  }
  return {steps,reached}
}

const kind=path=>{const s=statSync(path,{throwIfNoEntry:false});return s?.isFile()?'file':s?.isDirectory()?'folder':undefined}
export function read(){
  const files=new Set(),graph=new Map()
  for(const top of ['src','packages','tests','tools','content'])for(const name of readdirSync(top,{recursive:true}))files.add(join(top,name))
  // A helper elsewhere, such as in tasks/evidence, joins when a file names it.
  for(const file of files)if(CODE.test(file)&&!file.includes('node_modules')&&kind(file)==='file'){
    const uses=mentions(file,readFileSync(file,'utf8'),kind)
    graph.set(file,uses)
    for(const use of uses)files.add(use)
  }
  return graph
}

/** Splits the reached tests. A changed test always runs. Browser tests and slow ones wait for the full suite. */
export function plan(changed,graph,exists=kind){
  const {steps,reached}=select(changed,graph)
  const run=[],browser=[],slow=[]
  for(const file of [...steps.keys()].sort()){
    if(exists(file)!=='file')continue
    if(steps.get(file)===0)run.push(file)
    else if(graph.get(file)?.has('tools/chrome.mjs'))browser.push(file)
    else{
      const own=SLOW[file.slice(6,-9)]
      if(own && !changed.some(f=>own.some(o=>f.startsWith(o))))slow.push(file)
      else run.push(file)
    }
  }
  const uncovered=changed.filter(f=>exists(f)==='file' && (SHARED.test(f) || GAME.test(f) && !run.some(t=>reached.get(f).has(t))))
  return {run,browser,slow,uncovered}
}

const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).split('\0').filter(Boolean)
/** On a task branch everything since it left main. On main what is not pushed yet. */
function changes(since){
  const line=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim()
  const base=since??line('merge-base','HEAD',line('branch','--show-current')==='main'?'origin/main':'main')
  return [...new Set([...git('diff','--no-renames','--name-only','-z',base,'--'),...git('ls-files','--others','--exclude-standard','-z')])]
}

function main(){
  process.chdir(fileURLToPath(new URL('../',import.meta.url)))
  const {values,positionals}=parseArgs({allowPositionals:true,options:{list:{type:'boolean'},since:{type:'string'}}})
  const changed=positionals.length?positionals.map(f=>normalize(f)):changes(values.since)
  const {run,browser,slow,uncovered}=plan(changed,read())
  const show=(files,text)=>files.length && console.log(`${text}\n  ${files.join('\n  ')}`)
  console.log(`${changed.length} changed files, ${run.length} test files to run.`)
  if(values.list)show(run,'To run:')
  show(slow,'Slow, left for the full suite. Run one by name if you changed what it checks:')
  show(browser,'Browser tests that name a changed file, left for the full suite. Also use npm run test:smoke:')
  show(uncovered,'No quick test covers these. Name the check that you did in the handoff, or run npm test:')
  if(values.list)return
  if(run.length)process.exitCode=spawnSync(process.execPath,['--test',...run],{stdio:'inherit'}).status??1
  else if(uncovered.length)process.exitCode=1
}
if(process.argv[1]===fileURLToPath(import.meta.url))main()
