import {BoxGeometry,Mesh,MeshStandardMaterial,Vector3,type Object3D} from 'three/webgpu'
import {text as tr} from '../../../language'
import type {setupWalk} from '../../../walk'
import type {Resident} from '../../../residents/resident'
import {BODY} from '../../../riding'
import type {Block} from '../../../traversal'

// SL_48. A delivery: the player walks up to the client, they shake hands, the package goes from one hand to the other,
// and both say something. The mission decides when it begins and what follows.

/** Metres between two people who shake hands. */
export const APART=.68
/** Seconds of the handshake: reach out, hold, let go. */
const REACH=.55,HOLD=1.5,DROP=.6
type Spot={x:number,z:number}
export type Line={who:'client'|'player',text:string}

export const names=['Lucho','Luna','Nando','Toño'] as const
/** What is said at each delivery. The last words tell where to go next. */
export const talk=(leg:number):readonly Line[]=>([
  [{who:'client',text:tr('¡Buena, causa! ¿Tú eres el nuevo del Express?','Hey, brother! Are you the new one from the Express?')},
    {who:'player',text:tr('El mismo. Aquí está tu encomienda, bien cerrada. No sé qué lleva, ni pregunto.','That is me. Here is your parcel, still sealed. I do not know what is inside, and I do not ask.')},
    {who:'client',text:tr('Mejor así. ¡Bendiciones! El siguiente es en Santa Catalina, por la calle Moral.','Better that way. Blessings! The next one is in Santa Catalina, along Calle Moral.')}],
  [{who:'client',text:tr('¡Llegaste! Qué linda energía traes.','You made it! What lovely energy you bring.')},
    {who:'player',text:tr('Es de tanto correr. Aquí está lo tuyo.','That is all the running. Here is yours.')},
    {who:'client',text:tr('Paz, corazón. Ahora ve a la calle Jerusalén, hacia el este.','Peace, dear. Now go to Calle Jerusalén, to the east.')}],
  [{who:'client',text:tr('Al fin, hermano. Ya me quedaba sin inspiración.','At last, brother. I was running out of inspiration.')},
    {who:'player',text:tr('Entonces compón algo bueno. Me falta uno.','Then write something good. I have one left.')},
    {who:'client',text:tr('Está al fondo de Mercaderes. Ojo: conoce a todos los policías.','He is far down Mercaderes. Careful: he knows every police officer.')}],
  // SL_75. Toño is a policeman. He says what the parcels were, and warns about the cartels and El Inframundo.
  [{who:'client',text:tr('Hola. Tranquilo, no corras: soy policía. Entiendo que estás de repartidor para un grupo que vende weed.','Hello. Easy, do not run: I am a police officer. I understand that you deliver for a group that sells weed.')},
    {who:'client',text:tr('Hay carteles que controlan el centro de la ciudad. Debes tener cuidado con lo que haces.','There are cartels that control the centre of the city. You must be careful with what you do.')},
    {who:'player',text:tr('Yo no sabía nada de lo que había en estos paquetes.','I knew nothing about what was in these parcels.')},
    {who:'client',text:tr('Sí, ya sé que tú no has hecho nada malo. Pero ahora los carteles te están buscando. Te has metido en un problema, así que ten mucho cuidado.','Yes, I know that you have done nothing wrong. But now the cartels are looking for you. You are in trouble, so be very careful.')},
    {who:'client',text:tr('Y otra cosa: anoche vi hombres con túnicas entrar en El Inframundo, la discoteca en el sótano de una casona de Santa Catalina. Yo no te dije nada.','And one more thing: last night I saw men in robes go into El Inframundo, the nightclub in the basement of an old house on Santa Catalina. You did not hear it from me.')}],
] satisfies readonly (readonly Line[])[])[leg]!
/** SL_75. The recording of each line: the client in order, and `p` for the player, who speaks once in each meeting. */
export const recordings=(leg:number)=>{let n=0;return talk(leg).map(l=>'m04-'+(leg+1)+(l.who==='player'?'p':'abcd'[n++]!))}
/** Seconds to read some words. */
export const reading=(text:string)=>Math.max(1.9,.7+text.length*.052)

