// First use in a browser: load, build the scene, throw one stone and take the first step.
import wasm from 'jolt-physics/jolt-physics.wasm.wasm?url'
import {lanes,ground,blocks,walls,steps,ramps} from './scene.mjs'
const now=()=>performance.now(),box={w:.06,h:.05,d:.055},from={x:0,y:1.6,z:0},v={x:0,y:3,z:13.7}
window.__first=async which=>{
  const t0=now();let w,lib
  if(which==='plain')lib=await import('./plain.mjs');else if(which==='rapier'){lib=await import('./rapier.mjs');await lib.start()}else{lib=await import('./jolt.mjs');await lib.start((await import('jolt-physics/wasm')).default,{locateFile:()=>wasm})}
  const t1=now();w=which==='plain'?lib.plain({ground,blocks:blocks()}):which==='rapier'?lib.rapier():lib.jolt();const t2=now(),i=(w.prop??w.add)(which==='plain'?{r:.05}:box,from,v,{mass:.8,fast:true});w.step(1/60);const t3=now(),steps=[];for(let k=0;k<120;k++){const a=now();w.step(1/60);steps.push(now()-a)}
  const p=which==='plain'?w.list[i]:w.at(i);return {load:t1-t0,open:t2-t1,first:t3-t2,z:p.z,worst:Math.max(...steps)}
}
/** Lanes from above with the ways of the three walkers. */
window.__map=({names,paths})=>{
  const k=46,gap=4.2,z0=-.6,z1=11,c=document.createElement('canvas'),W=names.length*gap*k,H=(z1-z0)*k,top=24;c.width=W;c.height=H+top+26;const x=c.getContext('2d');x.fillStyle='#e9e2d3';x.fillRect(0,0,W,c.height);x.font='15px sans-serif'
  names.forEach((name,n)=>{const mid=(n+.5)*gap*k,at=(a,b)=>[mid+(a-lanes[name].x)*k,top+(z1-b)*k];x.save();x.beginPath();x.rect(n*gap*k,top,gap*k,H);x.clip()
    for(const s of steps)if(Math.abs(s.x-lanes[name].x)<4){const [u,t]=at(s.x-s.w,s.z+s.d);x.fillStyle='rgba(120,100,70,.12)';x.fillRect(u,t,s.w*2*k,s.d*2*k);x.strokeStyle='rgba(120,100,70,.6)';x.lineWidth=1;x.strokeRect(u,t,s.w*2*k,s.d*2*k)}
    for(const b of walls)if(Math.abs(b.x-lanes[name].x)<4){const [u,t]=at(b.x,b.z);x.save();x.translate(u,t);x.rotate(b.yaw);x.fillStyle='#6b645a';x.fillRect(-b.w*k,-b.d*k,b.w*2*k,b.d*2*k);x.restore()}
    for(const [who,colour,width] of [['ours','#1c4fa8',9],['rapier','#e08a1e',5],['jolt','#111',1.8]]){x.strokeStyle=colour;x.lineWidth=width;x.beginPath();paths[name][who].forEach(([a,b],i)=>i?x.lineTo(...at(a,b)):x.moveTo(...at(a,b)));x.stroke()}
    x.restore();x.fillStyle='#222';x.fillText(name,n*gap*k+8,17);x.fillStyle='#aaa';if(n)x.fillRect(n*gap*k,0,1,H+top)})
  let left=8;for(const [name,colour] of [['ours','#1c4fa8'],['Rapier','#e08a1e'],['Jolt','#111']]){x.fillStyle=colour;x.fillRect(left,H+top+8,12,12);x.fillText(name,left+17,H+top+19);left+=90}
  return c.toDataURL('image/jpeg',.85)
}
