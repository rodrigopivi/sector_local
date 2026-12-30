import {BufferGeometry,CanvasTexture,CatmullRomCurve3,Color,DoubleSide,Float32BufferAttribute,Mesh,MeshStandardMaterial,SkinnedMesh,SphereGeometry,SRGBColorSpace,TorusGeometry,TubeGeometry,Uint16BufferAttribute,Vector3,type Matrix4,type Object3D} from 'three/webgpu'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import type {Look} from '../../../residentLooks'
import {pieces,surface,type Corner} from './cloth'

// SL_48. The clients of M04: a rasta, a hippie, a musician with dreadlocks and an old hippie with a chullo. The bodies, faces
// and clothes are those of the crowd. What makes each of them somebody is made here: locks, caps, beards, glasses, beads and tie-dye.
const RED=0xb3262a,GOLD=0xe0a526,GREEN=0x2f7d3d,INK=0x17140f,LOCKS=0x2a1b13,GREY=0x8d8579

interface Style{
  /** Place in the list of faces. */
  readonly face:number
  readonly wear:Partial<Look>
  readonly locks?:'all'|'under'
  readonly cap?:'tam'|'chullo'
  readonly band?:readonly number[]
  readonly flower?:boolean
  readonly beard?:{readonly tint:number,readonly long:number}
  readonly glasses?:number
  readonly beads?:readonly number[]
  /** Colours of a tie-dyed shirt, from the middle outwards. */
  readonly dye?:readonly string[]
}
export const styles:readonly Style[]=[
  {face:4,wear:{outfit:'male_casualsuit04',shoes:'shoes02',hair:'short02',hairColour:LOCKS,top:0xd6a02c,bottom:0x7d6a48},locks:'under',cap:'tam',beard:{tint:LOCKS,long:.02},beads:[RED,GOLD,GREEN]},
  {face:19,wear:{outfit:'female_casualsuit01',shoes:'shoes03',hair:'long01',top:0x9a5ac0,bottom:0x6b4a78,hairColour:0x5b3a22},band:[0x7a4a2a,0xe8c98a],flower:true,glasses:0x7a3f86,beads:[0xf2e6c8,0x3aa39a,0xd9673b],dye:['#ffe27a','#ff8a4c','#e84a7f','#8a4fc8','#3b78c9']},
  {face:36,wear:{outfit:'male_casualsuit06',shoes:'shoes02',hair:'short02',top:0x2f8a8a,bottom:0x3d4a63,hairColour:LOCKS},locks:'all',band:[RED,GOLD,GREEN],beard:{tint:0x3a261a,long:.01},glasses:0x1d1d22,beads:[0x5a3a20,0xc9a26a],dye:['#fff1b8','#7fd06a','#2fa39a','#2c6fb5','#27408f']},
  {face:28,wear:{outfit:'male_casualsuit02',shoes:'shoes04',hair:'long01',style:'diamonds',top:0x8a4b2e,bottom:0x4b4a3a,hairColour:GREY},cap:'chullo',beard:{tint:0x9a9287,long:.06},glasses:0x8a4a1c,beads:[0x7a2f22,0xe3d6b4]},
]
/** The look of a client, on the body that the crowd gives that face. */
export function clientLook(cast:readonly Look[],i:number):Look{
  const s=styles[i]!,body=cast.find(l=>l.face===s.face)??cast[i]!
  return {...body,style:'plain',hat:null,...s.wear}
}

/** A colour for each vertex, and no map. */
function paint(g:BufferGeometry,tint:number|((x:number,y:number,z:number)=>number)){
  const flat=g.index?g.toNonIndexed():g,p=flat.getAttribute('position'),c=new Color(),rgb=new Float32Array(p.count*3)
  if(flat!==g)g.dispose()
  for(let i=0;i<p.count;i++){c.set(typeof tint==='number'?tint:tint(p.getX(i),p.getY(i),p.getZ(i)));c.toArray(rgb,i*3)}
  for(const k of Object.keys(flat.attributes))if(k!=='position'&&k!=='normal')flat.deleteAttribute(k)
  flat.setAttribute('color',new Float32BufferAttribute(rgb,3))
  return flat
}
/** Always the same numbers for the same client. */
function chance(seed:number){let a=seed*7919+17;return ()=>(a=(a*1103515245+12345)%2147483648)/2147483648}
const TAU=Math.PI*2

