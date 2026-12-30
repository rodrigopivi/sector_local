import {BoxGeometry,BufferGeometry,CanvasTexture,Color,DoubleSide,Float32BufferAttribute,LatheGeometry,Mesh,MeshStandardMaterial,SkinnedMesh,SRGBColorSpace,Uint16BufferAttribute,Vector2,Vector3,type Matrix4} from 'three/webgpu'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import type {Look} from '../../../residentLooks'

// SL_46. The police of M04. Olive shirt and trousers from the wardrobe of the crowd, and over them a vest, a belt and a cap.
// The vest and the belt are cut out of the clothes of each person, a little farther out, so they fit every body and move with it.
// The badge is a plain shield. No real emblem is copied.
const OLIVE=0x7f8d52,TROUSERS=0x5d6941,VEST=0x15191a,BELT=0x0c0d0e,GOLD=0xd9b04a,PATCH=0x07090a

/** The clothes under the vest. Short hair, so that the cap and the letters on the back stay clear. */
export const dressed=(look:Look):Look=>({...look,style:'plain',hat:null,hair:look.sex?'short02':'short03',shoes:'shoes01',
  outfit:'male_casualsuit02',top:OLIVE,bottom:TROUSERS})

type Corner={p:Vector3,n:Vector3,skin:number[],weight:number[],arm:number}
type Cut=(c:Corner)=>number
/** The bones at rest, in the frame of the body. */
type Rest=(bone:string)=>Vector3

/** Triangles of the clothes between two heights and where every cut is positive, with clean edges. */
function pieces(source:BufferGeometry,arms:ReadonlySet<number>,low:number,high:number,cuts:readonly Cut[]):Corner[][]{
  const at=source.getAttribute('position'),normal=source.getAttribute('normal'),bone=source.getAttribute('skinIndex'),weight=source.getAttribute('skinWeight'),index=source.getIndex()!
  const corner=(v:number):Corner=>{
    const skin=[0,1,2,3].map(k=>bone.getComponent(v,k)),w=[0,1,2,3].map(k=>weight.getComponent(v,k))
    return {p:new Vector3().fromBufferAttribute(at,v),n:new Vector3().fromBufferAttribute(normal,v),skin,weight:w,arm:w.reduce((s,x,k)=>s+(arms.has(skin[k]!)?x:0),0)}
  }
  const between=(a:Corner,b:Corner,t:number):Corner=>({...t<.5?a:b,p:a.p.clone().lerp(b.p,t),n:a.n.clone().lerp(b.n,t).normalize(),arm:a.arm+(b.arm-a.arm)*t})
  const out:Corner[][]=[],group=source.groups[1]!,all=[(c:Corner)=>c.p.y-low,(c:Corner)=>high-c.p.y,...cuts],y=at.array,order=index.array
  for(let i=group.start;i<group.start+group.count;i+=3){
    // Most of a person is somewhere else.
    const a=y[order[i]!*3+1]!,b=y[order[i+1]!*3+1]!,c=y[order[i+2]!*3+1]!
    if(a<low&&b<low&&c<low||a>high&&b>high&&c>high)continue
    let shape=[0,1,2].map(k=>corner(order[i+k]!))
    for(const cut of all){
      const f=shape.map(cut),next:Corner[]=[]
      for(const [k,c] of shape.entries()){
        const j=(k+1)%shape.length
        if(f[k]!>=0)next.push(c)
        if(f[k]!>=0!==f[j]!>=0)next.push(between(c,shape[j]!,f[k]!/(f[k]!-f[j]!)))
      }
      shape=next
      if(shape.length<3)break
    }
    for(let k=2;k<shape.length;k++)out.push([shape[0]!,shape[k-1]!,shape[k]!])
  }
  return out
}

