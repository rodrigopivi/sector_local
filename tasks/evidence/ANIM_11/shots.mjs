// Pictures of getting on and off in the running game, frame by frame, for three checkouts:
// before, with the body eased, and with the camera eased too. node tasks/evidence/ANIM_11/shots.mjs BEFORE BODY OUT
import {writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {createServer} from 'vite'
import {chromium} from '../../../tools/chrome.mjs'
import {camera} from './camera.mjs'
const [,,old,body,out]=process.argv,ROWS=[['before',old],['body eased',body],['camera too','.']],ON=[0,1,3,5,7,10,14,20,30,48],OFF=[0,20,32,38,42,46,48,49,60],W=230,H=330
const browser=await chromium.launch({channel:'chrome'}),shots={},ways={},moved={}
try{
  for(const [when,path] of ROWS){
    const root=resolve(path)
    // How far the camera goes in each frame, from the game's own camera without a picture.
    const f=(await camera(path)).film({x:-26.45,z:-37.9},0),step=i=>1e3*Math.hypot(...f.log[i].eye.map((v,k)=>v-f.log[i-1].eye[k]))
    for(const i of [-1,...ON])moved[when+'on '+i]=step(f.on+i);for(const i of OFF)moved[when+'off '+i]=step(f.off+i)
    const server=await createServer({root,configFile:root+'/vite.config.js',logLevel:'error',cacheDir:resolve('qa-output/ANIM_11/live-'+when.replaceAll(' ','-')),server:{host:'127.0.0.1',port:0,hmr:false,fs:{strict:false}}});await server.listen()
    for(const view of ['player','side']){
      const page=await browser.newPage({viewport:{width:960,height:540}}),errors=[];page.on('pageerror',e=>errors.push(e.message))
      // Frames can be stopped and then given one by one, a sixtieth of a second apart.
      await page.addInitScript(()=>{
        const own=requestAnimationFrame.bind(window);let queue=[],ms=0,held=false
        window.requestAnimationFrame=f=>held?queue.push(f):own(t=>{ms=t;held?queue.push(f):f(t)})
        window.__hold=()=>{held=true}
        window.__next=()=>{const list=queue;queue=[];ms+=1000/60;for(const f of list)f(ms);return list.length}
      })
      await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?play`)
      await page.waitForFunction(()=>window.__aqpDebug?.state().walking&&document.querySelector('canvas').dataset.paving!=='streaming',null,{timeout:180000})
      await page.evaluate(()=>window.__aqpDebug.go('bici'));await page.waitForTimeout(1500)
      if(view==='side'){await page.mouse.move(700,200);await page.mouse.down();await page.mouse.move(386,200,{steps:12});await page.mouse.up();await page.waitForTimeout(800)}
      const got=await page.evaluate(async({ON,OFF,W,H})=>{
        window.__hold();await new Promise(r=>setTimeout(r,200))
        const canvas=document.querySelector('canvas'),pictures={},feet=[],k=canvas.width/960
        const next=()=>{window.__next();const p=window.__aqpDebug.state().player;feet.push([p.x,p.z,p.yaw])}
        const take=name=>{const c=document.createElement('canvas');c.width=W;c.height=H;c.getContext('2d').drawImage(canvas,(480-W*.75)*k,(300-H*.75)*k,W*1.5*k,H*1.5*k,0,0,W,H);pictures[name]=c.toDataURL('image/jpeg',.9)}
        const rest=()=>new Promise(r=>setTimeout(r,30))
        // A still picture is not drawn again: wait until the idle player moves.
        const drawn=()=>{const c=document.createElement('canvas');c.width=c.height=1;const g=c.getContext('2d');g.drawImage(canvas,0,0,1,1);return g.getImageData(0,0,1,1).data[2]>20}
        for(let i=0;i<120;i++){next();if(i>4&&drawn())break;await rest()}
        feet.length=0;{const p=window.__aqpDebug.state().player;feet.push([p.x,p.z,p.yaw])};take('on -1');if(!window.__aqpDebug.mount())throw Error('No bicycle')
        for(let i=0;i<=75;i++){next();if(ON.includes(i))take('on '+i);await rest()}
        const off=window.__aqpDebug.dismount()
        for(let i=0;i<=60;i++){next();if(OFF.includes(i))take('off '+i);await rest()}
        return {pictures,feet,off}
      },{ON,OFF,W,H})
      shots[when+view]=got.pictures;ways[when+view]={off:got.off,errors,feet:got.feet};await page.close()
    }
    await server.close()
  }
  const page=await browser.newPage()
  for(const view of ['player','side'])for(const [part,frames] of [['on',[-1,...ON]],['off',OFF]]){
    const image=await page.evaluate(async({rows,W,H})=>{
      const c=document.createElement('canvas');c.width=W*rows[0].list.length;c.height=(H+20)*rows.length;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.fillStyle='#000';g.font='13px sans-serif'
      for(const [r,{when,list}] of rows.entries())for(const [i,{frame,src,mm}] of list.entries()){const im=new Image();im.src=src;await im.decode();g.drawImage(im,i*W,r*(H+20)+20);g.fillText(`${when}, ${frame}: camera ${mm} mm`,i*W+6,r*(H+20)+15)}
      return c.toDataURL('image/jpeg',.7)
    },{W,H,rows:ROWS.map(([when])=>({when,list:frames.map(f=>({frame:f,mm:moved[when+part+' '+f].toFixed(0),src:shots[when+view][part+' '+f]}))}))})
    writeFileSync(`${out}/${part}-${view}.jpg`,Buffer.from(image.split(',')[1],'base64'))
  }

}finally{await browser.close()}
for(const [k,w] of Object.entries(ways)){const d=w.feet.slice(1).map((f,i)=>Math.hypot(f[0]-w.feet[i][0],f[1]-w.feet[i][1]));console.log(k,w.off,w.errors.join(),'camera target jumps',d.map((v,i)=>[i,v.toFixed(2)]).filter(x=>x[1]>.05).join(' '),'errors',w.errors.length)}
