import { MeshStandardMaterial, RepeatWrapping, SRGBColorSpace, TextureLoader, type Texture } from 'three/webgpu'

const files = import.meta.glob<string>('../assets/textures/{sillar,bronze}/*', {
  query:'?url', import:'default', eager:true,
})
export async function surface(prefix:string, suffix:string) {
  const loader = new TextureLoader()
  const [map,normalMap,arm] = await Promise.all(['diff','nor_gl','arm'].map(key =>
    loader.loadAsync(files['../assets/textures/'+prefix+key+suffix]!)))
  return mappedSurface(map!,normalMap!,arm!)
}

export async function streetPreview(){
  const maps=import.meta.glob<string>('../assets/runtime/scenery/*.jpg',{query:'?url',import:'default',eager:true})
  const loader=new TextureLoader()
  const [map,normalMap,arm]=await Promise.all(['diff','nor_gl','arm'].map(key=>
    loader.loadAsync(maps['../assets/runtime/scenery/'+key+'.jpg']!)))
  return mappedSurface(map!,normalMap!,arm!)
}

export function mappedSurface(map:Texture,normalMap:Texture,arm:Texture){
  for(const texture of [map,normalMap,arm]) {
    texture.wrapS=texture.wrapT=RepeatWrapping
    texture.anisotropy=4
  }
  map.colorSpace=SRGBColorSpace
  return new MeshStandardMaterial({map,normalMap,aoMap:arm,
    roughnessMap:arm,metalnessMap:arm,metalness:1})
}

