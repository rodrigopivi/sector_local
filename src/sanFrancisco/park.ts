import {BoxGeometry,BufferGeometry,CircleGeometry,CylinderGeometry,Group,LatheGeometry,Mesh,MeshStandardMaterial,
  PlaneGeometry,Quaternion,SphereGeometry,TorusGeometry,TubeGeometry,CatmullRomCurve3,Vector2,Vector3} from 'three/webgpu'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {tintedPart,type Planting} from '../broadleaf'
import type {Spot} from '../gardens'
import {districtFloor,gardenLevel as y,type DistrictBuilder,type Solid} from './contracts'
import {parkedBicycles} from '../vehicles/parking'
import {parkedBicyclesMesh} from '../vehicles/bicycleModel'

// Estimated centre lines on the existing terrace. Leave the mapped east
// access, the ramp behind the monument and both ends of the beds open.
export const parkCircuit=[
  [38,-440],[40,-456],[40,-481],[9,-481],[9,-440],[24,-440],
  [24,-456],[40,-456],[40,-440],[38,-440]
] as const
/** Seat top above the paving: the main plaza's iron bench (ENV_44). */
export const SEAT=.51
/** Six lawn beds, 6 × 8 m, in two rows along the central aisle. */
export const beds=[15,34].flatMap(x=>[-449,-462,-475].map((z,i)=>({x,z,i,side:x<24?-1:1})))

