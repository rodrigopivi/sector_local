// ENV_61. Renders the game's own sound offline and measures it: rain in the street, behind the open door and behind the shut one, then the door by itself.
// node tasks/evidence/ENV_61/sound.mjs    Levels are relative to the street, in decibels.
import {chromium} from 'playwright-core'
import {createServer} from 'vite'
const s=await createServer({server:{host:'127.0.0.1',port:9700+Math.floor(Math.random()*200),hmr:false,watch:null},logLevel:'error'})
await s.listen()
const b=await chromium.launch({channel:'chrome'})
try{
  const p=await b.newPage()
  await p.route('**/blank',r=>r.fulfill({contentType:'text/html',body:'<title>x</title>'}))
  await p.goto(s.resolvedUrls.local[0]+'blank')
  console.log(JSON.stringify(await p.evaluate(async()=>{
    const {hearRooms,soundscape}=await import('/src/ambience.ts'),{openThreshold}=await import('/src/traversal.ts'),{furnishedCafe}=await import('/src/interiors/cafe.ts')
    const cafe=furnishedCafe(),run=n=>{for(let i=0;i<n;i++)cafe.threshold.step(1/60,[])}
    const energy=(d,a,z)=>{let e=0;for(let i=a;i<z;i++)e+=d[i]*d[i];return e/(z-a)}
    async function render(rain,x,z,use,seconds=4,move){
      openThreshold(use?cafe.threshold:undefined);hearRooms(use?cafe.threshold.acoustics:undefined)
      const ctx=new OfflineAudioContext(2,seconds*44100,44100),mix=soundscape(ctx,{x:-23,z:-80})
      const set=()=>mix.update({x,z,rightX:1,rightZ:0,inside:false,rain},[],100)
      set()
      for(let t=.1;t<seconds;t+=.1)void ctx.suspend(t).then(()=>{if(move && t>1.95){if(t<2.05)cafe.threshold.toggle();run(6)}set();void ctx.resume()})
      const out=await ctx.startRendering(),d=out.getChannelData(0)
      // Split at about 2 kHz to see what the walls take away.
      const f=new OfflineAudioContext(1,d.length,44100),src=f.createBufferSource(),hp=f.createBiquadFilter();src.buffer=out;hp.type='highpass';hp.frequency.value=2000;src.connect(hp).connect(f.destination);src.start()
      return {d,h:(await f.startRendering()).getChannelData(0),len:d.length}
    }
    // The same share as audible() in src/rain.ts.
    const rainAt=(shelter,door,d)=>1+(.16+.62*door/(1+.09*d*d)-1)*shelter
    const db=v=>Math.round(10*Math.log10(v)*10)/10,result={}
    const street=await render(1,10.5,-121,true),e0=energy(street.d,44100,street.len),h0=energy(street.h,44100,street.len)
    const row=async(name,door,z)=>{const r=await render(rainAt(1,door,z+125),10.5,z,true);result[name]={all:db(energy(r.d,44100,r.len)/e0),above2kHz:db(energy(r.h,44100,r.len)/h0)}}
    await row('shut, middle of the room',0,-130)
    cafe.threshold.toggle();run(100)
    await row('open, just inside',1,-127);await row('open, middle of the room',1,-130)
    cafe.threshold.toggle();run(100)
    // The door from two metres, opening at 2 s: 100 ms steps relative to the second before.
    const steps=async()=>{const r=await render(0,10.5,-127,true,4.4,true),q=energy(r.d,44100,88000);let peak=0;for(const v of r.d)peak=Math.max(peak,Math.abs(v));return {peak:+peak.toFixed(2),dB:Array.from({length:20},(_,i)=>db(energy(r.d,88200+i*4410,88200+(i+1)*4410)/q))}}
    result.opening=await steps();result.closing=await steps()
    return result
  }),null,0))
}finally{await b.close();await s.close()}
