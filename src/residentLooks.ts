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
/** Front-projected face uv inside the left half of the skin atlas; plain skin elsewhere. */
function faceUv(x:number,y:number,z:number,nz:number){
  if(nz> -.25 || z>-.02)return [.75,.5]
  return [.25+x/.2*.5,.5+(y-HEAD.y+.01)/.24]
}
/**
 * Sculpted head: tapered jaw and chin, cheekbones, a brow ridge, eye sockets,
 * a fuller back of the skull, nose, ears and neck.
 */
export function headGeometry(){
  const skull=new SphereGeometry(1,36,28)
  const p=skull.getAttribute('position')
  for(let i=0;i<p.count;i++){
    let x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    // Jaw narrows below the cheekbones and the chin comes forward.
    const low=Math.max(0,-y)
    x*=1-.3*low**1.4
    if(z<0)z*=1+.06*low-.04*Math.max(0,y)
    // Fuller back of the skull, flatter sides.
    if(z>0)z*=1.08
    x*=1-.04*Math.abs(z)
    // Cheekbones and a gentle brow ridge on the face.
    if(z<-.5){
      x*=1+.05*Math.exp(-(((y+.05)/.15)**2))
      z*=1+.05*Math.exp(-(((y-.22)/.08)**2))*Math.exp(-((x/.5)**2))
      // Eye sockets.
      for(const s of [-1,1])z*=1-.06*Math.exp(-(((x-s*.36)/.16)**2+((y-.08)/.1)**2))
    }
    p.setXYZ(i,x*HEAD.w,y*HEAD.h+HEAD.y,z*HEAD.d)
  }
  skull.computeVertexNormals()
  const n=skull.getAttribute('normal'),uv=skull.getAttribute('uv')
  for(let i=0;i<p.count;i++){const [u,v]=faceUv(p.getX(i),p.getY(i),p.getZ(i),n.getZ(i));uv.setXY(i,u!,v!)}
  const nose=new CylinderGeometry(.004,.016,.042,8,1).rotateX(-Math.PI/2-.55).translate(0,HEAD.y-.005,-HEAD.d-.006)
  const tip=new SphereGeometry(.0105,10,8).scale(1.15,.85,1).translate(0,HEAD.y-.022,-HEAD.d-.018)
  const ears=[-1,1].map(s=>new SphereGeometry(1,10,8).scale(.011,.03,.02).translate(s*(HEAD.w+.004),HEAD.y,.006))
  const neck=new CylinderGeometry(.043,.05,.12,16,1,true).translate(0,.035,.004)
  for(const g of [nose,tip,...ears,neck])flatUv(g,.75,.5)
  return merge(skull,nose,tip,...ears,neck)
}
/** Eyeballs with white sclera and a coloured iris and pupil, from vertex colours. */
export function eyesGeometry(){
  const parts:BufferGeometry[]=[]
  for(const s of [-1,1]){
    const x=s*.033,y=HEAD.y+.018,z=-HEAD.d+.017
    parts.push(paint(new SphereGeometry(.0125,12,8).scale(1,.78,.6).translate(x,y,z),[.93,.91,.88]))
    parts.push(paint(new CylinderGeometry(.0062,.0062,.002,12).rotateX(Math.PI/2).translate(x,y,z-.0075),[.33,.22,.14]))
    parts.push(paint(new CylinderGeometry(.0028,.0028,.0024,10).rotateX(Math.PI/2).translate(x,y,z-.0082),[.05,.04,.04]))
  }
  return merge(...parts)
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
  const g=new SphereGeometry(1,32,20)
  const p=g.getAttribute('position')
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    const lift=y>0?1+volume*y:1
    p.setXYZ(i,x*(HEAD.w+.008)*(1+volume*.5),(y*(HEAD.h+.01))*lift+HEAD.y+.004,z*(HEAD.d+.008)*(z>0?1.1+volume:1))
  }
  return keep(g,(x,y,z)=>{
    const front=z<-.03,side=Math.abs(x)>.055
    const rel=y-HEAD.y
    if(front && !side)return rel>.052-.15*Math.max(0,Math.abs(x)-.03)
    if(front)return rel>.02
    if(side && z<.03)return rel>-.005
    return rel>nape
  })
}
export function shortHairGeometry(){return hairUv(cap(.12,-.075))}
export function longHairGeometry(){
  // Cap plus a curved fall of hair to the shoulders and side locks framing the face.
  const fall=lathe([[.0,-.25],[.075,-.24],[.095,-.16],[.1,-.05],[.098,.02],[0,.02]],18)
  const back=keep(fall,(x,y,z)=>z>-.01).scale(1.02,1,1.05).translate(0,HEAD.y-.02,.012)
  // Soft locks framing the face, tapering toward the collarbone.
  const locks=[-1,1].map(s=>lathe([[0,.06],[.018,.04],[.016,-.04],[.01,-.11],[0,-.13]],10).scale(.75,1,1.3).rotateZ(-s*.08).translate(s*(HEAD.w+.002),HEAD.y-.035,-.018))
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
  return merge(new SphereGeometry(1,12,6).scale(.028,.007,.008).translate(0,HEAD.y-.045,-HEAD.d-.002))
}
export function glassesGeometry(){
  const parts:BufferGeometry[]=[]
  for(const s of [-1,1]){
    parts.push(new TorusGeometry(.017,.0018,5,18).scale(1.15,.9,1).translate(s*.033,HEAD.y+.018,-HEAD.d-.006))
    parts.push(new CylinderGeometry(.0014,.0014,.1,5).rotateX(Math.PI/2).translate(s*(HEAD.w-.004),HEAD.y+.02,-HEAD.d/2+.005))
  }
  parts.push(new CylinderGeometry(.0015,.0015,.018,5).rotateZ(Math.PI/2).translate(0,HEAD.y+.022,-HEAD.d-.007))
  return merge(...parts)
}