/** The outline of the head, with its hair, as it is on this person. Everything is seen from the neck. */
function skull(source:BufferGeometry,neck:Vector3){
  const at=source.getAttribute('position'),bins=40
  function girth(low:number,high:number){
    const r=new Array<number>(bins).fill(0)
    for(let i=0;i<at.count;i++){
      const y=at.getY(i)-neck.y
      if(y<low||y>high)continue
      const x=at.getX(i)-neck.x,z=at.getZ(i)-neck.z+.015,a=(Math.atan2(x,-z)/TAU+1)%1*bins
      for(const k of [Math.floor(a),Math.floor(a)+1])r[k%bins]=Math.max(r[k%bins]!,Math.hypot(x,z))
    }
    // Close gaps and take away single hairs.
    const full=r.map((v,k)=>v||Math.max(r[(k+1)%bins]!,r[(k+bins-1)%bins]!,.07))
    return full.map((v,k)=>(v*2+full[(k+1)%bins]!+full[(k+bins-1)%bins]!)/4)
  }
  let crown=0
  for(let i=0;i<at.count;i++)crown=Math.max(crown,at.getY(i)-neck.y)
  return {girth,crown,bins}
}
/** A point round the head: 0 is ahead, a quarter is to the right of the person. */
const round=(turn:number,r:number,y:number):[number,number,number]=>[Math.sin(turn*TAU)*r,y,-Math.cos(turn*TAU)*r-.015]

