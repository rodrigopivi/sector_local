import {parcels} from '../../mercaderes/frontages'
import {marketFloor} from '../../mercaderes/route'
import type {DisplayStock} from '../../mercaderes/build'
import {toWorld,type ResolvedScene,type ResolvedAnchor} from '../resolve'
import {PackError} from '../validate'

/** City-owned pilot binding. No geometry, parcel selectors or transforms are
 * accepted as scenario parameters. Use stock in the existing market build. */
export interface PilotFrontage {
  readonly stock:DisplayStock
  readonly entrance:ResolvedAnchor
  readonly counter:ResolvedAnchor
  readonly lookAt:ResolvedAnchor
}

function invalid(path:string,detail:string):never {
  throw new PackError('frontage',path,detail)
}

function anchor(scene:ResolvedScene,id:string,owner:string|null) {
  const matches=scene.anchors.filter(a=>a.id===id)
  const a=matches[0]
  if(!a || matches.length!==1 || a.owner!==owner || a.frame!==(owner?'local':'world'))
    invalid('/anchors/'+id,'Expected one anchor with the measured owner and frame')
  return a
}

export const marketSite={parcels,ground:marketFloor}
export type MarketSite=Readonly<typeof marketSite>

function verify(ground:MarketSite['ground'],a:ResolvedAnchor,point:{x:number,z:number,yaw:number},radius:number,height?:number){
  const floor=height===undefined?ground(point.x,point.z):null
  const y=height??floor
  if(y==null || a.ground!==floor || a.clearanceM!==radius ||
     a.x!==point.x || a.z!==point.z || a.y!==y || a.yaw!==point.yaw)
    invalid('/anchors/'+a.id,'Placement differs from the measured pilot')
}

export function bindFrontage(scene:ResolvedScene,site:MarketSite=marketSite):PilotFrontage {
  if(scene.cityId!=='arequipa' || scene.packId!=='pilot.mercaderes' || scene.generatorVersion!==1)
    invalid('/packId','Expected the Arequipa Mercaderes pilot')
  const fronts=scene.records.filter(r=>r.kind==='frontage')
  const shop=fronts[0]
  if(!shop || fronts.length!==1 || shop.id!=='shop.pilot' || shop.family!=='display' ||
     shop.anchor!=='market.north.pilot') invalid('/records','Expected one pilot display')
  const at='/records/'+shop.id
  for(const field of Object.keys(shop.params)){
    if(field!=='seed' && field!=='finish') invalid(at+'/'+field,'Only stock can vary')
  }
  const {seed,finish}=shop.params
  if(finish!=='stone') invalid(at+'/finish','Keep the existing stone finish')
  if(typeof seed!=='number'||!Number.isInteger(seed)||seed<0||seed>0xffffffff)
    invalid(at+'/seed','Expected uint32 stock seed')

  const matches=site.parcels.filter(p=>p.block===1 && p.side==='north' && p.start===116.6 && p.end===129)
  const parcel=matches[0]
  if(!parcel || matches.length!==1 || parcel.style!=='display')
    invalid(at+'/anchor','The approved display parcel is missing or ambiguous')

  // GEN_31 stores the measured in-game origin to millimetres and yaw to 0.0001 rad.
  const origin=anchor(scene,shop.anchor,null)
  verify(site.ground,origin,{x:parcel.x,z:+parcel.z.toFixed(3),yaw:+Math.atan2(-parcel.nx,-parcel.nz).toFixed(4)},0)
  const t=shop.transform
  if(!t || t.x!==origin.x || t.y!==origin.y || t.z!==origin.z || t.yaw!==origin.yaw)
    invalid(at+'/transform','Display must occupy its city parcel')

  const entrance=anchor(scene,'shop.pilot.entry',shop.id)
  const counter=anchor(scene,'shop.pilot.counter',shop.id)
  const lookAt=anchor(scene,'keeper.pilot.gaze','keeper.pilot')
  verify(site.ground,entrance,toWorld(origin,{x:0,z:-2,yaw:0}),.6)
  verify(site.ground,counter,toWorld(origin,{x:1.8,z:-.95,yaw:0}),.6)
  const keeper=scene.records.find(r=>r.id===lookAt.owner)
  if(keeper?.kind!=='resident' || keeper.anchor!==counter.id)
    invalid('/anchors/'+lookAt.id,'Gaze must follow the counter resident')
  verify(site.ground,lookAt,counter,0,counter.y+1.58)

  // GEN_32 expects the authored stock seed, not a second hash of that seed.
  return {stock:{parcel,seed},entrance,counter,lookAt}
}
