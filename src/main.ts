import {loading,loaded,failed} from './loading'
import {requireLandscape} from './orientation'
import {setLanguage,text} from './language'
import './style.css'
import {createRenderer,displayScene} from './renderer'
import {calibrationScene} from './calibration'
import {prepareCity,type CityLoader} from './generative/city/start'
import {readSettings} from './settings'

const cities=new Map<string,CityLoader>([
  ['arequipa',()=>import('./cities/arequipa/start')]
])
if(import.meta.env.DEV)cities.set('harbor',()=>import('../content/fixtures/cities/harbor'))

const status=document.querySelector('footer')!
async function start(){
  setLanguage(readSettings().language)
  status.textContent=text('Preparando escena…','Preparing scene…')
  await requireLandscape()
  const params=new URLSearchParams(location.search)
  const id=params.get('city')??'arequipa'
  if(import.meta.env.DEV&&params.has('citySwitch')){
    const {installSwitcher}=await import('./generative/city/switcher')
    installSwitcher([...cities.keys()],id,params)
    return
  }
  const progress=!params.has('calibration')&&!params.has('sunrise')
  if(progress)loading(0)
  const city=params.has('calibration')?undefined:await prepareCity(cities,id).catch(error=>{
    status.textContent=text('No se pudo cargar la ciudad. Comprueba el enlace o recarga la página.','City unavailable. Check the link or reload the page.')
    throw error
  })
  if(progress)loading(1)
  const renderer=await createRenderer(document.querySelector('canvas')!).catch(error=>{
    status.textContent=text('Se necesita WebGL 2 o WebGPU para mostrar la escena.','WebGL 2 or WebGPU is required to display this scene.')
    throw error
  })
  if(!city){
    const {scene,camera,frame}=calibrationScene()
    status.textContent=text('Materiales · ','Materials · ')+displayScene(renderer,scene,camera,frame)
    return
  }
  if(import.meta.env.DEV&&params.has('cityFrame')){
    window.frameElement?.addEventListener('city-retire',()=>renderer.dispose(),{once:true})
  }
  try{
    await city.start({renderer,status,params,spawn:city.spawn,locate:city.locate})
    if(progress)loaded()
    document.body.dataset.city=id
    if(import.meta.env.DEV&&params.has('cityFrame')){
      await new Promise(requestAnimationFrame)
      window.frameElement?.dispatchEvent(new Event('city-ready'))
    }
  }catch(error){
    if(import.meta.env.DEV&&params.has('cityFrame')&&window.frameElement)throw error
    renderer.dispose()
    throw error
  }
}
start().catch(error=>{
  document.body.dataset.cityError='true'
  if(import.meta.env.DEV&&new URLSearchParams(location.search).has('cityFrame')){
    window.frameElement?.dispatchEvent(new Event('city-error'))
  }
  if(!new URLSearchParams(location.search).has('calibration'))failed()
  console.warn(error)
})
