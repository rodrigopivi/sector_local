// Test installation only. Never derive approvals from the submitted manifest.
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {compileEntry} from './exchange.mjs'

const read=name=>readFileSync(new URL('../../../'+name,import.meta.url))
export const fixture=read('content/fixtures/dcc02/door.json')
export function installation(){
  const assets=new Map([['ee734881f7fb2277e25c576a874f1ae99cc2557de2eed9025ff24f4eff7eec15',
    {asset:'architecture.door',version:1,variant:'left',key:'study.door.left'}]])
  const materials=new Map(['wood','brass'].map(key=>[key,{
    scope:'city',city:'arequipa',kind:'material',key,version:1,variant:'standard'
  }]))
  const inputs=new Map([
    ['tools/blender/bootstrap/door.py',read('tools/blender/bootstrap/door.py')],
    ['door.geometry.json',read('content/fixtures/dcc02/door.geometry.json')]
  ])
  return {assets,materials,inputs}
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const {shipping}=compileEntry(fixture,installation())
  console.log(JSON.stringify(shipping,null,2))
}
