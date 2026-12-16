import {
  BufferGeometry, CanvasTexture, CylinderGeometry, Float32BufferAttribute, LatheGeometry,
  RepeatWrapping, SphereGeometry, SRGBColorSpace, TorusGeometry, Vector2, BoxGeometry,
} from 'three/webgpu'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Resident body parts and shared textures (ART_13). Unit body for a 1.75 m
// adult, pivots matching the skeleton in src/pedestrians.ts: the head pivot is
// the base of the neck, limbs hang down −Y from their joint and the body faces
// −Z. Every part carries uv and a white or near-white base so per-instance
// colour tints it. Textures are drawn on canvases, so Node tests get none.

const TAU=Math.PI*2
type Profile=[r:number,y:number][]

/** Lathe from [radius, y] pairs, with uv kept for the fabric texture. */
export function lathe(profile:Profile,segments=16){
  // Three winds a lathe from bottom to top. Descending limb profiles
  // otherwise show the inside of the sleeve and split at the shoulder.
  if(profile[0]![1]>profile.at(-1)![1])profile=[...profile].reverse()
  return new LatheGeometry(profile.map(([r,y])=>new Vector2(Math.max(r,1e-4),y)),segments)
}
/** Merge parts, keeping uv (adding zero uv where a part has none) and recomputing normals. */
export function merge(...parts:BufferGeometry[]){
  const list=parts.map(g=>{
    const n=g.index?g.toNonIndexed():g.clone()
    if(!n.getAttribute('uv'))n.setAttribute('uv',new Float32BufferAttribute(new Float32Array(n.getAttribute('position').count*2),2))
    for(const name of Object.keys(n.attributes))if(!['position','normal','uv','color'].includes(name))n.deleteAttribute(name)
    if(!n.getAttribute('normal'))n.computeVertexNormals()
    return n
  })
  const colored=list.some(g=>g.getAttribute('color'))
  if(colored)for(const g of list)if(!g.getAttribute('color')){
    const c=new Float32Array(g.getAttribute('position').count*3).fill(1)
    g.setAttribute('color',new Float32BufferAttribute(c,3))
  }
  return mergeGeometries(list)!
}
/** Give a geometry a white colour channel if it has none, so one vertex-coloured material fits every part. */
export function withColor(g:BufferGeometry){
  if(!g.getAttribute('color'))paint(g,[1,1,1])
  return g
}
function paint(g:BufferGeometry,rgb:[number,number,number]){
  const n=g.getAttribute('position').count,c=new Float32Array(n*3)
  for(let i=0;i<n;i++)c.set(rgb,3*i)
  g.setAttribute('color',new Float32BufferAttribute(c,3))
  return g
}
/** Map every vertex to one uv point, for parts that should show a flat region of an atlas. */
function flatUv(g:BufferGeometry,u:number,v:number){
  const n=g.getAttribute('position').count,uv=new Float32Array(n*2)
  for(let i=0;i<n;i++){uv[2*i]=u;uv[2*i+1]=v}
  g.setAttribute('uv',new Float32BufferAttribute(uv,2))
  return g
}
/** Drop triangles whose centroid fails the test. Works on non-indexed geometry. */
function keep(g:BufferGeometry,test:(x:number,y:number,z:number)=>boolean){
  const src=g.index?g.toNonIndexed():g
  const p=src.getAttribute('position'),uv=src.getAttribute('uv')
  const pos:number[]=[],uvs:number[]=[]
  for(let t=0;t<p.count;t+=3){
    const x=(p.getX(t)+p.getX(t+1)+p.getX(t+2))/3,y=(p.getY(t)+p.getY(t+1)+p.getY(t+2))/3,z=(p.getZ(t)+p.getZ(t+1)+p.getZ(t+2))/3
    if(!test(x,y,z))continue
    for(let k=0;k<3;k++){pos.push(p.getX(t+k),p.getY(t+k),p.getZ(t+k));if(uv)uvs.push(uv.getX(t+k),uv.getY(t+k))}
  }
  const out=new BufferGeometry()
  out.setAttribute('position',new Float32BufferAttribute(pos,3))
  if(uv)out.setAttribute('uv',new Float32BufferAttribute(uvs,2))
  out.computeVertexNormals()
  return out
}

// ---------- Head ----------