/** What stands on the head and does not bend. */
function headwear(source:BufferGeometry,neck:Vector3,eyes:Vector3,s:Style,random:()=>number){
  const parts:BufferGeometry[]=[],{girth,crown,bins}=skull(source,neck),ey=eyes.y
  /** A skin through rings, each a list of radii with a height and a lean backwards. */
  function rings(list:readonly {r:readonly number[],y:number|((turn:number)=>number),back?:number,tint:number}[],close=true){
    const p:number[]=[],rgb:number[]=[],index:number[]=[],c=new Color(),count=list.length
    for(const [j,{r,y,back=0,tint}] of list.entries())for(let k=0;k<=bins;k++){
      const turn=k/bins,q=round(turn,r[k%bins]!,typeof y==='number'?y:y(turn))
      p.push(q[0],q[1],q[2]+back);c.set(tint).toArray(rgb,rgb.length)
      if(j&&k){const v=j*(bins+1)+k,u=v-bins-1;index.push(u-1,v-1,u,u,v-1,v)}
    }
    if(close){
      const last=(count-1)*(bins+1),top=p.length/3
      let x=0,y=0,z=0;for(let k=0;k<bins;k++){x+=p[(last+k)*3]!/bins;y+=p[(last+k)*3+1]!/bins;z+=p[(last+k)*3+2]!/bins}
      p.push(x,y+.004,z);c.set(list.at(-1)!.tint).toArray(rgb,rgb.length)
      for(let k=1;k<=bins;k++)index.push(last+k-1,top,last+k)
    }
    const g=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(p,3)).setAttribute('color',new Float32BufferAttribute(rgb,3)).setIndex(index)
    g.computeVertexNormals()
    const flat=g.toNonIndexed();g.dispose();parts.push(flat)
  }
  const cord=(tint:number|((x:number,y:number,z:number)=>number),r:number,sides:number,...points:readonly (readonly [number,number,number])[])=>
    parts.push(paint(new TubeGeometry(new CatmullRomCurve3(points.map(q=>new Vector3(...q))),points.length*3,r,sides),tint))
  const brow=ey+.05,out=(r:readonly number[],k:number,add=0)=>r.map(v=>v*k+add)
  if(s.locks){
    // Front ones start behind the brow and fall to the sides. None hangs over the face.
    const free=s.locks==='all',count=free?46:30,side=girth(ey+.01,ey+.05)
    for(let i=0;i<count;i++){
      const share=(i+.5)/count,turn=.2+.6*share+(random()-.5)*.012,r=side[Math.floor(turn*bins)%bins]!+.006
      const behind=Math.min(1,Math.max(0,(.5-Math.abs(turn-.5)-.2)/.12)),thick=.0075+random()*.003
      const end=-.035-behind*(.1+random()*.07),wide=.118+behind*.03+random()*.012,sway=(random()-.5)*.02
      const top:[number,number,number][]=free?[round(turn+(random()-.5)*.12,.02+random()*.02,crown+.004),round(turn,r*.72,crown-.012),round(turn,r+.004,ey+.055)]:[round(turn,r-.004,ey+.05)]
      const tint=random()<.3?0x3d291c:LOCKS
      cord(tint,thick,6,...top,round(turn,r+.012,ey-.02),round(turn+sway,Math.max(wide-.01,r+.012),ey-.09),round(turn+sway,wide,(ey-.09+end)/2),round(turn+sway*1.4,wide+.006,end))
    }
    if(free)for(let i=0;i<16;i++){
      // From the parting over the brow to one side.
      const way=i%2?1:-1,t=Math.floor(i/2)/7,from=way*(.015+t*.13)
      cord(LOCKS,.0085,6,round(from*.4,.03,crown+.005),round(from+way*.03,side[0]!*.8,crown-.008),round(way*(.14+t*.05),side[6]!+.007,ey+.06),round(way*(.2+t*.03),side[8]!+.014,ey-.01),round(way*(.215+t*.04),.122,ey-.09),round(way*(.22+t*.05),.128,-.02-t*.02))
    }
  }
  if(s.band){
    const r=girth(brow-.008,brow+.024),wide=s.locks==='all'?.014:.004,w=s.band.length>2?.0085:.0105
    for(const [k,tint] of s.band.entries()){const y=brow-.006+k*w;rings([{r:out(r,1,wide),y,tint},{r:out(r,1,wide+.0025),y:y+w/2,tint},{r:out(r,1,wide),y:y+w,tint}],false)}
  }
  if(s.flower){
    const r=girth(brow-.008,brow+.024),[x,y,z]=round(.17,r[7]!+.012,brow+.008)
    for(let i=0;i<7;i++){const a=i/7*TAU;parts.push(paint(new SphereGeometry(.0105,8,6).scale(1,.45,1).rotateX(Math.PI/2).translate(Math.cos(a)*.0135,Math.sin(a)*.0135,0).rotateY(-.17*TAU+Math.PI).translate(x,y,z),0xf7f1e6))}
    parts.push(paint(new SphereGeometry(.008,8,6).translate(x*1.03,y,z*1.05),GOLD))
  }
  if(s.cap==='tam'){
    // Knitted, wide and heavy: it hangs back over the locks.
    const r=girth(brow,brow+.02),y=(rise:number)=>(turn:number)=>brow+rise-.022*(1-Math.cos(turn*TAU))/2
    const row=(k:number,add:number,rise:number,back:number,tint:number)=>({r:out(r,k,add),y:y(rise),back,tint})
    rings([row(1,.007,-.004,0,INK),row(1,.012,.008,0,INK),row(1,.012,.014,0,RED),row(1,.026,.03,.006,RED),row(1,.036,.045,.014,GOLD),row(1,.041,.062,.022,GOLD),row(1,.037,.08,.03,GREEN),row(.92,.024,.1,.036,GREEN),row(.74,.012,.116,.04,INK),row(.5,.006,.126,.04,RED),row(.24,0,.131,.038,GOLD)])
  }
  if(s.cap==='chullo'){
    const r=girth(brow,brow+.02),wool=[0x7a2f22,0xe3d6b4,0x2f6f68,0xe3d6b4,0xc8842c,0x7a2f22,0xe3d6b4,0x2f6f68]
    const rise=crown+.045-brow,rows=16
    rings(Array.from({length:rows},(_,j)=>{const t=j/(rows-1);return {r:out(r,Math.sqrt(1-t**2.2*.985),.007*(1-t)+.002),y:brow+rise*t,back:.012*t,tint:wool[Math.floor(j/2)%wool.length]!}}))
    parts.push(paint(new SphereGeometry(.021,10,8).translate(0,crown+.055,-.003),0xc8842c))
    // The flaps over the ears, with a braid each.
    for(const way of [-1,1]){
      const p:number[]=[],index:number[]=[],shade:number[]=[],c=new Color(),down=6,over=6
      for(let j=0;j<=down;j++)for(let k=0;k<=over;k++){
        const t=j/down,turn=way*(.25+(k/over-.5)*.13*(1-t*.8)),bin=Math.round(((turn+1)%1)*bins)%bins
        p.push(...round(turn,r[bin]!+.01-.002*t,brow+.004-t*.115));c.set(j%2?0xe3d6b4:j%4?0x2f6f68:0x7a2f22).toArray(shade,shade.length)
        if(j&&k){const v=j*(over+1)+k,u=v-over-1;index.push(u-1,v-1,u,u,v-1,v)}
      }
      const g=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(p,3)).setAttribute('color',new Float32BufferAttribute(shade,3)).setIndex(index)
      g.computeVertexNormals();parts.push(g.toNonIndexed());g.dispose()
      const b=r[Math.round(((way*.25+1)%1)*bins)%bins]!+.008
      cord((_x,y)=>Math.floor((y+1)*90)%2?0x7a2f22:0xe3d6b4,.0055,6,round(way*.25,b,brow-.108),round(way*.245,b+.006,brow-.15),round(way*.24,.115,brow-.19),round(way*.235,.12,brow-.215))
    }
  }
  if(s.glasses){
    // Before the brow and the bridge of the nose, whatever the face.
    const at=source.getAttribute('position');let front=0
    for(let i=0;i<at.count;i++){const x=Math.abs(at.getX(i)-neck.x),y=at.getY(i)-neck.y;if(x<.05&&x>.012&&Math.abs(y-ey)<.02)front=Math.min(front,at.getZ(i)-neck.z)}
    const z=front-.006,r=.0215,x0=.0325,ear=girth(ey-.005,ey+.015)[Math.round(bins/4)]!+.002
    for(const way of [-1,1]){
      parts.push(paint(new TorusGeometry(r,.0019,6,22).translate(way*x0,ey-.003,z),0xc9a96a))
      parts.push(paint(new SphereGeometry(r,14,4,0,TAU,0,Math.PI/2).scale(1,.1,1).rotateX(-Math.PI/2).translate(way*x0,ey-.003,z+.001),s.glasses))
      cord(0xc9a96a,.0016,5,[way*(x0+r),ey,z],[way*(ear-.004),ey+.004,z+.03],[way*ear,ey+.004,.0])
    }
    cord(0xc9a96a,.0016,5,[-(x0-r),ey+.002,z],[0,ey+.006,z-.004],[x0-r,ey+.002,z])
  }
  if(s.beard&&s.beard.long>.03){
    // The long part, below the chin. What lies on the cheeks is cut out of the face.
    const chin=ey-.108,at=source.getAttribute('position');let front=0
    for(let i=0;i<at.count;i++)if(Math.abs(at.getX(i)-neck.x)<.02&&Math.abs(at.getY(i)-neck.y-chin)<.012)front=Math.min(front,at.getZ(i)-neck.z)
    for(let i=0;i<22;i++){const x=(random()-.5)*.05,deep=random()*.03,long=s.beard.long*(.7+random()*.5)*(1-Math.abs(x)*9)
      cord(s.beard.tint,.0065,5,[x*1.1,chin+.012,front+.008+deep],[x,chin-.012,front-.004+deep],[x*.7,chin-.012-long*.6,front-.002+deep*.8],[x*.35,chin-.016-long,front+.006+deep*.6])}
  }
  for(const g of parts)if(!g.getAttribute('normal'))g.computeVertexNormals()
  const g=parts.length?mergeGeometries(parts):undefined
  for(const q of parts)q.dispose()
  return g
}

