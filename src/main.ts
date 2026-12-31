import {loading,loaded,failed} from './loading'
import {requireLandscape} from './orientation'
import {setLanguage,text} from './language'
import './style.css'
import {createRenderer} from './renderer'
import {prepareCity,type CityLoader} from './generative/city/start'
import {readSettings} from './settings'
import {keepSize} from './steady'
import {defaultCity,selectInstance} from './instances/registry'

keepSize()

const fixtures=new Map<string,CityLoader>()
if(import.meta.env.DEV)fixtures.set('harbor',()=>import('../content/fixtures/cities/harbor'))

const status=document.querySelector('footer')!
async function start(){
  setLanguage(readSettings().language)
  status.textContent=text('Preparando escena…','Preparing scene…')
  await requireLandscape()
  const params=new URLSearchParams(location.search)
  let selection
  try{selection=selectInstance(params,fixtures)}
  catch(error){
    status.textContent=text('Combinación no disponible. Comprueba el enlace.','Unavailable combination. Check the link.')
    throw error
  }
  const {id,load}=selection
  if(import.meta.env.DEV&&params.has('citySwitch')){
    const {installSwitcher}=await import('./generative/city/switcher')
    installSwitcher([defaultCity,...fixtures.keys()],id,params)
    return
  }
  loading(0)
  const city=await prepareCity(new Map([[id,load]]),id).catch(error=>{
    status.textContent=text('No se pudo cargar la ciudad. Comprueba el enlace o recarga la página.','City unavailable. Check the link or reload the page.')
    throw error
  })
  loading(1)
  const renderer=await createRenderer(document.querySelector('canvas')!).catch(error=>{
    status.textContent=text('Se necesita WebGL 2 o WebGPU para mostrar la escena.','WebGL 2 or WebGPU is required to display this scene.')
    throw error
  })
  if(import.meta.env.DEV&&params.has('cityFrame')){
    window.frameElement?.addEventListener('city-retire',()=>renderer.dispose(),{once:true})
  }
  try{
    await city.start({renderer,status,params,spawn:city.spawn,locate:city.locate})
    loaded()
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
  failed()
  console.warn(error)
})
