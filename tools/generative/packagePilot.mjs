// Rebuild only the registered local packs. No Vite/engine rebuild is required.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {prepare,installedCity} from './compile.mjs'
import {decodeDocument} from '../../src/generative/city/document.ts'
import {parseDocument,validatePack} from '../../src/generative/validate.ts'
const installed=installedCity()
const city=installed.policy
const file=name=>new URL('../../content/pilot/'+name+'.json',import.meta.url)
const read=name=>decodeDocument(readFileSync(file(name)))
export function assemble(){
  const keeper=parseDocument(read('keeper'))
  const header={schemaVersion:1,generatorVersion:1,contentVersion:2,cityId:'arequipa',
    id:'pilot.mercaderes',seed:33,requiredCapabilities:['INTERACT']}
  const records=[read('shop'),JSON.stringify(keeper.record),...['bicycle','camera','dialogue','mission'].map(read)]
  const text=JSON.stringify(header).slice(0,-1)+',"catalog":'+read('catalog')+',"records":['+records.join(',')+']}'
  return validatePack(text,city)
}
export function evening(day){
  const preset=parseDocument(read('variants/night'))
  const pack=structuredClone(day)
  pack.records.find(r=>r.kind==='resident').outfit=preset.outfit
  pack.records.find(r=>r.kind==='dialogue').lines[0].text=preset.greeting
  return validatePack(JSON.stringify(pack),city)
}
export function packages(variantsRoot=new URL('../../content/pilot/variants/',import.meta.url)){
  const day=prepare(fileURLToPath(file('index')),city)
  const night=new Map(day.files)
  night.set('pack.json',JSON.stringify(evening(JSON.parse(day.files.get('pack.json'))))+'\n')
  return Object.fromEntries(installed.variants.map(({id})=>{
    const files=id==='mercaderes'?day.files:id==='night'?night:prepare(fileURLToPath(new URL(id+'.json',variantsRoot)),city).files
    const header=JSON.parse(files.get('pack.json'))
    installed.checkPack(header,id)
    return [id,files]
  }))
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  writeFileSync(file('index'),JSON.stringify(assemble(),null,2)+'\n')
  for(const [name,files] of Object.entries(packages())){
    const dir=new URL('../../public/pilot/'+name+'/',import.meta.url)
    mkdirSync(dir,{recursive:true})
    for(const [path,text] of files)writeFileSync(new URL(path,dir),text)
  }
}
