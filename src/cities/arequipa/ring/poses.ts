import {attacks,type Fighter,type MoveName} from '../../../game/ring'
import {blend,shape,SIZE,type Pose,type Shape} from './rig'

// Every pose is made here by hand. Ticks are those of the rules, so a fist arrives when the blow counts.
const stance=shape({hip:[0,.1,0,.1,.5,0],chest:[.12,.16,0],head:[-.06,-.56,0],
  lead:[.44,1.4,-.04,.12],rear:[.27,1.37,.13,.1],front:[.25,0,-.07,0],back:[-.27,.035,.12,-.3]})
const guard=shape({hip:[-.03,.14,0,.12,.42],chest:[.2,.1],head:[.12,-.45],lead:[.35,1.5,-.05,.02],rear:[.3,1.47,.11,.02]},stance)
const crouch=shape({hip:[-.04,.4,0,.34,.45],chest:[.22,.1],head:[-.42,-.5],lead:[.44,1.08,-.05,.1],rear:[.3,1.04,.13,.1],
  front:[.3,0,-.08,0],back:[-.3,.08,.14,-.75]},stance)
const low=shape({chest:[.32,.05],head:[-.2,-.45],lead:[.4,1.12,-.04,0],rear:[.36,1.02,.1,0]},crouch)
const lying=shape({hip:[-.35,.83,0,-1.5,.25,0],chest:[-.02,.1,0],head:[.18,.1,0],lead:[-.72,.07,-.52,.8],rear:[-.62,.07,.5,.8],
  front:[.44,.03,-.16,1.25],back:[.36,.2,.17,.5]})
const thrown=shape({hip:[-.1,.18,0,-.85,.3,0],chest:[.35,.1,0],head:[-.4,-.2,0],lead:[.42,1.18,-.3,.4],rear:[.35,1.28,.36,.4],
  front:[.62,.55,-.1,.5],back:[.42,.34,.16,.1]})
const kneel=shape({hip:[-.18,.46,0,.42,.35],chest:[.25,.1],head:[-.1,-.3],lead:[.2,.62,-.12,.2],rear:[.05,.5,.24,.2],front:[.24,0,-.1,0],back:[-.46,.1,.12,-1.1]},stance)
const tuck=shape({hip:[0,.04,0,.2,.45],lead:[.36,1.3,-.16,.3],rear:[.2,1.25,.26,.3],front:[.16,.34,-.08,-.35],back:[-.18,.28,.12,-.7]},stance)
const winner=shape({hip:[0,.03,0,-.04,.75],chest:[-.1,.1],head:[-.2,.1],lead:[.05,1.95,-.36,.6],rear:[-.02,2,.4,.6],front:[.14,0,-.12],back:[-.16,0,.14,0]},stance)

