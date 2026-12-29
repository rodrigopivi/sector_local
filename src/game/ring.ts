export type Move='jab'|'hook'|'guard'|'slip'|'left'|'right'
type Phase='fight'|'break'|'lost'|'won'
type Result='hit'|'counter'|'blocked'|'dodge'|'miss'|'hurt'|'parry'|'crushed'
const rounds=[
  {hp:145,pattern:'JJH',wind:.49,recover:.71,speed:1.24,damage:8},
  {hp:185,pattern:'HJHH',wind:.39,recover:.55,speed:1.48,damage:11},
  {hp:225,pattern:'JJHJH',wind:.31,recover:.38,speed:1.85,damage:13},
]
const clamp=(v:number,min:number,max:number)=>Math.min(max,Math.max(min,v))

/** Metres on the ring axis, seconds of active play. Independent attack
 * clocks allow trades. Only contact resolves damage, never the input. */
export function bout(difficulty:'easy'|'normal'|'hard'='normal'){
  const pace=difficulty==='easy'?1.32:difficulty==='hard'?.86:1
  let phase:Phase='fight',clock=0,round=0,life=100,enemy=rounds[0]!.hp
  let x=-.49,y=.49,beat=0,rest=.54*pace,wind=0,charge=0,retreat=0
  let strike=0,heavy=false,hand=1,stun=0,recoil=0,enemyStrike=0
  let slip=0,dodgeLock=0,guard=0,counter=0,brace=0
  let avoided=0,lastHook=-1
  let combo=0,chain=0,repeat=0,breakTime=0
  let result:Result|undefined,notice=0,contacts=0
  let queued:Move|undefined,buffer=0,tap=0,directionTap=0
  const held=new Set<Move>()
  const rival=()=>rounds[round]!
  const power=()=>rival().pattern[beat%rival().pattern.length]==='H'
  const guarding=()=>!strike&&!slip&&!stun&&(guard>0||held.has('guard'))
  function feedback(value:Result){
    result=value;notice=.37;contacts++
  }
  function begin(move:Move){
    if(move==='guard'){guard=.18;return}
    if(move==='slip'&&!dodgeLock){
      slip=.26;dodgeLock=.55;strike=guard=0;return
    }
    if(move!=='jab'&&move!=='hook')return
    heavy=move==='hook';hand=heavy?1:-hand
    strike=heavy?.39:.225
    guard=0
  }
  function act(move:Move){
    if(phase!=='fight')return
    if(move==='left'||move==='right'){
      directionTap=move==='left'?-1:1
      tap=.075
      return
    }
    if(stun||slip>.1||strike&&move!=='slip'){
      queued=move;buffer=.23
    }else begin(move)
  }
  function hold(move:Move,down:boolean){
    if(!down){held.delete(move);return}
    if(!held.has(move)){held.add(move);act(move)}
  }
  function clear(){held.clear();queued=undefined;guard=tap=0}
  function contact(){
    if(y-x>(heavy?1.21:1.08)){feedback('miss');return}
    if(heavy&&lastHook>clock&&!counter){
      avoided=.23;feedback('miss');combo=0;lastHook=clock+.57
      return
    }
    lastHook=heavy?clock+.57:0
    // A covered rival absorbs repeated jabs. A hook breaks the guard.
    if(brace&&!heavy&&!counter){feedback('blocked');return}
    combo++;chain=.68
    const bonus=counter>0
    feedback(bonus?'counter':'hit')
    enemy=Math.max(0,enemy-(heavy?21:10)-(bonus?10:0)-(heavy&&combo>=3?9:0))
    counter=0;recoil=.17
    y=Math.min(1.53,y+(heavy?.22:.065))
    repeat=heavy?0:repeat+1
    brace=repeat>=2?.58:0
    if(heavy||bonus){
      if(wind>.09&&combo>=3||bonus){wind=0;rest=.26}
      if(!wind)retreat=.08
    }
    if(enemy)return
    phase=round===2?'won':'break';breakTime=.68;wind=0
    clear()
    return (['round1','round2','round3'] as const)[round]
  }
  function incoming(){
    enemyStrike=.16
    const strong=power()
    beat++
    rest=(rival().recover+(strong?.14:0))*pace
    if(y-x>(strong?1.21:1.12)||slip){
      feedback('dodge');counter=.42;return
    }
    if(guarding()&&!strong){
      feedback('parry');counter=.39;return
    }
    const covered=guarding()
    life=Math.max(0,life-Math.round((rival().damage+(strong?6:0))*(covered?.45:1)/pace))
    x=Math.max(-1.53,x-(strong?.21:.11))
    stun=covered?.09:.14;combo=0
    feedback(covered?'crushed':'hurt')
    if(!life){phase='lost';clear()}
  }
  function tick(dt:number){
    clock+=dt
    const decay=(time:number)=>Math.max(0,time-dt)
    if(phase==='break'){
      if((breakTime-=dt)>0)return
      round++;enemy=rival().hp;life=Math.min(100,life+20)
      x=-.49;y=.49;rest=.36;phase='fight';result=undefined
      avoided=lastHook=beat=combo=repeat=strike=slip=stun=brace=retreat=enemyStrike=recoil=counter=dodgeLock=0
      return
    }
    avoided=decay(avoided);stun=decay(stun);slip=decay(slip);dodgeLock=decay(dodgeLock)
    guard=decay(guard);counter=decay(counter);brace=decay(brace)
    recoil=decay(recoil);enemyStrike=decay(enemyStrike);retreat=decay(retreat)
    notice=decay(notice);chain=decay(chain);buffer=decay(buffer)
    if(!chain)combo=repeat=0
    if(!notice)result=undefined
    if(!buffer)queued=undefined
    if(!strike&&!stun&&slip<=.1){
      const move=queued??(held.has('hook')?'hook':held.has('jab')?'jab':undefined)
      if(move){queued=undefined;begin(move)}
    }
    const direction=Number(held.has('right'))-Number(held.has('left'))||(tap?directionTap:0)
    tap=decay(tap)
    const advance=direction||(!stun&&strike&&y-x>.92?.82:0)
    x=clamp(x+advance*dt*(slip?3.1:2.05),-1.53,y-.8)
    if(strike){
      const impact=heavy?.23:.15
      const before=strike
      strike=decay(strike)
      if(before>impact&&strike<=impact){
        const event=contact()
        if(event)return event
      }
    }
    if(wind){
      wind=decay(wind)
      if(!wind)incoming()
    }else{
      rest=decay(rest)
      if(retreat)y=Math.min(1.53,y+dt*.94)
      else if(y-x>.95)y-=rival().speed*dt
      if(!rest&&y-x<1.08){
        charge=wind=(rival().wind+(power()?.13:0))*pace
      }
    }
  }
  function step(dt:number){
    while(dt>0&&(phase==='fight'||phase==='break')){
      const slice=Math.min(dt,1/120)
      const event=tick(slice)
      if(event)return event
      dt-=slice
    }
  }
  function read(){
    const duration=heavy?.39:.225,impact=heavy?.23:.15
    const punch=strike>impact?(duration-strike)/(duration-impact):strike/impact
    return {phase,round,life,enemy,max:rival().hp,x,y,clock,heavy,hand,punch,combo,result,contacts,
      avoided,guard:guarding(),slip,stun,recoil,brace,wind:wind?1-wind/charge:0,
      hook:wind?power():rival().pattern[(beat+rival().pattern.length-1)%rival().pattern.length]==='H',
      attack:wind?Math.max(0,1-wind/.12):enemyStrike/.16,counter}
  }
  return {act,hold,clear,step,read}
}
export type Fight=ReturnType<ReturnType<typeof bout>['read']>
