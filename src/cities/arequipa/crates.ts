import {BoxGeometry,Group,Mesh,MeshStandardMaterial,type Scene} from 'three/webgpu'
import type {Block} from '../../traversal'
import type {pursuitRoute} from './pursuit'

// SL_50. Fruit crates beside the way of the thief of M02. He tips them behind him, and whoever follows jumps over them or runs round.
/** Metres of the way where a pile stands, and on which side of it: 1 is to the right of the one who runs. */
export const piles=[{at:94,side:1},{at:180,side:-1},{at:252,side:1},{at:300,side:-1}] as const
/** Half the side of a crate, how high it is, and the metres from the way of a pile that still stands. */
export const HALF=.24,TOP=.42,ASIDE=1.15
const FALL=.45
/** Where the two crates of a pile lie once they are down: across the way, with room to pass on the other side. */
export function fallen(route:Pick<ReturnType<typeof pursuitRoute>,'at'>,{at,side}:{at:number,side:number}){
  const p=route.at(at)
  return [.62,.02].map((off,i)=>{
    const q=route.at(at+(i?.35:-.1)),across=off*side
    return {x:q.x-p.tz*across,y:q.y,z:q.z+p.tx*across,yaw:Math.atan2(p.tx,p.tz)+(i?.5:-.25)}
  })
}
export const solid=(c:{x:number,y:number,z:number,yaw:number}):Block=>({x:c.x,z:c.z,w:HALF,d:HALF,c:Math.cos(c.yaw),s:Math.sin(c.yaw),top:c.y+TOP})

export function crates(scene:Pick<Scene,'add'>,route:ReturnType<typeof pursuitRoute>,changed:(blocks:readonly Block[])=>void){
  const wood=new MeshStandardMaterial({color:0xa9743f,roughness:.85}),dark=new MeshStandardMaterial({color:0x6d4524,roughness:.9}),fruit=new MeshStandardMaterial({color:0xe07b1f,roughness:.6})
  const side=new BoxGeometry(HALF*2,.1,.03),floor=new BoxGeometry(HALF*2-.04,.03,HALF*2-.04),post=new BoxGeometry(.04,TOP,.04),load=new BoxGeometry(HALF*2-.07,.05,HALF*2-.07),root=new Group()
  root.name='Crates'
  function crate(){
    const g=new Group(),add=(m:Mesh,x:number,y:number,z:number,yaw=0)=>{m.position.set(x,y,z);m.rotation.y=yaw;m.castShadow=m.receiveShadow=true;g.add(m)}
    add(new Mesh(floor,dark),0,.02,0);add(new Mesh(load,fruit),0,TOP-.09,0)
    for(const y of [.08,.22,.36]){for(const s of [-1,1]){add(new Mesh(side,wood),0,y,s*(HALF-.015));add(new Mesh(side,wood),s*(HALF-.015),y,0,Math.PI/2)}}
    for(const x of [-1,1])for(const z of [-1,1])add(new Mesh(post,dark),x*(HALF-.035),TOP/2,z*(HALF-.035))
    root.add(g)
    return g
  }
  const list=piles.map(pile=>{
    const p=route.at(pile.at),beside=route.at(pile.at),yaw=Math.atan2(p.tx,p.tz)
    const home={x:beside.x-p.tz*ASIDE*pile.side,z:beside.z+p.tx*ASIDE*pile.side,y:p.y,yaw}
    return {pile,home,down:fallen(route,pile),parts:[crate(),crate()],time:-1,lies:false}
  })
  const place=()=>{for(const s of list)for(const [i,g] of s.parts.entries()){
    const t=s.time<0?0:Math.min(1,s.time/FALL),d=s.down[i]!,h=s.home,k=t*(2-t),high=i?0:TOP
    g.position.set(h.x+(d.x-h.x)*k,h.y+(d.y-h.y)*k+high*(1-t*t)+Math.sin(t*Math.PI)*.12,h.z+(d.z-h.z)*k)
    // A whole turn over its edge, so that it lies on its floor again.
    g.rotation.set(0,h.yaw+(d.yaw-h.yaw)*k,0,'YXZ')
    g.rotation.z=i?0:-s.pile.side*Math.PI*2*k
  }}
  const blocks=()=>list.flatMap(s=>s.lies?s.down.map(d=>({...solid(d),hop:true as const})):s.time<0?[{...solid({...s.home}),top:s.home.y+TOP*2}]:[])
  place();scene.add(root)
  return {root,blocks,
    /** Tips the pile that the thief has just passed. Nothing falls on the player: then it stays as it is. */
    pass(metres:number,player:{x:number,z:number}){
      let tipped=false
      for(const s of list)if(s.time<0&&metres>s.pile.at+.6&&metres<s.pile.at+4&&s.down.every(d=>Math.hypot(d.x-player.x,d.z-player.z)>1.3)){s.time=0;tipped=true}
      if(tipped)changed(blocks())
      return tipped
    },
    update(dt:number){
      let landed=false
      for(const s of list)if(s.time>=0&&!s.lies){s.time+=dt;if(s.time>=FALL)s.lies=landed=true}
      place()
      if(landed)changed(blocks())
    },
    reset(){for(const s of list){s.time=-1;s.lies=false}place();changed(blocks())},
    dispose(){root.removeFromParent();for(const g of [side,floor,post,load])g.dispose();for(const m of [wood,dark,fruit])m.dispose()}}
}
