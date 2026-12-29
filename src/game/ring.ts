/** Rules of the ring (SL_33). Both fighters obey the same table at 60 ticks a second. Times are ticks, lengths metres. */
export type Button='left'|'right'|'up'|'down'|'punch'|'kick'|'heavy'|'guard'|'fury'
export type Level='easy'|'normal'|'hard'
type Height='high'|'mid'|'low'|'over'
type Hit={at:number,active:number,damage:number,reach:number,height:Height,stun:number,block:number,push:number,stop:number,crush:number,
  /** Upward speed: off the floor and open to more hits. */
  launch?:number,
  /** Off their feet. */
  trip?:boolean}
type Attack={hits:Hit[],end:number,step:number,crouch?:boolean,next?:Partial<Record<string,MoveName>>}
export type MoveName='jab'|'cross'|'hook'|'body'|'upper'|'kick'|'round'|'sweep'|'heavy'|'flying'|'fury'
const hit=(at:number,active:number,damage:number,reach:number,height:Height,stun:number,block:number,push:number,stop:number,crush:number,more:Partial<Hit>={}):Hit=>
  ({at,active,damage,reach,height,stun,block,push,stop,crush,...more})
/** `next` lists what each button gives once a blow has touched. `d` stands for crouching. */
export const attacks:Record<MoveName,Attack>={
  jab:{hits:[hit(5,3,4,1.14,'high',14,10,.9,4,5)],end:16,step:.9,next:{punch:'cross',kick:'kick',heavy:'hook',dpunch:'body',dkick:'sweep',dheavy:'upper'}},
  cross:{hits:[hit(6,3,6,1.2,'high',17,11,1.1,5,7)],end:21,step:1.6,next:{punch:'hook',kick:'round',heavy:'heavy',dpunch:'body',dkick:'sweep',dheavy:'upper'}},
  hook:{hits:[hit(8,3,9,1.12,'high',19,13,2.7,8,11)],end:29,step:1.8,next:{kick:'round',dkick:'sweep',dheavy:'upper'}},
  body:{hits:[hit(6,3,5,1.1,'mid',15,10,.9,5,6)],end:19,step:1,crouch:true,next:{punch:'cross',heavy:'hook',kick:'kick',dkick:'sweep',dheavy:'upper'}},
  upper:{hits:[hit(9,5,11,1.05,'mid',40,17,.35,10,14,{launch:4.9})],end:38,step:1.5,crouch:true,next:{}},
  kick:{hits:[hit(9,4,8,1.45,'mid',20,14,2.1,7,9)],end:29,step:1,next:{kick:'round'}},
  round:{hits:[hit(12,4,12,1.42,'high',34,18,2.4,10,16,{trip:true})],end:38,step:1.6,next:{}},
  sweep:{hits:[hit(10,4,6,1.38,'low',34,15,1,7,9,{trip:true})],end:38,step:.8,crouch:true,next:{}},
  heavy:{hits:[hit(18,4,17,1.32,'mid',34,24,2.8,13,44,{trip:true})],end:47,step:1.7,next:{}},
  flying:{hits:[hit(5,22,10,1.3,'over',24,16,1.9,8,12)],end:60,step:0,next:{punch:'jab',kick:'kick',dkick:'sweep',dheavy:'upper'}},
  fury:{hits:[...[14,21,28,35,42].map(at=>hit(at,3,5,1.7,'mid' as Height,22,12,.35,4,8)),hit(53,5,14,1.75,'mid',46,24,2.4,15,22,{launch:5.2})],end:84,step:2.2,next:{}},
}
export const chainable=(m:MoveName)=>Object.keys(attacks[m].next??{}).length>0
export type State='stand'|'crouch'|'dash'|'back'|'jump'|'attack'|'hurt'|'block'|'air'|'down'|'rise'|'stagger'
export type Fighter={x:number,y:number,vx:number,vy:number,state:State,t:number,
  /** Counts every new state or move, so that a view can see the change. */
  serial:number,
  move?:MoveName|undefined,stun:number,life:number,max:number,meter:number,armour:number,combo:number,dealt:number,height:Height,power:number}
