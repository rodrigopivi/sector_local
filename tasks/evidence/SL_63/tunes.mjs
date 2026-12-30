// SL_63. Writes down every start of the tune of a victory, with the time and what the screen said.
export const listen=context=>context.addInitScript(()=>{window.__tunes=[];const play=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){if(/mission/.test(this.src))window.__tunes.push([...document.querySelectorAll('strong,h2')].filter(e=>e.checkVisibility()).map(e=>e.textContent).join(' / ').slice(0,80)||'-');return play.call(this)}})
export const tunes=page=>page.evaluate(()=>({count:window.__tunes.length,during:window.__tunes}))
