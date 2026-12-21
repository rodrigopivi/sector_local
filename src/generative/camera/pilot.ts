import type {PerspectiveCamera} from 'three/webgpu'
import type {Block} from '../../traversal'
import type {ResolvedScene} from '../resolve'
import {frameConversation,type Controls} from '../city/shot'

/** Fixed GEN_09 entry for standalone tools. Live shots use the validated request. */
export function conversation(camera:PerspectiveCamera,scene:ResolvedScene,blocks:Block[],controls:Controls){
  return frameConversation(camera,scene,blocks,controls,{
    shot:'shot.keeper',actor:'keeper.pilot',gaze:'keeper.pilot.gaze',follow:'follow'
  })
}
