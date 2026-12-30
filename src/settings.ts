import {modes,preferred,type Mode} from './quality.ts'
import {localize,setLanguage,type Language} from './language.ts'

export const hintSeconds={easy:7,normal:4,hard:3}
type Difficulty=keyof typeof hintSeconds
const key='apu.walk.v1'
const scales=[60,80,100] as const
type Settings={sensitivity:number,resolution:number,volume:number,voices:number,language:Language,difficulty:Difficulty}
const defaults:Settings={sensitivity:100,resolution:100,volume:55,voices:90,language:'es',difficulty:'normal'}

export function readSettings():Settings{
  try{
    const saved=JSON.parse(localStorage.getItem(key)??'null')
    const s=saved?.sensitivity
    return {
      language:saved?.language==='en'?'en':'es',
      difficulty:typeof saved?.difficulty==='string'&&Object.hasOwn(hintSeconds,saved.difficulty)?saved.difficulty as Difficulty:defaults.difficulty,
      volume:Number.isInteger(saved?.volume)&&saved.volume>=0&&saved.volume<=100?saved.volume:defaults.volume,
      voices:Number.isInteger(saved?.voices)&&saved.voices>=0&&saved.voices<=100?saved.voices:defaults.voices,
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
    <div class="preferences">
      <label><b></b><select id="game-language">
        <option lang="es" value="es">Español</option><option lang="en" value="en">English</option>
      </select></label>
      <label><b></b><select id="game-difficulty" aria-describedby="difficulty-help">
        <option value="easy"></option><option value="normal"></option><option value="hard"></option>
      </select></label>
    </div>
    <small id="difficulty-help"></small>
    <label class="quality"><strong></strong><select id="game-quality">
      ${modes.map(mode=>`<option value="${mode}"></option>`).join('')}
    </select></label>
    <label for="look-speed"><b></b> <output for="look-speed"></output></label>
    <input id="look-speed" type="range" min="25" max="200" step="5">
    <label for="sound-level"><b></b> <output for="sound-level"></output></label>
    <input id="sound-level" type="range" min="0" max="100" step="1">
    <label for="voice-level"><b></b> <output for="voice-level"></output></label>
    <input id="voice-level" type="range" min="0" max="100" step="1">
    <fieldset><legend></legend>
      <div>${scales.map(value=>`<label><input type="radio" name="resolution" value="${value}"><span></span></label>`).join('')}</div>
    </fieldset>`
  function save(){
    try{localStorage.setItem(key,JSON.stringify(values))}catch{/* Current session only. */}
  }
  const quality=panel.querySelector<HTMLSelectElement>('#game-quality')!
  quality.value=preferred(new URLSearchParams(location.search).get('quality'))
  quality.onchange=()=>{
    try{localStorage.setItem('sectorlocal.quality',quality.value)}catch{/* Session only. */}
    resize()
  }
  const language=panel.querySelector<HTMLSelectElement>('#game-language')!
  const difficulty=panel.querySelector<HTMLSelectElement>('#game-difficulty')!
  language.value=values.language
  difficulty.value=values.difficulty
  function help(){
    const seconds=hintSeconds[values.difficulty]
    panel.querySelector('#difficulty-help')!.textContent=values.language==='en'
      ? 'Changes the chases. Hints stay visible for '+seconds+' s.'
      : 'Cambia las persecuciones. Las pistas duran '+seconds+' s.'
  }
  language.onchange=()=>{
    values.language=language.value==='en'?'en':'es'
    save()
    setLanguage(values.language)
  }
  difficulty.onchange=()=>{
    values.difficulty=difficulty.value as Difficulty
    save()
    help()
  }
  localize(en=>{
    panel.querySelector('.quality strong')!.textContent=en?'Graphics':'Gráficos'
    Array.from(quality.options).forEach((o,i)=>o.textContent=(en?['Auto','Low','Medium','High']:['Auto','Bajos','Medios','Altos'])[i]!)
    const labels=en?['Language','Difficulty','Camera sensitivity','Volume','Voices (Spanish)']:['Idioma','Dificultad','Sensibilidad de cámara','Volumen','Voces']
    panel.querySelectorAll('b').forEach((b,i)=>b.textContent=labels[i]!)
    Array.from(difficulty.options).forEach((o,i)=>o.textContent=(en?['Easy','Normal','Hard']:['Fácil','Normal','Difícil'])[i]!)
    panel.querySelector('legend')!.textContent=en?'Game resolution':'Resolución del juego'
    panel.querySelectorAll('span').forEach((span,i)=>span.textContent=(en?['Low','Medium','High']:['Baja','Media','Alta'])[i]!)
    help()
  })
  function range(id:string,field:'sensitivity'|'volume'|'voices'){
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
  range('voice-level','voices')
  for(const radio of panel.querySelectorAll<HTMLInputElement>('input[type=radio]')){
    radio.checked=Number(radio.value)===values.resolution
    radio.onchange=()=>{
      values.resolution=Number(radio.value)
      save()
      resize()
    }
  }
  return {values,panel,get quality(){return quality.value as Mode}}
}
