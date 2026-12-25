// MOD_17. Everything a release of the packages needs, except releasing.
//   node tools/modules/check.mjs [ROOT]
//   node tools/modules/check.mjs --record VERSION     writes the results of new old examples, once
// Works in a temporary folder outside the repository and without a network. Nothing is published.
import {execFileSync,spawnSync} from 'node:child_process'
import {cpSync,existsSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,realpathSync,rmSync,writeFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {tmpdir} from 'node:os'
import {basename,dirname,join,resolve} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {pack} from './pack.mjs'
import {packages} from './packages.mjs'
import {rights} from './rights.mjs'

const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),'../..'),TSC=createRequire(import.meta.url).resolve('typescript/bin/tsc')
/** All that may leave. */
const LEAVES=/^(package\.json|README\.md|CHANGELOG\.md|dist\/[\w-]+(\.d\.ts|\.js)|example\/[\w-]+\.(mjs|json))$/
/** An address where nobody answers, so that nothing can be fetched or sent. */
const NOWHERE=['--registry','http://127.0.0.1:9','--offline']
const json=f=>JSON.parse(readFileSync(f,'utf8'))
const list=dir=>existsSync(dir)?readdirSync(dir,{withFileTypes:true}).filter(e=>e.isDirectory()).map(e=>e.name).sort():[]
const listOf=tar=>execFileSync('tar',['-tzf',tar],{encoding:'utf8'}).split('\n').filter(Boolean).map(f=>f.replace(/^package\//,'')).sort()
/** No page and no network exist for the examples. Any use of them throws. */
const ALONE=`for(const k of ['fetch','navigator','WebSocket','localStorage'])Object.defineProperty(globalThis,k,{get(){throw Error('used '+k)}})\n`
/** The first places where two results differ. */
function differences(a,b,at='',out=[]){
  if(out.length>4||Object.is(a,b))return out
  if(a&&b&&typeof a==='object'&&typeof b==='object')for(const k of new Set([...Object.keys(a),...Object.keys(b)]))differences(a[k],b[k],at+'/'+k,out)
  else if(out.length<5)out.push(`${at}: ${String(JSON.stringify(a)).slice(0,60)} before, ${String(JSON.stringify(b)).slice(0,60)} now`)
  return out
}

/** @returns {{problems:string[],done:string[]}} */
export function check(root=ROOT,{record}={}){
  const problems=[],done=[],say=(ok,good,bad=good)=>{ok?done.push(good):problems.push(bad)}
  const found=rights(root).problems;problems.push(...found);if(!found.length)done.push('Origins, imports and contents are in order')
  const all=packages(root),versions=new Map(all.map(p=>[p.name,p.manifest.version])),dir=realpathSync(mkdtempSync(join(tmpdir(),'packages-')))
  try{
    // One packed file for each package.
    const tars=all.map(p=>{
      const file=pack(p.name,dir,root),names=listOf(file),sources=readdirSync(join(p.dir,'src')).filter(f=>f.endsWith('.ts')&&!f.endsWith('.d.ts')).map(f=>f.slice(0,-3))
      const strange=names.filter(f=>!LEAVES.test(f)),missing=['package.json','README.md','CHANGELOG.md',...sources.flatMap(s=>[`dist/${s}.js`,`dist/${s}.d.ts`])].filter(f=>!names.includes(f))
      say(!strange.length,`${p.name}: ${names.length} files, all on the list`,`${p.name} packs ${strange.join(', ')}, which is not on the list`)
      if(missing.length)problems.push(`${p.name} lacks ${missing.join(', ')}`)
      const log=existsSync(join(p.dir,'CHANGELOG.md'))?readFileSync(join(p.dir,'CHANGELOG.md'),'utf8'):''
      if(!new RegExp(`^## ${p.manifest.version.replaceAll('.','\\.')}(,|\\s|$)`,'m').test(log))problems.push(`The changelog of ${p.name} has no entry for ${p.manifest.version}`)
      for(const [name,range] of Object.entries(p.manifest.dependencies??{}))if(versions.has(name)&&range!==versions.get(name))problems.push(`${p.name} names ${name} ${range}, but here is ${versions.get(name)}`)
      return file
    })
    // A stranger's empty folder.
    const home=join(dir,'somebody'),npm=(args,cwd=home)=>spawnSync('npm',[...args,...NOWHERE,'--cache',join(dir,'cache')],{cwd,encoding:'utf8'})
    mkdirSync(home);writeFileSync(join(home,'package.json'),'{"private":true,"type":"module"}')
    const put=npm(['install','--ignore-scripts','--no-audit','--no-fund',...tars])
    if(put.status){problems.push('The packed files do not install: '+put.stderr.slice(0,600));return {problems,done}}
    const graph=Object.keys(json(join(home,'package-lock.json')).packages).filter(Boolean).map(k=>k.replace('node_modules/','')).sort()
    say(graph.join()===all.map(p=>p.name).sort().join(),`Installed without a network: ${graph.join(', ')}, and nothing else`,`Installed ${graph.join(', ')}`)
    writeFileSync(join(home,'alone.mjs'),ALONE)
    const run=(file,cwd)=>spawnSync(process.execPath,['--import',pathToFileURL(join(home,'alone.mjs')).href,file],{cwd,encoding:'utf8',maxBuffer:1e8,timeout:60000})
    const answer=(file,cwd)=>{const r=run(file,cwd);if(r.status!==0)return {error:(r.stderr||String(r.error)).trim().split('\n').find(l=>/Error/.test(l))??r.stderr.slice(0,300)};try{return {value:JSON.parse(r.stdout)}}catch{return {error:'printed something else than one line of JSON'}}}

    // The examples of today, as they lie in the installed packages.
    for(const p of all)for(const file of readdirSync(join(p.dir,'example')).filter(f=>f.endsWith('.mjs'))){
      const r=run(join(home,'node_modules',p.name,'example',file),home);say(r.status===0,`${p.name}/example/${file} runs`,`${p.name}/example/${file} fails: ${r.stderr.trim().slice(0,300)}`)
    }
    // The examples of every version so far.
    const old=join(root,'tools/modules/compat')
    for(const version of list(old))for(const name of list(join(old,version))){
      const from=join(old,version,name),at=join(home,version,name),what=`${name} as used with ${version}`,write=record===version
      cpSync(from,at,{recursive:true})
      const now={run:answer('run.mjs',at)}
      for(const [module,resolution] of [['nodenext','nodenext'],['esnext','bundler']]){
        const r=spawnSync(process.execPath,[TSC,'--strict','--exactOptionalPropertyTypes','--noUncheckedIndexedAccess','--module',module,'--moduleResolution',resolution,'--target','es2022','--lib','es2022,dom','use.ts'],{cwd:at,encoding:'utf8'})
        say(r.status===0,`${what}: types fit (${resolution})`,`${what}: types do not fit (${resolution}): ${r.stdout.trim().slice(0,400)}`)
      }
      now.use=answer('use.js',at)
      const error=now.run.error??now.use.error;if(error){problems.push(`${what} fails: ${error}`);continue}
      const values={run:now.run.value,use:now.use.value},expected=join(from,'expected.json')
      if(write){if(existsSync(expected))problems.push(`${what} has results already. Old results are never written over`);else{writeFileSync(expected,JSON.stringify(values,null,1)+'\n');done.push(`${what}: results recorded`)}continue}
      if(!existsSync(expected)){problems.push(`${what} has no recorded results`);continue}
      const changed=differences(json(expected),values)
      say(!changed.length,`${what}: the same results`,`${what} gives other results. ${changed.join(' · ')}`)
    }
    for(const p of all)if(!list(old).some(v=>list(join(old,v)).includes(p.name)))problems.push(`${p.name} has no old example`)

    // A rehearsal. npm says what it would send and sends nothing.
    for(const file of tars){
      const r=npm(['publish','--dry-run','--json',file]),refused=/EPRIVATE/.test(r.stdout+r.stderr)
      if(refused){done.push(`${basename(file)}: npm refuses even a dry run, because the package is private`);continue}
      if(r.status){problems.push(`${basename(file)}: the dry run fails: ${r.stderr.trim().slice(0,300)}`);continue}
      const told=JSON.parse(r.stdout),names=(told.files??Object.values(told)[0].files).map(f=>f.path).sort()
      say(names.join()===listOf(file).join(),`${basename(file)}: the dry run would send the same ${names.length} files`,`${basename(file)}: the dry run would send other files`)
    }
  }finally{rmSync(dir,{recursive:true,force:true})}
  return {problems,done}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const args=process.argv.slice(2),at=args.indexOf('--record'),record=at<0?undefined:args.splice(at,2)[1]
  const {problems,done}=check(args[0]?resolve(args[0]):ROOT,{record})
  for(const d of done)console.log('ok  '+d)
  for(const p of problems)console.log('NO  '+p)
  console.log(problems.length?problems.length+' problems':'The packages could be released, once the owner says so and a licence is chosen.')
  process.exitCode=problems.length?1:0
}
