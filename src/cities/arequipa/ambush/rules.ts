import type {Navigation} from '../../../residents/navigation'
import type {Block} from '../../../traversal'
import {enters} from '../pellets'

// SL_57. M05 without a picture: a street closed by two vans, what stands in it, those who shoot, and the pistol of the player.
export type Point={x:number,y:number,z:number}
type Spot={x:number,z:number}
type Pose={x:number,z:number,yaw:number}
export type Level='easy'|'normal'|'hard'
export type Side='north'|'south'

/** The courier waits where the street leaves the plaza. */
export const courier={x:-53.2,z:-69.5,yaw:-2.5}
/** Where the player is told to go, half way down the street. */
export const bait={x:-56.2,z:-97}
/** Who runs farther from there than this gives up the street. */
export const STREET=27
/** Half the length and half the width of a van, and its height. Its front is −X, as in the cars of the city. */
export const VAN={w:2.45,d:.97,top:1.9}
/** Where each van comes from and where it stops, across the street. Whoever is thin passes on both sides. */
export const vans:Record<Side,{from:Pose,to:Pose}>={
  north:{from:{x:-56.5,z:-152,yaw:Math.PI/2},to:{x:-56.6,z:-113.5,yaw:.35}},
  south:{from:{x:-55.4,z:-46,yaw:-Math.PI/2},to:{x:-55.9,z:-81.5,yaw:-Math.PI+.35}},
}
/** What stands in the street: higher than a person, so that it hides whoever is behind it. */
export const STACK={w:.78,d:.52,top:1.96}
export const stacks:readonly Pose[]=[
  {x:-59.4,z:-92.2,yaw:.12},{x:-54.3,z:-89.4,yaw:-.15},{x:-59.1,z:-100.9,yaw:.08},{x:-60.3,z:-107.2,yaw:-.1},{x:-53.2,z:-104.9,yaw:.2},
]
/** A van of the street, parked by the wall. */
export const parked:Pose={x:-51.9,z:-96.8,yaw:Math.PI/2}
const block=(p:Pose,o:{w:number,d:number,top:number},y:number):Block=>({x:p.x,z:p.z,w:o.w,d:o.d,c:Math.cos(p.yaw),s:Math.sin(p.yaw),top:y+o.top})
type Ground=(p:Point)=>number|undefined
export const floorAt=(ground:Ground,p:Spot)=>ground({x:p.x,y:0,z:p.z})??0
export const furniture=(ground:Ground):Block[]=>[...stacks.map(p=>block(p,STACK,floorAt(ground,p))),block(parked,VAN,floorAt(ground,parked))]
export const vanBlock=(p:Pose,ground:Ground)=>block(p,VAN,floorAt(ground,p))
/** Where somebody gets out: beside the van of that side, in sight of the player (SL_58). */
export const door=(side:Side,i:number):Spot=>({x:vans[side].to.x+(i%2?3.2:-3.2)+(i>1?(i%2?-.7:.7):0),z:vans[side].to.z+(side==='north'?-1:1)*(i>1?1.7:.4)})
/** Where a van is, from 0 at the end of the street to 1 across it. */
export function drive({from,to}:{from:Pose,to:Pose},t:number):Pose&{speed:number}{
  const k=Math.max(0,Math.min(1,t)),e=1-(1-k)**2.2,turn=Math.max(0,(e-.72)/.28),s=turn*turn*(3-2*turn)
  const d=Math.atan2(Math.sin(to.yaw-from.yaw),Math.cos(to.yaw-from.yaw))
  return {x:from.x+(to.x-from.x)*s,z:from.z+(to.z-from.z)*e,yaw:from.yaw+d*s,speed:(1-k)**1.2}
}

/**
 * `health` is how many shots in the body bring somebody down. One in the head is enough. `aim` is the seconds that an arm is up before
 * the first shot, `rest` those behind cover, `hit` the chance of a shot at ten metres against somebody who stands, and `hurt` what it
 * takes from 100. `guns` shoot at the same time. Each wave comes when no more than `left` of the last ones stand.
 */