// ENV_44: the garden reuses the main plaza's kit (turf, hedges, roses,
// palms, iron benches and lamps) on sillar kerbs with low iron hoop fences,
// as in the user's photographs. Without the kit (geometry-only tools) the
// same footprints, seats and lights stand in as plain shapes.
export const buildPark:DistrictBuilder=({layout,plantTrees,garden,stone:sillar})=>{
  const group=new Group(),solids:Solid[]=[],parts:BufferGeometry[]=[],trees:Planting[]=[]
  const seats:{x:number,z:number,y:number,yaw:number}[]=[],lights:{x:number,z:number,y:number}[]=[],glass:BufferGeometry[]=[]
  const iron=0x1f2a26,stone=0xa49781,bronze=0x3e4a3c
  const stoneParts:BufferGeometry[]=[],waterParts:BufferGeometry[]=[],bronzeParts:BufferGeometry[]=[],lawnParts:BufferGeometry[]=[]
  group.name='Plaza San Francisco'
  function piece(g:BufferGeometry,x:number,h:number,z:number,color:number,into=parts){
    into.push(tintedPart(g,x,y+h,z,color))
  }
  function box(x:number,h:number,z:number,w:number,b:number,d:number,c:number,into=parts){
    piece(new BoxGeometry(w,b,d),x,h,z,c,into)
  }
  function post(x:number,h:number,z:number,r:number,R:number,b:number,c:number,n=10,into=parts){
    piece(new CylinderGeometry(r,R,b,n),x,h,z,c,into)
  }
  function solid(x:number,z:number,width:number,depth:number,h:number){
    solids.push({x,z,width,depth,top:y+h,yaw:0})
  }
  // Stone parts take world-scaled UVs so the sillar texture keeps its size.
  function stoneBox(x:number,h:number,z:number,w:number,b:number,d:number,tint=0xffffff){
    const g=new BoxGeometry(w,b,d),uv=g.getAttribute('uv'),n=g.getAttribute('normal'),p=g.getAttribute('position')
    for(let i=0;i<uv.count;i++){
      const nx=Math.abs(n.getX(i)),ny=Math.abs(n.getY(i))
      const [u,v]=ny>.5?[p.getX(i)+x,p.getZ(i)+z]:nx>.5?[p.getZ(i)+z,p.getY(i)+h]:[p.getX(i)+x,p.getY(i)+h]
      uv.setXY(i,u/1.6,v/1.6)
    }
    piece(g,x,h,z,tint,stoneParts)
  }

  const spots={bench:[] as Spot[],lamp:[] as Spot[],hedge:[] as Spot[],roses:[] as Spot[],palm:[] as Spot[]}
  const kerb=.28
  for(const {x,z,i,side} of beds){
    solid(x,z,6,8,.44)
    // Sillar kerb, 22 cm wide, around a turf bed.
    // Grey dressed stone, as the kerbs in the photographs.
    for(const s of [-1,1]){
      stoneBox(x+s*2.89,kerb/2,z,.22,kerb,8,0xa39d93)
      stoneBox(x,kerb/2,z+s*3.89,5.56,kerb,.22,0xa39d93)
    }
    stoneBox(x,.05,z,5.56,.1,7.56,0x8f8572)
    if(garden){
      const lawn=new PlaneGeometry(5.56,7.56).rotateX(-Math.PI/2)
      const uv=lawn.getAttribute('uv'),p=lawn.getAttribute('position')
      for(let k=0;k<uv.count;k++)uv.setXY(k,(p.getX(k)+x)/2,-(p.getZ(k)+z)/2)
      lawnParts.push(lawn.translate(x,y+kerb-.04,z))
      // Clipped hedge along each long side, roses at the ends, as in the photographs.
      for(const s of [-1,1]){
        for(let k=0;k<9;k++){
          const b=z-3.35+k*.84
          spots.hedge.push([x+s*2.45,b,k*1.7+i,.9+.12*Math.sin(k*5+i+s)])
        }
        for(let k=0;k<4;k++)spots.roses.push([x-1.6+k*1.07,z+s*3.3,k*2.1+i,.9+.15*Math.sin(k+i)])
      }
    }else{
      box(x,.14,z,5.8,.065,7.8,0x547833)
      for(const s of [-1,1])box(x+s*2.68,.294,z,.4,.30,7.75,0x355722)
    }
    // Low iron hoop fence on the kerb, open where the aisle meets each end.
    const hoop=(cx:number,cz:number,along:'x'|'z')=>{
      const ring=new TorusGeometry(.2,.012,4,10,Math.PI)
      if(along==='z')ring.rotateY(Math.PI/2)
      piece(ring,cx,kerb,cz,iron)
    }
    for(const s of [-1,1]){
      for(let k=0;k<19;k++)hoop(x+s*2.89,z-3.6+k*.4,'z')
      for(let k=0;k<13;k++)if(Math.abs(-2.4+k*.4)>.5)hoop(x-2.4+k*.4,z+s*3.89,'x')
    }
    // Mature broadleaf trees, larger and more varied than before; one young
    // palm in two of the beds.
    for(const s of [-1,1]){
      trees.push({x:x+.68*Math.sin(i*13+side+s),z:z+s*1.96,y:y+kerb-.04,yaw:i+side+s,size:1.45+.3*Math.sin(i*2.3+s+side)})
    }
    if((i+(side>0?1:0))%2===0)spots.palm.push([x-side*1.2,z,i+side,.62+.08*i])
    // Benches face the aisle; lamps stand at the bed ends.
    const a=x-side*3.65
    seats.push({x:a,z,y:y+SEAT,yaw:-side*Math.PI/2})
    solid(a,z,.64,2.1,.94)
    const lx=a,lz=z+2.84
    solid(lx,lz,.4,.4,4.25)
    lights.push({x:lx,z:lz,y:y+4.2})
    if(garden){
      spots.bench.push([a,z,-side*Math.PI/2])
      spots.lamp.push([lx,lz,0])
    }else{
      for(let k=-2;k<=2;k++)box(a+k*.106,SEAT-.03,z,.095,.06,2.1,0x72422a)
      for(let k=0;k<3;k++)box(a+side*.277,.66+k*.124,z,.054,.105,2.1,0x805035)
      for(const s of [-1,1])for(const t of [-1,1])box(a+t*.211,.24,z+s*.87,.065,.48,.07,iron)
      post(lx,2,lz,.049,.097,4,iron)
      for(const s of [-1,0,1])glass.push(new CylinderGeometry(.204,.124,.36,6).translate(lx,y+(s?3.95:4.47),lz+s*.66))
    }
  }
  if(garden){
    garden.bench(spots.bench,y,group)
    garden.lamp(spots.lamp,y,group)
    garden.hedge(spots.hedge,y+kerb-.04,group)
    garden.roses(spots.roses,y+kerb-.04,group)
    garden.palm(1,spots.palm,y+kerb-.04,group)
  }
  plantTrees?.(group,trees)

  // Octagonal sillar basin with a moulded rim, still water and a small
  // central bowl on a baluster.
  const bx=27,bz=-462
  const basin=new LatheGeometry([[0,0],[1.52,0],[1.52,.06],[1.47,.1],[1.47,.36],[1.6,.4],[1.62,.47],[1.55,.52],[1.36,.53],[1.33,.2],[0,.2]]
    .map(([r,h])=>new Vector2(r,h)),8).rotateY(Math.PI/8)
  piece(basin,bx,0,bz,0xb3aea6,stoneParts)
  piece(new CircleGeometry(1.34,8).rotateX(-Math.PI/2).rotateY(Math.PI/8),bx,.45,bz,0x2c4544,waterParts)
  const baluster=new LatheGeometry([[0,.2],[.24,.2],[.24,.3],[.13,.36],[.17,.55],[.09,.7],[.11,.8],[.5,.86],[.55,.92],[.46,.96],[0,.93]]
    .map(([r,h])=>new Vector2(r,h)),16)
  piece(baluster,bx,0,bz,0xb3aea6,stoneParts)
  piece(new CircleGeometry(.44,16).rotateX(-Math.PI/2),bx,.94,bz,0x2c4544,waterParts)
  solid(bx,bz,3,3,1.03)

  // San Francisco on a moulded sillar pedestal: a robed friar in bronze,
  // arms raised and spread, hooded, with a knotted cord (user's photographs).
  const {x,z}=layout.park.memorial
  const base=districtFloor(x,z)!-y
  solid(x,z,1.82,1.82,base+5.56)
  stoneBox(x,base+.24,z,1.82,.48,1.82,0xb9b0a2)
  for(const [h,w,t] of [[.56,1.7,.16],[.72,1.5,.08],[2.42,1.5,.1],[2.58,1.62,.14],[2.74,1.7,.1]] as const)stoneBox(x,base+h,z,w,t,w,0xd6cdbd)
  stoneBox(x,base+1.6,z,1.3,1.7,1.3)
  box(x,base+1.62,z+.66,.78,.56,.03,0x5b6448,bronzeParts)
  const robe=new LatheGeometry([[0,0],[.42,0],[.41,.1],[.37,.45],[.31,.85],[.26,1.1],[.25,1.3],[.27,1.48],[.28,1.58],[.22,1.68],[.09,1.76],[0,1.78]]
    .map(([r,h])=>new Vector2(r,h)),24)
  // Vertical folds in the habit.
  const rp=robe.getAttribute('position')
  for(let k=0;k<rp.count;k++){
    const px=rp.getX(k),pz=rp.getZ(k),a=Math.atan2(pz,px),h=rp.getY(k),fold=1+.07*Math.sin(a*9)*Math.max(0,1-h/1.1)
    rp.setXYZ(k,px*fold,h,pz*fold)
  }
  robe.computeVertexNormals()
  const top=base+2.81
  piece(robe,x,top,z,bronze,bronzeParts)
  // Hood folded on the shoulders, head and tonsure.
  // Cowl folded round the neck, hood fallen on the back.
  piece(new TorusGeometry(.17,.07,8,18).rotateX(Math.PI/2),x,top+1.72,z+.02,bronze,bronzeParts)
  piece(new SphereGeometry(.2,10,6,0,Math.PI,0,Math.PI/2).scale(1,.55,.6).rotateY(Math.PI/2),x,top+1.62,z+.2,bronze,bronzeParts)
  piece(new SphereGeometry(.15,14,10).scale(.88,1.12,.98),x,top+1.95,z,bronze,bronzeParts)
  piece(new CylinderGeometry(.055,.065,.14,8),x,top+1.8,z,bronze,bronzeParts)
  // Knotted cord at the waist with its hanging end.
  piece(new TorusGeometry(.265,.022,6,20).rotateX(Math.PI/2),x,top+1.12,z,bronze,bronzeParts)
  const cord=new TubeGeometry(new CatmullRomCurve3([new Vector3(.12,1.1,-.24),new Vector3(.14,.8,-.29),new Vector3(.12,.45,-.33)]),8,.02,5)
  piece(cord,x,top,z,bronze,bronzeParts)
  for(const s of [-1,1]){
    // Arms raised up and out in a V, palms open; wide sleeves fall back
    // along the first two thirds of each arm (user's photographs).
    const shoulder=new Vector3(x+s*.22,top+1.6,z),hand=new Vector3(x+s*.78,top+2.32,z-.08)
    const dir=hand.clone().sub(shoulder),length=dir.length()
    // Cylinders are built along +Y; turn them onto the arm.
    const turn=new Quaternion().setFromUnitVectors(new Vector3(0,1,0),dir.clone().normalize())
    const limb=new CylinderGeometry(.058,.07,length,10).translate(0,length/2,0).applyQuaternion(turn).translate(shoulder.x,shoulder.y,shoulder.z)
    const sleeve=new CylinderGeometry(.17,.09,length*.62,12,1,true).translate(0,length*.31,0).applyQuaternion(turn).translate(shoulder.x,shoulder.y-.02,shoulder.z)
    bronzeParts.push(tintedPart(limb,0,0,0,bronze),tintedPart(sleeve,0,0,0,bronze))
    bronzeParts.push(tintedPart(new SphereGeometry(.1,10,8).scale(.48,1.25,1).applyQuaternion(turn),hand.x,hand.y+.05,hand.z,bronze))
  }

  const matte=new MeshStandardMaterial({vertexColors:true,roughness:.85})
  const mesh=new Mesh(mergeGeometries(parts),matte)
  mesh.castShadow=mesh.receiveShadow=true
  group.add(mesh)
  // Stone uses the district's sillar material where the scene provides it.
  const masonry=sillar?sillar.clone():new MeshStandardMaterial({roughness:.9})
  masonry.vertexColors=true
  const kerbs=new Mesh(mergeGeometries(stoneParts),masonry)
  kerbs.castShadow=kerbs.receiveShadow=true
  const water=new Mesh(mergeGeometries(waterParts),new MeshStandardMaterial({vertexColors:true,roughness:.06,metalness:.25}))
  water.receiveShadow=true
  const statue=new Mesh(mergeGeometries(bronzeParts),new MeshStandardMaterial({vertexColors:true,roughness:.42,metalness:.65}))
  statue.castShadow=statue.receiveShadow=true
  group.add(kerbs,water,statue)
  if(garden){
    const lawn=new Mesh(mergeGeometries(lawnParts),garden.lawn)
    lawn.receiveShadow=true
    group.add(lawn)
  }else{
    group.add(new Mesh(mergeGeometries(glass),new MeshStandardMaterial({emissive:0xffcb78,color:0xdec497})))
  }
  // ART_20: bicycles by the aisle benches and the Zela entry, one draw.
  group.add(parkedBicyclesMesh(parkedBicycles.filter(b=>b.plaza==='sanFrancisco'),()=>y))
  // Extend camera clearance up through the trunks inside each bed.
  const cameraBlockers=solids.map(b=>b.width===6?{...b,top:y+5}:b)
  return {group,solids,cameraBlockers,seats,lights,height:districtFloor}
}
