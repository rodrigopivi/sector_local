import './style.css'
import {createRenderer,displayScene} from './renderer'
import {calibrationScene} from './calibration'
import {prepareCity,type CityLoader} from './generative/city/start'

const cities=new Map<string,CityLoader>([
  ['arequipa',()=>import('./cities/arequipa/start')]
])
if(import.meta.env.DEV)cities.set('harbor',()=>import('../content/fixtures/cities/harbor'))

const status=document.querySelector('footer')!
async function start(){
  const params=new URLSearchParams(location.search)
  const id=params.get('city')??'arequipa'
  const city=params.has('calibration')?undefined:await prepareCity(cities,id).catch(error=>{
    status.textContent='No se pudo cargar la ciudad. Comprueba el enlace o recarga la página.'
    throw error
  })
  const renderer=await createRenderer(document.querySelector('canvas')!).catch(error=>{
    status.textContent='Se necesita WebGL 2 o WebGPU para mostrar la escena.'
    throw error
  })
  if(!city){
    const {scene,camera,frame}=calibrationScene()
    status.textContent='Materiales · '+displayScene(renderer,scene,camera,frame)
    return
  }
  try{
    await city.start({renderer,status,params,spawn:city.spawn,locate:city.locate})
    document.body.dataset.city=id
  }catch(error){
    renderer.dispose()
    throw error
  }
}
start().catch(error=>{
  document.body.dataset.cityError='true'
  console.warn(error)
})
