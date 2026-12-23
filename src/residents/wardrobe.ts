import {
  AttributeNode, DataArrayTexture, LinearFilter, LinearMipmapLinearFilter, MeshStandardMaterial, RepeatWrapping,
  type BufferAttribute, type BufferGeometry,
} from 'three/webgpu'
import {int, materialColor, materialRoughness, mix, nodeObject, normalMap, texture, uv, vec2, vec3, vec4} from 'three/tsl'
import {contrast, FACES, HAIR, seeded, TOPS, type Look} from '../residentLooks'
import {ASSETS} from './model'

// ART_30 • Close-range finish for crowd residents: cloth with a weave, folds
// and contact shading, and faces that differ between people who share a
// portrait. All of it is original and computed here; nothing is downloaded.
//
// Every choice comes from the resident's place in the fixed cast and their
// portrait, never from the crowd's random streams, so a person looks the same
// after a reload.
// The finish of a vertex travels in the unused fourth component of its
// normal. Residents who never pass through refineGeometry have a zero there
// and keep their exact appearance, even on the same materials.

/** Surface finish codes. 0 leaves the surface as it was. */
export const FINISH={none:0,knit:1,denim:2,cotton:3,wool:4,skin:5,eye:6} as const
const STEP=4096
type Finish=(typeof FINISH)[keyof typeof FINISH]
const CLOTH:Readonly<Record<string,readonly [top:Finish,bottom:Finish]>>={
  male_casualsuit02:[1,2],male_casualsuit03:[3,2],male_casualsuit04:[1,2],male_casualsuit05:[3,2],male_casualsuit06:[1,2],
  male_worksuit01:[1,2],male_elegantsuit01:[4,4],
  female_casualsuit01:[1,2],female_casualsuit02:[1,2],female_elegantsuit01:[3,4],female_sportsuit01:[1,3],
}

// Suits keep to sober cloth.
const SUITS=[0x2f4a6d,0x5a5560,0x2a2a2e,0x6b4a35,0x1f3b57,0x7a7f86,0x4a4640]

/** Seed for one trait of one resident (FNV-1a). */
export function traitSeed(id:string,trait:string){
  let h=0x811c9dc5
  for(const c of id+'|'+trait)h=Math.imul(h^c.charCodeAt(0),0x01000193)
  return h>>>0
}
const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x))
const smooth=(a:number,b:number,x:number)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)}

/**
 * Someone of their own. The crowd outnumbers the portraits three to one, so most
 * are worn by several people. The first keeps the authored look; the others
 * get their own features, build, haircut and colour of top. Portrait, sex,
 * age, stature, outfit and accessories always stay.
 */
export function refineLook(look:Look,id:string,shared:boolean):Look{
  if(!shared)return look
  const child=look.age<13,r=seeded(traitSeed(id,'features')),reach=child?.35:.8
  // Move well away from the authored value, to whichever side has room.
  const features=look.features.map(f=>{
    const move=reach*(.45+.55*r())*(r()<.5?-1:1)
    return clamp(Math.abs(f+move)>1?f-move:f+move,-1,1)
  })
  const dress=seeded(traitSeed(id,'dress')),pick=<T,>(a:readonly T[])=>a[Math.floor(dress()*a.length)]!
  const palette=look.outfit==='male_elegantsuit01'?SUITS:TOPS
  const tops=palette.filter(c=>contrast(c,look.skin)>=75 && contrast(c,look.top)>=40)
  const top=tops.length?pick(tops):look.top
  // Afro hair and hats stay; schoolchildren keep their fitted cuts.
  const cuts:readonly string[]=look.sex?HAIR.male:[...HAIR.female,'braid01']
  const hair=child || look.hair===null || !cuts.includes(look.hair) || FACES[look.face]?.ancestry==='afro'?look.hair:pick(cuts)
  if(child)return {...look,features,top}
  // Child meshes are fixed, adult ones follow the body model.
  const s=look.shape,african=Math.min(1,s.african+.12*r())
  const shape={...s,weight:clamp(s.weight+.32*(r()-.5),0,1),asian:clamp(s.asian+.5*(r()-.5),0,1-african),african}
  return {...look,features,shape,hair,top}
}

