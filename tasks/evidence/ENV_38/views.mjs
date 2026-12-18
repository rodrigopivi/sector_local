import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
const folder='qa-output/ENV_38'
mkdirSync(folder,{recursive:true})
const script=readFileSync('tasks/evidence/ENV_39/views.mjs','utf8')
 .replace('../../../tools','../../tools').replace('ENV_39','ENV_38')
 .replace(/ const gate=[\s\S]*?\{\n  await p.locator/, ` const street=[68,2.65,-404,69,5,-454]
 const views={first:[64,1.8,-147,67,3,-195],second:[66,2.12,-238,68,3,-310],street,park:[24,2.74,-451,25,2.7,-475]}
 const more={plaza:[0,1.65,23,4,10,-72],gate:[61,1.65,-120.75,69,3,-453.65],reverse:[32,2.74,-444,56,10,-457],door:[69,3.34,-443,69,6,-454]}
 for(const [phase,poses] of [[1,{...views,...more}],[2,views],[4,views]]){
  await p.locator`)
 .replace("'--enable-unsafe-swiftshader'", "'--enable-unsafe-swiftshader','--enable-precise-memory-info'")
 .replace('await p.evaluate(v=>','await p.evaluate(()=>{window.qaFrames=[]});await p.evaluate(v=>')
 .replace('report[key]={pose,','report[key]={pose,arrival,heapBytes:await p.evaluate(()=>performance.memory.usedJSHeapSize),')
 .replace('if(phase===4)','if(phase===2)')
 .replace('await p.waitForTimeout(1200)',`await p.waitForTimeout(750)
   const arrival=frameStats(await p.evaluate(()=>window.qaFrames))
   if(name==='street'&&phase===1){
    for(const dx of [-.2,-.1,0]){
     await p.evaluate(x=>{window.__camera.position.x=x;window.dispatchEvent(new Event('resize'))},pose[0]+dx)
     await p.waitForTimeout(220)
     if(dx)await p.screenshot({path:dir+'-shift'+dx+'.jpg',quality:88})
    }
   }`)
const review=process.argv[5]==='square'
 ?script.replace('[[1,{...views,...more}],[2,views],[4,views]]','[[1,{plaza:more.plaza,gate:more.gate,street}]]')
 :script
writeFileSync(folder+'/views.mjs',review)
await import(resolve(folder,'views.mjs'))
