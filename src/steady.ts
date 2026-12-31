// SL_69. Safari enlarges the page on two quick taps or a pinch. src/style.css forbids both; this is for what gets past it.
export function keepSize(){
  const view=window.visualViewport
  const enlarged=()=>!!view&&view.scale>1.01
  // Were the page enlarged all the same, two fingers must be able to bring it back.
  view?.addEventListener('resize',()=>document.documentElement.toggleAttribute('data-enlarged',enlarged()))
  for(const type of ['gesturestart','gesturechange'])document.addEventListener(type,e=>{if(!enlarged())e.preventDefault()},{passive:false})
  // Buttons keep every quick tap: only the picture and the words swallow the second one.
  let last=-1e9
  document.addEventListener('touchend',e=>{
    const again=e.timeStamp-last<350
    last=e.timeStamp
    if(again&&e.cancelable&&!(e.target as Element).closest('button,a,input,select,label'))e.preventDefault()
  },{passive:false})
}
