import {readFileSync} from 'node:fs'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {inspect} from './ladder.mjs'
import {hash} from '../export/glb.mjs'

export async function load(){
  const scenes={},metrics={}
  for(const level of ['near','middle','distant']){
    const data=readFileSync('qa-output/DCC_05/'+level+'.glb')
    const {scene}=await new GLTFLoader().parseAsync(Uint8Array.from(data).buffer,'')
    scenes[level]=scene
    metrics[level]={...inspect(scene,level),file:data.length,sha256:hash(data)}
  }
  return {scenes,metrics}
}