type Key=[number,Pose,('in'|'out'|'both')?]
const on=(over:Shape,base=stance)=>shape(over,base)
const jab=on({hip:[.12,.13,0,.14,.86],chest:[.1,.3],head:[-.02,-1],lead:[1,1.46,0,.35],rear:[.27,1.42,.16],front:[.38,0,-.05]})
const cross=on({hip:[.2,.14,0,.16,-.3],chest:[.14,-.42],head:[0,.55],rear:[1.04,1.46,-.02,.4],lead:[.33,1.42,-.18],front:[.4,0,-.07],back:[-.2,.075,.12,-.75]})
const hookBack=on({hip:[.06,.2,0,.16,-.15],chest:[.14,-.35],head:[0,.4],lead:[.3,1.34,-.52,.9],rear:[.3,1.45,.12]})
const hook=on({hip:[.2,.12,0,.1,1.15],chest:[.06,.55],head:[0,-1.3],lead:[.82,1.5,.1,1.05],rear:[.22,1.4,.24],front:[.36,.03,-.05,-.3],back:[-.2,0,.12,0]})
const body=on({hip:[.2,.38,0,.42,-.25],chest:[.25,-.4],head:[-.4,.4],rear:[.98,1,.02,.3],lead:[.36,1.28,-.16],front:[.42,0,-.08],back:[-.32,.09,.13,-.8]},crouch)
const upperBack=on({hip:[.05,.46,.03,.42,.55],chest:[.3,.35],rear:[.16,.62,.26,.1],lead:[.42,1.15,-.1]},crouch)
const upper=on({hip:[.26,-.02,0,-.14,-.5],chest:[-.2,-.45],head:[-.25,.6],rear:[.6,1.95,-.02,.1],lead:[.18,1.15,-.3,.4],front:[.36,.05,-.07,-.5],back:[-.02,.1,.12,-.9]})
const kickUp=on({hip:[.05,.06,0,-.12,.05],chest:[.2,.1],head:[.05,-.15],back:[.36,.62,.07,.1],front:[.12,0,-.04],lead:[.38,1.36,-.2],rear:[.24,1.32,.22]})
const kick=on({hip:[.3,.03,0,-.5,-.2],chest:[.18,-.1],head:[.22,.25],back:[1.2,.94,0,1.15],front:[.12,.02,-.04,-.1],lead:[.36,1.28,-.32,.4],rear:[.18,.95,.42,.3]})
const roundBack=on({hip:[.05,.08,0,.05,.75],chest:[.1,.35],head:[0,-1],back:[-.3,.4,.5,-.5],front:[.16,0,-.04],lead:[.45,1.45,-.1],rear:[.36,1.42,.3]})
const round=on({hip:[.26,.02,0,-.42,-.75,-.35],chest:[.1,-.2,-.15],head:[.15,.85,.3],back:[1,1.42,0,-.2],front:[.14,.04,-.04,-.45],lead:[.2,1.45,-.36,.4],rear:[.2,1.02,.42,.4]})
const roundOut=on({hip:[.2,.08,0,-.1,-1.3,-.1],chest:[.1,-.3],head:[0,1.2],back:[.5,.6,-.62,-.3],front:[.12,0,-.04],rear:[.5,1.3,-.06,.15],lead:[.3,1.35,-.32]})
const sweepBack=on({hip:[0,.5,0,.3,.7],chest:[.2,.2],back:[-.3,.05,.62,-.3],front:[.12,0,-.04],lead:[.35,.95,-.1],rear:[.2,1,.3]},crouch)
const sweep=on({hip:[.14,.55,0,-.12,-.55],chest:[.35,-.2],head:[-.1,.7],back:[1.16,.03,.04,.5],front:[.08,.09,-.05,-.8],lead:[.38,1,-.3,.3],rear:[.36,.78,.34,.3]},crouch)
const sweepOut=on({hip:[.08,.5,0,.1,-1.1],back:[.55,.04,-.66,.2],front:[.08,.04,-.05,-.4],lead:[.22,1.02,-.36,.2],rear:[.4,.96,-.04,.2]},crouch)
const heavyBack=on({hip:[-.14,.17,0,-.12,1.1],chest:[-.06,.55],head:[0,-1.45],rear:[-.42,1.62,.42,.8],lead:[.5,1.42,.02],front:[.3,.06,-.07,.25],back:[-.3,0,.12,0]})
const heavy=on({hip:[.36,.22,0,.36,-.6],chest:[.32,-.6],head:[-.2,1],rear:[1.06,1.3,-.06,.7],lead:[.1,1.15,-.4,.5],front:[.6,0,-.07],back:[-.2,.1,.12,-.9]})
const heavyOut=on({hip:[.36,.32,0,.5,-.8],chest:[.4,-.5],rear:[.55,.7,-.42,.4],lead:[.05,1.1,-.42,.5],front:[.6,0,-.07],back:[-.16,.1,.12,-.9]})
const flying=on({hip:[.1,.02,0,-.35,-.15],chest:[.3,-.1],head:[.12,.2],back:[1.02,.66,.02,.7],front:[.1,.62,-.08,-.5],lead:[.3,1.3,-.35,.5],rear:[.16,1.2,.42,.5]})
const gather=on({hip:[-.1,.28,0,.3,.6],chest:[.3,.3],head:[-.3,-.8],lead:[.26,1.02,-.1,.4],rear:[.05,.92,.32,.5]})

