export type Move='jab'|'guard'|'slip'
type Phase='ready'|'tell'|'strike'|'counter'|'break'|'lost'|'won'
const rounds=[
  {pattern:'JJJ',wind:1.28,hp:60,damage:13},
  {pattern:'HHJH',wind:1.04,hp:85,damage:18},
  {pattern:'JHHJJHJ',wind:.83,hp:110,damage:23},
]

/** Seconds, simulated only while the fight is in focus. A committed defence
 * lasts until contact. The last part of the tell earns a second punch. */
export function bout(difficulty:'easy'|'normal'|'hard'='normal'){
  const pace=difficulty==='easy'?1.32:difficulty==='hard'?.82:1
  let round=0,beat=0,life=100,enemy=rounds[0]!.hp
  let phase:Phase='ready',left=2,duration=left,clock=0
  let move:Move|undefined,perfect=false,hits=0,streak=0,lock=0
  let feedback:'early'|'hurt'|'perfect'|'safe'|'hit'|'double'|undefined
  const rival=()=>rounds[round]!
  const heavy=()=>rival().pattern[beat%rival().pattern.length]==='H'
  function change(next:Phase,time:number){
    phase=next;duration=left=time
  }
  function tell(){
    move=feedback=undefined;perfect=false;hits=0
    change('tell',(rival().wind+(heavy()?.23:0))*pace)
  }
  function advance(){
    switch(phase){
      case 'ready':tell();break
      case 'tell':change('strike',.18);break
      case 'strike':
        if(move===(heavy()?'slip':'guard')){
          feedback=perfect?'perfect':'safe'
          streak++
          change('counter',(perfect?1.12:.91)*pace)
        }else{
          life=Math.max(0,life-Math.round((rival().damage+(heavy()?4:0))/pace))
          feedback='hurt';streak=0
          change(life?'counter':'lost',.6)
        }
        break
      case 'counter':beat++;tell();break
      case 'break':
        round++;beat=0;life=Math.min(100,life+22);enemy=rival().hp
        change('ready',1.45);move=feedback=undefined;hits=0;perfect=false
        break
    }
  }
  function act(action:Move){
    if(lock>0)return
    if(phase==='tell'&&!move){
      if(action==='jab'){
        feedback='early';lock=.35
      }else{
        move=action;perfect=left<=duration*.42
        feedback=undefined
      }
    }else if(phase==='counter'&&feedback!=='hurt'&&action==='jab'&&hits<(perfect?2:1)){
      hits++;lock=.29;feedback=hits===2?'double':'hit'
      enemy=Math.max(0,enemy-(hits===2?10:15))
      if(!enemy){
        change(round===rounds.length-1?'won':'break',2)
        return (['round1','round2','round3'] as const)[round]
      }
    }
  }
  function step(dt:number){
    while(dt>0&&phase!=='lost'&&phase!=='won'){
      const d=Math.min(dt,left)
      clock+=d;lock=Math.max(0,lock-d);left-=d;dt-=d
      if(left<=0)advance()
    }
  }
  function read(){
    return {phase,round,life,enemy,max:rival().hp,heavy:heavy(),clock,move,perfect,hits,lock,feedback,streak,
      progress:1-left/duration,canHit:phase==='counter'&&feedback!=='hurt'&&hits<(perfect?2:1)}
  }
  return {act,step,read}
}
export type Fight=ReturnType<ReturnType<typeof bout>['read']>
