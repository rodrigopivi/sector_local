import {SRGBColorSpace,Texture,type WebGPURenderer} from 'three/webgpu'

/**
 * CORE_42. The faces and the clothes are large pictures. An image element is
 * decoded on the main thread when it goes to the graphics chip. A bitmap made
 * from the file is decoded beside it. It is turned over here because WebGL
 * cannot turn a bitmap, so both renderers get the same rows.
 */
export async function loadAtlas(url:string,signal?:AbortSignal){
  const response=await fetch(url,signal?{signal}:{})
  if(!response.ok)throw new Error(url+' HTTP '+response.status)
  const bitmap=await createImageBitmap(await response.blob(),{imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'})
  const t=new Texture(bitmap)
  t.flipY=false
  t.colorSpace=SRGBColorSpace
  t.anisotropy=4
  t.needsUpdate=true
  return t
}

/** Give one picture to the graphics chip now, and free the copy in ordinary memory. */
export function handOver(renderer:WebGPURenderer,map:Texture){
  renderer.initTexture(map)
  if(map.image instanceof ImageBitmap)map.image.close()
}
