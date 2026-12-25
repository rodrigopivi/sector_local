// Finished shapes as plain arrays, ready for any renderer, a worker or a file.
import {REACH,snap,type XYZ,type XZ} from './units.ts'
import {fail} from 'gen-core'
import type {PlacedHouse} from './frontage.ts'
import type {StreetPlan} from './streets.ts'

export interface Part {
  /** What the triangles belong to, such as a house or the kerb of a street. */
  readonly feature:string
  /** First entry of `index`, and how many. */
  readonly start:number,readonly count:number
}
/** One draw call. The caller owns the arrays and may transfer their buffers. */
export interface Mesh {
  /** A name from the style or the street. The game decides what it looks like. */
  readonly material:string
  /** Three numbers for each corner, relative to `origin` of the result. */
  readonly position:Float32Array<ArrayBuffer>
  readonly normal:Int8Array<ArrayBuffer>
  readonly index:Uint16Array<ArrayBuffer>|Uint32Array<ArrayBuffer>
  readonly parts:readonly Part[]
}
export interface Box {readonly min:XYZ,readonly max:XYZ}
export interface Shapes {
  readonly origin:XYZ
  /** In world metres, or undefined when nothing was added. */
  readonly bounds:Box|undefined
  readonly meshes:readonly Mesh[]
}
/** Every buffer of a result, for `postMessage(result,buffersOf(result))`. Afterwards the sender has none of them. */
export const buffersOf=(s:Shapes):ArrayBuffer[]=>s.meshes.flatMap(m=>[m.position.buffer,m.normal.buffer,m.index.buffer])

export interface Sculptor {
  /** A flat piece whose corners turn counter-clockwise seen from outside. */
  piece(material:string,feature:string,corners:readonly XYZ[]):void
  finish():Shapes
}
/** Collects flat pieces, one mesh for each material. */
export function sculptor(origin:XYZ=[0,0,0]):Sculptor {
  const by=new Map<string,Map<string,XYZ[][]>>(),min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity]
  return {
    piece(material,feature,corners) {
      const features=by.get(material)??new Map<string,XYZ[][]>(),list=features.get(feature)??[],snapped=corners.map(p=>p.map((v,k)=>{
        const w=snap(v)
        if (!(Math.abs(w-origin[k]!)<=REACH)) fail('shape','',`${feature} is farther than ${REACH} m from the origin of its shape`)
        min[k]=Math.min(min[k]!,w);max[k]=Math.max(max[k]!,w)
        return w
      }) as unknown as XYZ)
      list.push(snapped);features.set(feature,list);by.set(material,features)
    },
    finish() {
      const meshes=[...by].sort((a,b)=>a[0]<b[0]?-1:1).map(([material,features])=>{
        const pieces=[...features.values()].flat(),corners=pieces.reduce((n,p)=>n+p.length,0),entries=pieces.reduce((n,p)=>n+(p.length-2)*3,0)
        const position=new Float32Array(corners*3),normal=new Int8Array(corners*4),index=corners<65536?new Uint16Array(entries):new Uint32Array(entries),parts:Part[]=[]
        let c=0,e=0
        for (const [feature,list] of features) {
          const start=e
          for (const p of list) {
            // Newell's method: right for any flat piece, whichever corners lie in one line.
            const n=[0,0,0]
            p.forEach((a,i)=>{ const b=p[(i+1)%p.length]!;for (let k=0;k<3;k++) n[k]!+=(a[(k+1)%3]!-b[(k+1)%3]!)*(a[(k+2)%3]!+b[(k+2)%3]!) })
            const l=Math.hypot(...n)||1
            p.forEach((a,i)=>{ for (let k=0;k<3;k++) { position[(c+i)*3+k]=a[k]!-origin[k]!;normal[(c+i)*4+k]=Math.round(n[k]!/l*127) } })
            for (let i=1;i<p.length-1;i++) { index[e++]=c;index[e++]=c+i;index[e++]=c+i+1 }
            c+=p.length
          }
          parts.push({feature,start,count:e-start})
        }
        return {material,position,normal,index,parts}
      })
      return {origin,meshes,bounds:meshes.length?{min:min as unknown as XYZ,max:max as unknown as XYZ}:undefined}
    },
  }
}

/** Roads, sidewalks, kerbs and steps. The surface is the material. */
export function shapeStreets(to:Sculptor,plan:Pick<StreetPlan,'floors'|'faces'>) {
  for (const f of [...plan.floors,...plan.faces]) to.piece(f.surface,f.feature,f.corners)
}

