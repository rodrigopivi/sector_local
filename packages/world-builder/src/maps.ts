// Readers of common map formats. They take text the caller already has and
// turn it into lines and grids in world metres. Nothing here loads anything.
import {fail,parseDocument,pointer} from 'gen-core'
import type {XZ} from './units.ts'
import {checkGrid,type HeightGrid,type Source} from './terrain.ts'

export interface Plane {
  toWorld(longitude:number,latitude:number):XZ
  toMap(x:number,z:number):readonly [longitude:number,latitude:number]
}
export interface PlaneOptions {
  /** The place that becomes x 0, z 0. Degrees, WGS 84. */
  readonly longitude:number,readonly latitude:number
  /** How far the world is turned: true north lies at this yaw. Radians. */
  readonly north?:number
  /** Metres for one degree. Worked out from the latitude when left out. */
  readonly metres?:{readonly longitude:number,readonly latitude:number}
}
/** A flat map around one place. Good for a town. Over 10 km from the origin the bend of the earth shows. */
export function plane({longitude,latitude,north=0,metres}:PlaneOptions):Plane {
  if (!(Math.abs(longitude)<=180 && Math.abs(latitude)<=85)) fail('map','','Expected degrees, longitude first')
  const f=latitude*Math.PI/180,c=Math.cos(north),s=Math.sin(north)
  const lon=metres?.longitude??111412.84*Math.cos(f)-93.5*Math.cos(3*f)+.118*Math.cos(5*f)
  const lat=metres?.latitude??111132.954-559.822*Math.cos(2*f)+1.175*Math.cos(4*f)
  return {
    toWorld(o,a) { const e=(o-longitude)*lon,n=(a-latitude)*lat; return [c*e-s*n,-s*e-c*n] },
    toMap(x,z) { return [longitude+(c*x-s*z)/lon,latitude+(-s*x-c*z)/lat] },
  }
}

export interface MapLine {readonly id:string,readonly points:readonly XZ[],readonly closed:boolean,readonly tags:{readonly [name:string]:unknown},readonly source:Source}
/** Lines and outer rings of a GeoJSON FeatureCollection, longitude first. Points and holes are left out. */
export function readGeoJson(text:string,on:Plane,source:Source,maxBytes=8*1024*1024):MapLine[] {
  const data=parseDocument(text,maxBytes) as {type?:unknown,features?:unknown}
  if (data?.type!=='FeatureCollection' || !Array.isArray(data.features)) fail('map','','Expected a FeatureCollection')
  const out:MapLine[]=[]
  ;(data.features as {id?:unknown,properties?:unknown,geometry?:{type?:unknown,coordinates?:unknown}|null}[]).forEach((f,i)=>{
    const at=pointer('features',i),g=f?.geometry,name=String(f?.id??i),tags=(f?.properties??{}) as MapLine['tags']
    const add=(list:unknown,where:string,closed:boolean,part:string)=>{
      if (!Array.isArray(list) || list.length<2) fail('map',where,'Expected at least two points')
      const points=(list as unknown[]).map((p,k)=>{
        if (!Array.isArray(p) || !Number.isFinite(p[0]) || !Number.isFinite(p[1]) || Math.abs(p[0] as number)>180 || Math.abs(p[1] as number)>90) fail('map',where+pointer(k),'Expected [longitude, latitude]')
        return on.toWorld((p as number[])[0]!,(p as number[])[1]!)
      })
      out.push({id:name+part,points:closed?points.slice(0,-1):points,closed,tags,source})
    }
    const c=g?.coordinates as unknown[],where=at+'/geometry/coordinates'
    if (g?.type==='LineString') add(c,where,false,'')
    else if (g?.type==='Polygon') add(c?.[0],where+'/0',true,'')
    else if (g?.type==='MultiLineString' && Array.isArray(c)) c.forEach((l,k)=>add(l,where+pointer(k),false,'/'+k))
    else if (g?.type==='MultiPolygon' && Array.isArray(c)) c.forEach((l,k)=>add((l as unknown[])?.[0],where+pointer(k,0),true,'/'+k))
  })
  return out
}

/** An Esri ASCII grid whose units are metres east and north. `origin` is the place of the grid that becomes x 0, z 0; `datum` is the height that becomes 0. */
export function readAsciiGrid(text:string,{origin,datum=0,source,error=null}:{readonly origin:readonly [east:number,north:number],readonly datum?:number,readonly source:Source,readonly error?:number|null}):HeightGrid {
  const words=text.trim().split(/\s+/),head:Record<string,number>={}
  let k=0
  for (;/^[a-z_]+$/i.test(words[k]??'');k+=2) head[words[k]!.toLowerCase()]=Number(words[k+1])
  const {ncols=0,nrows=0,cellsize=0,nodata_value:none=-9999}=head,centre='xllcenter' in head
  const west=centre?head.xllcenter!:head.xllcorner!+cellsize/2,south=centre?head.yllcenter!:head.yllcorner!+cellsize/2
  if (!(Number.isInteger(ncols) && Number.isInteger(nrows) && ncols>1 && nrows>1 && cellsize>0 && Number.isFinite(west) && Number.isFinite(south))) fail('map','','Expected ncols, nrows, a corner and cellsize')
  if (words.length-k!==ncols*nrows) fail('map','',`Expected ${ncols*nrows} heights, found ${words.length-k}`)
  // The first row of the file is the northern one, which has the lowest z.
  const grid:HeightGrid={source,error,
    x:Array.from({length:ncols},(_,i)=>west+i*cellsize-origin[0]),z:Array.from({length:nrows},(_,j)=>origin[1]-(south+(nrows-1-j)*cellsize)),
    heights:Array.from({length:nrows},(_,j)=>Array.from({length:ncols},(_,i)=>{
      const v=Number(words[k+j*ncols+i])
      return v===none ? null : v-datum
    }))}
  checkGrid(grid)
  return grid
}
