// SL_65. Writes down each spoken line: how long it was heard, of how many seconds, and whether two were heard at once.
export const hear=context=>context.addInitScript(()=>{
  window.__speech=[];const play=HTMLMediaElement.prototype.play,name=a=>a.src.split('/').pop().match(/^m0\d-[a-z0-9]+(-\d)?(?=[-.])/)?.[0]
  HTMLMediaElement.prototype.play=function(){
    const n=name(this)
    if(n){
      const q={line:n,both:window.__speech.some(o=>!o.a.paused&&!o.a.ended&&o.a!==this),a:this};window.__speech.push(q)
      const end=()=>{q.heard??=+this.currentTime.toFixed(1);q.of=+this.duration.toFixed(1)};this.addEventListener('pause',end,{once:true});this.addEventListener('ended',end,{once:true})
    }
    return play.call(this)
  }
})
export const speech=page=>page.evaluate(()=>window.__speech.map(q=>q.line+' '+(q.heard??'…')+'/'+(q.of??'')+(q.both?' WITH ANOTHER':'')).join(', '))