/** Beard, beads and the dyed shirt, which move with the body. */
function layers(mesh:SkinnedMesh,top:number,rest:(bone:string)=>Vector3,neck:Vector3,eyes:Vector3,s:Style){
  const names=mesh.skeleton.bones.map(b=>b.name),arms=new Set(names.flatMap((n,i)=>/^(arm|elbow)/.test(n)?[i]:[])),source=mesh.geometry
  const plain:Corner[]=[],tints:number[]=[],waist=rest('chest')
  const hair:Corner[]=[],shade:number[]=[]
  if(s.beard){
    const ey=neck.y+eyes.y,tint=new Color(s.beard.tint)
    // Along the jaw, up to the ears, and over the lip. The mouth stays free.
    const cheek=(c:Corner)=>{const x=Math.abs(c.p.x),y=c.p.y-ey;return Math.max(-.071-y+Math.max(0,x-.02)*.62,x<.032?Math.min(-.046-y-x*.3,y+.062):-1)}
    const mouth=(c:Corner)=>(Math.hypot(c.p.x/.023,(c.p.y-ey+.0665)/.006)-1)*.008
    const list=pieces(source,arms,ey-.132,ey-.02,[c=>.03-c.p.z+neck.z,cheek,mouth],0)
    for(const t of list)for(const c of t){
      hair.push({...c,p:c.p.clone().addScaledVector(c.n,.0025)})
      // Thin at its edge, like stubble.
      shade.push(tint.r,tint.g,tint.b,.93*Math.min(1,Math.max(0,Math.min(cheek(c)/.013,mouth(c)/.004,(c.p.y-ey+.132)/.012))))
    }
  }
  // The shirt has the dye of the look, only lighter or darker.
  const paintOf=source.getAttribute('color'),dye=new Color(top),most=Math.max(dye.r,dye.g,dye.b)
  const shirt=(c:Corner)=>{
    const [x,y,z]=[paintOf.getX(c.from),paintOf.getY(c.from),paintOf.getZ(c.from)],k=Math.max(x,y,z)
    return Math.abs(x/k-dye.r/most)+Math.abs(y/k-dye.g/most)+Math.abs(z/k-dye.b/most)<.02?1:-1
  }
  const cloth=s.dye||s.beads?pieces(source,arms,waist.y-.2,neck.y+.08,[shirt]):[]
  if(s.beads){
    const string=(drop:number,wide:number,count:number,size:number)=>{for(let i=0;i<count;i++){
      const t=i/(count-1)*2-1,x=t*wide*Math.sqrt(1-t*t*.35)*1.15,y=neck.y-.03-drop*Math.sqrt(1-t*t)
      const on=surface(cloth,x,y,-1)
      if(!on)continue
      const ball=new SphereGeometry(size,7,5).toNonIndexed(),at=ball.getAttribute('position'),face=ball.getAttribute('normal'),c=new Color(s.beads![i%s.beads!.length]!)
      for(let v=0;v<at.count;v++){plain.push({...on,p:new Vector3().fromBufferAttribute(at,v).add(on.p).add(new Vector3(0,0,-size-.005)),n:new Vector3().fromBufferAttribute(face,v)});tints.push(c.r,c.g,c.b)}
      ball.dispose()
    }}
    string(.15,.062,31,.0062);string(.225,.075,39,.0052)
  }
  const make=(list:readonly Corner[],out=0)=>{
    const g=new BufferGeometry()
    g.setAttribute('position',new Float32BufferAttribute(list.flatMap(c=>[c.p.x+c.n.x*out,c.p.y+c.n.y*out,c.p.z+c.n.z*out]),3)).setAttribute('normal',new Float32BufferAttribute(list.flatMap(c=>[c.n.x,c.n.y,c.n.z]),3))
    g.setAttribute('skinIndex',new Uint16BufferAttribute(list.flatMap(c=>c.skin),4)).setAttribute('skinWeight',new Float32BufferAttribute(list.flatMap(c=>c.weight),4))
    return g
  }
  const on=plain.length?make(plain).setAttribute('color',new Float32BufferAttribute(tints,3)):undefined
  let dyed:BufferGeometry|undefined
  if(s.dye){
    const list=cloth.flat(),middle=neck.y-.24
    dyed=make(list,.0025).setAttribute('uv',new Float32BufferAttribute(list.flatMap(c=>[.5+c.p.x/.9,.5+(c.p.y-middle)/.9]),2))
  }
  const beard=hair.length?make(hair).setAttribute('color',new Float32BufferAttribute(shade,4)):undefined
  return {on,dyed,beard}
}

