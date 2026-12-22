// Offline geometry inspection only. No game scene or external requests.
import {chromium} from 'playwright-core'
import {writeFileSync} from 'node:fs'
import {study} from './build.mjs'

const root=new URL('./',import.meta.resolve('three'))
const blocks=(await study())()
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:960,height:540}})
  await page.route('**/*',route=>{
    const path=new URL(route.request().url()).pathname
    if(path==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html>'})
    if(!['/three.module.js','/three.core.js'].includes(path))return route.abort()
    return route.fulfill({path:new URL(path.slice(1),root).pathname,contentType:'text/javascript'})
  })
  await page.goto('https://preview.invalid/')
  for(const {id,lots,batches} of blocks){
    const {point,spec:s}=lots.find(l=>l.spec.stairs&&l.spec.floors===2)??lots.find(l=>l.spec.stairs)
    const target=point(0,s.setback),eye=point(-4,s.setback-15)
    let control
    for(const merged of [false,true]){
      const meshes=merged?batches:lots.flatMap(l=>[l.stone,l.glass])
      const result=await page.evaluate(async ({geos,eye,target,y})=>{
        const T=await import('/three.module.js')
        const renderer=new T.WebGLRenderer({antialias:true})
        renderer.setSize(960,540)
        const camera=new T.PerspectiveCamera(48,960/540,.1,250)
        camera.position.set(eye[0],y+1.65,eye[1])
        camera.lookAt(target[0],y+3.3,target[1])
        const scene=new T.Scene()
        scene.background=new T.Color(0xbdd7e5)
        const sun=new T.DirectionalLight(0xfff4db,2)
        sun.position.set(5,7,3)
        scene.add(sun,new T.HemisphereLight(0xffffff,0xefe1cc,1.8))
        const materials=[new T.MeshLambertMaterial({vertexColors:true}),new T.MeshLambertMaterial({color:0x324858})]
        const loader=new T.BufferGeometryLoader()
        geos.forEach((geo,i)=>{
          const mesh=new T.Mesh(loader.parse(geo),materials[i%2])
          mesh.frustumCulled=false
          scene.add(mesh)
        })
        renderer.render(scene,camera)
        const image=renderer.domElement.toDataURL()
        const {calls,triangles}=renderer.info.render
        renderer.dispose()
        renderer.forceContextLoss()
        return {calls,triangles,image}
      },{geos:meshes.map(m=>m.toJSON()),eye,target,y:s.threshold})
      console.log(id,merged?'merged':'individual',result.calls,result.triangles)
      if(!merged)control=result.image
      else{
        if(control!==result.image)throw Error('Batching changed pixels in '+id)
        writeFileSync('tasks/evidence/GEO_07/'+id+'.png',Buffer.from(result.image.split(',')[1],'base64'))
      }
    }
  }
}finally{await browser.close()}
