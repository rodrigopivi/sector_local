import {createServer} from 'vite'
import {launch} from '../../../tools/cathedralLoop.mjs'
const dev=await createServer({server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'})
await dev.listen()
const browser=await launch()
try{
  const page=await browser.newPage({viewport:{width:800,height:540}})
  await page.addInitScript(()=>{
    const raf=window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame=cb=>raf(t=>{if(!window.freeze || cb.name!=='tick')cb(t)})
  })
  await page.goto(dev.resolvedUrls.local[0]+'?quality=low&rainAudit')
  await page.waitForFunction(()=>window.__camera && document.querySelector('canvas').dataset.residents==='ready',null,{timeout:120000})
  await page.addStyleTag({content:'body > :not(canvas){opacity:0!important}'})
  await page.evaluate(async()=>{
    const W=await import('/src/sanFrancisco/walkers.ts'),R=await import('/src/pedestrians.ts')
    window.freeze=true
    const crowd=window.__residents,c=window.__camera
    const p=crowd.people.find(p=>p.district && p.role==='walk' && !p.guardian && !p.pushchair &&
      !crowd.people.some(o=>o.guardian===p))
    const seat=W.BENCH_SPOTS[0],rig=crowd.rigs[crowd.people.indexOf(p)]
    Object.assign(p,{route:'park-bench-0',distance:R.measure(W.DISTRICT_ROUTES['park-bench-0']).total,
      x:seat.approach[0],z:seat.approach[1],y:seat.floor,yaw:seat.yaw,dir:1,wait:0,pause:0,speed:.5})
    const n=Math.sin(seat.yaw),a=Math.cos(seat.yaw)
    c.position.set(seat.x-2.1*n+2.2*a,seat.floor+1.4,seat.z-2.1*a-2.2*n)
    c.lookAt(seat.x,seat.floor+.9,seat.z)
    c.fov=46;c.updateProjectionMatrix();c.updateMatrixWorld()
    window.advance=count=>{
      for(let i=0;i<count;i++){
        crowd.update(1/60,{x:1e4,z:1e4},c)
        if(p.rest?.phase===2)p.rest.until=0
      }
      document.querySelector('canvas').dispatchEvent(new Event('sample'))
      return [p.sitting,seat.seat,rig.hips.getWorldPosition(rig.hips.position.clone()).y]
    }
  })
  for(const [pose,count] of Object.entries({standing:5,lowering:55,seated:39,rising:34})){
    console.log(pose,await page.evaluate(n=>window.advance(n),count))
    await page.waitForTimeout(300)
    await page.evaluate(()=>document.querySelector('canvas').dispatchEvent(new Event('sample')))
    await page.waitForTimeout(120)
    await page.screenshot({path:'qa-output/CORE_11/'+pose+'.jpg',quality:87})
  }
}finally{await browser.close();await dev.close()}
