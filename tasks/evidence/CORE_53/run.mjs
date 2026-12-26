// Reuse QA_35's persistent Chrome, shader salt, input replay and frame probes.
import {readFileSync,writeFileSync,appendFileSync,mkdtempSync,rmSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const home=resolve('qa-output/CORE_53'), base=resolve('tasks/evidence/QA_35')
const source=readFileSync(base+'/measure.mjs','utf8')
const helper=source.slice(0,source.indexOf('/** A visit:')).replaceAll("qa-output/QA_35","qa-output/CORE_53")
  .replace("'free','large','long'","'free','large'").replace("join(home,name,'dist')","join(home,name)").replace("new URL('./page.js',import.meta.url)","'tasks/evidence/QA_35/page.js'")
  .replaceAll('../../../tools/','../../tools/')
const path=home+'/helper.mjs'
writeFileSync(path,helper+source.slice(source.indexOf('const spy='),source.indexOf('/** Standing with a picture'))+'\nexport {browser,open,serve,arrived}')
const {browser,open,serve,arrived}=await import(pathToFileURL(path))
const [mode,backend,name,round]=process.argv.slice(2)
const site=await serve(name),dir=mkdtempSync(home+'/chrome-')
const salt=((1+Math.random())*1e-20).toExponential(6)
try{
  for(const visit of ['first','return']){
    const b=await browser(dir)
    try{
      const {page,errors}=await open(b,site,salt)
      await arrived(page)
      await page.waitForTimeout(3000)
      const row=await page.evaluate(async()=>{
        const F=__probe.frames,ready=performance.getEntriesByName('city-ready')[0].startTime
        const first=F.find(x=>x.at>ready&&x.work>1)
        const start=performance.now(),positions=[]
        let active=true
        function track(){positions.push([performance.now(),...__qa.feet()]);if(active)requestAnimationFrame(track)}
        track()
        await __qa.go([[20,35],[36,35],[36,-36],[56,-48],[72,-65],[110,-66]])
        await __qa.wait(200)
        active=false
        const gaps=F.slice(1).map((f,i)=>[F[i].at,f.at-F[i].at,F[i].work]).filter(g=>g[0]>=start).sort((a,b)=>b[1]-a[1])
        const slow=gaps.slice(0,5).map(([t,g,w])=>({at:Math.round(t),gap:Math.round(g),work:Math.round(w),pos:positions.find(p=>p[0]>=t)?.slice(1).map(Math.round),
          calls:window.__made?.filter(p=>p[0]>=t-50&&p[0]<=t+g&&(p[3]>1||p[1]==="createRenderPipeline")).slice(0,10)}))
        return {renderer:document.querySelector('canvas').dataset.backend,control:Math.round(first.at+first.work),slow}
      })
      if(errors.length)throw Error(errors.join())
      console.log(name,backend,visit,JSON.stringify(row))
      appendFileSync(home+'/'+mode+'.jsonl',JSON.stringify({name,backend,visit,round,...row})+'\n')
    }finally{await b.close()}
    if(mode==='long')break
  }
}finally{site.close();rmSync(dir,{recursive:true,force:true})}