const smooth=(t:number)=>{const k=Math.max(0,Math.min(1,t));return k*k*(3-2*k)}
/** How far a hand is out at a time of the handshake, and how high it is shaken, in metres. */
export function grip(t:number){
  const hold=t-REACH
  return {weight:smooth(t/REACH)*(1-smooth((hold-HOLD)/DROP)),lift:hold>0&&hold<HOLD?.028*Math.sin(hold/HOLD*Math.PI*6)*Math.sin(hold/HOLD*Math.PI):0,
    given:t>REACH+HOLD*.6,over:t>=REACH+HOLD+DROP}
}
/** Where the player stands before a client: where they come from if it is free, or else the nearest free side. */
export function before(client:Spot,from:Spot&{y:number},all:readonly Block[]){
  const blocks=all.filter(b=>b.top>from.y+.25&&Math.hypot(b.x-client.x,b.z-client.z)<3+Math.hypot(b.w,b.d))
  const base=Math.atan2(from.x-client.x,from.z-client.z)
  for(const turn of [0,.4,-.4,.8,-.8,1.2,-1.2,1.7,-1.7,2.3,-2.3,Math.PI]){
    const a=base+turn,p={x:client.x+Math.sin(a)*APART,z:client.z+Math.cos(a)*APART}
    if(blocks.every(b=>{const x=p.x-b.x,z=p.z-b.z;return Math.max(Math.abs(b.c*x-b.s*z)-b.w,Math.abs(b.s*x+b.c*z)-b.d)>.3}))return p
  }
  return {x:client.x+Math.sin(base)*APART,z:client.z+Math.cos(base)*APART}
}

/** The small package, in brown paper. */
export function parcel(){
  const geometry=new BoxGeometry(.085,.03,.06),material=new MeshStandardMaterial({color:0x9a6a3c,roughness:.9}),made:Mesh[]=[]
  return {make(){const m=new Mesh(geometry,material);m.name='Package';m.castShadow=true;made.push(m);return m},
    dispose(){for(const m of made)m.removeFromParent();geometry.dispose();material.dispose()}}
}

export function meet(walk:ReturnType<typeof setupWalk>,client:Resident,at:{x:number,y:number,z:number},leg:number,height:number,box:Mesh,blocks:readonly Block[],still:boolean,heard=()=>false){
  const spot=before(at,walk.feet!,blocks),hand=new Vector3(),own=walk.character.getObjectByName('elbowR')!,theirs=client.mesh.skeleton.bones.find(b=>b.name==='elbowR')!
  const middle={x:(spot.x+at.x)/2,z:(spot.z+at.z)/2},away=Math.hypot(spot.x-at.x,spot.z-at.z),dx=(at.x-spot.x)/away,dz=(at.z-spot.z)/away
  const lines=talk(leg).length,files=recordings(leg)
  let line=0,shown=0,shake=-1,wait=0,given=false,done=false
  walk.lead({...spot,face:at})
  // In the hand, before the fingers.
  box.position.set(0,-BODY.forearm-.02,-.01);box.rotation.set(0,0,Math.PI/2)
  function finish(){
    if(done)return
    done=true
    give()
    client.reach(null,0)
    walk.lead(undefined)
  }
  function give(){
    if(given)return
    given=true
    theirs.add(box as Object3D);box.visible=true
  }
  function update(dt:number){
    if(done)return
    const feet=walk.feet
    if(!feet||!walk.onFoot){finish();return}
    shown+=dt
    if(shake<0){
      wait+=dt
      const turned=Math.abs(Math.atan2(Math.sin(client.state.yaw-Math.atan2(dx,dz)),Math.cos(client.state.yaw-Math.atan2(dx,dz))))<.3
      if(Math.hypot(feet.x-spot.x,feet.z-spot.z)<.07&&turned&&!walk.leading||wait>3.5){shake=0;own.add(box as Object3D);box.visible=false}
    }else if(!grip(shake).over){
      shake+=dt
      const {weight,lift,given:now}=grip(shake),y=feet.y+1+(height-1.65)*.25+(still?0:lift)
      // Whoever could not come near keeps the hand to themselves.
      const near=Math.hypot(feet.x-at.x,feet.z-at.z)<1.15?weight:0
      // Each hand a little to its own right, palm to palm.
      hand.set(middle.x+dz*-.022,y,middle.z+dx*.022)
      walk.reach(hand,near)
      client.reach({x:middle.x+dz*.022,y,z:middle.z-dx*.022},near)
      if(weight>.15)box.visible=true
      if(now)give()
      if(grip(shake).over)client.reach(null,0)
    }
    // Nobody is cut short, unless the player goes on.
    if(shown>reading(talk(leg)[line]!.text)&&(!heard()||shown>20)&&(line<lines-1||shake>=0&&grip(shake).over))next()
  }
  /** The next words. The meeting ends after the last, and not before the hands are free. */
  function next(){
    if(line<lines-1){line++;shown=0}
    else if(shake>=0&&grip(shake).over)finish()
  }
  return {update,next,cancel:finish,get line(){return talk(leg)[line]!},
    /** Its recording. */
    get voice(){return files[line]!},get last(){return line===lines-1},get done(){return done},
    /** For tests: where the two hands should meet. */
    get middle(){return middle},get shaking(){return shake>=0&&!grip(shake).over}}
}
export type Meeting=ReturnType<typeof meet>