/** Way back, contact and way out of each blow. */
const tracks:Record<MoveName,(at:number,active:number,end:number)=>Key[]>=(()=>{
  const plain=(back:Pose|undefined,contact:Pose,out?:Pose,rest=stance)=>(at:number,active:number,end:number):Key[]=>[
    ...(back?[[at*.6,back,'out'] as Key]:[]),[at+.5,contact,'in'],[at+active+1,contact],
    ...(out?[[at+active+(end-at-active)*.35,out,'out'] as Key]:[]),[end-1,rest,'both']]
  return {
    jab:plain(undefined,jab),cross:plain(undefined,cross),hook:plain(hookBack,hook),
    body:plain(undefined,body,undefined,crouch),upper:plain(upperBack,upper),
    kick:plain(kickUp,kick,kickUp),round:plain(roundBack,round,roundOut),sweep:plain(sweepBack,sweep,sweepOut,crouch),
    heavy:plain(heavyBack,heavy,heavyOut),
    flying:()=>[[5,flying,'in'],[60,flying]],
    fury:()=>[[9,gather,'out'],[14.5,jab,'in'],[17,jab],[21.5,cross,'in'],[24,cross],[28.5,body,'in'],[31,body],[35.5,hook,'in'],[38,hook],
      [42.5,cross,'in'],[45,cross],[49,upperBack,'out'],[53.5,upper,'in'],[62,upper],[82,stance,'both']],
  }
})()
const made=new Map<MoveName,Key[]>()
function track(move:MoveName){
  let keys=made.get(move)
  if(!keys){
    const {hits,end}=attacks[move],h=hits[0]!
    made.set(move,keys=tracks[move](h.at,h.active,end))
  }
  return keys
}
const snapped=on({hip:[-.13,.12,0,-.14,.55],chest:[-.3,.1],head:[-.62,-.3,.12],lead:[.38,1.2,-.2,.3],rear:[.16,1.14,.28,.3],front:[.22,0,-.07,.1],back:[-.36,0,.12,0]})
const doubled=on({hip:[-.16,.2,0,.42,.4],chest:[.62,.05],head:[.25,-.3],lead:[.26,1,-.08,.4],rear:[.24,.95,.1,.4],back:[-.4,0,.12,0]})
const tripped=on({hip:[-.06,.24,0,.34,.35,.2],chest:[.3,0,.15],head:[-.1,-.4],lead:[.45,1.1,-.26,.5],rear:[.05,1.2,.36,.5],front:[.02,.14,-.1,-.6]})
const recoil=on({hip:[-.13,.17,0,.02,.42],chest:[.16,.08],head:[.2,-.4],lead:[.29,1.49,-.05],rear:[.25,1.46,.1]},guard)
const recoilLow=on({hip:[-.14,.42],lead:[.33,1.1,-.04],rear:[.29,1,.1]},low)
const open=on({hip:[-.16,.16,0,-.18,.5],chest:[-.18,.2],head:[-.3,-.5],lead:[.1,1.6,-.5,.7],rear:[-.1,1.3,.5,.7],back:[-.4,0,.12,0]})
const lunge=on({hip:[.12,.18,0,.42,.45],chest:[.12,.1],head:[-.3,-.5],front:[.42,.1,-.07,.2],back:[-.4,.1,.12,-.8]})
const hop=on({hip:[-.12,.14,0,-.1,.5],front:[.12,.12,-.07,-.2],back:[-.4,.06,.12,-.4]})

