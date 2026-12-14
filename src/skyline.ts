import {
  DoubleSide, Mesh, MeshBasicMaterial, RepeatWrapping, SRGBColorSpace, TextureLoader,
} from 'three/webgpu'
import survey from '../assets/terrain/peaks.json'
import panorama from '../assets/terrain/ridges.png?url'

import { terrainGeometry } from './terrainGeometry'

export async function skyline(){
  const map=await new TextureLoader().loadAsync(panorama)
  map.colorSpace=SRGBColorSpace
  map.wrapS=RepeatWrapping
  const {root,g}=terrainGeometry(survey.peaks)
  g.computeVertexNormals()
  const ridge=new Mesh(g,new MeshBasicMaterial({map,alphaTest:.5,side:DoubleSide,
    fog:false,toneMapped:false}))
  ridge.name='Arequipa • Copernicus GLO-30'
  root.add(ridge)
  return root
}