export type Mark={kind:'swing'|'hit'|'block'|'parry'|'crush'|'fury'|'fall'|'step'|'ko'|'bell',who:0|1,x:number,y:number,power:number}
type Phase='intro'|'fight'|'ko'|'won'|'lost'

type Style={name:string,life:number,power:number,speed:number,near:number,rest:number,guard:number,react:number,strings:string[][]}
/** p punch, k kick, h heavy, d crouching, j a jump first, > a dash first. */
const styles:Style[]=[
  // A boxer: straight blows, little else.
  {name:'zurdo',life:85,power:.8,speed:.9,near:1.1,rest:34,guard:.36,react:17,
    strings:[['p'],['p','p'],['p','p','p'],['dp','p'],['p','h'],['>','p','p']]},
  // Slow and strong. The heavy blow breaks the guard.
  {name:'roca',life:125,power:1.12,speed:.78,near:1.2,rest:38,guard:.44,react:16,
    strings:[['h'],['h'],['p','h'],['dh'],['k'],['p','p','h'],['dk'],['>','h']]},
  // All legs: low, from above and in long strings.
  {name:'rayo',life:135,power:1,speed:1.2,near:1.36,rest:20,guard:.54,react:12,
    strings:[['k','k'],['dk'],['j','k'],['p','p','k'],['p','p','p','k'],['dp','dk'],['>','k','k'],['>','dk'],['p','dh']]},
]
const levels={
  easy:{learn:.012,power:.62,rest:1.7,react:10,guard:.6,tell:1.75,heal:55},
  normal:{learn:.1,power:1,rest:1,react:0,guard:1,tell:1.3,heal:35},
  hard:{learn:.22,power:1.2,rest:.6,react:-4,guard:1.25,tell:1.08,heal:22},
}
const HALF=1.78,SPACE=.68,GRAVITY=15,TICK=1/60
const INTRO=78,PARRY=7,DOWN=30,RISE=20
const names:Record<string,Button>={p:'punch',k:'kick',h:'heavy'}