const linear=(c:number)=>{c/=255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4}
const channels=(hex:number)=>[linear(hex>>16&255),linear(hex>>8&255),linear(hex&255)] as const

/** Smooth value noise in three dimensions, −1 to 1. */
function noise(x:number,y:number,z:number,seed:number){
  const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z)
  const fade=(t:number)=>t*t*(3-2*t),u=fade(x-X),v=fade(y-Y),w=fade(z-Z)
  const at=(i:number,j:number,k:number)=>{
    let h=Math.imul(X+i,374761393)^Math.imul(Y+j,668265263)^Math.imul(Z+k,2147483647)^seed
    h=Math.imul(h^h>>>13,1274126177)
    return ((h^h>>>16)>>>0)/2147483648-1
  }
  const lerp=(a:number,b:number,t:number)=>a+(b-a)*t
  const plane=(k:number)=>lerp(lerp(at(0,0,k),at(1,0,k),u),lerp(at(0,1,k),at(1,1,k),u),v)
  return lerp(plane(0),plane(1),w)
}
/** Whether a point of the suit's atlas tile (0–1, down from the top) lies on the shirt, tie or cuffs. */
function isLinen(u:number,d:number){
  if(u>.342 && u<.5 && d<(u<.412?.185-1.24*(u-.362):.123-.66*(u-.412)))return true
  return d>.1 && d<.46 && u>.32 && (u<.362 || u<.392 && d>.315 && d<.385)
}
const bell=(x:number)=>Math.exp(-x*x)

// These tiles have a white background, which shows along hems and shoulder
// seams. The others are drawn to the edge, and moving them would bend stripes.
const PALE_EDGES=new Set(['female_casualsuit01','female_casualsuit02','female_sportsuit01'])
// Socks belong to the shoes and poke through trousers that end at the ankle.
const BARE_LEGS=new Set(['female_casualsuit02','female_elegantsuit01'])
interface Tuck{readonly at:number,readonly u:number,readonly v:number}
const tucks=new Map<string,readonly Tuck[]>()
/**
 * Draw the rim of each cloth piece a few texels in from its cut edge, where
 * the atlas background would show through. Worked out once per outfit; the triangles never change.
 */
function tuckEdges(key:string,garment:readonly number[],index:ArrayLike<number>,group:{start:number,count:number},uvs:Uint16Array){
  const first=garment[0],last=garment.at(-1)
  if(first===undefined || last===undefined)return
  let list=tucks.get(key)
  if(!list){
    const edges=new Map<number,number>(),inward=new Map<number,[number,number]>()
    // Knitted patterns have a corner of their own, without edges.
    const inside=(v:number)=>v>=first && v<=last && !(uvs[2*v]!>=49152 && uvs[2*v+1]!<8192),far=65535*.03
    const each=(visit:(a:number,b:number,c:number)=>void)=>{
      for(let k=group.start;k<group.start+group.count;k+=3){
        const a=index[k]!,b=index[k+1]!,c=index[k+2]!
        if(inside(a) && inside(b) && inside(c)){visit(a,b,c);visit(b,c,a);visit(c,a,b)}
      }
    }
    const edge=(a:number,b:number)=>Math.min(a,b)*65536+Math.max(a,b)
    each((a,b)=>edges.set(edge(a,b),(edges.get(edge(a,b))??0)+1))
    // The third corner of a rim triangle lies inside the piece.
    each((a,b,c)=>{
      if(edges.get(edge(a,b))!==1)return
      const x=uvs[2*c]!-(uvs[2*a]!+uvs[2*b]!)/2,y=uvs[2*c+1]!-(uvs[2*a+1]!+uvs[2*b+1]!)/2,n=Math.hypot(x,y)
      if(n<1 || n>far)return
      for(const v of [a,b]){const d=inward.get(v)??[0,0];d[0]+=x/n;d[1]+=y/n;inward.set(v,d)}
    })
    const reach=8*65535/2048
    list=[...inward].map(([v,[x,y]])=>{const n=Math.hypot(x,y)||1;return {at:v-first,u:Math.round(x/n*reach),v:Math.round(y/n*reach)}})
    tucks.set(key,list)
  }
  for(const {at,u,v} of list){
    uvs[2*(first+at)]=clamp(uvs[2*(first+at)]!+u,0,65535)
    uvs[2*(first+at)+1]=clamp(uvs[2*(first+at)+1]!+v,0,65535)
  }
}

