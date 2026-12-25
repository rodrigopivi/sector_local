// Pictures of the rifle of M01 coming and going, frame by frame, from the player's own camera.
// node tasks/evidence/ANIM_12/shots.mjs OUT CHECKOUT...   (the first is called before, the second after)
import {writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {createServer} from 'vite'
import {chromium} from '../../../tools/chrome.mjs'
const [,,out,...paths]=process.argv,FRAMES=[-1,0,1,2,3,4,6,8,10,12,16,30],W=230,H=300
const browser=await chromium.launch({channel:'chrome'}),rows=[]
try{
  for(const [n,path] of paths.entries()){
    const root=resolve(path),when=['before','after'][n]
    const server=await createServer({root,configFile:root+'/vite.config.js',logLevel:'error',cacheDir:resolve('qa-output/ANIM_12/live-'+when),server:{host:'127.0.0.1',port:0,hmr:false,watch:null,fs:{strict:false}}});await server.listen()
    const page=await browser.newPage({viewport:{width:960,height:540}}),errors=[];page.on('pageerror',e=>errors.push(e.message))
    // Frames can be stopped and then given one by one, a sixtieth of a second apart.
    await page.addInitScript(()=>{
      const own=requestAnimationFrame.bind(window);let queue=[],ms=0,held=false
      window.requestAnimationFrame=f=>held?queue.push(f):own(t=>{ms=t;held?queue.push(f):f(t)})
      window.__hold=()=>{held=true}
      window.__next=()=>{const list=queue;queue=[];ms+=1000/60;for(const f of list)f(ms)}
    })
    await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?play&campaign=opening`)
    await page.waitForFunction(()=>{const b=document.querySelector('.clean-plaza .accept');return b&&!b.disabled&&document.querySelector('canvas').dataset.paving!=='streaming'},null,{timeout:180000})
    await page.waitForTimeout(3000)
    await page.evaluate(()=>window.__hold());await page.waitForTimeout(200)
    /** Give n frames and take the pictures asked for. */
    const film=(from,to,list)=>page.evaluate(async({from,to,list,W,H})=>{
      const canvas=document.querySelector('canvas'),k=canvas.width/960,pictures={}
      for(let i=from;i<=to;i++){
        window.__next()
        if(list.includes(i)){const c=document.createElement('canvas');c.width=W;c.height=H;c.getContext('2d').drawImage(canvas,(480-W/2*1.1)*k,(330-H/2*1.1)*k,W*1.1*k,H*1.1*k,0,0,W,H);pictures[i]=c.toDataURL('image/jpeg',.92)}
        await new Promise(r=>setTimeout(r,25))
      }
      return pictures
    },{from,to,list,W,H})
    const active=()=>page.evaluate(()=>document.querySelector('.clean-plaza').dataset.state)
    async function moment(name,key){
      const first=await film(-20,-1,[-1]);await page.keyboard.press(key)
      rows.push({when,name,pictures:{...first,...await film(0,40,FRAMES)}});console.log(when,name,await active())
    }
    await moment('given','e');await moment('put away','q');await moment('taken back','e')
    // Leaving elsewhere brings the player back to the administrator.
    await page.keyboard.down('w');await film(0,90,[]);await page.keyboard.up('w');await film(0,40,[])
    await moment('put away elsewhere','q')
    console.log(when,'errors',errors);await page.close();await server.close()
  }
  const page=await browser.newPage()
  for(const name of new Set(rows.map(r=>r.name))){
    const image=await page.evaluate(async({rows,frames,W,H})=>{
      const c=document.createElement('canvas');c.width=W*frames.length;c.height=(H+20)*rows.length;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.fillStyle='#000';g.font='13px sans-serif'
      for(const [r,row] of rows.entries())for(const [i,f] of frames.entries()){if(!row.pictures[f])continue;const im=new Image();im.src=row.pictures[f];await im.decode();g.drawImage(im,i*W,r*(H+20)+20);g.fillText(`${row.when}, frame ${f}`,i*W+6,r*(H+20)+15)}
      return c.toDataURL('image/jpeg',.7)
    },{rows:rows.filter(r=>r.name===name),frames:FRAMES,W,H})
    writeFileSync(`${out}/${name.replaceAll(' ','-')}.jpg`,Buffer.from(image.split(',')[1],'base64'))
  }
}finally{await browser.close()}
process.exit()