/** A spiral of dye, as it comes out of a twisted shirt. */
function spiral(colours:readonly string[]){
  const size=256,canvas=document.createElement('canvas'),c=canvas.getContext('2d')!,image=c.createImageData(size,size),rgb=colours.map(v=>new Color(v)),mixed=new Color()
  canvas.width=canvas.height=size
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=(x+.5)/size-.5,v=(y+.5)/size-.5,r=Math.hypot(u,v),a=Math.atan2(v,u)
    const wave=.05*Math.sin(a*9+r*40)+.035*Math.sin(a*17-r*70),t=((a/TAU*2+r*7+wave)%1+1)%1*rgb.length,k=Math.floor(t)%rgb.length
    mixed.copy(rgb[k]!).lerp(rgb[(k+1)%rgb.length]!,Math.min(1,Math.max(0,(t%1-.55)/.45)))
    // White creases where the cloth was tied.
    const pale=Math.max(0,Math.sin(a*11+r*55+3*Math.sin(r*30)))**8*.45
    const at=(y*size+x)*4;mixed.lerp(new Color(1,1,1),pale).convertLinearToSRGB()
    image.data.set([mixed.r*255,mixed.g*255,mixed.b*255,255],at)
  }
  c.putImageData(image,0,0)
  const t=new CanvasTexture(canvas);t.colorSpace=SRGBColorSpace;t.anisotropy=4
  return t
}