// Head centre above the neck pivot and the half sizes of the skull.
export const HEAD={y:.165,w:.088,h:.112,d:.1}
// The eye surface, brows, upper lip and nose use one depth profile in metres.
// Keeping these on the same surface prevents the eyes and nose floating in profile.
function faceDepth(x:number,y:number){
  const bell=(a:number,b:number)=>Math.exp(-a*a-b*b)
  const u=Math.abs(x)
  const skull=.1*Math.sqrt(Math.max(0,1-(x/.088)**2-(y/.112)**2))
  return skull+.011*bell(u/.051,(y+.067)/.032)
    +.006*bell((u-.039)/.022,(y+.002)/.017)
    +.005*bell((u-.031)/.026,(y-.033)/.011)
    -.007*bell((u-.032)/.018,(y-.016)/.011)
    +.012*bell(x/.009,(y-.006)/.029)
    +.018*bell(x/.012,(y+.014)/.011)
    +.008*bell((u-.011)/.007,(y+.019)/.007)
    +.004*bell(x/.022,(y+.044)/.009)
}
export function headGeometry(){
  const skull=new SphereGeometry(1,48,36)
  const p=skull.getAttribute('position'),uv=skull.getAttribute('uv')
  for(let i=0;i<p.count;i++){
    const sx=p.getX(i),sy=p.getY(i),sz=p.getZ(i)
    const low=Math.max(0,-sy)
    const x=sx*HEAD.w*(1-.23*low**1.5-.045*Math.abs(sz)),y=sy*HEAD.h
    const blend=Math.min(1,Math.max(0,(-sz-.17)/.4))
    const z=sz*HEAD.d*(sz>0?1.08:1)*(1-blend)-faceDepth(x,y)*blend
    p.setXYZ(i,x,y+HEAD.y,z)
    if(sz<-.1)uv.setXY(i,.25+x*2.5,.5+(y+.01)/.24)
    else uv.setXY(i,.75,.5)
  }
  skull.computeVertexNormals()
  const ears=[-1,1].map(s=>new SphereGeometry(1,10,8).scale(.01,.025,.015).translate(s*.082,HEAD.y-.004,.004))
  const neck=lathe([[.065,-.01],[.052,.029],[.046,.077],[.054,.109]],16).scale(1,1,.93).translate(0,0,.012)
  for(const g of [...ears,neck])flatUv(g,.75,.5)
  return merge(skull,...ears,neck)
}

