import type {Preparation} from 'gen-core'
import {text as tr} from '../../language'
import {cafeSite} from '../../interiors/layout'
import {looks} from '../../residentLooks'
import {createResident,ownShared,sharedFrom,type Resident} from '../../residents/resident'
import {allThresholds,type Block} from '../../traversal'
import type {setupWalk} from '../../walk'
import type {PlazaHost} from './cleanPlaza'
import type {openingSession} from './opening'

// SL_53. The way into M03: the tourist gives the address, and don Beto waits behind the bar of the café on Pasaje de la Catedral.

/** Where the player talks to him, at the bar between the pastries and the coffee machine. */
export const counter=Object.freeze({x:11.05,y:cafeSite.y,z:-131.45})
export const barman=Object.freeze({x:12.66,y:cafeSite.y,z:-131.45,yaw:Math.PI/2})
/** Metres from which he is made, from which the card says how to get in, and from which the door opens. */
const NEAR=45,DOOR=11,OPEN=24

/** What he says before the rules, one line for each key. */
export const words=():readonly string[]=>[
  tr('«Así que tú eres quien tumbó al carterista de un solo golpe. Pasa, te estaba esperando.»','“So you are the one who floored the pickpocket with a single punch. Come in, I was waiting for you.”'),
  tr('«Atrás del café hay un patio, y en el patio, un ring. Esta noche pelean El Zurdo, La Roca y El Rayo. Si los tumbas a los tres, el dinero es tuyo.»','“Behind the café there is a courtyard, and in the courtyard, a ring. Tonight Lefty, Rock and Lightning fight. Knock out all three and the money is yours.”'),
  tr('«Escucha bien: cúbrete cuando ataquen y responde enseguida. Si pierdes, te levantas y peleas otra vez contra el mismo. Aquí tienes los golpes.»','“Listen well: guard when they attack and strike right back. If you lose, you get up and fight the same one again. Here are the moves.”'),
]

/** SL_64. The recording of each line. */
export const recordings=['m03-beto-1','m03-beto-2','m03-beto-3'] as const

/** Don Beto and the card that leads to him. `busy` hides the card: in the ring, or once it is won. */
export function invitation(walk:ReturnType<typeof setupWalk>,session:ReturnType<typeof openingSession>,host:PlazaHost,scope:Preparation,busy:()=>boolean,reduced:()=>boolean){
  let beto:Resident|undefined,assets:ReturnType<typeof ownShared>|undefined,failed=false,greeted=false,opened=false
  const card=document.createElement('section')
  card.className='clean-plaza invitation'
  card.dataset.state='away'
  card.hidden=true
  card.innerHTML='<div class="brief"><div><small></small><strong></strong><span role="status"></span></div></div>'
  document.body.append(card)
  const [label,title,hint]=['small','strong','span'].map(s=>card.querySelector<HTMLElement>(s)!) as [HTMLElement,HTMLElement,HTMLElement]
  const put=(e:HTMLElement,value:string)=>{if(e.textContent!==value)e.textContent=value}
  scope.defer(()=>{card.remove();beto?.dispose();assets?.dispose()})
  function stage(){
    if(beto||failed||session.distance()>NEAR)return
    const data=host.data(),lent=data&&sharedFrom(host.residents,data)
    if(!lent||!host.residents.ready)return
    try{
      assets=ownShared(lent)
      const men=looks(60,23).filter(l=>l.sex&&l.age>=45&&!l.hat),look=men[0]??looks(60,23).find(l=>l.sex)!
      beto=createResident({id:'ring.host',look:{...look,style:'plain',top:0xe9e2d2,bottom:0x26282d},transform:barman,gesture:'nod',idleLook:true,seeds:{idle:153}},assets.shared,{reduced})
      host.scene.add(beto.root)
    }catch(e){failed=true;console.warn('M03',e)}
  }
  function update(dt:number){
    const {feet}=walk,far=session.distance(),show=!!feet&&!walk.paused&&!busy()&&!session.near()
    if(card.hidden===show)card.hidden=!show
    if(show){
      put(label,tr('Misión 3','Mission 3')+'  ·  '+Math.ceil(far)+' m')
      put(title,tr('El círculo de peleas','The fight circle'))
      put(hint,far<DOOR?tr('Es aquí. Entra por la puerta abierta y habla con don Beto en la barra.','This is it. Walk in through the open door and talk to don Beto at the bar.'):
        tr('Te esperan en el café del Pasaje de la Catedral, detrás de la Catedral. Sigue el punto amarillo del mapa.','They expect you in the café on Pasaje de la Catedral, behind the Cathedral. Follow the yellow dot on the map.'))
    }
    if(!feet||walk.paused)return
    // The open door and its light show which house it is. Whoever closes it finds it closed.
    if(!opened&&far<OPEN&&!busy()){
      opened=true
      const door=allThresholds().find(p=>p.ground(counter)!==undefined)
      if(door&&!door.open)door.toggle()
    }
    if(far>OPEN+10)opened=false
    stage()
    if(!beto||far>NEAR+10)return
    const close=far<5
    beto.attend(close?{x:feet.x,y:feet.y+1.55,z:feet.z}:null)
    if(session.near()&&!greeted){greeted=true;beto.greet()}
    beto.update(dt)
  }
  const block:Block={x:barman.x,z:barman.z,w:.24,d:.24,c:1,s:0,top:1.8}
  return {update,block,nod(){beto?.greet()}}
}
