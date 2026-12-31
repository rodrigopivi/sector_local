import {text as tr} from '../../language'

// SL_74. What the missions pay, in soles. The campaign saves which missions are finished and whether cleanly, and
// the savings follow from that: an old save has them too, and a replay adds nothing.
type Finished=readonly {readonly id:string,readonly clean:boolean}[]
export const pay:Readonly<Record<string,{readonly soles:number,readonly clean?:number}>>={
  M01:{soles:50,clean:20},
  M03:{soles:300},
  M04:{soles:200},
}
export const savings=(finished:Finished)=>finished.reduce((n,m)=>n+(pay[m.id]?.soles??0)+(m.clean?pay[m.id]?.clean??0:0),0)
/** As it is written in Peru: S/ 1,250. */
export const soles=(n:number)=>'S/ '+String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g,',')

/** Seconds that the last payment stays beside the sum. */
const NEWS=5
/** The sum under the map. `hold` keeps back what the player has not been given yet. */
export function purse(read:()=>Finished){
  const root=document.createElement('div')
  root.className='purse'
  root.innerHTML='<b></b><i hidden></i>'
  const sum=root.querySelector('b')!,news=root.querySelector('i')!
  document.body.append(root)
  let now=savings(read()),shown=now,left=0,wait=0,text='',held=false
  function draw(){
    const next=soles(shown)+'/'+document.documentElement.lang
    if(next===text)return
    text=next
    sum.textContent=soles(shown)
    root.title=tr('Tus ahorros','Your savings')
    root.setAttribute('aria-label',root.title+': '+soles(now))
  }
  draw()
  return {
    update(dt:number,hold=false){
      if((wait-=dt)<=0||held&&!hold){
        wait=.4
        if(!hold){
          const next=savings(read())
          if(next>now){news.textContent='+ '+soles(next-now);news.hidden=false;left=NEWS}
          now=next
        }
      }
      held=hold
      if(left>0&&(left-=dt)<=0)news.hidden=true
      if(shown!==now){
        const step=Math.max(40,Math.abs(now-shown)*2)*dt
        shown=Math.abs(now-shown)<=step||matchMedia('(prefers-reduced-motion:reduce)').matches?now:shown+Math.sign(now-shown)*step
      }
      draw()
    },
    dispose(){root.remove()},
  }
}