// Almond apertures, occluded iris edges, lash line and a small catchlight.
export function eyesGeometry(){
  const xyz:number[]=[],rgb:number[]=[],idx:number[]=[]
  for(const s of [-1,1]){
    const start=xyz.length/3
    for(let i=0;i<=22;i++)for(let j=0;j<=10;j++){
      const u=i/11-1,v=j/10,arch=1-u*u
      const x=s*.032+u*.014,y=.015+s*u*.001+arch*(v*.009-.0038)
      const z=-faceDepth(x,y)-.0017-.0023*arch*Math.sin(v*Math.PI)
      xyz.push(x,y+HEAD.y,z)
      const r=Math.hypot(u*.014,y-.016)
      const shade=.48+.42*Math.sin(Math.PI*v)
      const c=j===10?[.026,.014,.011]:j===0?[.25,.123,.084]:
        Math.hypot(u*.014+.0013,y-.0178)<.0008?[.92,.91,.82]:
        r<.0028?[.009,.005,.004]:r<.0053?[.118,.054,.022]:r<.006?[.03,.013,.008]:[.66,.59,.52]
      rgb.push(...c.map(k=>k*shade))
      const a=start+i*11+j
      if(i<22 && j<10)idx.push(a,a+1,a+11,a+1,a+12,a+11)
    }
  }
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(xyz,3))
  g.setAttribute('color',new Float32BufferAttribute(rgb,3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return flatUv(g,0,0)
}
// ---------- Hair and headwear ----------

function hairUv(g:BufferGeometry){
  const p=g.getAttribute('position'),uv=new Float32Array(p.count*2)
  for(let i=0;i<p.count;i++){
    uv[2*i]=(Math.atan2(p.getX(i),p.getZ(i))/TAU+.5)*3
    uv[2*i+1]=(p.getY(i)-HEAD.y+.25)*4
  }
  g.setAttribute('uv',new Float32BufferAttribute(uv,2))
  return g
}
/** A scalp cap a little larger than the skull, cut to a hairline at the forehead, temples and nape. */
function cap(volume:number,nape:number){
  const g=new SphereGeometry(1,36,16)
  const p=g.getAttribute('position')
  for(let i=0;i<p.count;i++){
    const a=(i%37)/36*TAU,t=Math.floor(i/37)/16
    const front=-Math.sin(a),temple=Math.min(1,Math.max(0,(front-.32)/.49))
    const line=nape+(.012-nape)*Math.max(0,1+Math.min(front,0))
      +temple*(.05+.006*Math.sin(5*a))
    const angle=t*Math.acos(line/.122),r=Math.sin(angle)*(1+.012*Math.sin(a*7+t*2))
    const lift=1+volume*Math.cos(angle)**2*.66
    p.setXYZ(i,-Math.cos(a)*r*(HEAD.w+.008)*(1+volume*.4),
      HEAD.y+.004+Math.cos(angle)*.119*lift,Math.sin(a)*r*(HEAD.d+.009)*(front<0?1.15:1))
  }
  g.computeVertexNormals()
  return g
}
export function shortHairGeometry(){return hairUv(cap(.12,-.075))}
export function longHairGeometry(){
  // Cap plus a curved fall of hair to the shoulders and side locks framing the face.
  const fall=lathe([[.0,-.25],[.075,-.24],[.095,-.16],[.1,-.05],[.098,.02],[0,.02]],18)
  const back=keep(fall,(x,y,z)=>z>-.01).scale(1.02,1,1.05).translate(0,HEAD.y-.02,.012)
  // Soft locks framing the face, tapering toward the collarbone.
  const locks=[-1,1].map(s=>{
    const lock=lathe([[0,.062],[.02,.042],[.019,-.034],[.016,-.076],[.008,-.113],[0,-.14]],10)
    const pos=lock.getAttribute('position')
    for(let i=0;i<pos.count;i++){
      const y=pos.getY(i)
      pos.setXYZ(i,pos.getX(i)*.82+s*.012*Math.sin(y*32+.6),y,
        pos.getZ(i)*1.45+.024*Math.sin(y*18+.9))
    }
    lock.computeVertexNormals()
    return lock.translate(s*HEAD.w,HEAD.y-.038,-.014)
  })
  return hairUv(merge(cap(.16,-.06),back,...locks))
}
export function bunHairGeometry(){
  const bun=new SphereGeometry(.042,14,10).scale(1,.9,1).translate(0,HEAD.y+.06,HEAD.d+.02)
  return hairUv(merge(cap(.1,-.07),bun))
}
export function hatGeometry(){
  // A soft-crowned sun hat with a band and a slightly drooping brim.
  const brim=lathe([[.105,0],[.17,-.004],[.2,-.014],[.2,-.02],[.17,-.012],[.105,-.006]],32).translate(0,HEAD.y+.06,.004)
  const crown=lathe([[.112,0],[.115,.04],[.105,.075],[.07,.098],[0,.104]],28).translate(0,HEAD.y+.058,.004)
  const band=new CylinderGeometry(.1155,.1155,.018,28,1,true).translate(0,HEAD.y+.07,.004)
  paint(band,[.35,.3,.26]);paint(brim,[1,1,1]);paint(crown,[1,1,1])
  return merge(brim,crown,band)
}
export function moustacheGeometry(){
  return merge(...[-1,1].map(s=>new SphereGeometry(1,12,6).scale(.015,.004,.005)
    .rotateZ(-s*.21).rotateY(-s*.15).translate(s*.012,HEAD.y-.034,-faceDepth(.012,-.034))))
}
export function glassesGeometry(){
  const parts:BufferGeometry[]=[]
  for(const s of [-1,1]){
    parts.push(new TorusGeometry(.018,.00135,5,22).scale(1.29,.75,1).translate(s*.033,HEAD.y+.018,-HEAD.d-.006))
    parts.push(new CylinderGeometry(.0014,.0014,.1,5).rotateX(Math.PI/2).translate(s*.056,HEAD.y+.02,-HEAD.d/2-.006))
  }
  parts.push(new CylinderGeometry(.0015,.0015,.018,5).rotateZ(Math.PI/2).translate(0,HEAD.y+.022,-HEAD.d-.007))
  return merge(...parts)
}

// ---------- Body ----------

/** Waist to shoulders with chest, shoulder slope and a collar at the neck. */
export function torsoGeometry(){
  const body=lathe([[.128,-.04],[.132,.04],[.138,.13],[.15,.22],[.166,.3],[.178,.37],[.192,.42],[.179,.454],[.13,.485],[.084,.509],[.062,.524],[0,.524]],24).scale(1,1,.62)
  const collar=new TorusGeometry(.064,.01,6,20).rotateX(Math.PI/2).scale(1,1,.9).translate(0,.512,-.006)
  return merge(body,collar)
}
/** Hips and seat, joining the waist to both thighs. */
export function pelvisGeometry(){
  return merge(lathe([[.0,-.1],[.1,-.098],[.15,-.06],[.162,-.01],[.152,.04],[.135,.08],[.13,.1],[0,.1]],22).scale(1,1,.72))
}
export function beltGeometry(){
  return merge(new TorusGeometry(.132,.012,5,26).rotateX(Math.PI/2).scale(1,1,.73).translate(0,.085,0),
    paint(new BoxGeometry(.03,.024,.01).translate(0,.085,-.098),[.75,.68,.5]))
}
/** Upper arm from the shoulder joint to the elbow, with a slight biceps. */
export function upperArmGeometry(){
  // A rounded shoulder dome blends into the torso; the elbow end stays full
  // width through the joint so the forearm overlap hides the seam.
  return lathe([[0,.067],[.032,.056],[.05,.033],[.059,.004],[.052,-.07],[.047,-.15],[.042,-.24],[.04,-.3],[.038,-.33],[.02,-.345],[0,-.348]],16).scale(1,1,.94)
}
/** Forearm from the elbow, tapering to the wrist. */
export function forearmGeometry(){
  return lathe([[0,.031],[.027,.023],[.035,.012],[.04,0],[.041,-.06],[.035,-.16],[.027,-.25],[.025,-.27],[0,-.275]],16)
}
/** Hand from the wrist: palm, closed fingers and thumb. */
export function handGeometry(){
  const palm=new SphereGeometry(1,12,10).scale(.026,.05,.014).translate(0,-.3,0)
  const fingers=new SphereGeometry(1,10,8).scale(.023,.035,.012).translate(0,-.345,-.004)
  const thumb=new SphereGeometry(1,8,6).scale(.009,.022,.009).rotateZ(.4).translate(0,-.305,-.018)
  for(const g of [palm,fingers,thumb])flatUv(g,.75,.5)
  return merge(palm,fingers,thumb)
}
/** Thigh from the hip joint to just past the knee, so the knee never opens a gap. */
export function thighGeometry(){
  return lathe([[0,.05],[.06,.045],[.083,.01],[.085,-.05],[.077,-.18],[.066,-.32],[.058,-.42],[.056,-.46],[.045,-.48],[0,-.488]],16)
}
/** Shin from the knee: knee cap, calf and ankle. */
export function shinGeometry(){
  return lathe([[0,.035],[.045,.03],[.056,0],[.06,-.06],[.062,-.13],[.052,-.24],[.04,-.34],[.033,-.4],[.035,-.43],[0,-.445]],16)
}
/** Shoe from the ankle: a sole and a rounded upper with the toe forward (−Z). */
export function shoeGeometry(){
  const upper=new SphereGeometry(1,16,10,0,TAU,0,Math.PI*.55).scale(.048,.062,.125).translate(0,-.099,-.045)
  const heel=new SphereGeometry(1,12,8).scale(.042,.045,.05).translate(0,-.075,.02)
  const sole=new BoxGeometry(.094,.018,.25).translate(0,-.098,-.04)
  paint(sole,[.55,.52,.5])
  paint(upper,[1,1,1]);paint(heel,[1,1,1])
  return merge(upper,heel,sole)
}
/** An A-line skirt from the waist to just above the knee, with a hem. */
export function skirtGeometry(){
  return merge(lathe([[.14,.09],[.165,.0],[.19,-.18],[.216,-.36],[.22,-.39],[.215,-.395]],28).scale(1,1,.8))
}
/** A crossbody bag on the right hip with its strap across the chest (chest space). */
export function bagGeometry(){
  const bag=new BoxGeometry(.2,.15,.06).translate(.17,.02,-.05)
  const flap=new BoxGeometry(.205,.06,.065).translate(.17,.07,-.052)
  const strap=new TorusGeometry(.24,.008,5,40,Math.PI*1.15).rotateZ(Math.PI*.62).scale(.95,1.2,.45).translate(0,.25,-.005)
  paint(flap,[.82,.8,.78])
  return merge(paint(bag,[1,1,1]),flap,paint(strap,[1,1,1]))
}

// ---------- Textures ----------

function canvas(width:number,height:number){
  if(typeof document==='undefined')return undefined
  const c=document.createElement('canvas')
  c.width=width;c.height=height
  return c
}
/**
 * Skin atlas: the left half holds a face (brows, lids, lips, nose shading)
 * painted as darker tones over white so instance colour sets the skin tone;
 * the right half is plain skin for the neck, ears and hands.
 */
export function skinTexture(){
  const c=canvas(512,256)
  if(!c)return undefined
  const g=c.getContext('2d')!
  g.fillStyle='#fff';g.fillRect(0,0,512,256)
  // Face space: x from 0 to 256 maps to u 0..0.5; y down maps to v 1..0.
  const at=(x:number,y:number)=>[(.25+x/.2*.5)*512,(1-(.5+(y+.01)/.24))*256] as const
  // Soft shading under the brow, beside the nose and under the lower lip.
  const shade=(x:number,y:number,rx:number,ry:number,alpha:number)=>{
    const [cx,cy]=at(x,y),gr=g.createRadialGradient(cx,cy,0,cx,cy,rx)
    gr.addColorStop(0,`rgba(120,80,60,${alpha})`);gr.addColorStop(1,'rgba(120,80,60,0)')
    g.save();g.translate(cx,cy);g.scale(1,ry/rx);g.translate(-cx,-cy);g.fillStyle=gr;g.fillRect(cx-rx,cy-rx,2*rx,2*rx);g.restore()
  }
  for(const s of [-1,1]){
    shade(s*.033,.016,32,15,.5)
    shade(s*.042,-.01,30,18,.18)
    shade(s*.013,-.006,10,24,.28)
    shade(s*.009,-.021,6,4,.85)
    const [bx,by]=at(s*.032,.033)
    g.strokeStyle='rgba(47,29,22,.9)';g.lineCap='round'
    for(let j=0;j<4;j++){
      g.lineWidth=1.7-j*.18
      g.beginPath();g.moveTo(bx-s*18,by+j)
      g.quadraticCurveTo(bx+s*5,by-7+j*1.25,bx+s*22,by+2+j*.55);g.stroke()
    }
    const [ex,ey]=at(s*.032,.016)
    g.strokeStyle='rgba(72,34,23,.62)';g.lineWidth=1.1
    g.beginPath();g.moveTo(ex-17,ey);g.quadraticCurveTo(ex,ey-14,ex+17,ey);g.stroke()
  }
  const [mx,my]=at(0,-.044)
  g.save();g.translate(mx,my)
  g.fillStyle='rgba(165,69,72,.68)'
  g.beginPath();g.moveTo(-27,-1);g.bezierCurveTo(-8,-3,-10,-8,0,-5)
  g.bezierCurveTo(10,-8,8,-3,27,-1);g.bezierCurveTo(14,9,-14,9,-27,-1);g.fill()
  g.strokeStyle='rgba(70,22,18,.85)';g.lineWidth=1.8
  g.beginPath();g.moveTo(-27,-1);g.quadraticCurveTo(0,2,27,-1);g.stroke()
  g.restore()
  shade(0,-.055,18,5,.32)
  shade(0,-.086,53,15,.45)
  const texture=new CanvasTexture(c)
  texture.colorSpace=SRGBColorSpace
  return texture
}
/** Hair strands: fine vertical streaks in near-white so instance colour sets the shade. */
export function hairTexture(){
  const c=canvas(128,128)
  if(!c)return undefined
  const g=c.getContext('2d')!
  g.fillStyle='#e8e8e8';g.fillRect(0,0,128,128)
  let seed=7
  const r=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  for(let i=0;i<420;i++){
    const x=r()*128,w=.6+r()*1.2,shade=170+Math.floor(r()*85)
    g.strokeStyle=`rgb(${shade},${shade},${shade})`;g.lineWidth=w
    g.beginPath();g.moveTo(x,0);g.bezierCurveTo(x+r()*6-3,40,x+r()*6-3,90,x+r()*4-2,128);g.stroke()
  }
  const texture=new CanvasTexture(c)
  texture.wrapS=texture.wrapT=RepeatWrapping
  texture.colorSpace=SRGBColorSpace
  return texture
}
/** A faint woven fabric for clothing, near white for instance tinting. */
export function fabricTexture(){
  const c=canvas(64,64)
  if(!c)return undefined
  const g=c.getContext('2d')!
  const image=g.createImageData(64,64)
  let seed=3
  const r=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  for(let y=0;y<64;y++)for(let x=0;x<64;x++){
    const weave=((x>>1)+(y>>1))%2?6:-6,v=232+weave+Math.floor(r()*14)
    const i=4*(y*64+x)
    image.data[i]=image.data[i+1]=image.data[i+2]=v;image.data[i+3]=255
  }
  g.putImageData(image,0,0)
  const texture=new CanvasTexture(c)
  texture.wrapS=texture.wrapT=RepeatWrapping
  texture.repeat.set(6,6)
  texture.colorSpace=SRGBColorSpace
  return texture
}
