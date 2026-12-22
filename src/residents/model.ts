import {
  BufferAttribute, BufferGeometry, Vector3,
} from 'three/webgpu'
import manifest from './residents.json'
import dataUrl from './residents.bin?url'
import facesUrl from './faces.webp'
import clothesUrl from './clothes.webp'

// Realistic resident bodies (ART_14). The data are baked by
// tools/residents/bake.py from the MakeHuman 1.1 CC0 base mesh, macro
// targets, rig weights, clothes, hair and eyes. Units are metres, Y up, the
// body faces −Z with the soles at y = 0, normalised to a 1.75 m stature.
// A body is a mean shape plus principal components whose weights follow
// from sex, age, muscle, weight, height, proportions and ancestry.

export type Manifest=typeof manifest
type Section=readonly [offset:number,count:number,type:string]
export type Kind='outfit'|'shoes'|'hat'|'hair'|'eyes'
export interface Asset{name:string,kind:Kind,positions:number,verts:number,tris:number,scale:number[][],tags:string[],lum?:number[]}
export const ASSETS=manifest.assets as Asset[]
export const BONES=manifest.bones as readonly string[]
export const STATURE=manifest.stature
export const FACE_COUNT=(manifest as {faces?:unknown[]}).faces?.length??0

/** Body parameters, each 0–1 as in MakeHuman. Ancestry weights sum to at most 1; the rest is European. */
export interface Shape{gender:number,age:number,muscle:number,weight:number,height:number,proportions:number,asian:number,african:number}

export interface Data{
  view<T extends ArrayBufferView>(name:string):T
  has(name:string):boolean
}
const TYPES:Record<string,new(b:ArrayBuffer,o:number,n:number)=>ArrayBufferView>={
  float32:Float32Array,int16:Int16Array,uint16:Uint16Array,uint8:Uint8Array,uint32:Uint32Array,
}
/** Wrap the baked binary. */
export function parse(buffer:ArrayBuffer):Data{
  const sections=manifest.sections as unknown as Record<string,Section>
  const cache=new Map<string,ArrayBufferView>()
  return {
    has:name=>name in sections,
    view<T extends ArrayBufferView>(name:string){
      let v=cache.get(name)
      if(!v){
        const s=sections[name]
        if(!s)throw new Error('residents.bin lacks '+name)
        v=new TYPES[s[2]]!(buffer,s[0],s[1]);cache.set(name,v)
      }
      return v as T
    },
  }
}

/** Quadratic features of the shape, in the order bake.py fitted them. */
export function features(s:Shape){
  const x=[s.gender,s.age,s.muscle,s.weight,s.height,s.proportions,s.asian,s.african]
  const f=[1,...x]
  for(let i=0;i<x.length;i++)for(let j=i;j<x.length;j++)f.push(x[i]!*x[j]!)
  return f
}
/** Positions of every baked base-mesh vertex for a shape. */
export function bodyPositions(data:Data,shape:Shape){
  if(shape.age===.1875){
    const child=data.view<Int16Array>('child'+Math.round(shape.gender))
    return Float32Array.from(child,v=>v/16000)
  }
  const mean=data.view<Float32Array>('mean'),basis=data.view<Int16Array>('basis'),scale=data.view<Float32Array>('basisScale')
  const map=data.view<Float32Array>('map'),K=manifest.k,n=mean.length
  const f=features(shape),out=Float32Array.from(mean)
  for(let k=0;k<K;k++){
    let c=0
    for(let i=0;i<f.length;i++)c+=f[i]!*map[i*K+k]!
    c*=scale[k]!
    if(!c)continue
    const o=k*n
    for(let i=0;i<n;i++)out[i]!+=c*basis[o+i]!
  }
  return out
}
const at=(p:Float32Array,i:number,v=new Vector3())=>v.set(p[3*i]!,p[3*i+1]!,p[3*i+2]!)
/** Centre of a named joint (see bake.py joint_names). */
export function joint(p:Float32Array,name:keyof Manifest['joints'],v=new Vector3()){
  const ids=manifest.joints[name] as number[]
  v.set(0,0,0)
  const t=new Vector3()
  for(const i of ids)v.add(at(p,i,t))
  return v.multiplyScalar(1/ids.length)
}