export const levels={
  easy:{health:2,aim:1.1,rest:1.8,hit:.66,hurt:16,guns:1,left:0,burst:3,waves:[['north'],['south','north'],['south','north']]},
  normal:{health:2,aim:.62,rest:.9,hit:.78,hurt:16,guns:2,left:1,burst:3,waves:[['north','north'],['south','south','north'],['north','south'],['south','north']]},
  hard:{health:2,aim:.48,rest:.65,hit:.9,hurt:21,guns:4,left:2,burst:4,waves:[['north','north'],['south','south','north','north'],['north','south','south','north']]},
} as const satisfies Record<Level,object>
/** Seconds without being hit after which the player recovers, and how much each second. */
export const RECOVER={after:5,rate:9}
export const pistol={magazine:12,every:.2,reload:1.35,range:90}
export const EYE=1.42,HEAD=1.6
const RUN=3.6,TURN=7,GAP=.27,SHOULDER=.3

const wrap=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a))
const toward=(dx:number,dz:number)=>Math.atan2(-dx,-dz)
const between=(a:Spot,b:Spot)=>Math.hypot(a.x-b.x,a.z-b.z)
/** Whether nothing stands between two heights over the ground. */
export function clear(a:Point,b:Point,blocks:readonly Block[]){return blocks.every(o=>enters(a,b,o)===undefined)}

export type Mood='run'|'hide'|'step'|'aim'|'shoot'|'back'|'down'
export type Gunner={/** SL_73. Still on the way in. */entering?:boolean,id:number,side:Side,at:Point,yaw:number,speed:number,mood:Mood,health:number,/** From 0 to 1, how far they have fallen. */fallen:number,/** Seconds since a shot struck them. */struck:number,arm:boolean}
export type Fight=
  |{kind:'wave',side:Side|'both',count:number}
  |{kind:'shot',by:number,from:Point,to:Point,hit:boolean}
  |{kind:'down',id:number}|{kind:'won'}|{kind:'lost'}
export type Strike={at:Point,what:'stone'|'person'|'air',id?:number,down?:boolean,head?:boolean}

/** SL_73. Another place for the same fight: where it is, what hides somebody, and how the attackers come in. Nobody wins it here: the mission says when it ends. */
export interface Arena{
  readonly center:Spot,readonly radius:number
  readonly waves:readonly (readonly Side[])[]
  covers(b:Block):boolean
  /** The way in: where somebody starts, and the points they pass before they look for cover. */
  enter(i:number):readonly Spot[]
}

/** Somewhere to stand behind a thing, and the step to its side from which they shoot. */
type Post={hide:Spot,peek:Spot}

