// Lists every shader text that Three writes until the residents are there: which material, how long, how large, and which texts are equal.
//   node tasks/evidence/CORE_48/texts.mjs build DIST [ROOT]     then     node tasks/evidence/CORE_48/texts.mjs DIST [webgl] [times=3]
import {writeFileSync} from 'node:fs';import {resolve} from 'node:path'
import {expose} from '../../../tools/engine/profile/build.mjs';import {serve,launch,open,calmly} from '../../../tools/engine/profile/open.mjs'
const clock=()=>({name:'texts',enforce:'pre',transform(c,id){
  if(!/three\/build\/three\.webgpu\.js/.test(id))return
  const a='\t\t\t\tnodeBuilder.build();\n';if(c.split(a).length!==2)throw Error('Three has changed')
  return {code:c.replace(a,`const __t=performance.now();nodeBuilder.build();{const m=renderObject.material,o=renderObject.object;let p=[];for(let q=o;q&&p.length<4;q=q.parent)if(q.name)p.push(q.name);(globalThis.__texts??=[]).push({at:__t,ms:performance.now()-__t,material:m.name||m.type,id:m.uuid,type:m.type,where:p.join(' < '),shape:Object.keys(renderObject.geometry.attributes).sort().join(),target:renderObject.context.textures?.map(t=>t.format+'/'+t.type).join()??'canvas',shadow:!!m.isShadowPassMaterial||/shadow/i.test(m.name),light:renderObject.lightsNode?.getLights?.().length,receive:o.receiveShadow,vs:nodeBuilder.vertexShader,fs:nodeBuilder.fragmentShader})}\n`),map:null}
}})
const [first,second,third]=process.argv.slice(2)
if(first==='build'){
  const {build}=await import('vite')
  await build({root:resolve(third??'.'),plugins:[clock(),expose()],build:{outDir:resolve(second),emptyOutDir:true,chunkSizeWarningLimit:1e5},logLevel:'error'})
  console.log('built')
}else{
  const webgl=process.argv.includes('webgl'),times=+(process.argv.find(x=>x.startsWith('times='))?.slice(6)??3),site=await serve(first),runs=[]
  for(let i=0;i<times;i++)runs.push(await calmly(async()=>{
    const b=await launch()
    try{const {page,errors}=await open(b,site.url+'?play&quality=high',{webgl});if(errors.length)console.log(errors)
      return await page.evaluate(()=>({texts:__texts,ready:performance.getEntriesByName('city-ready')[0].startTime}))}finally{await b.close()}
  }))
  await site.close()
  const median=v=>v.toSorted((a,b)=>a-b)[v.length>>1],[run]=runs
  const same=runs.every(r=>r.texts.length===run.texts.length&&r.texts.every((t,i)=>t.material===run.texts[i].material))
  if(same)run.texts.forEach((t,i)=>t.ms=median(runs.map(r=>r.texts[i].ms)))
  writeFileSync((process.env.OUT??'qa-output/CORE_48')+'/texts-'+(webgl?'webgl':'webgpu')+'.json',JSON.stringify({ready:run.ready,texts:run.texts}))
  const sum=v=>Math.round(v.reduce((s,t)=>s+t.ms,0))
  console.log(runs.map(r=>r.texts.length+' texts '+sum(r.texts)+' ms').join(' | '),same?'same order':'other order')
}
