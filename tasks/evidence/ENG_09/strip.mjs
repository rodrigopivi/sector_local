// Stick figures, one column per frame, seen from behind the bicycle: node tasks/evidence/ENG_09/strip.mjs OUT
import {writeFileSync} from 'node:fs'
import {BIKE,createPlayer,T} from './player.mjs'
const out=process.argv[2]??'qa-output/ENG_09',DT=1/60,FRAMES=[-1,0,1,3,6,10,18,30],W=120,H=190,K=92
const c=Math.cos(BIKE.yaw),s=Math.sin(BIKE.yaw),start={at:{x:BIKE.x-c*1.1,z:BIKE.z+s*1.1},yaw:BIKE.yaw-Math.PI/2}
const picture={text:''}
;[['game','now'],['carry','eased']].forEach(([way,label],row)=>{
  const h=createPlayer(way,start);for(let i=0;i<60;i++)h.step(DT)
  let frame=-1,column=0
  const draw=()=>{
    const y0=h.feet.y,at=(b,p)=>{const v=b.localToWorld(p??new T.Vector3()),x=v.x-BIKE.x+c*.55,z=v.z-BIKE.z-s*.55;return [W*(column+.5)+18+K*(x*c-z*s+.25*(-x*s-z*c)),H*(row+1)-22-K*(v.y-y0)-.18*K*(-x*s-z*c)].map(n=>n.toFixed(1))}
    const line=(points,color,w=4)=>{picture.text+=`<polyline points="${points.map(p=>p.join()).join(' ')}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`}
    const {joint:j}=h
    line([at(j.hips),at(j.chest,new T.Vector3(0,.41,0)),at(j.head)],'#333',5)
    for(const [n,color] of [['L','#2a6fb0'],['R','#c4572d']]){
      line([at(j.hips),at(j['thigh'+n]),at(j['shin'+n]),at(j['foot'+n]),at(j['foot'+n],new T.Vector3(0,-.09,-.17))],color)
      line([at(j['arm'+n]),at(j['elbow'+n]),at(j['elbow'+n],new T.Vector3(0,-.33,0))],color)
    }
    const [x,y]=at(j.head,new T.Vector3(0,.1,0)),nose=at(j.head,new T.Vector3(0,.09,-.22));picture.text+=`<circle cx="${x}" cy="${y}" r="10" fill="#e8c9a8" stroke="#333"/>`;line([[x,y],nose],'#333',2)
    picture.text+=`<text x="${W*(column+.5)}" y="${H*(row+1)-4}" text-anchor="middle">${label}, ${frame}</text>`
    column++
  }
  draw();h.mount()
  for(frame=0;frame<=FRAMES.at(-1);frame++){h.step(DT);if(FRAMES.includes(frame))draw()}
})
writeFileSync(out+'/mount.svg',`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W*FRAMES.length} ${H*2}" font-family="sans-serif" font-size="11"><rect width="100%" height="100%" fill="#fff"/>${picture.text}</svg>\n`)
