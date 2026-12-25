import type {MeshStandardMaterial} from 'three/webgpu'
import {buildNave} from '../nave'
import {cathedralModel} from './cathedral'
import type {Parts} from './packed'

/** DCC_27. The Cathedral of the square: the outside of DCC_09 around the nave, in the frame of the platform. */
export function basilica(stone:MeshStandardMaterial,parts:Parts){
  const outside=cathedralModel(stone,parts)
  outside.root.add(buildNave())
  return outside
}
