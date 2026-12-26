// Reuse QA_35's persistent Chrome, shader salt, input replay and frame probes.
import {readFileSync,writeFileSync,appendFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const home=resolve('qa-output/CORE_54'), base=resolve('tasks/evidence/QA_35')
const source=readFileSync(base+'/measure.mjs','utf8')
const helper=source.slice(0,source.indexOf('/** A visit:')).replaceAll("qa-output/QA_35","qa-output/CORE_54")
  .replace("'free','large','long'","'free','large'").replace("join(home,name,'dist')","join(home,name)").replace("new URL('./page.js',import.meta.url)","'tasks/evidence/QA_35/page.js'")
  .replaceAll('../../../tools/','../../tools/')
const path=home+'/helper.mjs'
writeFileSync(path,helper+source.slice(source.indexOf('const spy='),source.indexOf('/** Standing with a picture'))+'\nexport {browser,open,serve,arrived}')
const {browser,open,serve,arrived}=await import(pathToFileURL(path))
const [mode,backend,name,round]=process.argv.slice(2)
const site=await serve(name),dir=home+'/chrome-'+backend+'-'+name
const salt=((1+Math.random())*1e-20).toExponential(6)
try{
  for(const visit of [process.env.COLD?"first":"normal"]){
    const b=await browser(dir)
    try{
      const {page,errors}=await open(b,site,process.env.COLD?salt:null)
      await page.waitForTimeout(10300)
      const row=await page.evaluate(()=>{
        const F=__probe.frames,ready=performance.getEntriesByName('city-ready')[0].startTime
        const first=F.find(x=>x.at>ready&&x.work>1)
        const gaps=F.slice(1).map((f,i)=>[F[i].at-first.at,f.at-F[i].at,F[i].work]).filter(g=>g[0]>=0&&g[0]<10000).sort((a,b)=>b[1]-a[1])
        if(F.at(-1).at-first.at<10000)throw Error("short capture")
        const calls=window.__made?.filter(p=>p[0]>=first.at&&(p[3]>2||/linkProgram|Pipeline|path/.test(p[1]))).map(p=>[Math.round(p[0]-first.at),...p.slice(1)])
        return {renderer:document.querySelector('canvas').dataset.backend,control:Math.round(first.at+first.work),frames:gaps.length,slow:gaps.slice(0,5).map(g=>g.map(v=>+v.toFixed(1))),calls}
      })
      if(errors.length)throw Error(errors.join())
      console.log(name,backend,visit,JSON.stringify(row))
      appendFileSync(home+'/'+mode+'.jsonl',JSON.stringify({name,backend,visit,round,...row})+'\n')
    }finally{await b.close()}
  }
}finally{site.close();}
