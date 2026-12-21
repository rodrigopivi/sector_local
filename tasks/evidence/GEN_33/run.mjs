// Run browser studies sequentially. Source snapshots and outputs documented in README.
import {createServer,preview} from 'vite'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {resolve} from 'node:path'
import {mkdirSync} from 'node:fs'
const [phase,out]=process.argv.slice(2)
const scratch='qa-output/GEN_33'
const servers=[]
async function serve(name,dev=false){
  const root=resolve(name==='fixed'?'.':scratch+'/'+name)
  const options={host:'127.0.0.1',port:0,hmr:false}
  const config={root,logLevel:'error',cacheDir:resolve(scratch,'vite-'+name),server:options,preview:options}
  const s=dev?await createServer(config):await preview(config)
  servers.push(s)
  if(dev)await s.listen()
  return 'http://127.0.0.1:'+s.httpServer.address().port
}
async function run(file,...args){
  console.log(new Date().toISOString(),args.join(' '))
  const {stdout}=await promisify(execFile)(process.execPath,[file,...args])
  console.log(stdout.slice(-400))
}
const review=(...args)=>run('tools/generative/pilotReview.mjs',...args)
mkdirSync(out,{recursive:true})
try{
  if(phase==='before'||phase==='ride'||phase==='checks'){
    const url=await serve(phase==='before'?'old':'fixed',true)
    for(const mode of ['gpu','gl']){
      if(phase==='checks'){
        for(const cmd of ['jumps','probe'])await review(cmd,url,mode,out+'/'+cmd+'-'+mode+'.json')
      }else for(let i=1;i<=(phase==='before'?1:3);i++)
        await review('ride',url,mode,out+'/ride-'+mode+'-'+i+'.json')
    }
  }else if(phase==='cold'){
    const pre=await serve('pre'),url=await serve('fixed')
    for(const order of ['forward','reverse'])
      await review('cold',pre,url,'gl',out+'/cold-'+order+'.json',order)
  }else if(phase==='views'){
    const url=await serve('fixed')
    for(const mode of ['gpu','gl','touch']){
      for(const variant of ['mercaderes&night','mercaderes','portales']){
        if(mode==='touch'&&variant!=='mercaderes&night')continue
        await run('tasks/evidence/GEN_12/play.mjs',url,mode,variant,out)
      }
    }
  }else throw Error('Unknown phase')
}finally{for(const s of servers)await s.close()}