/** Finish one resident's mesh in place: folds, shading, complexion and hairline. */
export function refineGeometry(g:BufferGeometry,look:Look,id:string){
  const position=g.getAttribute('position') as BufferAttribute,normal=g.getAttribute('normal') as BufferAttribute
  const coords=g.getAttribute('uv') as BufferAttribute,colour=g.getAttribute('color') as BufferAttribute
  const pos=position.array as Float32Array,nrm=normal.array as Int16Array,uvs=coords.array as Uint16Array,col=colour.array as Float32Array
  const index=g.index!.array,[head,rest]=g.groups
  if(normal.itemSize!==4 || !(nrm instanceof Int16Array) || !head || !rest)throw new Error('Unexpected resident geometry')
  const seed=traitSeed(id,'cloth'),r=seeded(traitSeed(id,'skin'))
  // A little more sun or less, warmer or cooler, on face and body alike.
  const light=1+(r()-.5)*.16,warm=(r()-.5)*.07
  const skin=[light*(1+warm*.4),light,light*(1-warm)] as const
  const tint=(v:number,a:number,b:number,c:number)=>{col[3*v]!*=a;col[3*v+1]!*=b;col[3*v+2]!*=c}

  // ----- Head and eyes -----
  const eyes=ASSETS.find(a=>a.kind==='eyes')!.tris*3,split=head.start+head.count-eyes
  // 1: eye, 2: head, 3: body and clothes.
  const part=new Uint8Array(position.count)
  for(let k=rest.start;k<rest.start+rest.count;k++)part[index[k]!]=3
  for(let k=head.start;k<split;k++)part[index[k]!]=2
  let ey=0,ez=0,eyeCount=0
  for(let k=split;k<head.start+head.count;k++){
    const v=index[k]!
    if(part[v]===1)continue
    part[v]=1;eyeCount++
    ey+=pos[3*v+1]!;ez+=pos[3*v+2]!;nrm[4*v+3]=FINISH.eye*STEP
  }
  ey/=eyeCount;ez/=eyeCount
  const tone=channels(look.skin)
  // Grey stubble still reads darker than the skin between its hairs.
  const hair=channels(look.hairColour).map(x=>look.age>=48?x*.5:x) as [number,number,number]
  // Cropped hair shows below a hat; elsewhere it only softens the hairline.
  const scalp=look.hair===null?.9:.62
  const beard=look.sex===1 && look.age>=20 && r()<.5?.1+.16*r():0
  const flush=.02+.05*r(),ear=look.age<13?.088:.077
  for(let v=0;v<part.length;v++){
    if(part[v]!==2)continue
    const x=pos[3*v]!,y=pos[3*v+1]!-ey,z=pos[3*v+2]!-ez,a=Math.abs(x)
    nrm[4*v+3]=look.age<13?FINISH.none:FINISH.skin*STEP
    tint(v,...skin)
    // Hairline height over the eyes, by the angle from the front of the skull.
    const angle=Math.atan2(a,.085-z)
    const line=.072-(look.sex?.058:.03)*smooth(.75,1.2,angle)-(look.sex?.03:.05)*smooth(1.2,1.5,angle)-.02*smooth(1.7,2,angle)-.05*smooth(2.1,2.9,angle)
    const over=y-line+(Math.abs(y-line)<.03?.004*noise(x*160,y*160,z*160,seed):0)
    // Ears stand out from the side of the skull and stay bare.
    const bare=y<.035 && z>.04 && z<.135?1-smooth(ear-.002,ear+.003,a):1
    const shade=bare*scalp*(.8*smooth(-.007,.01,over)+.2*smooth(-.022,.004,over))
    // Stubble: chin, jaw and upper lip, clear of the mouth and the neck.
    const jaw=beard*smooth(-.04,-.056,y)*smooth(-.135,-.115,y)*smooth(.075,.02,z)*(1-bell((y+.067)/.008)*bell(a/.022))
    const k=Math.max(shade,jaw)
    if(k>0)tint(v,1+k*(Math.min(1,hair[0]/tone[0])-1),1+k*(Math.min(1,hair[1]/tone[1])-1),1+k*(Math.min(1,hair[2]/tone[2])-1))
    const blood=flush*bell((y+.034)/.02)*bell((a-.04)/.022)*smooth(.05,.0,z)
    tint(v,1+blood*.5,1-blood,1-blood)
  }

  // ----- Body and clothes -----
  const asset=ASSETS.find(a=>a.name===look.outfit),lum=asset?.lum??[1,1],cloth=CLOTH[look.outfit]??[0,0]
  const dye=[look.top,look.bottom].map((c,i)=>channels(c).map(x=>Math.fround(Math.min(3,x/(lum[i]??1)))))
  const matches=(v:number,d:readonly number[])=>d.every((x,i)=>Math.abs(col[3*v+i]!-x)<2e-4)
  const garment:[v:number,bottom:boolean][]=[]
  const socks:number[]=[],ankle=[[0,0,0],[0,0,0]]
  let hem=Infinity
  for(let v=0;v<part.length;v++){
    if(part[v]!==3)continue
    // Atlas slots: garments fill the first eleven, and the two knitted patterns
    // the last corner. The skin tile is the lower right quarter of slot 13.
    const u=uvs[2*v]!/65535*4,d=(1-uvs[2*v+1]!/65535)*4,slot=Math.floor(Math.min(d,3.999))*4+Math.floor(Math.min(u,3.999))
    const pattern=slot===15 && d>=3.5
    if(slot<11 || pattern){
      const top=matches(v,dye[0]!),low=matches(v,dye[1]!)
      const bottom=!pattern && (top===low?pos[3*v+1]!<.96:low)
      garment.push([v,bottom])
      if(!bottom && Math.abs(pos[3*v]!)<.17)hem=Math.min(hem,pos[3*v+1]!)
    }else if(slot===13 && u>=1.5 && d<3.5)tint(v,...skin)
    else if(slot>=14 && pos[3*v+1]!>.09 && !BARE_LEGS.has(look.outfit)){
      const a=ankle[pos[3*v]!<0?0:1]!
      socks.push(v);a[0]!+=pos[3*v]!;a[1]!+=pos[3*v+2]!;a[2]!++
    }
  }
  for(const v of socks){
    const [x=0,z=0,n=1]=ankle[pos[3*v]!<0?0:1]!,k=.3*smooth(.09,.13,pos[3*v+1]!)
    pos[3*v]!+=k*(x/n-pos[3*v]!);pos[3*v+2]!+=k*(z/n-pos[3*v+2]!)
  }
  // Noise that carries no weight is left out: it adds up over a whole crowd.
  if(PALE_EDGES.has(look.outfit))tuckEdges(look.outfit+(look.style==='bands' || look.style==='diamonds'?'|pattern':''),garment.map(([v])=>v),index,rest,uvs)
  const height=(x:number,y:number,z:number,bottom:boolean,arm:number)=>{
    if(bottom){
      // Creases behind and across the knee and at the crotch, stacks at the ankle.
      const knee=bell((y-.5)/.11),hip=bell((y-.88)/.07),ankle=bell((y-.12)/.09)
      return .009*(.25+knee+.8*hip+ankle)*noise(x*9+y*4,y*17,z*9,seed)
    }
    // Drape over the chest, gathers at the waist, folds from the armpit and elbow.
    const skirt=smooth(1,.9,y)
    return (arm<1?.012*(.35+bell((y-1.04)/.1))*(1-arm)*noise(x*10+y*5,y*13,z*10,seed+7):0)+(arm>0?.009*arm*noise(x*17,y*17,z*9,seed+7):0)
      +(arm<1 && skirt>0?.007*(1-arm)*skirt*noise(x*16,y*3,z*16,seed+13):0)
  }
  for(const [v,bottom] of garment){
    const x=pos[3*v]!,y=pos[3*v+1]!,z=pos[3*v+2]!,e=.012
    const arm=smooth(.17,.24,Math.abs(x)),h=height(x,y,z,bottom,arm)
    const gx=(height(x+e,y,z,bottom,arm)-h)/e,gy=(height(x,y+e,z,bottom,arm)-h)/e,gz=(height(x,y,z+e,bottom,arm)-h)/e
    let nx=nrm[4*v]!/32767,ny=nrm[4*v+1]!/32767,nz=nrm[4*v+2]!/32767
    const along=gx*nx+gy*ny+gz*nz
    nx-=2.2*(gx-along*nx);ny-=2.2*(gy-along*ny);nz-=2.2*(gz-along*nz)
    const n=32767/(Math.hypot(nx,ny,nz)||1)
    nrm[4*v]=Math.round(nx*n);nrm[4*v+1]=Math.round(ny*n);nrm[4*v+2]=Math.round(nz*n)
    // The shirt, tie and cuffs of the suit are cotton, on their own corner of its tile.
    const u=uvs[2*v]!/65535*4%1,d=(1-uvs[2*v+1]!/65535)*4%1
    const linen=look.outfit==='male_elegantsuit01' && !bottom && isLinen(u,d)
    nrm[4*v+3]=(linen?FINISH.cotton:cloth[bottom?1:0])*STEP
    let shade=1+clamp(h*15,-.15,.1)
    // The shirt shades the trousers just under its hem; cuffs gather dust.
    if(bottom && Number.isFinite(hem))shade*=1-.3*smooth(hem-.07,hem,y)
    // A white shirt with a grey tie, whatever the colour of the suit.
    if(linen){col[3*v]=.74*shade;col[3*v+1]=.74*shade;col[3*v+2]=.72*shade}
    else tint(v,shade,shade,shade)
  }
  for(const a of [position,normal,colour,coords])a.needsUpdate=true
  return g
}

