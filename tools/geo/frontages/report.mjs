import {createHash} from 'node:crypto'
import {study} from './build.mjs'

export function metrics(meshes){
  const hash=createHash('sha256')
  let bytes=0,triangles=0
  for(const geo of meshes){
    triangles+=geo.index.count/3
    for(const {array} of [geo.index,...Object.values(geo.attributes)]){
      bytes+=array.byteLength
      hash.update(array)
    }
  }
  return {draws:meshes.length,bytes,triangles,sha256:hash.digest('hex')}
}
if(import.meta.main){
  const build=await study()
  const alternate=build(43)
  console.log(JSON.stringify(build().map(({id,lots,batches},i)=>({
    id,individual:metrics(lots.flatMap(l=>[l.stone,l.glass])),merged:metrics(batches),
    alternate:metrics(alternate[i].batches),
    lots:lots.map(({spec,street,lane,footprint})=>({...spec,footprint,
      gradeChange:street(spec.width/2)-street(-spec.width/2),
      maxLaneSlope:Math.max(...[-.65,.65].map(u=>Math.abs(spec.threshold-street(lane+u))/spec.run))
    }))
  })),null,2))
}
