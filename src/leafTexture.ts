import { SRGBColorSpace, type Texture, type TextureLoader } from 'three/webgpu'
import leafFile from '../assets/runtime/foliage/leaf-cluster.png'

// Overlapping leaves with a ragged outer edge, stored as a fixed PNG. The
// earlier Canvas 2D drawing rasterized in two ways on WebGL 2 (QA_12); this
// file is its leaf A raster byte for byte. Verify it with
// node tools/check-leaf-texture.mjs.
export async function leafTexture(loader:TextureLoader):Promise<Texture>{
  const map=await loader.loadAsync(leafFile)
  map.colorSpace=SRGBColorSpace
  map.anisotropy=4
  return map
}
