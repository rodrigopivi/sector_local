const key='apu.walk.v1'
const scales=[60,80,100] as const
const defaults={sensitivity:100,resolution:100,volume:55}

export function readSettings(){
  try{
    const saved=JSON.parse(localStorage.getItem(key)??'null')
    const s=saved?.sensitivity
    return {
      volume:Number.isInteger(saved?.volume)&&saved.volume>=0&&saved.volume<=100?saved.volume:defaults.volume,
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
    <label for="sound-level">Volumen <output for="sound-level"></output></label>
    <input id="sound-level" type="range" min="0" max="100" step="1">
    <fieldset><legend>Resolución del juego</legend>
      <div>${scales.map((value,i)=>`<label><input type="radio" name="resolution" value="${value}"><span>${['Baja','Media','Alta'][i]}</span></label>`).join('')}</div>
    </fieldset>`
  function save(){
    try{localStorage.setItem(key,JSON.stringify(values))}catch{/* Current session only. */}
  }
  function range(id:string,field:'sensitivity'|'volume'){
    const input=panel.querySelector<HTMLInputElement>('#'+id)!
    const output=panel.querySelector<HTMLOutputElement>(`output[for="${id}"]`)!
    function show(){
      output.value=values[field]+' %'
      input.setAttribute('aria-valuetext',output.value)
    }
    input.value=String(values[field])
    show()
    input.oninput=()=>{
      values[field]=input.valueAsNumber
      show()
      save()
    }
  }
  range('look-speed','sensitivity')
  range('sound-level','volume')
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
