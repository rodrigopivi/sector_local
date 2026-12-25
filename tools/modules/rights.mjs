// MOD_16. Lists every file a package would give away, with its origin, and refuses what must not leave the project.
//   node tools/modules/rights.mjs [ROOT] [--json]
// Looks at everything that lies in the folder of the package, and at the file pack.mjs makes of it, which is what leaves.
// Without ROOT it looks at its own checkout, wherever it is started.
// The origins are written by hand in origins.json. Nothing is published. Facts, not legal advice.
import {execFileSync} from 'node:child_process'
import {existsSync,mkdtempSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {basename,dirname,join,resolve} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {GAME,boundaries,imports} from './boundaries.mjs'
import {pack} from './pack.mjs'
import {packages} from './packages.mjs'

const KINDS=/(\.d\.ts|\.ts|\.js|\.mjs|\.json|\.md)$/,CODE=/\.(ts|js|mjs)$/
/** Streets, places, factions and story of the game, besides the words of boundaries.mjs. */
const STORY=/sector zone|chachani|pichu|tuturutu|serenazgo|\bcupos?\b|bolognesi|ugarte|jerusal[eé]n|san agust[ií]n|san francisco|la marina|puente grau|cruz verde|\bzela\b|la compa[nñ][ií]a/i
const FORBIDDEN=[
  [/\b[A-Z]{2,5}_\d\d\b/,'names a card of the project'],
  [/\b(?:src\/generative|tasks|tests|tools|references|packages)\/\w/,'names a place of the repository'],
  [GAME,'names the game'],[STORY,'names a place or the story of the game'],
  [/-16\.[34]\d{2,}|-71\.5\d{2,}/,'has coordinates of the city'],
  [/\/Users\/|\/home\/\w|[A-Z]:\\Users\\|file:\/\/\/|\.codex\//,'has a private path'],
  [/[\w.+-]+@[\w-]+\.[a-z]{2,}/i,'has a mail address'],
  [/\b(?!127\.0\.0\.1|0\.0\.0\.0)(?:\d{1,3}\.){3}\d{1,3}\b/,'has a network address'],
  [/-----BEGIN [A-Z ]*PRIVATE KEY|\bAKIA[0-9A-Z]{16}|\bgh[pousr]_\w{30,}|\bgithub_pat_\w{20,}|\bnpm_\w{30,}|\bsk-[\w-]{20,}|\bxox[abprs]-\w{8,}|\bAIza[\w-]{30,}|\beyJ[\w-]{10,}\.eyJ[\w-]{10,}|_authToken|(?:password|secret|api_?key)["']?\s*[:=]\s*["'][^"']{6,}/i,'looks like a secret'],
  [/data:[\w/+.-]+;base64|[A-Za-z0-9+/]{200,}/,'has packed binary data'],
]
const below=(dir,test)=>existsSync(dir)?readdirSync(dir,{recursive:true,withFileTypes:true}).filter(e=>e.isFile()&&test.test(e.name)).map(e=>join(e.parentPath,e.name)):[]
const numbers=text=>text.match(/-?\d+(?:\.\d+)?/g)??[]
/** Five numbers in a row, at least four of them different and two with a fraction. Fewer would meet by chance. */
const runs=list=>list.flatMap((_,i)=>{const r=list.slice(i,i+5);return r.length===5&&new Set(r).size>3&&r.filter(n=>n.includes('.')).length>1?[r.join()]:[]})
const sentences=(value,out=[])=>{
  if(typeof value==='string'){if(value.length>11&&/\p{L}\s+\p{L}/u.test(value))out.push(value)}
  else if(value&&typeof value==='object')for(const v of Object.values(value))sentences(v,out)
  return out
}
/** Data of the game that also stands in a packed text. */
function copied(root,texts){
  const mine=new Map(texts.flatMap(({file,text})=>runs(numbers(text)).map(r=>[r,file]))),found=[]
  for(const file of [...below(join(root,'content'),/\.json$/),...below(join(root,'src'),/\.json$/),...below(join(root,'references'),/\.json$/),...below(join(root,'tasks/evidence'),/\.json$/)]){
    const text=readFileSync(file,'utf8'),name=file.slice(root.length+1),list=numbers(text)
    // Joining five numbers at a time over tens of megabytes is quick. Making lists of them is not.
    if(mine.size)for(let i=0;i+5<=list.length;i++){const hit=mine.get(list[i]+','+list[i+1]+','+list[i+2]+','+list[i+3]+','+list[i+4]);if(hit){found.push(`${hit} has numbers of ${name}`);break}}
    if(!/^(content|src)\//.test(name))continue
    let data;try{data=JSON.parse(text)}catch{continue}
    for(const s of sentences(data)){const hit=texts.find(t=>t.text.includes(s));if(hit){found.push(`${hit.file} has a sentence of ${name}`);break}}
  }
  return found
}

/** {way, name, bytes}. `folder`: beside the package, so it could leave by mistake. `built`: what leaves. */
function contents(p,root,release){
  const out=below(p.dir,/./).map(f=>f.slice(p.dir.length+1)).filter(f=>!/(^|\/)(node_modules\/|\.DS_Store$)/.test(f)).sort().map(name=>({way:'folder',name,bytes:readFileSync(join(p.dir,name))}))
  if(!release)return out
  const dir=mkdtempSync(join(tmpdir(),'rights-'))
  try{
    execFileSync('tar',['-xzf',pack(p.name,dir,root),'-C',dir])
    const at=join(dir,'package')
    for(const file of below(at,/./).sort())out.push({way:'built',name:file.slice(at.length+1),bytes:readFileSync(file)})
  }finally{rmSync(dir,{recursive:true,force:true})}
  return out
}
/** The file somebody wrote behind a built one. */
const written=name=>name.replace(/^dist\/(.*?)(\.d\.ts|\.js)$/,'src/$1.ts')

/**
 * @param {{release?:boolean,origins?:any}} [options] `release`: also look into the built file
 * @returns {{files:any[],dependencies:any[],problems:string[]}}
 */
export function rights(root,{release=true,origins=JSON.parse(readFileSync(join(root,'tools/modules/origins.json'),'utf8'))}={}){
  const problems=boundaries(root),files=[],texts=[],dependencies=[],all=packages(root)
  // Names of contributors are personal. They are asked from git and never written down here.
  let people=[];try{people=[...new Set(execFileSync('git',['log','--format=%an%n%ae'],{cwd:root,encoding:'utf8',stdio:['ignore','pipe','ignore']}).split('\n').filter(n=>n.length>3))]}catch{}
  for(const p of all){
    const known=origins.packages?.[p.name]??{},packed=contents(p,root,release),used=new Set()
    if(p.manifest.bundleDependencies||p.manifest.bundledDependencies)problems.push(`${p.name} carries other packages`)
    for(const {way,name,bytes} of packed){
      const file=`${p.name}/${name}`,say=m=>problems.push(`${file} (${way}) ${m}`),source=written(name),origin=known[source],text=bytes.toString('utf8')
      used.add(source)
      if(!origin?.from||!origin.made||!origin.commits?.length)say('has no recorded origin')
      for(const m of origin?.methods??[])if(!origins.methods?.[m])say(`uses ${m}, whose terms are not recorded`)
      files.push({package:p.name,way,name,bytes:bytes.length,source,origin})
      if(!KINDS.test(name)){say('is of a kind that is never packed');continue}
      if(bytes.includes(0)||!Buffer.from(text).equals(bytes)){say('is not text');continue}
      if(way==='folder'||name.startsWith('dist/'))texts.push({file,text})
      // The manifest in the folder has a script that never leaves.
      const read=way==='folder'&&name==='package.json'?text.replace(/"scripts": \{[^}]*\}/,m=>m.replace(/[^\n]/g,' ')):text
      for(const [word,message] of FORBIDDEN){const hit=word.exec(read);if(hit)say(`${message}, line ${text.slice(0,hit.index).split('\n').length}`)}
      if(name.endsWith('.md'))for(const [,to] of text.matchAll(/\]\(([^)#\s]+)/g))if(!/^https:\/\//.test(to)&&!packed.some(f=>f.way===way&&(f.name===join(dirname(name),to)||f.name.startsWith(join(dirname(name),to)+'/'))))say(`links to ${to}, which is not packed`)
      if(people.some(n=>text.includes(n)))say('names a contributor')
      if(!CODE.test(name))continue
      const uses={...p.manifest.dependencies,...p.manifest.peerDependencies,...p.manifest.optionalDependencies}
      // boundaries.mjs reads files. A built one is gone by now, so its text goes through a copy.
      const dir=mkdtempSync(join(tmpdir(),'rights-')),copy=join(dir,basename(name))
      try{
        writeFileSync(copy,bytes)
        for(const [to,line] of imports(copy).found){
          if(to===undefined)say(`imports something chosen at run time, line ${line}`)
          else if(to.startsWith('.')){const at=join(dirname(name),to);if(!packed.some(f=>f.way===way&&(f.name===at||f.name===at.replace(/\.js$/,'.d.ts')||f.name===at.replace(/\.ts$/,'.d.ts'))))say(`imports ${to}, which is not packed`)}
          else if(!(to===p.name||to in uses||(to.startsWith('node:')&&name.startsWith('example/'))))say(`imports ${to}, which the package does not name`)
        }
      }finally{rmSync(dir,{recursive:true,force:true})}
    }
    for(const name of Object.keys(known))if(!used.has(name))problems.push(`${p.name}/${name} has an origin, but is not packed any more`)
    const follow=(manifest,path)=>{
      for(const kind of ['dependencies','peerDependencies','optionalDependencies'])for(const [name,range] of Object.entries(manifest[kind]??{})){
        const own=all.find(q=>q.name===name),at=join(root,'node_modules',name,'package.json'),next=own?.manifest??(existsSync(at)?JSON.parse(readFileSync(at,'utf8')):undefined)
        dependencies.push({package:p.name,name,range,kind,through:path,licence:next?.license??'unknown',here:!!own})
        if(!own&&!origins.dependencies?.[name])problems.push(`${p.name} needs ${name}, whose terms are not recorded`)
        if(next&&!path.includes(name))follow(next,[...path,name])
      }
    }
    follow(p.manifest,[])
  }
  for(const name of Object.keys(origins.packages??{}))if(!all.some(p=>p.name===name))problems.push(`${name} has origins, but is not a package`)
  problems.push(...copied(root,texts))
  return {files,dependencies,problems:[...new Set(problems)]}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const args=process.argv.slice(2),root=resolve(args.find(a=>!a.startsWith('--'))??join(dirname(fileURLToPath(import.meta.url)),'../..')),r=rights(root)
  if(args.includes('--json'))console.log(JSON.stringify(r,null,1))
  else{
    for(const f of r.files)console.log(`${f.package}  ${f.way.padEnd(6)}  ${f.name.padEnd(22)} ${String(f.bytes).padStart(6)}  ${f.origin?.from??'?'}`)
    for(const d of r.dependencies)console.log(`${d.package} needs ${[...d.through,d.name].join(' → ')} ${d.range}, ${d.here?'also ours':'licence '+d.licence}`)
    for(const p of r.problems)console.log(p)
    console.log(r.problems.length?r.problems.length+' problems':`${r.files.length} packed files, all with an origin. Nothing forbidden found.`)
  }
  process.exitCode=r.problems.length?1:0
}
