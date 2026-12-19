const key='apu.walk.v1'
const scales=[60,80,100] as const
const defaults={sensitivity:100,resolution:100}

export function readSettings(){
  try{
    const saved=JSON.parse(localStorage.getItem(key)??'null')
    const s=saved?.sensitivity
    return {
      sensitivity:Number.isInteger(s)&&s>=25&&s<=200&&s%5===0?s:defaults.sensitivity,
      resolution:scales.includes(saved?.resolution)?Number(saved.resolution):defaults.resolution,
    }
  }catch{return {...defaults}}
}

export function pauseSettings(resize:()=>void){
  const values=readSettings()
  const panel=document.createElement('div')
  panel.className='walk-settings'
  panel.innerHTML=`
    <label for="look-speed">Sensibilidad de cámara <output for="look-speed"></output></label>
    <input id="look-speed" type="range" min="25" max="200" step="5">
    <fieldset><legend>Resolución del juego</legend>
      <div>${scales.map((value,i)=>`<label><input type="radio" name="resolution" value="${value}"><span>${['Baja','Media','Alta'][i]}</span></label>`).join('')}</div>
    </fieldset>`
  const slider=panel.querySelector('input')!
  const output=panel.querySelector('output')!
  function save(){
    try{localStorage.setItem(key,JSON.stringify(values))}catch{/* Current session only. */}
  }
  function showSpeed(){
    output.value=values.sensitivity+' %'
    slider.setAttribute('aria-valuetext',output.value)
  }
  slider.value=String(values.sensitivity)
  showSpeed()
  slider.oninput=()=>{
    values.sensitivity=slider.valueAsNumber
    showSpeed()
    save()
  }
  for(const radio of panel.querySelectorAll<HTMLInputElement>('input[type=radio]')){
    radio.checked=Number(radio.value)===values.resolution
    radio.onchange=()=>{
      values.resolution=Number(radio.value)
      save()
      resize()
    }
  }
  return {values,panel}
}