export type Dressed={dispose():void}
/** Dresses the resident of a client as the person they are. `gaze` is the point between the eyes. */
export function dressClient(mesh:SkinnedMesh,top:number,gaze:Object3D,i:number):Dressed{
  const s=styles[i]!,{bones,boneInverses}=mesh.skeleton,names=bones.map(b=>b.name),head=bones.find(b=>b.name==='head')!
  const rest=(n:string)=>new Vector3().setFromMatrixPosition((boneInverses[names.indexOf(n)] as Matrix4).clone().invert())
  const neck=rest('head'),wool=new MeshStandardMaterial({vertexColors:true,roughness:.85,side:DoubleSide}),gone:{dispose():void}[]=[wool]
  const hat=headwear(mesh.geometry,neck,gaze.position,s,chance(i+3))
  if(hat){const m=new Mesh(hat,wool);m.name='Client headwear';m.receiveShadow=true;head.add(m);gone.push(hat)}
  const {on,dyed,beard}=layers(mesh,top,rest,neck,gaze.position,s)
  const wear=(g:BufferGeometry,material:MeshStandardMaterial,name:string)=>{
    const m=new SkinnedMesh(g,material)
    m.name=name;m.frustumCulled=false;m.receiveShadow=true
    m.bind(mesh.skeleton,mesh.bindMatrix)
    mesh.parent!.add(m);gone.push(g)
  }
  if(on)wear(on,wool,'Client beads')
  if(beard){
    const soft=new MeshStandardMaterial({vertexColors:true,transparent:true,depthWrite:false,roughness:.95})
    gone.push(soft);wear(beard,soft,'Client beard')
  }
  if(dyed){
    const map=spiral(s.dye!),shirt=new MeshStandardMaterial({map,roughness:.9,side:DoubleSide})
    gone.push(map,shirt);wear(dyed,shirt,'Client shirt')
  }
  return {dispose(){for(const g of gone)g.dispose()}}
}