export function bout(difficulty:Level='normal',seed=7){
  const level=levels[difficulty]
  let random=seed
  const chance=()=>{random=random*16807%2147483647;return random/2147483647}
  const fresh=(x:number,life:number,power:number):Fighter=>({x,y:0,vx:0,vy:0,state:'stand',t:0,serial:0,stun:0,life,max:life,meter:0,armour:100,
    combo:0,dealt:0,height:'high',power})
  let round=0,phase:Phase='intro',clock=0,ticks=0,stop=0,slow=0,left=0,ended=0
  const f:[Fighter,Fighter]=[fresh(-.95,100,1),fresh(.95,styles[0]!.life,styles[0]!.power*level.power)]
  // What each of them holds and has just pressed. The computer presses the same buttons.
  const pads=[0,1].map(()=>({held:new Set<Button>(),want:undefined as Button|undefined,age:0,guard:99,tap:undefined as Button|undefined,tapped:99,dash:0}))
  const contact=[0,0],landed:[boolean,boolean]=[false,false],juggle=[0,0]
  let marks:Mark[]=[]
  const side=(i:number)=>i?-1:1
  const gap=()=>f[1].x-f[0].x
  const style=()=>styles[round]!
  const toward=(i:number):Button=>i?'left':'right',away=(i:number):Button=>i?'right':'left'
  const mark=(kind:Mark['kind'],who:0|1,x=f[who].x,y=1.2,power=0)=>{marks.push({kind,who,x,y,power})}
  function enter(i:0|1,state:State,stun=0){
    const a=f[i]
    a.state=state;a.t=0;a.serial++;a.stun=stun
    if(state!=='attack')a.move=undefined
  }
  function press(i:0|1,button:Button){
    const p=pads[i]!
    if(button==='guard')p.guard=0
    if(button==='left'||button==='right'){
      if(p.tap===button&&p.tapped<15)p.dash=button===toward(i)?1:-1
      p.tap=button;p.tapped=0
      return
    }
    if(button==='down'||button==='guard')return
    p.want=button;p.age=0
  }
  function hold(i:0|1,button:Button,down:boolean){
    const {held}=pads[i]!
    if(!down){held.delete(button);return}
    if(!held.has(button)){held.add(button);press(i,button)}
  }
  function strike(i:0|1,move:MoveName){
    const a=f[i]
    enter(i,'attack')
    a.move=move
    contact[i]=0;landed[i]=false
    pads[i]!.want=undefined
    if(move==='fury'){a.meter=0;mark('fury',i);f[1-i]!.vx=0}
    else if(move!=='flying')a.vx=0
  }
  const grounded=(a:Fighter)=>a.y<=0
  function chosen(i:0|1):MoveName|undefined{
    const p=pads[i]!,low=p.held.has('down')
    switch(p.want){
      case 'fury':return f[i].meter>=100?'fury':undefined
      case 'punch':return low?'body':'jab'
      case 'kick':return low?'sweep':'kick'
      case 'heavy':return low?'upper':'heavy'
    }
  }
  const free=(a:Fighter)=>a.state==='stand'||a.state==='crouch'
  function act(i:0|1){
    const a=f[i],p=pads[i]!,m=side(i)
    if(a.state==='jump'){
      if(p.want==='punch'||p.want==='kick'||p.want==='heavy')strike(i,'flying')
      return
    }
    if(a.state==='attack'){
      // A blow that touched can flow into the next.
      const {next}=attacks[a.move!]
      if(!landed[i]||!p.want||!next||!grounded(a))return
      if(p.want==='fury'){if(a.meter>=100&&a.move!=='fury')strike(i,'fury');return}
      const move=next[(p.held.has('down')?'d':'')+p.want]
      if(move)strike(i,move)
      return
    }
    if(a.state==='dash'&&a.t>4||free(a)){
      const move=chosen(i)
      if(move){strike(i,move);return}
      if(p.want==='up'){
        p.want=undefined
        enter(i,'jump')
        a.vy=5.3;a.y=.01
        a.vx=m*(p.held.has(toward(i))||a.stun?2.5:p.held.has(away(i))?-2.2:0)
        mark('step',i,a.x,0)
        return
      }
    }
    if(!free(a))return
    if(p.dash){
      enter(i,p.dash>0?'dash':'back')
      p.dash=0
      mark('step',i,a.x,0)
      return
    }
    const low=p.held.has('down'),guard=p.held.has('guard')
    if(low!==(a.state==='crouch'))enter(i,low?'crouch':'stand')
    const want=low?0:Number(p.held.has(toward(i)))-Number(p.held.has(away(i)))
    const speed=(i?style().speed:1)*(guard?.45:1)*(want>0?2.5:2.1)
    a.vx+=(want*m*speed-a.vx)*.35
  }
  const guarding=(i:number,h:Height)=>{
    const a=f[i]!,p=pads[i]!
    if(!p.held.has('guard')||!grounded(a)||!(free(a)||a.state==='block'))return false
    const low=p.held.has('down')
    return h==='low'?low:h==='over'?!low:true
  }
  function touches(i:0|1,h:Hit){
    const b=f[1-i]!,a=f[i]
    if(gap()>h.reach||b.state==='down'||b.state==='rise'||b.state==='back'&&b.t<8)return false
    if(b.state==='air')return juggle[1-i]!<4&&b.life>0
    const crouched=b.state==='crouch'||b.state==='attack'&&!!attacks[b.move!].crouch
    if(h.height==='high'&&crouched)return false
    if(b.y>.32&&(h.height==='low'||h.height==='mid'&&b.y>.6&&!h.launch))return false
    return a.move!=='flying'||a.y>.12
  }
  function land(i:0|1,h:Hit){
    const o=(1-i) as 0|1,a=f[i],b=f[o],m=side(i),x=b.x-m*.2
    const y=h.height==='low'?.25:h.height==='mid'?1.02:1.45
    landed[i]=true
    a.meter=Math.min(100,a.meter+h.damage*1.1)
    if(guarding(o,h.height)){
      if(!o&&pads[0]!.guard<=PARRY&&a.move!=='fury'){
        // Raised at the last moment: the blow is turned away and the attacker is open.
        mark('parry',o,x,y,h.damage)
        enter(i,'stagger',34);a.vx=-m*1.4;a.y=0
        b.meter=Math.min(100,b.meter+18)
        stop=9
        return
      }
      b.armour=Math.max(0,b.armour-h.crush)
      b.meter=Math.min(100,b.meter+h.damage*.5)
      stop=Math.ceil(h.stop*.6)
      if(!b.armour){
        mark('crush',o,x,y,20)
        enter(o,'stagger',62);b.vx=m*1.6;b.armour=60;stop=14
        return
      }
      b.life=Math.max(1,b.life-Math.round(h.damage*a.power*.1))
      enter(o,'block',h.block);b.height=h.height
      b.vx=m*h.push*1.15
      mark('block',o,x,y,h.damage)
      return
    }
    const open=b.state==='hurt'||b.state==='air'||b.state==='stagger'
    if(!open){b.combo=0;b.dealt=0;juggle[o]=0}
    const counter=b.state==='attack'&&b.t<attacks[b.move!].hits[0]!.at
    const damage=Math.max(1,Math.round(h.damage*a.power*Math.max(.4,1-.09*b.combo)*(counter?1.25:1)))
    b.combo++;b.dealt+=damage
    b.life=Math.max(0,b.life-damage)
    b.meter=Math.min(100,b.meter+damage*.8)
    b.height=h.height
    stop=h.stop+(counter?3:0)
    mark('hit',o,x,b.state==='air'?b.y+.9:y,h.damage)
    if(!b.life){
      enter(o,'air');b.vy=Math.max(3.2,h.launch??0);b.vx=m*1.9;b.y=Math.max(b.y,.02)
      mark('ko',o,x,y,30)
      stop=20;slow=70
      return
    }
    if(b.state==='air'||h.launch||h.trip||b.y>0){
      const again=b.state==='air'
      if(again)juggle[o]!++
      enter(o,'air')
      b.vy=again?3.5-.45*juggle[o]!:h.launch??2.1
      b.vx=m*(again?.7:h.launch?.45:1.5);b.y=Math.max(b.y,.02)
      return
    }
    enter(o,'hurt',h.stun+(counter?8:0))
    b.vx=m*h.push*1.25
  }
  function move(i:0|1){
    const a=f[i],o=(1-i) as 0|1,m=side(i)
    // The computer shows what is coming. Its first blow of a string takes longer to start.
    // A punishment comes at full speed.
    const slowly=i&&a.state==='attack'&&!swift&&a.t<attacks[a.move!].hits[0]!.at?1/level.tell:1
    const before=a.t
    a.t+=slowly
    if(a.state==='attack'){
      const {hits,end,step}=attacks[a.move!],n=contact[i]!,h=hits[n]
      if(before<1&&a.t>=1)mark('swing',i,a.x,1.2,hits[0]!.damage)
      if(a.move!=='flying'){
        const last=hits.at(-1)!
        a.vx=a.t<last.at+last.active&&gap()>.9?m*step:a.vx*.7
      }
      if(h){
        if(a.t>=h.at&&a.t<h.at+h.active&&touches(i,h)){contact[i]!++;land(i,h)}
        else if(a.t>=h.at+h.active)contact[i]!++
      }
      if(a.state==='attack'&&a.t>=end){enter(i,'stand')}
    }else if(a.state==='dash'){a.vx=m*5.6;if(a.t>13)enter(i,'stand')}
    else if(a.state==='back'){a.vx=-m*5*(1-a.t/19);if(a.t>18)enter(i,'stand')}
    else if(a.state==='hurt'||a.state==='block'||a.state==='stagger'){
      a.vx*=.86
      if(a.t>=a.stun){const low=pads[i]!.held.has('down');enter(i,low?'crouch':'stand')}
    }else if(a.state==='down'){a.vx*=.8;if(a.life&&a.t>=DOWN)enter(i,'rise')}
    else if(a.state==='rise'){a.vx=0;if(a.t>=RISE)enter(i,'stand')}
    if(a.y>0||a.vy>0){
      a.vy-=GRAVITY*TICK
      a.y+=a.vy*TICK
      if(a.y<=0){
        a.y=a.vy=0
        if(a.state==='air'){enter(i,'down');juggle[i]=0;mark('fall',i,a.x,0,10)}
        else if(a.state==='jump'||a.move==='flying'){
          // A flying blow that touched may go on from the floor.
          const flows=a.move==='flying'&&landed[i]
          enter(i,'stand');a.vx*=.2
          if(!flows)pads[i]!.want=undefined
          mark('step',i,a.x,0)
        }
      }
    }
    a.x+=a.vx*TICK
    const wall=Math.min(HALF,Math.max(-HALF,a.x))
    // Whoever is against the ropes hands the push back.
    if(wall!==a.x){f[o].x=Math.min(HALF,Math.max(-HALF,f[o].x+(wall-a.x)*.8));a.x=wall}
    if(gap()<SPACE){
      const over=(SPACE-gap())/2
      f[0].x-=over;f[1].x+=over
      if(f[0].x<-HALF){f[0].x=-HALF;f[1].x=Math.max(f[1].x,SPACE-HALF)}
      if(f[1].x>HALF){f[1].x=HALF;f[0].x=Math.min(f[0].x,HALF-SPACE)}
    }
    if(a.state!=='block'&&!pads[i]!.held.has('guard'))a.armour=Math.min(100,a.armour+.3)
  }

  // ---- The rival. It sees the player some ticks late, decides, and presses buttons.
  type Seen={state:State,serial:number,move:MoveName|undefined,t:number,y:number}
  const seen:Seen[]=[]
  let plan:string[]=[],rest=30,answered=-1,cover=0,coverLow=false,wander=0,drift=0,pain=0,sent=-1,waited=0
  // The last blows the player opened with. Repeat one and the rival waits for it.
  let habit:MoveName[]=[],opener=-1,fell=false,rose=-1,swift=false
  function forget(){seen.length=0;plan=[];rest=24;answered=-1;cover=wander=drift=pain=0;sent=-1;pads[1]!.held.clear()}
  function say(what:string){
    const low=what[0]==='d',button=names[low?what[1]!:what[0]!]!
    hold(1,'down',low)
    press(1,button)
  }
  function think(){
    const a=f[1],you=f[0],s=style(),p=pads[1]!,d=gap()
    seen.push({state:you.state,serial:you.serial,move:you.move,t:you.t,y:you.y})
    if(seen.length>40)seen.shift()
    const view=seen[Math.max(0,seen.length-1-Math.max(5,s.react+level.react))]!
    const wall=Math.min(.86,s.guard*level.guard)
    if(a.state==='hurt'&&a.t<1)pain++
    if(a.state==='down')fell=true
    if(you.state==='attack'&&you.serial!==opener){
      if(opener!==you.serial-1||!habit.length)habit=[...habit,you.move!].slice(-5)
      opener=you.serial
    }
    const read=habit.find(m=>habit.filter(k=>k===m).length>=3)
    if(read&&!cover&&free(a)&&d<1.6&&(free(you)||you.state==='attack')&&chance()<level.learn*(.6+.25*round)){
      const {height}=attacks[read].hits[0]!
      if(height==='high'&&!attacks[read].crouch&&chance()<.4){
        // Under the punch, and up or through the legs.
        plan=[chance()<.5?'dk':'dh'];rest=0
        if(d<1.35){hold(1,'left',false);say(plan.shift()!);return}
      }else if(height==='low'&&chance()<.5){plan=['j','k'];rest=0}
      else{cover=26+chance()*22;coverLow=height==='low';plan=[]}
    }
    if(view.state==='attack'&&view.serial!==answered&&d<1.75){
      answered=view.serial
      const {height}=attacks[view.move!].hits[0]!
      const roll=chance()
      // Whoever is hit again and again covers up.
      if(roll<Math.min(.93,wall+pain*.07)){
        cover=20+chance()*16
        coverLow=height==='low'?chance()<.75:height==='over'?false:chance()<.3
        plan=[]
      }else if(roll>.94&&free(a)){p.dash=-1;plan=[]}
    }
    if(a.state!=='attack')swift=false
    if(cover>0&&free(a)&&you.state==='attack'&&d<1.4){
      const {hits,end}=attacks[you.move!],last=hits.at(-1)!
      // A blocked blow with a long way back is paid for.
      if(you.t>last.at+last.active&&end-you.t>6&&chance()<.2*level.guard){
        cover=0;pain=0;hold(1,'guard',false)
        plan=round===1&&end-you.t>16?['h']:[['p','p','p'],['p','h'],['p','p','k'],['dp','dh']][Math.floor(chance()*4)]!
        swift=true;say(plan.shift()!)
        return
      }
    }
    if(cover>0){
      cover--
      hold(1,'guard',true);hold(1,'down',coverLow);p.held.delete('left');p.held.delete('right')
      if(cover<=0||you.state==='stagger'){
        cover=0;hold(1,'guard',false);hold(1,'down',false)
        pain=Math.max(0,pain-2)
        // Answer from the guard.
        if(d<1.3&&chance()<.35+.35*wall)plan=[...s.strings[Math.floor(chance()*s.strings.length)]!]
        rest=0
      }
      return
    }
    if(a.state==='attack'){
      // Go on with the string only if the blow has touched.
      if(sent!==a.serial&&landed[1]&&plan.length&&a.t>attacks[a.move!].hits[0]!.at+1){sent=a.serial;say(plan.shift()!)}
      else if(!landed[1]&&a.t>attacks[a.move!].hits[0]!.at+3)plan=[]
      if(!plan.length)rest=s.rest*level.rest*(.5+chance())
      return
    }
    if(a.state==='jump'){
      if(plan.length&&a.vy<1.6)say(plan.shift()!)
      return
    }
    if(!free(a)&&a.state!=='dash'){hold(1,'down',false);return}
    const fury=a.meter>=100&&d<1.5&&chance()<.03
    if(fury){press(1,'fury');return}
    if(rest>0)rest--
    // Somebody who missed, or has lost their guard, is an invitation.
    const opening=(you.state==='stagger'||you.state==='attack'&&!landed[0]&&you.t>attacks[you.move!].hits.at(-1)!.at+3)&&d<1.45
    if(opening&&chance()<.12*level.guard){plan=round===1?['h']:['p','p',round?'k':'p'];rest=0}
    // Getting up covered, against whatever came last.
    if(a.state==='stand'&&a.t<2&&a.serial!==rose&&fell){rose=a.serial;fell=false
      if(chance()<wall+.25){cover=16+chance()*14;coverLow=attacks[habit.at(-1)??'jab'].hits[0]!.height==='low'}}
    if(you.state==='down'||you.state==='rise'){plan=[];rest=Math.max(rest,10)}
    if(rest<=0&&!plan.length){
      plan=[...s.strings[Math.floor(chance()*s.strings.length)]!]
      waited=0
    }
    if(plan.length){
      if(++waited>90){plan=[];rest=10;return}
      const first=plan[0]!
      p.held.delete('right');p.held.delete('down')
      if(first==='>'){if(d>1.2){p.dash=1}plan.shift();return}
      if(first==='j'){if(d<2){plan.shift();hold(1,'left',true);press(1,'up')}else hold(1,'left',true);return}
      const range=first.endsWith('k')?1.38:first.endsWith('h')?1.2:1.08
      if(d<=range){p.held.delete('left');plan.shift();say(first)}
      else hold(1,'left',true)
      return
    }
    // Between blows: come closer, step back, sway.
    if(--wander<=0){
      wander=10+chance()*22
      drift=d>s.near+.45?1:d<s.near-.1?-1:chance()<.4?1:chance()<.5?-1:0
    }
    p.held.delete('down')
    if(drift>0)hold(1,'left',true);else p.held.delete('left')
    if(drift<0)hold(1,'right',true);else p.held.delete('right')
  }

  function tick():string|undefined{
    clock+=TICK
    ticks++
    for(const p of pads){
      p.guard=p.held.has('guard')?p.guard+Number(!stop):99
      p.tapped++
      if(p.want&&!stop&&++p.age>10)p.want=undefined
    }
    if(phase==='intro'){
      if(++left===INTRO-24)mark('bell',0)
      if(left>=INTRO){phase='fight';left=0;pads[0]!.want=undefined}
      return
    }
    if(stop>0){stop--;return}
    if(phase==='ko'){
      pads[0]!.held.clear();pads[1]!.held.clear();pads[0]!.want=pads[1]!.want=undefined
      for(const i of [0,1] as const){if(free(f[i]))f[i].vx*=.8;move(i)}
      if(++ended<130)return
      if(!f[0].life){phase='lost';return}
      if(round===2){phase='won';return}
      round++
      const {meter,life}=f[0]
      f[0]=fresh(-.95,100,1);f[0].life=Math.min(100,life+level.heal);f[0].meter=meter;f[0].serial=ticks
      f[1]=fresh(.95,style().life,style().power*level.power);f[1].serial=ticks
      phase='intro';left=ended=0
      forget()
      return
    }
    if(phase!=='fight')return
    think()
    act(0);act(1)
    // Neither side always goes first.
    const first=(ticks&1) as 0|1
    move(first);if(phase==='fight')move((1-first) as 0|1)
    if(!f[0].life||!f[1].life){
      phase='ko';ended=0
      if(!f[1].life)return (['round1','round2','round3'] as const)[round]
    }
    return
  }
  let owed=0
  /** Returns the event of the campaign when a rival is knocked out. */
  function step(dt:number,calm=false){
    let event:string|undefined
    owed+=Math.min(dt,.1)/TICK
    while(owed>=1-1e-6){
      // After the last blow everything goes on slowly.
      if(slow>0&&!stop){slow--;owed-=calm?1:2.6}else owed--
      event=tick()??event
    }
    return event
  }
  /** Fight the same rival again from the beginning. */
  function retry(){
    if(phase!=='lost')return
    f[0]=fresh(-.95,100,1);f[1]=fresh(.95,style().life,style().power*level.power)
    f[0].serial=f[1].serial=ticks
    phase='intro';left=ended=stop=slow=0
    pads[0]!.held.clear()
    forget()
  }
  return {
    retry,
    press:(b:Button)=>press(0,b),hold:(b:Button,down:boolean)=>hold(0,b,down),
    clear(){pads[0]!.held.clear();pads[0]!.want=undefined},
    step,
    /** What has happened since the last call, for sounds and sparks. */
    marks(){const m=marks;marks=[];return m},
    read:()=>({phase,round,rival:style().name,clock,left,ended,stop,slow,fighters:f as readonly [Readonly<Fighter>,Readonly<Fighter>],
      guard:[guarding(0,'mid')||f[0].state==='block',guarding(1,'mid')||f[1].state==='block'] as const}),
  }
}
export type Fight=ReturnType<ReturnType<typeof bout>['read']>