// Shape the neutral mesh before fitting eyes, clothes and hair. All
// distances are in the 1.75 m rest frame, measured from the eye sockets.
// Smooth falloffs keep the profile continuous and leave the neck fixed.
export function sculptFace(body:Float32Array,features:readonly number[],weight:number){
  const [jaw=0,nose=0,mouth=0,chin=0,spacing=0]=features
  const eye=joint(body,'eyeL')
  const bell=(x:number)=>Math.exp(-x*x)
  for(let i=0;i<body.length;i+=3){
    const x=body[i]!,y=body[i+1]!-eye.y,z=body[i+2]!-eye.z
    if(y<-.14 || y>.06 || z>.1)continue
    const a=Math.abs(x),front=bell(Math.max(0,z)/.055)
    const cheek=bell((y+.045)/.042)*bell((a-.05)/.027)
    const lower=bell((y+.078)/.031)
    const nostril=bell((y+.036)/.014)*bell(a/.023)
    const lip=bell((y+.062)/.015)*bell(a/.034)
    const socket=bell(y/.024)*bell((a-.032)/.026)
    const fullness=(weight-.5)*cheek
    body[i]!+=front*(x*(jaw*.095*lower+nose*.21*nostril+mouth*.17*lip)+
      Math.sign(x)*(.003*socket*spacing+.009*fullness))
    body[i+1]!-=front*chin*.006*bell((y+.094)/.026)
    body[i+2]!-=front*(.004*fullness+.003*nostril*nose+.002*jaw*lower)
  }
}

/** Proxy positions on a body, as MakeHuman fits clothes. */
export function fitAsset(data:Data,asset:Asset,body:Float32Array){
  const ref=data.view<Uint16Array>(asset.name+'.ref'),w=data.view<Int16Array>(asset.name+'.w'),off=data.view<Int16Array>(asset.name+'.off')
  const s=asset.scale.map(([a,b,den],axis)=>den?Math.abs(body[3*a!+axis]!-body[3*b!+axis]!)/den!:1)
  const out=new Float32Array(asset.positions*3)
  for(let i=0;i<asset.positions;i++)for(let c=0;c<3;c++){
    let v=off[3*i+c]!*1e-4*s[c]!
    for(let r=0;r<3;r++)v+=body[3*ref[3*i+r]!+c]!*w[3*i+r]!/4096
    out[3*i+c]=v
  }
  return out
}

/** Bone indices and weights for proxy positions, blended from their reference vertices. */
const skins=new WeakMap<Data,Map<string,{index:Uint8Array,weight:Uint8Array}>>()
/** The same for every body, so work it out once per garment. */
function assetSkin(data:Data,asset:Asset){
  let known=skins.get(data)
  if(!known)skins.set(data,known=new Map())
  let skin=known.get(asset.name)
  if(!skin)known.set(asset.name,skin=blendSkin(data,asset))
  return skin
}
function blendSkin(data:Data,asset:Asset){
  const ref=data.view<Uint16Array>(asset.name+'.ref'),w=data.view<Int16Array>(asset.name+'.w')
  const bi=data.view<Uint8Array>('skinIndex'),bw=data.view<Uint8Array>('skinWeight')
  const index=new Uint8Array(asset.positions*4),weight=new Uint8Array(asset.positions*4)
  const acc=new Float32Array(BONES.length)
  for(let i=0;i<asset.positions;i++){
    acc.fill(0)
    for(let r=0;r<3;r++){
      const v=ref[3*i+r]!,k=Math.abs(w[3*i+r]!)
      for(let j=0;j<4;j++)acc[bi[4*v+j]!]!+=k*bw[4*v+j]!
    }
    writeTop(acc,index,weight,i)
  }
  return {index,weight}
}
function writeTop(acc:Float32Array,index:Uint8Array,weight:Uint8Array,i:number){
  const order=Array.from(acc.keys()).sort((a,b)=>acc[b]!-acc[a]!).slice(0,4)
  const sum=order.reduce((s,k)=>s+acc[k]!,0)||1
  let left=255
  order.forEach((k,j)=>{
    const q=j===3?left:Math.min(left,Math.round(acc[k]!/sum*255))
    index[4*i+j]=k;weight[4*i+j]=q;left-=q
  })
  weight[4*i]!+=left
}