/** One mesh for a person: vest with its letters, belt with what hangs from it, radio and badge. */
export function gear(source:BufferGeometry,bones:readonly string[],rest:Rest){
  const neck=rest('head'),shoulder=rest('armR'),waist=rest('chest'),hips=rest('hips')
  const arms=new Set(bones.flatMap((n,i)=>/^(arm|elbow)/.test(n)?[i]:[])),reach=Math.abs(shoulder.x)
  const p:number[]=[],n:number[]=[],uv:number[]=[],colour:number[]=[],skin:number[]=[],weight:number[]=[]
  function put(c:Corner,out:number,tint:Color,u=.5,v=.98){
    p.push(c.p.x+c.n.x*out,c.p.y+c.n.y*out,c.p.z+c.n.z*out);n.push(c.n.x,c.n.y,c.n.z)
    uv.push(u,v);colour.push(tint.r,tint.g,tint.b);skin.push(...c.skin);weight.push(...c.weight)
  }
  const cloth=(list:Corner[][],out:number,tint:number)=>{const c=new Color(tint);for(const t of list)for(const q of t)put(q,out,c)}
  const body:Cut=c=>.5-c.arm
  const vest=pieces(source,arms,waist.y-.03,shoulder.y+.09,[body,c=>reach+.005-Math.abs(c.p.x),
    // Open at the neck, and lower in front.
    c=>Math.hypot(c.p.x,(c.p.y-neck.y)*.8,c.p.z-neck.z)-(c.p.z<neck.z?.098:.085)])
  const line=(waist.y+hips.y)/2,belt=pieces(source,arms,line-.024,line+.024,[body])
  cloth(vest,.016,VEST);cloth(belt,.014,BELT)
  /** The cloth before (-1) or behind (1) a point, as it lies on the body. */
  function surface(list:Corner[][],x:number,y:number,side:number):Corner|undefined{
    let best:Corner|undefined,far=-Infinity
    for(const [a,b,c] of list as [Corner,Corner,Corner][]){
      const d=(b.p.y-c.p.y)*(a.p.x-c.p.x)+(c.p.x-b.p.x)*(a.p.y-c.p.y)
      if(Math.abs(d)<1e-10)continue
      const s=((b.p.y-c.p.y)*(x-c.p.x)+(c.p.x-b.p.x)*(y-c.p.y))/d,t=((c.p.y-a.p.y)*(x-c.p.x)+(a.p.x-c.p.x)*(y-c.p.y))/d,r=1-s-t
      if(s<-.001||t<-.001||r<-.001)continue
      const z=a.p.z*s+b.p.z*t+c.p.z*r
      if(z*side>far){far=z*side;best={...a,p:new Vector3(x,y,z)}}
    }
    return best
  }
  /** The letters, on a stiff patch that follows the vest from side to side. */
  function patch(side:number,y:number,wide:number,high:number){
    const columns=12,rows:Corner[][]=[0,1].map(()=>[]),white=new Color(0xffffff)
    for(let i=0;i<=columns;i++){
      const u=i/columns,x=(u-.5)*wide*side
      const found=[-.5,-.25,0,.25,.5].flatMap(k=>surface(vest,x,y+k*high,side)??[])
      if(!found.length)return
      const z=Math.max(...found.map(q=>q.p.z*side))*side
      for(const [k,row] of rows.entries())row.push({...found[0]!,p:new Vector3(x,y+(k?.5:-.5)*high,z),n:new Vector3(x*3,0,side).normalize()})
    }
    for(let i=0;i<columns;i++)for(const [k,j] of [[0,0],[0,1],[1,1],[0,0],[1,1],[1,0]] as const)
      put(rows[k]![i+j]!,.02,white,(i+j)/columns,k?.875:.125)
  }
  patch(1,shoulder.y-.1,.3,.082)
  patch(-1,shoulder.y-.118,.25,.07)
  /** A small stiff thing on the vest or the belt. */
  function thing(list:Corner[][],x:number,y:number,side:number,w:number,h:number,d:number,tint:number){
    const on=surface(list,x,y,side)
    if(!on)return
    const turn=Math.atan2(on.n.x,on.n.z),box=new BoxGeometry(w,h,d).toNonIndexed().rotateY(turn),c=new Color(tint)
    const at=box.getAttribute('position'),face=box.getAttribute('normal')
    for(let i=0;i<at.count;i++)put({...on,p:new Vector3().fromBufferAttribute(at,i).add(on.p).addScaledVector(on.n,.014+d/2),n:new Vector3().fromBufferAttribute(face,i)},0,c)
    box.dispose()
  }
  const wide=Math.max(...belt.flat().map(c=>Math.abs(c.p.x)))
  thing(belt,0,line,-1,.045,.036,.008,0x8f8a7c)
  for(const [x,side,h] of [[.8,-1,.075],[-.62,-1,.07],[-.45,1,.075],[.5,1,.09]] as const)thing(belt,x*wide,line-h*.25,side,.055,h,.03,0x101213)
  // The holster, on the right hand.
  thing(belt,.9*wide,line-.055,1,.05,.15,.04,0x101213)
  thing(vest,-.095,shoulder.y-.035,-1,.045,.075,.024,0x23282a)
  thing(vest,.085,shoulder.y-.05,-1,.034,.042,.004,GOLD)
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(p,3)).setAttribute('normal',new Float32BufferAttribute(n,3)).setAttribute('uv',new Float32BufferAttribute(uv,2))
  g.setAttribute('color',new Float32BufferAttribute(colour,3)).setAttribute('skinIndex',new Uint16BufferAttribute(skin,4)).setAttribute('skinWeight',new Float32BufferAttribute(weight,4))
  return g
}

