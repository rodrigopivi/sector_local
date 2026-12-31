import {bayLayout} from '../../bays'
import {frontage,portalDimensions,stairPlan} from '../../portalStairs'

type Point={x:number,y:number,z:number}
// SL_24. The second floor of the Portal de la Municipalidad and the way up from the plaza.
const {floor}=portalDimensions,edge=frontage('Municipal'),count=portalDimensions.bays.Municipal
const {centers,pitch}=bayLayout(edge.length,count,floor),stair=stairPlan(centers,pitch,floor)
const at=(x:number,z:number,y:number):Point=>({...edge.world(x,z),y})
const up=floor+.1
/** Entry of the stairs, their landing, and the arch from which every flock can be seen. */
export const way={
  stairs:at(stair.x-stair.lane,-4.9,.1),
  landing:at(stair.x,stair.back-1,up),
  arcade:at(stair.x,-3,up),
  post:at(stair.x+1.9,-1.05,up),
}
/** Is somebody on the open gallery, behind the railing? */
export function onGallery(p:Point){
  const q=edge.local(p)
  return Math.abs(p.y-up)<.4&&q.z>-4.7&&q.z<0&&Math.abs(q.x)<edge.length/2
}
/** The pillars between the arches of this portal go up through both floors. Upstairs they are slimmer. */
export const pillar=(b:{x:number,z:number,w:number})=>{
  const q=edge.local(b)
  return Math.abs(q.z)<.2&&Math.abs(q.x)<edge.length/2&&b.w<1
}
/** The stairs go on to the roof. Is somebody already higher than the gallery? */
export const tooHigh=(p:Point)=>p.y>up+.6
/** SL_59. The way back down to the plaza, or undefined once the player is out of the portal. */
export function back(p:Point){
  const q=edge.local(p),behind=q.z<-4.7
  if(p.y>floor-.2){
    if(!behind&&Math.abs(q.x-stair.x)>stair.lane/2+.1)return way.arcade
    const down=behind&&Math.abs(q.x-stair.x+stair.lane)<stair.lane/2+.1
    return down||Math.hypot(p.x-way.landing.x,p.z-way.landing.z)<1.2?way.stairs:way.landing
  }
  return behind||p.y>.7?way.stairs:undefined
}
/** Next place to walk to, or undefined at the railing. */
export function next(p:Point){
  if(onGallery(p))return undefined
  if(tooHigh(p))return way.landing
  const q=edge.local(p),behind=q.z<-4.7
  if(p.y>floor-.2)return Math.abs(q.x-stair.x)<stair.lane/2+.1?way.arcade:way.landing
  return behind&&Math.abs(q.x-stair.x+stair.lane)<stair.lane/2+.1?way.landing:way.stairs
}

/** SL_66. The same stairs go on to the roof. */
const top=2*floor+.1
export const roofWay={
  stairs:way.stairs,landing:way.landing,
  flight:at(stair.x+stair.lane,-6.7,top),
  post:at(stair.x-1.9,-.98,top),
}
/** The parapet itself, for bullets and sight. */
export const parapet={...edge.world(0,-.15),w:edge.length/2,d:.17,c:Math.cos(edge.yaw),s:Math.sin(edge.yaw),top:2*floor+.79}
/** Is somebody right at the parapet of the roof? Farther back it hides the near half of the plaza. */
export function onRoof(p:Point){
  const q=edge.local(p)
  return Math.abs(p.y-top)<.4&&q.z>-1.3&&q.z<.3&&Math.abs(q.x)<edge.length/2
}
/** Next place to walk to, or undefined on the roof. */
export function nextToRoof(p:Point){
  if(onRoof(p))return undefined
  const q=edge.local(p),behind=q.z<-4.7
  if(p.y>floor+.6)return q.z>-8?roofWay.post:roofWay.flight
  if(p.y>floor-.2)return Math.hypot(p.x-way.landing.x,p.z-way.landing.z)<1.5||behind&&q.x>stair.x+stair.lane/2-.1?roofWay.flight:way.landing
  return behind&&Math.abs(q.x-stair.x+stair.lane)<stair.lane/2+.1?way.landing:way.stairs
}
/** Part of this portal, on which the shooter stands. Its walls have no top and must not stop a bullet from the roof. */
export const ownWall=(b:{x:number,z:number})=>{const q=edge.local(b);return q.z<1.5&&Math.abs(q.x)<edge.length/2+1}
