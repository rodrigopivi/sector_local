import {createServer} from 'vite'
import {launch} from '../../../tools/cathedralLoop.mjs'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false}})
await server.listen()
const browser=await launch()
try{
 const p=await browser.newPage()
 await p.goto(server.resolvedUrls.local[0]+'?calibration')
 const {samples,levels}=await p.evaluate(async()=>{
   const {soundscape}=await import('/src/ambience.ts')
   const rate=24000,ctx=new OfflineAudioContext(2,rate*18,rate)
   const audio=soundscape(ctx,{x:-23,z:-60})
   const bird={x:3,z:34,state:'ground'}
   function update(s){
     const x=s<3?0:s<5?-6:-23,z=s<3?35:s<5?0:-57
     audio.update({x,z,rightX:1,rightZ:0,inside:s>=10&&s<13,rain:s>=13?1:0},[bird],s>=16?0:80)
   }
   update(0)
   for(let i=1;i<180;i++)ctx.suspend(i/10).then(()=>{
     if(i===14)bird.state='flee'
     update(i/10)
     return ctx.resume()
   })
   const rendered=await ctx.startRendering(),levels=[],samples=new Int16Array(rate*18*2)
   for(let s=0;s<18;s++){
     const rms=[0,0]
     let peak=0
     for(let channel=0;channel<2;channel++){
       const data=rendered.getChannelData(channel)
       for(let j=rate*s;j<rate*(s+1);j++){
         const v=data[j]
         peak=Math.max(peak,Math.abs(v));rms[channel]+=v*v/rate
         samples[j*2+channel]=Math.round(Math.max(-1,Math.min(1,v))*32767)
       }
     }
     levels.push([s,...rms.map(v=>Math.sqrt(v)),peak])
   }
   let raw=''
   const bytes=new Uint8Array(samples.buffer)
   for(let i=0;i<bytes.length;i+=8192)raw+=String.fromCharCode(...bytes.subarray(i,i+8192))
   return {samples:btoa(raw),levels}
 })
 console.table(levels.map(row=>row.map(v=>+v.toFixed(5))))
 const dir='qa-output/ART_12/'
 writeFileSync(dir+'levels.json',JSON.stringify(levels,null,2))
 writeFileSync(dir+'mix.pcm',Buffer.from(samples,'base64'))
 assert.ok(levels.every(r=>r[3]<.9))
 assert.ok(levels[1][2]>levels[0][2]*1.1)
 assert.ok(levels[3][2]>levels[3][1])
 assert.ok(levels[5][3]>levels[0][3])
 assert.ok(levels[11][1]<levels[0][1]*.5)
 assert.ok(levels[14][1]>levels[0][1])
 assert.ok(levels[17][3]<1e-6)
}finally{await browser.close();await server.close()}