/** The peaked cap, in the frame of the head, whose front is −Z. */
function peaked(){
  const paint=(g:BufferGeometry,tint:number)=>{
    const c=new Color(tint),flat=g.index?g.toNonIndexed():g,count=flat.getAttribute('position').count
    flat.deleteAttribute('uv')
    flat.setAttribute('color',new Float32BufferAttribute(Array.from({length:count},()=>[c.r,c.g,c.b]).flat(),3))
    return flat
  }
  const ring=(...q:[number,number][])=>new LatheGeometry(q.map(([r,y])=>new Vector2(r,y)),28)
  const band=ring([.117,-.012],[.12,-.01],[.121,.028]),crown=ring([.12,.027],[.131,.045],[.146,.066],[.15,.077],[.145,.087],[.115,.101],[.06,.111],[0,.113])
  const trim=ring([.1215,.026],[.1245,.029],[.1215,.032])
  // The peak: from the band forwards and down.
  const rows=14,at:number[]=[],index:number[]=[]
  for(let i=0;i<=rows;i++){
    const a=(i/rows*2-1)*1.05,out=.055*Math.cos(a/1.05*Math.PI/2)**.6
    for(const [r,y] of [[.119,-.006],[.119+out,-.006-out*.5],[.119+out,-.01-out*.5]] as const)at.push(Math.sin(a)*r,y,-Math.cos(a)*r)
    if(i)for(const k of [0,1]){const v=i*3+k,u=v-3;index.push(u,v,u+1,u+1,v,v+1)}
  }
  const peak=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(at,3)).setIndex(index)
  peak.computeVertexNormals()
  // A plain shield.
  const shield=new BoxGeometry(.03,.034,.006).translate(0,.046,-.137)
  const parts=[paint(band,0x101214),paint(crown,OLIVE),paint(trim,GOLD),paint(peak,0x08090a),paint(shield,GOLD)]
  const g=mergeGeometries(parts).scale(1.03,1,1.2).rotateX(-.05)
  for(const q of parts)q.dispose()
  return g
}

function letters(){
  const canvas=document.createElement('canvas')
  canvas.width=512;canvas.height=192
  const c=canvas.getContext('2d')!,css=(n:number)=>'#'+n.toString(16).padStart(6,'0')
  // White at the top edge, for everything without letters.
  c.fillStyle='#fff';c.fillRect(0,0,512,192)
  c.fillStyle=css(PATCH);c.fillRect(0,20,512,152)
  c.fillStyle='#f2f4ea';c.font='bold 104px Arial, Helvetica, sans-serif';c.textAlign='center';c.textBaseline='alphabetic'
  c.fillText('POLICÍA',256,142,476)
  const t=new CanvasTexture(canvas)
  t.colorSpace=SRGBColorSpace;t.anisotropy=4
  return t
}

/** What all the police share, and what is cut for each of them. */
export function police(){
  const map=letters(),kit=new MeshStandardMaterial({map,vertexColors:true,roughness:.72,side:DoubleSide})
  const cap=peaked(),felt=new MeshStandardMaterial({vertexColors:true,roughness:.6,side:DoubleSide}),own:BufferGeometry[]=[]
  return {
    dress(body:SkinnedMesh){
      const {bones,boneInverses}=body.skeleton,names=bones.map(b=>b.name)
      // Black shoes. Near the ground only they have no dye of their own.
      const paint=body.geometry.getAttribute('color'),at=body.geometry.getAttribute('position')
      for(let i=0;i<at.count;i++)if(at.getY(i)<.25&&paint.getX(i)===1&&paint.getY(i)===1&&paint.getZ(i)===1)paint.setXYZ(i,.05,.05,.055)
      const geometry=gear(body.geometry,names,n=>new Vector3().setFromMatrixPosition((boneInverses[names.indexOf(n)] as Matrix4).clone().invert()))
      own.push(geometry)
      const mesh=new SkinnedMesh(geometry,kit),hat=new Mesh(cap,felt)
      mesh.name='Police gear';hat.name='Police cap'
      mesh.frustumCulled=false;mesh.receiveShadow=true
      mesh.bind(body.skeleton,body.bindMatrix)
      body.parent!.add(mesh)
      hat.position.set(0,.193,-.016)
      bones.find(b=>b.name==='head')!.add(hat)
      return mesh
    },
    dispose(){for(const g of own)g.dispose();cap.dispose();felt.dispose();map.dispose();kit.dispose()}
  }
}