const SIZE=128,LAYERS=5
/** Repeating detail, about 0.6 mm per texel on cloth: normal in RG, shade in B, roughness in A. */
export function detailPixels(){
  const out=new Uint8Array(SIZE*SIZE*4*LAYERS)
  const wrap=(i:number)=>i&SIZE-1
  // Tileable value noise with px and py cells across the tile.
  const cells=(px:number,py:number,seed:number)=>{
    const r=seeded(seed),grid=Float32Array.from({length:px*py},()=>r()*2-1)
    const fade=(t:number)=>t*t*(3-2*t)
    return (x:number,y:number)=>{
      const a=x*px/SIZE,b=y*py/SIZE,i=Math.floor(a),j=Math.floor(b),u=fade(a-i),v=fade(b-j)
      const at=(i:number,j:number)=>grid[(j%py)*px+i%px]!
      return (at(i,j)*(1-u)+at(i+1,j)*u)*(1-v)+(at(i,j+1)*(1-u)+at(i+1,j+1)*u)*v
    }
  }
  const wave=(t:number)=>Math.cos(t*Math.PI*2)
  const grain=cells(128,128,3),fine=cells(64,64,5),soft=cells(16,16,7),broad=cells(6,6,11),slub=cells(64,10,13),weft=cells(10,64,17)
  // Height in texels, then the albedo shade around 1.
  const layers:readonly ((x:number,y:number)=>readonly [height:number,shade:number])[]=[
    // Knit: columns of small loops.
    (x,y)=>{const rib=wave(x/4),loop=wave(y/4+(x>>1&1)/2);return [.3*rib+.22*loop+.4*fine(x,y),1+.06*rib+.05*loop+.08*fine(x,y)+.07*grain(x,y)+.03*broad(x,y)]},
    // Denim: a diagonal twill with pale slubs.
    (x,y)=>{const twill=wave((x+y)/4);return [.42*twill+.3*fine(x,y),1+.13*twill+.2*slub(x,y)+.12*grain(x,y)+.03*broad(x,y)]},
    // Cotton and canvas: a plain weave with uneven threads.
    (x,y)=>{const weave=wave(x/4)*wave(y/4);return [.32*weave+.3*fine(x,y),1+.07*weave+.09*slub(x,y)+.09*weft(x,y)+.05*grain(x,y)]},
    // Wool: a small herringbone and flecks.
    (x,y)=>{const bone=wave((x%16<8?x+y:15-x%16+y)/8);return [.13*bone+.26*fine(x,y),1+.07*bone+.17*fine(x,y)+.13*grain(x,y)]},
    // Skin: pores and uneven colour.
    (x,y)=>[.09*fine(x,y)+.1*grain(x,y),1+.03*fine(x,y)+.04*soft(x,y)+.03*broad(x,y)],
  ]
  layers.forEach((layer,l)=>{
    const h=new Float32Array(SIZE*SIZE),s=new Float32Array(SIZE*SIZE)
    for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++)[h[y*SIZE+x],s[y*SIZE+x]]=layer(x,y) as [number,number]
    for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){
      const i=y*SIZE+x,o=4*(l*SIZE*SIZE+i)
      const dx=(h[y*SIZE+wrap(x+1)]!-h[y*SIZE+wrap(x-1)]!)/2,dy=(h[wrap(y+1)*SIZE+x]!-h[wrap(y-1)*SIZE+x]!)/2
      const n=1/Math.hypot(dx,dy,1)
      out[o]=Math.round(127.5-127.5*dx*n);out[o+1]=Math.round(127.5-127.5*dy*n)
      out[o+2]=clamp(Math.round(127.5*s[i]!),0,255)
      out[o+3]=clamp(Math.round(127.5-60*h[i]!),0,255)
    }
  })
  return out
}
let shared:DataArrayTexture|undefined
function detailMap(){
  if(shared)return shared
  const map=shared=new DataArrayTexture(detailPixels(),SIZE,SIZE,LAYERS)
  map.name='Tejidos y piel'
  map.wrapS=map.wrapT=RepeatWrapping
  map.magFilter=LinearFilter
  map.minFilter=LinearMipmapLinearFilter
  map.generateMipmaps=true
  map.anisotropy=4
  map.needsUpdate=true
  return map
}

