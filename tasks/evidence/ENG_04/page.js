// First use in a browser: load, open the surface, ask one question. `plain` is the baked grid, `recast` the library.
import {grid} from './city.mjs'
const now=()=>performance.now(),bytes=async u=>new Uint8Array(await (await fetch(u)).arrayBuffer()),memory=async()=>(await performance.measureUserAgentSpecificMemory()).bytes
async function plain(q){
  const t0=now(),b=await bytes('/extra/grid.bin'),t1=now(),d=new Int16Array(b.buffer),data=new Int16Array(d.length);for(let i=0,last=0;i<d.length;i++)data[i]=last=(last+d[i])<<16>>16
  const s=q.surface,dear=new Uint8Array(d.length);for(let k=0;k<s.nz;k++){const z=s.z0+k*s.cell;if(z>=q.road.z0&&z<=q.road.z1)dear.fill(1,k*s.nx,(k+1)*s.nx)}
  const G=grid({...s,data,dear}),t2=now(),p=G.ask(q.from,q.to),t3=now();return {load:t1-t0,open:t2-t1,first:t3-t2,points:p.length,keep:G}
}
async function recast(q){
  const t0=now(),nav=await import('./recast.mjs');await nav.start();const t1=now(),b=await bytes('/extra/mesh.bin'),m=nav.open(b),t2=now(),p=m.ask(q.from,q.to),t3=now();return {load:t1-t0,open:t2-t1,first:t3-t2,points:p.length,heap:nav.R.Raw.Module.HEAPU8.length,keep:m}
}
window.__nav=async(which,q,weigh)=>{const before=weigh?await memory():0,{keep,...r}=await (which==='plain'?plain:recast)(q);window.keep=keep;if(weigh)r.memory=await memory()-before;return r}
/** The street from above, with the four ways. */
window.__map=({box,road,squares,ways})=>{
  const k=6,c=document.createElement('canvas'),W=(box.x1-box.x0)*k,H=(box.z1-box.z0)*k;c.width=W;c.height=H+26;const x=c.getContext('2d'),at=(a,b)=>[(a-box.x0)*k,(b-box.z0)*k];x.fillStyle='#8d8577';x.fillRect(0,0,W,H+26);x.fillStyle='#e9e2d3';for(const [a,b,s] of squares)x.fillRect(...at(a-s/2,b-s/2),s*k+.5,s*k+.5)
  x.fillStyle='rgba(60,60,70,.3)';x.fillRect(...at(road.x0,road.z0),(road.x1-road.x0)*k,(road.z1-road.z0)*k);x.lineWidth=2.5;x.font='14px sans-serif';let left=8
  for(const [name,colour,p] of ways){x.strokeStyle=colour;x.beginPath();p.forEach(([a,b],i)=>i?x.lineTo(...at(a,b)):x.moveTo(...at(a,b)));x.stroke();x.fillStyle='#fff';const w=x.measureText(name).width;x.fillRect(left-4,H+3,w+24,20);x.fillStyle=colour;x.fillRect(left,H+8,10,10);x.fillText(name,left+14,H+18);left+=w+34}
  return c.toDataURL('image/jpeg',.85)
}