// ---------- Body ----------

/** Waist to shoulders with chest, shoulder slope and a collar at the neck. */
export function torsoGeometry(){
  const body=lathe([[.128,-.04],[.132,.04],[.138,.13],[.15,.22],[.166,.3],[.178,.37],[.18,.42],[.168,.465],[.13,.5],[.075,.53],[.05,.54],[0,.54]],24).scale(1,1,.62)
  const collar=new TorusGeometry(.052,.012,6,20).rotateX(Math.PI/2).scale(1,1,.9).translate(0,.533,.004)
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
  return lathe([[0,.05],[.032,.044],[.048,.028],[.054,.004],[.052,-.07],[.047,-.15],[.042,-.24],[.04,-.3],[.038,-.33],[.02,-.345],[0,-.348]],16).scale(1,1,.94)
}
/** Forearm from the elbow, tapering to the wrist. */
export function forearmGeometry(){
  return lathe([[0,.045],[.03,.04],[.039,.02],[.04,0],[.041,-.06],[.035,-.16],[.027,-.25],[.025,-.27],[0,-.275]],16)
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
  return merge(lathe([[.14,.09],[.165,.0],[.2,-.18],[.235,-.36],[.24,-.39],[.232,-.395]],28).scale(1,1,.8))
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
    shade(s*.033,.018,22,12,.35)
    // Brows.
    const [bx,by]=at(s*.035,.044)
    g.strokeStyle='rgba(55,35,25,0.85)';g.lineWidth=5;g.lineCap='round'
    g.beginPath();g.moveTo(bx-s*15,by+3);g.quadraticCurveTo(bx,by-4,bx+s*16,by+2);g.stroke()
    // Upper lid line.
    const [ex,ey]=at(s*.033,.024)
    g.strokeStyle='rgba(40,25,20,0.75)';g.lineWidth=2.5
    g.beginPath();g.moveTo(ex-13,ey+1);g.quadraticCurveTo(ex,ey-5,ex+13,ey+1);g.stroke()
    shade(s*.018,-.015,10,16,.25)
  }
  // Lips.
  const [mx,my]=at(0,-.042)
  g.fillStyle='rgba(150,75,70,0.75)'
  g.beginPath();g.ellipse(mx,my,15,4.5,0,0,TAU);g.fill()
  g.strokeStyle='rgba(90,40,35,0.8)';g.lineWidth=1.6
  g.beginPath();g.moveTo(mx-15,my);g.quadraticCurveTo(mx,my+2,mx+15,my);g.stroke()
  shade(0,-.058,14,6,.2)
  shade(0,-.072,22,10,.12)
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