export interface HouseLook {
  /** How deep doors and windows lie in the wall. */
  readonly reveal?:number
  /** Names of the materials that do not come from the style. */
  readonly materials?:{readonly [K in 'door'|'window'|'shop'|'roof'|'balcony']?:string}
}
/** Walls with real openings, recessed doors and panes, balconies, a flat roof. A house replaced by a model gives nothing. */
export function shapeHouse(to:Sculptor,house:PlacedHouse,{reveal=.22,materials={}}:HouseLook={}) {
  const {design,id,floor,solid}=house,wall=design.wall,name=(k:keyof NonNullable<HouseLook['materials']>)=>materials[k]??k
  if (design.model) return
  house.walls.forEach(w=>{
    const ux=(w.right[0]-w.left[0])/w.width,uz=(w.right[2]-w.left[2])/w.width
    const at=(u:number,y:number,v=0):XYZ=>[w.left[0]+ux*u+w.out[0]*v,y,w.left[2]+uz*u+w.out[1]*v]
    // The whole wall is cut along the lines of all its openings, so all corners meet and no light shows through.
    const cuts=(list:readonly number[])=>[...new Set(list.map(snap))].sort((a,b)=>a-b),us=cuts([0,w.width,...w.openings.flatMap(o=>[o.left,o.right])]),ys=cuts([solid.from,solid.to,...w.openings.flatMap(o=>[floor+o.bottom,floor+o.top])])
    for (let j=1;j<ys.length;j++) for (let i=1;i<us.length;i++) {
      const [a,b,c,d]=[us[i-1]!,us[i]!,ys[j-1]!,ys[j]!],u=(a+b)/2,y=(c+d)/2-floor
      if (w.openings.some(o=>u>o.left && u<o.right && y>o.bottom && y<o.top)) continue
      to.piece(wall,id,[at(a,c),at(b,c),at(b,d),at(a,d)])
    }
    for (const o of w.openings) {
      const {left:a,right:b}=o,c=floor+o.bottom,d=floor+o.top,v=-reveal
      to.piece(wall,id,[at(a,c),at(a,c,v),at(b,c,v),at(b,c)].reverse());to.piece(wall,id,[at(a,d),at(a,d,v),at(b,d,v),at(b,d)])
      to.piece(wall,id,[at(a,c),at(a,c,v),at(a,d,v),at(a,d)]);to.piece(wall,id,[at(b,d),at(b,d,v),at(b,c,v),at(b,c)])
      to.piece(name(o.kind),`${id}/${o.id}`,[at(a,c,v),at(b,c,v),at(b,d,v),at(a,d,v)])
      if (o.balcony) {
        const l=Math.max(0,a-.25),r=Math.min(w.width,b+.25),base=floor+o.floor*design.storey
        for (const [y0,y1,v0,v1] of [[base-.14,base,0,.8],[base,base+.95,.74,.8]] as const) {
          const box=(p:XYZ[])=>to.piece(name('balcony'),`${id}/${o.id}`,p)
          box([at(l,y0,v1),at(r,y0,v1),at(r,y1,v1),at(l,y1,v1)]);box([at(r,y0,v0),at(l,y0,v0),at(l,y1,v0),at(r,y1,v0)])
          box([at(l,y0,v0),at(l,y0,v1),at(l,y1,v1),at(l,y1,v0)]);box([at(r,y0,v1),at(r,y0,v0),at(r,y1,v0),at(r,y1,v1)])
          box([at(l,y1,v1),at(r,y1,v1),at(r,y1,v0),at(l,y1,v0)]);box([at(l,y0,v0),at(r,y0,v0),at(r,y0,v1),at(l,y0,v1)])
        }
      }
    }
  })
  const {ring,from,to:top}=solid,n=house.walls.length,up=(p:XZ,y:number):XYZ=>[p[0],y,p[1]]
  for (let i=n;i<ring.length;i++) { const a=ring[i]!,b=ring[(i+1)%ring.length]!;to.piece(wall,id,[up(a,from),up(b,from),up(b,top),up(a,top)]) }
  // The back of a lot repeats its front, so the roof is a row of four-cornered pieces.
  for (let i=0;i<n;i++) to.piece(name('roof'),id,[ring[i]!,ring[i+1]!,ring[ring.length-2-i]!,ring[ring.length-1-i]!].map(p=>up(p,top)))
}
