import {BoxGeometry,CylinderGeometry,type BufferGeometry} from 'three/webgpu'
import {tintedPart} from '../broadleaf'
import type {StreetBatch} from '../streetFacade'
import {atriumLift} from '../elevations'
import {atriumEdge,precinct,gardenRails,naveX,naveStart,chapelZ,type Solid} from './contracts'
import type {SanFranciscoLayout} from './layout'

// DCC_20. What the present church and the older one share: apron, steps, ramp,
// rails, the walkable height and every footprint. Moved here from church.ts
// so that the way you walk does not depend on which building is drawn.
export const rise=.48
export function churchFrame(layout:SanFranciscoLayout){
  const {portal,fence}=layout.church
  const X=portal.x,Z=portal.z,Y=layout.section(fence.z).street+.004+atriumLift
  return {X,Y,Z}
}
export function buildForecourt(layout:SanFranciscoLayout,batch:StreetBatch,trim:BufferGeometry[],metal:BufferGeometry[]){
  const {portal,fence}=layout.church,{X,Y,Z}=churchFrame(layout)
  const {east,divide,south}=precinct
  // The fence stands at the top of the Zela flight (ENV_42).
  const left=divide-X,right=east-X,gate=atriumEdge-Z
  const solids:Solid[]=[]
  const lime=0xeee6d8,shadow=0xb7a993,iron=0x292929,sides=[-1,1]
  function block(x:number,y:number,z:number,w:number,h:number,d:number,c=lime){
    batch.box(x+X,y+Y,z+Z,0,1,w,h,d,c,'ashlar')
  }
  function solid(x:number,z:number,width:number,depth:number,h:number){
    solids.push({x:X+x,z:Z+z,width,depth,top:Y+h,yaw:0})
  }
  function part(g:BufferGeometry,x:number,y:number,z:number,c:number,parts=trim){
    parts.push(tintedPart(g,X+x,Y+y,Z+z,c))
  }
  const naveU=naveX-X,back=7.2,vN=precinct.north-1-Z,vS=naveStart-Z+.2
  const chapel={v:chapelZ-Z,face:naveU-.42,width:3.3,step:.15,going:.32,flight:.96}

  // Continuous apron uses the route's existing paving. Four 12 cm rises,
  // a shared landing and a 1:12.5 east ramp with guarded drops.
  const landing=3,run=6,tread=.6,split=5,outer=7.4
  block(0,rise/2,landing/2,outer*2,rise,landing,shadow)
  for(let i=1;i<4;i++){
    const h=rise*(1-i/4)
    block((split-outer)/2,h/2,landing+(i-.5)*tread,outer+split,h,tread,0xcabfac)
  }
  const ramp=new BoxGeometry(outer-split,rise,run)
  const pos=ramp.getAttribute('position')
  for(let i=0;i<pos.count;i++)if(pos.getY(i)>0)pos.setY(i,-pos.getZ(i)*rise/run)
  ramp.computeVertexNormals()
  part(ramp,(outer+split)/2,rise/2,landing+run/2,shadow)
  function height(x:number,z:number){
    const u=x-X,v=z-Z
    // The side chapel's three steps rise from the garden-side platform.
    const out=chapel.face-u
    if(out>=0 && out<chapel.flight && Math.abs(v-chapel.v)<=chapel.width/2)
      return Y+chapel.step*(3-Math.floor(out/chapel.going))
    if(u<left||u>right||v<0||v>=gate)return
    if(Math.abs(u)>outer)return Y
    if(v<=landing)return Y+rise
    const d=v-landing
    return Y+rise*Math.max(0,u>=split?1-d/run:(3-Math.floor(d/tread))/4)
  }
  for(const [u,start,end] of [[-outer,0,landing+3*tread],[outer,0,landing+run],[split,landing,landing+run]] as const){
    solid(u,(start+end)/2,.1,end-start,1.5)
    const count=Math.ceil((end-start)/.8)
    for(let i=0;i<=count;i++){
      const v=start+(end-start)*i/count
      block(u,.68,v,.065,1.36,.065,iron)
    }
    for(const h of [.76,1.36])block(u,h,(start+end)/2,.07,.065,end-start,iron)
  }
  for(const [a,b] of [[left,fence.x-X-fence.width/2],[fence.x-X+fence.width/2,right]] as const){
    solid((a+b)/2,gate,b-a,.16,1.7)
    for(const h of [.23,1.28,1.42])block((a+b)/2,h,gate,b-a,.048,.075,iron)
    const n=Math.ceil((b-a)/.19)
    for(let i=0;i<n;i++){
      const u=a+(i+.5)*(b-a)/n,w=i%10===0?.083:.035
      block(u,.77,gate,w,1.54,w,iron)
      part(new CylinderGeometry(.006,.055,.16,4),u,1.62,gate,iron,metal)
    }
  }

  // The garden rail runs the whole side, with a gate before the chapel.
  for(const rail of gardenRails){
    const sideZ=rail.z-Z
    solid(left,sideZ,rail.width,rail.depth,1.7)
    for(const h of [.23,1.28,1.42])block(left,h,sideZ,.075,.048,rail.depth,iron)
    const n=Math.ceil(rail.depth/.5)
    for(let i=0;i<=n;i++){
      const v=sideZ-rail.depth/2+i*rail.depth/n,end=i===0||i===n
      block(left,end?.85:.77,v,end?.1:.04,end?1.7:1.54,end?.1:.04,iron)
      part(new CylinderGeometry(.006,.055,.16,4),left,1.62,v,iron,metal)
    }
  }

  // Three steps, lowest the longest, held between low parapets.
  for(let k=1;k<=3;k++){
    const out=chapel.flight-(k-1)*chapel.going
    block(chapel.face-out/2,k*chapel.step/2,chapel.v,out,k*chapel.step,chapel.width,0xbdb2a2)
  }
  for(const k of [-1,1]){
    block(chapel.face-chapel.flight/2,.33,chapel.v+k*(chapel.width/2+.13),chapel.flight,.66,.26,shadow)
  }

  // Nave, its two buttresses and the slab around its door.
  solid((naveU+back)/2,(vN+vS)/2,back-naveU,vS-vN,12.4)
  for(const v of [-16.1,-25.9])solid(naveU-.62,v,1.25,1.9,12.4)
  solid(naveU-.25,chapel.v,.5,5.3,7.8)
  for(const k of [-1,1])solid(chapel.face-chapel.flight/2,chapel.v+k*(chapel.width/2+.13),chapel.flight,.26,.66)
  // East return, then the tower and front in one block.
  solid(right+.5,(south-Z)/2,1,south-Z,8)
  solid((left+right)/2,-6,right-left,12,12.2)
  // Brick doorway: pilasters and the wall between them.
  for(const s of sides){
    for(const col of [2.25,4.49,4.95])solid(s*col,.35,.6,.7,6.3)
    solid(s*3.35,.19,3.46,.38,6.7)
  }
  return {solids,height}
}