export interface Tints{top:number[],bottom:number[],hair:number[],skin:number[]}
export interface Outfit{style:string,outfit:string,shoes:string,hat:string|null,hair:string|null}
/** Atlas rectangle of a face tile, as uv offset and scale (v up). */
export interface Tile{u:number,v:number,w:number,h:number}

/**
 * One resident's geometry: group 0 uses the face atlas (head and eyes),
 * group 1 the clothing atlas (body skin, clothes, shoes, hat, hair).
 */
export function residentGeometry(data:Data,body:Float32Array,outfit:Outfit,tints:Tints,face:Tile){
  interface Part{points:Float32Array,normals:Float32Array,pidx:Uint16Array,uvs:Uint16Array,corners:number[],material:number,
    colour:(v:number)=>readonly number[],skin:{index:Uint8Array,weight:Uint8Array},slot:Int32Array}
  const parts:Part[]=[]
  let count=0,corner=0
  const deleted=new Uint8Array(body.length/3)
  const assets=[outfit.outfit,outfit.shoes,outfit.hat,outfit.hair].filter(Boolean).map(n=>ASSETS.find(a=>a.name===n)!)
  for(const a of assets)for(const v of data.view<Uint16Array>(a.name+'.delete'))deleted[v]=1

  // Take one part: smooth normals over shared positions, the triangles that
  // show, and a slot for every vertex that they use. Clothes hide about a
  // fifth of the vertices, which are left out.
  function part(points:Float32Array,pidx:Uint16Array,uvs:Uint16Array,tri:Uint16Array|Uint32Array,material:number,
    colour:Part['colour'],skin:Part['skin'],keep?:(t:number)=>boolean){
    const normals=new Float32Array(points.length),corners:number[]=[],slot=new Int32Array(pidx.length).fill(-1)
    for(let t=0;t<tri.length;t+=3){
      if(keep && !keep(t))continue
      const i=3*pidx[tri[t]!]!,j=3*pidx[tri[t+1]!]!,k=3*pidx[tri[t+2]!]!
      const ax=points[i]!,ay=points[i+1]!,az=points[i+2]!
      const bx=points[j]!-ax,by=points[j+1]!-ay,bz=points[j+2]!-az
      const cx=points[k]!-ax,cy=points[k+1]!-ay,cz=points[k+2]!-az
      const x=by*cz-bz*cy,y=bz*cx-bx*cz,z=bx*cy-by*cx
      normals[i]!+=x;normals[i+1]!+=y;normals[i+2]!+=z
      normals[j]!+=x;normals[j+1]!+=y;normals[j+2]!+=z
      normals[k]!+=x;normals[k+1]!+=y;normals[k+2]!+=z
      for(let c=t;c<t+3;c++){
        const v=tri[c]!
        if(slot[v]===-1)slot[v]=-2
        corners.push(v)
      }
    }
    for(let v=0;v<slot.length;v++)if(slot[v]===-2)slot[v]=count++
    corner+=corners.length
    parts.push({points,normals,pidx,uvs,corners,material,colour,skin,slot})
  }
  const bodySkin={index:data.view<Uint8Array>('skinIndex'),weight:data.view<Uint8Array>('skinWeight')}
  const plain=[1,1,1] as const
  const white=()=>plain
  for(const name of ['head','body'] as const){
    const pidx=data.view<Uint16Array>(name+'.pos'),tri=data.view<Uint16Array>(name+'.tri')
    part(body,pidx,data.view<Uint16Array>(name+'.uv'),tri,name==='head'?0:1,name==='head'?white:()=>tints.skin,bodySkin,
      // Clothing hides the body faces it covers.
      t=>!(deleted[pidx[tri[t]!]!]! | deleted[pidx[tri[t+1]!]!]! | deleted[pidx[tri[t+2]!]!]!))
  }
  for(const a of [ASSETS.find(a=>a.kind==='eyes')!,...assets]){
    const points=fitAsset(data,a,body),skin=assetSkin(data,a)
    // Sweep the fringe up off the eyes without lifting the crown or the nape.
    if(a.name==='short03'){
      const eye=joint(body,'eyeL')
      for(let i=0;i<points.length;i+=3){
        const y=points[i+1]!-eye.y,z=points[i+2]!-eye.z
        const front=Math.max(0,Math.min(1,(.036-z)/.04))
        points[i+1]!+=front*.034*Math.exp(-((y/.062)**2))
      }
    }
    const region=data.view<Uint8Array>(a.name+'.region')
    const lum=a.lum??[1,1]
    const garment=data.view<Uint16Array>(a.name+'.pos')
    const dye=lum.map((l,r)=>(r?tints.bottom:tints.top).map(x=>Math.min(3,x/l)))
    const hair=tints.hair.map(x=>Math.min(3,x/lum[0]!))
    const colour=a.kind==='outfit'?(v:number)=>{
      return dye[region[v]!]!
    }:a.kind==='hair'?()=>hair:white
    let coords=data.view<Uint16Array>(a.name+'.uv')
    if(a.kind==='outfit' && (outfit.style==='bands'||outfit.style==='diamonds')){
      coords=coords.slice()
      const offset=outfit.style==='bands'?1536:1792
      for(let v=0;v<garment.length;v++)if(!region[v]){
        const i=garment[v]!*3
        const px=Math.max(6,Math.min(250,128+points[i]!*300))
        const py=Math.max(6,Math.min(250,128+(points[i+1]!-1.2)*310))
        coords[2*v]=(offset+px)*65535/2048
        coords[2*v+1]=py*65535/2048
      }
    }
    part(points,garment,coords,data.view<Uint16Array>(a.name+'.tri'),
      a.kind==='eyes'?0:1,colour,skin)
  }
  // Compact formats: texture coordinates and weights keep their baked precision.
  const pos=new Float32Array(count*3),nrm=new Int16Array(count*4),uv=new Uint16Array(count*2),col=new Float32Array(count*3)
  const si=new Uint8Array(count*4),sw=new Uint8Array(count*4)
  // Two groups: everything on the face atlas first, then the clothing atlas.
  const index=count>65535?new Uint32Array(corner):new Uint16Array(corner)
  const g=new BufferGeometry()
  let end=0
  for(const m of [0,1]){
    const start=end
    for(const {points,normals,pidx,uvs,corners,material,colour,skin,slot} of parts){
      if(material!==m)continue
      for(const v of corners)index[end++]=slot[v]!
      for(let v=0;v<slot.length;v++){
        const o=slot[v]!
        if(o<0)continue
        const p=pidx[v]!,x=normals[3*p]!,y=normals[3*p+1]!,z=normals[3*p+2]!,n=32767/(Math.sqrt(x*x+y*y+z*z)||1)
        pos[3*o]=points[3*p]!;pos[3*o+1]=points[3*p+1]!;pos[3*o+2]=points[3*p+2]!
        nrm[4*o]=Math.round(x*n);nrm[4*o+1]=Math.round(y*n);nrm[4*o+2]=Math.round(z*n)
        uv[2*o]=m?uvs[2*v]!:Math.round(face.u*65535+uvs[2*v]!*face.w)
        uv[2*o+1]=m?uvs[2*v+1]!:Math.round(face.v*65535+uvs[2*v+1]!*face.h)
        const c=colour(v)
        col[3*o]=c[0]!;col[3*o+1]=c[1]!;col[3*o+2]=c[2]!
        for(let j=0;j<4;j++){si[4*o+j]=skin.index[4*p+j]!;sw[4*o+j]=skin.weight[4*p+j]!}
      }
    }
    g.addGroup(start,end-start,m)
  }
  g.setAttribute('position',new BufferAttribute(pos,3))
  g.setAttribute('normal',new BufferAttribute(nrm,4,true))
  g.setAttribute('uv',new BufferAttribute(uv,2,true))
  g.setAttribute('color',new BufferAttribute(col,3))
  g.setAttribute('skinIndex',new BufferAttribute(si,4))
  g.setAttribute('skinWeight',new BufferAttribute(sw,4,true))
  g.setIndex(new BufferAttribute(index,1))
  return g
}

export const DATA_URL=dataUrl,FACES_URL=facesUrl,CLOTHES_URL=clothesUrl
/** Mean colour (sRGB, 0–1) of the body skin tile, for tinting it to a face. */
export const SKIN_COLOUR=(manifest as {skinColour?:number[]}).skinColour??[.81,.63,.53]
/** Face tile in the face atlas. */
export function faceTile(i:number):Tile{
  const faces=(manifest as {faces?:{tile:Tile}[]}).faces??[]
  return faces[i]?.tile??{u:0,v:0,w:1,h:1}
}
