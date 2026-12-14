import { MeshStandardMaterial, RepeatWrapping, SRGBColorSpace, TextureLoader } from 'three/webgpu'

const files = import.meta.glob<string>('../assets/textures/{sillar,square_cobblestone,bronze}/*', {
  query:'?url', import:'default', eager:true,
})
export async function surface(prefix:string, suffix:string) {
  const loader = new TextureLoader()
  const [map,normalMap,arm] = await Promise.all(['diff','nor_gl','arm'].map(key =>
    loader.loadAsync(files['../assets/textures/'+prefix+key+suffix]!)))
  for(const texture of [map!,normalMap!,arm!]) {
    texture.wrapS=texture.wrapT=RepeatWrapping
    texture.anisotropy=4
  }
  map!.colorSpace=SRGBColorSpace
  return new MeshStandardMaterial({map:map!,normalMap:normalMap!,aoMap:arm!,
    roughnessMap:arm!,metalnessMap:arm!,metalness:1})
}