export function shootout(level:Level,ground:Ground,blocks:readonly Block[],nav:Navigation,random:()=>number=Math.random,arena?:Arena){
  const rule=levels[level],center=arena?.center??bait,radius=arena?.radius??STREET,waves:readonly (readonly Side[])[]=arena?.waves??rule.waves
  const covers=blocks.filter(b=>arena?arena.covers(b):b.top<9&&Math.max(b.w,b.d)>.45&&between(b,bait)<STREET)
  type Mind=Gunner&{clock:number,left:number,rounds:number,post?:Post|undefined,way:readonly Spot[],leg:number,search?:ReturnType<Navigation['search']>|undefined,again:number}
  const people:Mind[]=[]
  /** Waves that may come already. */
  let open=arena?0:waves.length
  let wave=0,pause=1.2,health=100,safe=99,rounds=pistol.magazine,loading=0,cool=0,over:'won'|'lost'|undefined,wasX=NaN,wasZ=0,pace=0,count=0
  const standing=()=>people.filter(p=>p.mood!=='down')
  const eye=(p:Point,y=EYE)=>({x:p.x,y:p.y+y,z:p.z})

  /** The corners of everything in the street, from which they see the player with one step and are hidden without it. */
  function posts(player:Point,who:Mind){
    const found:{post:Post,cost:number}[]=[]
    for(const b of covers)for(const [u,v] of [[1,1],[1,-1],[-1,1],[-1,-1]] as const)for(const [m,n,p,q] of [[.55,-.28,.5,.5],[-.28,.55,.5,.5]] as const){
      // Hidden: beside the corner, on its own side. In sight: past the corner.
      const world=(x:number,z:number):Spot=>({x:b.x+b.c*x+b.s*z,z:b.z-b.s*x+b.c*z})
      const hide=world(u*(b.w+m),v*(b.d+n)),peek=world(u*(b.w+p+(m<0?.1:0)),v*(b.d+q+(n<0?.1:0)))
      const y=floorAt(ground,hide),a={x:hide.x,y:y+EYE,z:hide.z},c={x:peek.x,y:y+EYE,z:peek.z},t=eye(player,1.2)
      const d=between(hide,player)
      if(d<4||between(hide,center)>radius-4||clear(a,t,blocks)||!clear(c,t,blocks))continue
      if(people.some(o=>o!==who&&o.mood!=='down'&&o.post&&between(o.post.hide,hide)<1.5))continue
      if(!nav.walkable(hide,peek))continue
      found.push({post:{hide,peek},cost:between(who.at,hide)+Math.abs(d-9)*1.3+random()*4})
    }
    return found.sort((a,b)=>a.cost-b.cost)[0]?.post
  }
  function spawn(side:Side,i:number){
    const way=arena?.enter(i),at:Point={...(way?.[0]??door(side,i)),y:0}
    const near=way?at:nav.near(at)??at
    at.x=near.x;at.z=near.z;at.y=floorAt(ground,at)
    people.push({id:count++,side,at,yaw:side==='north'?Math.PI:0,speed:0,mood:'run',health:rule.health,fallen:0,struck:9,arm:false,clock:(arena?.8:.5)*i,left:0,rounds:0,way:way?.slice(1)??[],leg:0,entering:!!way,again:0})
  }
  function plan(p:Mind,player:Point){
    p.post=posts(player,p)
    // Nothing hides them: straight at the player, to some metres.
    const d=between(p.at,player)||1,goal=p.post?.hide??{x:player.x+(p.at.x-player.x)/d*6,z:player.z+(p.at.z-player.z)/d*6}
    p.search=nav.search(p.at,goal);p.way=[];p.leg=0;p.mood='run';p.again=5+random()*3;p.arm=false
  }
  function walk(p:Mind,to:Spot,speed:number,dt:number){
    const x=to.x-p.at.x,z=to.z-p.at.z,l=Math.hypot(x,z)
    if(l<.06)return true
    const step=Math.min(l,speed*dt)
    p.at.x+=x/l*step;p.at.z+=z/l*step;p.at.y=floorAt(ground,p.at);p.speed=speed
    return step===l
  }
  const face=(p:Mind,yaw:number,dt:number)=>{const d=wrap(yaw-p.yaw);p.yaw+=Math.max(-TURN*dt,Math.min(TURN*dt,d))}
  function fire(p:Mind,player:Point,out:Fight[]){
    const from=eye(p.at),to=eye(player,1.15),d=between(p.at,player)
    // Harder from far away, and against somebody who runs. The first one is a warning.
    const chance=rule.hit*Math.max(.3,Math.min(1.5,1.6-d*.06))*(pace>4.5?.4:pace>1.5?.65:1)*(p.left===rule.burst?.4:1)
    const hit=random()<chance&&clear(from,to,blocks)
    if(!hit){const a=random()*6.28,r=.45+random()*.8;to.x+=Math.cos(a)*r;to.z+=Math.sin(a)*r;to.y+=(random()-.4)*.9}
    else{health=Math.max(0,health-rule.hurt);safe=0}
    // On to the wall behind, or to what stands in between.
    const end=hit?to:trace(from,{x:to.x-from.x,y:to.y-from.y,z:to.z-from.z}).at
    out.push({kind:'shot',by:p.id,from,to:end,hit})
  }
  function think(p:Mind,player:Point,dt:number,out:Fight[]){
    p.struck+=dt;p.speed=0
    if(p.mood==='down'){p.fallen=Math.min(1,p.fallen+dt/.6);return}
    p.clock-=dt;p.again-=dt
    const look=toward(player.x-p.at.x,player.z-p.at.z),sees=clear(eye(p.at),eye(player,1.2),blocks)
    switch(p.mood){
      case 'run':{
        if(p.clock>0)return
        if(!p.search&&!p.way.length)plan(p,player)
        if(p.search){
          const way=p.search.advance(500)
          if(way===undefined)return
          p.search=undefined;p.way=way??[];p.leg=0
          if(!way?.length){p.mood='aim';p.clock=rule.aim+.5;return}
        }
        const to=p.way[p.leg]!
        face(p,toward(to.x-p.at.x,to.z-p.at.z),dt)
        if(walk(p,to,RUN,dt)&&++p.leg>=p.way.length){p.way=[];if(p.entering){p.entering=false;return}p.mood='hide';p.clock=rule.rest*(.4+random()*.6)}
        break
      }
      case 'hide':
        face(p,look,dt);p.arm=false
        // The player came round, or somebody has been here too long.
        if(sees&&p.post||p.again<0&&p.clock<=0){plan(p,player);if(sees&&between(p.at,player)<7){p.mood='aim';p.clock=rule.aim}return}
        if(p.clock<=0&&shooting()<rule.guns)p.mood='step'
        break
      case 'step':
        face(p,look,dt)
        if(!p.post||walk(p,p.post.peek,1.7,dt)){p.mood='aim';p.clock=rule.aim}
        break
      case 'aim':
        face(p,look,dt);p.arm=true
        if(p.clock<=0){
          if(sees){p.mood='shoot';p.left=rule.burst;p.clock=0}
          else p.mood='back'
        }
        break
      case 'shoot':
        face(p,look,dt);p.arm=true
        if(p.clock<=0){
          if(p.left<=0){p.mood='back';break}
          fire(p,player,out);p.left--;p.clock=.3+random()*.12
        }
        break
      case 'back':
        p.arm=false
        if(!p.post){plan(p,player);break}
        face(p,look,dt)
        if(walk(p,p.post.hide,2.2,dt)){p.mood='hide';p.clock=rule.rest*(.7+random()*.7);if(++p.rounds%2===0)p.again=0}
    }
  }
  const shooting=()=>people.filter(p=>p.mood==='step'||p.mood==='aim'||p.mood==='shoot').length

  /** What a shot from `a` meets first. */
  function trace(a:Point,dir:Point,own=false):Strike{
    const l=Math.hypot(dir.x,dir.y,dir.z)||1,b={x:a.x+dir.x/l*pistol.range,y:a.y+dir.y/l*pistol.range,z:a.z+dir.z/l*pistol.range}
    let first=2,strike:Strike={at:b,what:'air'}
    const point=(t:number)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t})
    const low=floorAt(ground,{x:a.x,z:a.z})
    if(b.y<low){first=(a.y-low)/(a.y-b.y);strike={at:point(first),what:'stone'}}
    for(const o of blocks){const t=enters(a,b,o);if(t!==undefined&&t<first&&t>0){first=t;strike={at:point(t),what:'stone'}}}
    if(own)for(const p of people)if(p.mood!=='down'){
      // An upright body, and a head on top of it.
      const dx=b.x-a.x,dz=b.z-a.z,ll=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((p.at.x-a.x)*dx+(p.at.z-a.z)*dz)/ll)),q=point(t)
      const off=Math.hypot(q.x-p.at.x,q.z-p.at.z),up=q.y-p.at.y,head=Math.hypot(off,up-HEAD)<.17
      if(t<first&&(head||off<GAP&&up>.05&&up<1.5)){first=t;strike={at:q,what:'person',id:p.id,head}}
    }
    return strike
  }
  return {
    people:people as readonly Gunner[],trace,
    get health(){return health},get rounds(){return rounds},/** From 0 to 1 while the pistol is loaded again, or 1. */get loaded(){return loading>0?1-loading/pistol.reload:1},
    get over(){return over},get wave(){return wave},get waves(){return waves.length},
    get left(){return standing().length+waves.slice(wave,open).reduce((n,w)=>n+w.length,0)},
    /** SL_73. Lets the waves come up to this one, the next after some seconds. */
    allow(n:number,after=1.2){open=Math.min(n,waves.length);pause=after},
    /** A wound from somebody who is not in this fight. */
    wound(n:number){if(over)return;health=Math.max(0,health-n);safe=0},
    /** Brings somebody down with one shot of another weapon. */
    fell(id:number){const p=people.find(o=>o.id===id);if(p&&p.mood!=='down'){p.health=0;p.struck=0;p.mood='down';p.arm=false;p.speed=0}},
    reload(){if(over||loading>0||rounds===pistol.magazine)return false;loading=pistol.reload;return true},
    /** A shot along the sight. It leaves from `hand`, so what stands before the hand stops it. */
    shoot(eyeAt:Point,dir:Point,hand:Point):Strike|'empty'|undefined{
      if(over||cool>0||loading>0)return
      if(rounds<=0){loading=pistol.reload;return 'empty'}
      cool=pistol.every;rounds--
      const seen=trace(eyeAt,dir,true),way={x:seen.at.x-hand.x,y:seen.at.y-hand.y,z:seen.at.z-hand.z},real=trace(hand,way,true)
      // The hand is beside the eye: what the sight meets counts, unless a wall is before the hand.
      const reach=Math.hypot(way.x,way.y,way.z),got=Math.hypot(real.at.x-hand.x,real.at.y-hand.y,real.at.z-hand.z)
      const strike=real.what!=='person'&&got<reach-SHOULDER?real:seen
      const p=strike.what==='person'?people.find(o=>o.id===strike.id):undefined
      if(p){
        p.health-=strike.head?9:1;p.struck=0
        if(p.health<=0){p.mood='down';p.arm=false;p.speed=0;strike.down=true}
        // A hit breaks the aim of whoever takes it.
        else if(p.mood==='aim'||p.mood==='shoot'||p.mood==='step'){p.mood='back';p.clock=0}
      }
      if(rounds<=0)loading=pistol.reload
      return strike
    },
    step(dt:number,player:Point):Fight[]{
      const out:Fight[]=[]
      if(over||!(dt>0))return out
      const h=Math.min(dt,.1)
      if(!Number.isNaN(wasX))pace+=(Math.hypot(player.x-wasX,player.z-wasZ)/h-pace)*(1-Math.exp(-h*10))
      wasX=player.x;wasZ=player.z
      cool=Math.max(0,cool-h)
      if(loading>0&&(loading-=h)<=0){loading=0;rounds=pistol.magazine}
      if((safe+=h)>RECOVER.after&&health>0)health=Math.min(100,health+RECOVER.rate*h)
      if(standing().length<=(wave?rule.left:0)){
        if(wave<open){
          if((pause-=h)<=0){
            const next=waves[wave]!
            next.forEach(spawn);wave++;pause=1.6
            out.push({kind:'wave',side:next.every(s=>s===next[0])?next[0]!:'both',count:next.length})
          }
        }else if(!arena&&!standing().length){over='won';out.push({kind:'won'});return out}
      }
      const fell=people.filter(p=>p.mood==='down'&&!p.fallen)
      for(const p of fell)out.push({kind:'down',id:p.id})
      for(const p of people)think(p,player,h,out)
      if(health<=0){over='lost';out.push({kind:'lost'})}
      return out
    },
  }
}
export type Shootout=ReturnType<typeof shootout>
