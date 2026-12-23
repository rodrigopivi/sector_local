import {Group,Mesh,MeshStandardMaterial,type BufferGeometry} from 'three/webgpu'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {coursedStone,streetBatch} from '../streetFacade'
import type {DistrictBuilder} from './contracts'
import {buildForecourt,churchFrame} from './forecourt'
import {stonework} from './model'
import {oldLook} from './mode'
import {buildOldChurch} from './oldChurch'

export {portalMode} from './mode'

// DCC_20. The church, the convent door, the Third Order and El Fierro come from Blender.
// Steps, rails and footprints stay in code, where walking reads them.
export const buildChurch:DistrictBuilder=input=>{
  if(oldLook())return buildOldChurch(input)
  const {layout,stone}=input,group=new Group()
  const batch=streetBatch(true),trim:BufferGeometry[]=[],metal:BufferGeometry[]=[]
  const {solids,height}=buildForecourt(layout,batch,trim,metal)
  const source=stone.clone()
  source.vertexColors=true
  const {X,Y,Z}=churchFrame(layout),model=stonework(stone)
  model.geometry.translate(X,Y,Z)
  for(const mesh of [batch.mesh(coursedStone(source)),new Mesh(mergeGeometries([...trim,...metal]),source),model]){
    mesh.castShadow=mesh.receiveShadow=true
    group.add(mesh)
  }
  return {group,solids,height}
}