const ease={in:(t:number)=>t*t*t,out:(t:number)=>1-(1-t)**3,both:(t:number)=>t*t*(3-2*t),plain:(t:number)=>t}
const smooth=(t:number)=>{const c=Math.min(1,Math.max(0,t));return c*c*(3-2*c)}

/** Follows one fighter. A new state starts from wherever the body was. */
export function mover(lively=1){
  const now=stance.slice(),from=stance.slice(),goal=stance.slice()
  let serial=-1,age=0
  function read(f:Readonly<Fighter>,clock:number,guarded:boolean,dt:number,won:boolean,calm:boolean):Pose{
    if(serial!==f.serial){serial=f.serial;from.set(now);age=0}
    age+=dt*60
    const {t}=f
    const to=(p:Pose,ticks:number,e:keyof typeof ease='out')=>blend(now,from,p,ease[e](Math.min(1,t/ticks)))
    if(f.state==='attack'){
      let last:Pose=from,at=0
      for(const [when,pose,how] of track(f.move!)){
        if(t<when){return blend(now,last,pose,ease[how??'plain']((t-at)/(when-at)))}
        last=pose;at=when
      }
      now.set(last)
      return now
    }
    switch(f.state){
      case 'hurt':{
        const p=f.height==='low'?tripped:f.height==='mid'?doubled:snapped
        if(t<4)return to(p,3)
        return blend(now,p,stance,smooth((t-f.stun*.45)/(f.stun*.55)))
      }
      case 'block':{
        const down=f.height==='low'
        if(t<3)return to(down?recoilLow:recoil,2)
        return blend(now,down?recoilLow:recoil,down?low:guard,smooth(t/f.stun))
      }
      case 'stagger':{
        if(t<6)return to(open,6)
        const sway=Math.sin(t*.16)
        goal.set(open)
        goal[5]=.13*sway;goal[8]=.1*sway;goal[11]=.24*sway
        goal[13]=1.12;goal[17]=1.02;goal[12]=.3;goal[16]=.12
        blend(now,open,goal,smooth((t-6)/12))
        if(t>f.stun-10)blend(now,now,stance,smooth((t-f.stun+10)/10))
        return now
      }
      case 'air':return to(thrown,7)
      case 'down':return to(lying,5)
      case 'rise':return t<9?to(kneel,9,'both'):blend(now,kneel,stance,smooth((t-9)/11))
      case 'jump':return to(tuck,8)
      case 'dash':return to(lunge,5)
      case 'back':return to(hop,5)
    }
    // Standing, walking, crouched or covered.
    goal.set(won?winner:f.state==='crouch'?(guarded?low:crouch):guarded?guard:stance)
    if(!calm){
      const beat=clock*7.4*lively
      goal[1]!+=.016*Math.sin(beat);goal[13]!+=.016*Math.sin(beat+.7);goal[17]!+=.016*Math.sin(beat+1.4)
      goal[12]!+=.02*Math.sin(beat*.5);goal[8]!+=.03*Math.sin(beat*.5)
      if(won){goal[13]!+=.07*Math.sin(beat);goal[17]!+=.07*Math.sin(beat+.5)}
    }
    if(Math.abs(f.vx)>.25&&!won){
      // Short steps: one foot at a time, never crossed.
      const phase=f.x*8.5,a=Math.sin(phase),b=Math.sin(phase+Math.PI)
      goal[20]!+=.1*a;goal[21]!+=.07*Math.max(0,Math.cos(phase))
      goal[24]!+=.1*b;goal[25]!+=.06*Math.max(0,Math.cos(phase+Math.PI))
      goal[3]!+=.05*Math.sign(f.vx)
    }
    if(age<7)return blend(now,from,goal,smooth(age/7))
    return blend(now,now,goal,1-Math.exp(-dt*22))
  }
  return {read,now}
}
export {SIZE}
