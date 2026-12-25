// Pictures of the movement in the running game, a sixtieth of a second each, before and after:
//   node tasks/evidence/CORE_51/shots.mjs BEFORE OUT     BEFORE is an unpacked copy of 2682f29
import {writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {createServer} from 'vite'
import {chromium} from '../../../tools/chrome.mjs'
const [,,old,out]=process.argv,W=300,H=220,only=process.argv[4]
// Where the player stands, which way the camera looks, what is pressed, how many frames, and which of them to show.
const SCENES={
  'past-lamp':{at:[-13.6,-37.2],yaw:Math.PI,keys:['ShiftLeft','KeyD'],frames:60,show:[12,16,18,20,22,24,26,28,32,40]},
  'through-lamp':{at:[-13.6,-35.6],yaw:Math.PI,keys:['ShiftLeft','KeyD'],frames:60,show:[12,16,18,20,22,24,26,28,32,40]},
  'behind-palm':{at:[-8,27.1],yaw:0,keys:[],frames:110,show:[0,30,58,61,63,65,68,74,84,105]},
  'get-on':{at:[16.9,-37.9],yaw:0,mount:true,keys:[],frames:75,show:[0,1,3,5,8,12,18,26,40,60]},
}
const browser=await chromium.launch({channel:'chrome'}),got={}
try{
  for(const [when,path] of [['before',old],['after','.']]){
    const root=resolve(path),server=await createServer({root,configFile:root+'/vite.config.js',logLevel:'error',cacheDir:resolve('qa-output/CORE_51/live-'+when),server:{host:'127.0.0.1',port:0,hmr:false,watch:null,fs:{strict:false}}});await server.listen()
    for(const [name,scene] of Object.entries(SCENES))if(!only||only===name){
      const page=await browser.newPage({viewport:{width:960,height:540}}),errors=[];page.on('pageerror',e=>errors.push(e.message))
      await page.addInitScript(()=>{
        const own=requestAnimationFrame.bind(window);let queue=[],ms=0,held=false
        window.requestAnimationFrame=f=>held?queue.push(f):own(t=>{ms=t;held?queue.push(f):f(t)})
        window.__hold=()=>{held=true}
        window.__next=()=>{const list=queue;queue=[];ms+=1000/60;for(const f of list)f(ms)}
      })
      await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?play`)
      await page.waitForFunction(()=>window.__aqpDebug?.state().walking&&window.__residents?.ready&&document.querySelector('canvas').dataset.paving!=='streaming',null,{timeout:180000})
      await page.evaluate(()=>window.__aqpDebug.go('bici'));await page.waitForTimeout(1500)
      got[when+name]=await page.evaluate(async({scene,W,H})=>{
        const {walkHook}=await import('/src/debug/hooks.ts'),canvas=document.querySelector('canvas'),pictures={},moved=[],rest=ms=>new Promise(r=>setTimeout(r,ms))
        walkHook().place(...scene.at,scene.yaw)
        if(scene.keys.length||scene.mount)await rest(1500)
        window.__hold();await rest(200)
        const measure=()=>{const p=window.__aqpDebug.state().player,c=window.__camera.position;return [Math.hypot(c.x-p.x,c.z-p.z),c.y]}
        for(const code of scene.keys)window.dispatchEvent(new KeyboardEvent('keydown',{code,bubbles:true}))
        if(scene.mount&&!window.__aqpDebug.mount())throw Error('No bicycle')
        let last=measure()
        for(let i=0;i<=scene.frames;i++){
          window.__next();const now=measure();moved.push(1e3*Math.hypot(now[0]-last[0],now[1]-last[1]));last=now
          if(scene.show.includes(i)){const c=document.createElement('canvas');c.width=W;c.height=H;const h=canvas.height,w=h*W/H;c.getContext('2d').drawImage(canvas,(canvas.width-w)/2,0,w,h,0,0,W,H);pictures[i]=c.toDataURL('image/jpeg',.9)}
          await rest(25)
        }
        return {pictures,moved,reach:last[0]}
      },{scene,W,H})
      console.log(when,name,'largest',Math.max(...got[when+name].moved).toFixed(0),'mm at frame',got[when+name].moved.indexOf(Math.max(...got[when+name].moved)),errors)
      await page.close()
    }
    await server.close()
  }
  const page=await browser.newPage()
  for(const [name,{show}] of Object.entries(SCENES))if(!only||only===name){
    const rows=['before','after'].map(when=>({when,list:show.map(f=>({f,src:got[when+name].pictures[f],mm:got[when+name].moved[f].toFixed(0)}))}))
    const image=await page.evaluate(async({rows,W,H})=>{
      const c=document.createElement('canvas');c.width=W*rows[0].list.length;c.height=(H+20)*2;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.fillStyle='#000';g.font='14px sans-serif'
      for(const [r,{when,list}] of rows.entries())for(const [i,{f,src,mm}] of list.entries()){const im=new Image();im.src=src;await im.decode();g.drawImage(im,i*W,r*(H+20)+20);g.fillText(`${when}, frame ${f}: camera ${mm} mm`,i*W+6,r*(H+20)+15)}
      return c.toDataURL('image/jpeg',.72)
    },{rows,W,H})
    writeFileSync(`${out}/${name}.jpg`,Buffer.from(image.split(',')[1],'base64'))
  }
}finally{await browser.close()}