// Three identifies attribute nodes by name alone and would hand back the
// three-component normal, whose fourth component reads as one.
class FinishNode extends AttributeNode{
  constructor(){super('normal','vec4')}
  override getHash(){return 'residentFinish'}
}
type Nodes={colorNode:unknown,normalNode:unknown,roughnessNode:unknown}
function finish(material:MeshStandardMaterial,repeat:number){
  const code=nodeObject(new FinishNode()).w.mul(32767/STEP).add(.5).floor()
  const on=code.greaterThan(.5).select(1,0),eye=code.greaterThan(5.5).select(1,0),cloth=on.mul(eye.oneMinus())
  const detail=texture(detailMap(),uv().mul(repeat)).depth(int(code.sub(1).clamp(0,LAYERS-1)))
  const nodes=material as unknown as Nodes,base=vec4(materialColor as never)
  nodes.colorNode=vec4(base.rgb.mul(mix(1,detail.b.mul(2),cloth)),base.a)
  nodes.normalNode=normalMap(vec3(detail.rg,1),vec2(cloth))
  // Moist eyes catch the light. Cloth and skin vary a little.
  nodes.roughnessNode=mix(materialRoughness.add(detail.a.sub(.5).mul(cloth).mul(.3)),.22,eye)
  // Three copies only its own properties, and copies must share the pipeline.
  Object.defineProperty(material,'clone',{configurable:true,
    value:()=>finish(MeshStandardMaterial.prototype.clone.call(material) as MeshStandardMaterial,repeat)})
  return material
}

/** Give the crowd's [face, clothing] materials the detail that refineGeometry asks for. */
export function refineMaterials(materials:readonly MeshStandardMaterial[]){
  // The face atlas carries no tints, so its colours were not read before.
  const [face,clothes]=materials
  if(!face || !clothes)throw new Error('Expected the face and clothing materials')
  face.vertexColors=true
  finish(face,24)
  finish(clothes,64)
}

/** Free the shared detail texture with the crowd. */
export function disposeWardrobe(){
  shared?.dispose()
  shared=undefined
}

/** A crowd resident's ID: their place in the fixed cast and their portrait. */
export const residentId=(index:number,look:Look)=>`resident.${index}.${FACES[look.face]?.id??look.face}`

/** What each member of a cast wears. New residents are appended to it, so existing ones never change. */
export function castWardrobe(cast:readonly Look[]){
  const seen=new Set<number>()
  const worn=cast.map((look,i)=>{
    const id=residentId(i,look),again=seen.has(look.face)
    seen.add(look.face)
    return {id,look:refineLook(look,id,again)}
  })
  return {
    look:(i:number)=>worn[i]!.look,
    finish:(i:number,g:BufferGeometry)=>refineGeometry(g,worn[i]!.look,worn[i]!.id),
  }
}
