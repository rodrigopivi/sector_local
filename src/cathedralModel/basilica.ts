import type {MeshStandardMaterial} from 'three/webgpu'
import {buildNave} from '../nave'
import {cathedralModel} from './cathedral'

/** DCC_27. The Cathedral of the square: the outside of DCC_09 around the nave, in the frame of the platform. */
export function basilica(stone:MeshStandardMaterial){
  const outside=cathedralModel(stone)
  outside.root.add(buildNave())
  return outside
}
