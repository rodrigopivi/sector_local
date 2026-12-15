import {LoadingManager, type WebGPURenderer} from 'three/webgpu'
import {KTX2Loader} from 'three/addons/loaders/KTX2Loader.js'
import license from '../assets/runtime/scenery/basis-license.txt?url'
import js from 'three/addons/libs/basis/basis_transcoder.js?url'
import wasm from 'three/addons/libs/basis/basis_transcoder.wasm?url'
import color from '../assets/runtime/scenery/diff.ktx2?url'
import normals from '../assets/runtime/scenery/nor_gl.ktx2?url'
import packed from '../assets/runtime/scenery/arm.ktx2?url'
import {mappedSurface} from './surface'

// Vite fingerprints both worker files, including on nested static hosts.
export async function detailedPaving(renderer:WebGPURenderer){
  renderer.domElement.dataset.basisLicense=license
  const manager=new LoadingManager()
  manager.setURLModifier(path=>path==='basis_transcoder.js'?js:path==='basis_transcoder.wasm'?wasm:path)
  const loader=new KTX2Loader(manager).setWorkerLimit(2).detectSupport(renderer)
  try{
    const results=await Promise.allSettled([color,normals,packed].map(url=>loader.loadAsync(url)))
    const failure=results.find(r=>r.status==='rejected')
    const textures=results.flatMap(r=>r.status==='fulfilled'?[r.value]:[])
    if(failure){
      for(const t of textures)t.dispose()
      throw failure.reason
    }
    return mappedSurface(textures[0]!,textures[1]!,textures[2]!)
  }finally{loader.dispose()}
}
