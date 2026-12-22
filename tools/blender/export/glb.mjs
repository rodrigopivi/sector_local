import {createHash} from 'node:crypto'
import {gzipSync} from 'node:zlib'
import {Box3,Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {compileEntry} from '../contract/exchange.mjs'
import {fixture,installation} from '../contract/demo.mjs'

export const hash=b=>createHash('sha256').update(b).digest('hex')
export const size=b=>({bytes:b.length,gzip:gzipSync(b,{level:9}).length})
const ext='EXT_meshopt_compression'
const materials=compileEntry(fixture,installation()).shipping.slots
const expected=JSON.parse(installation().inputs.get('door.geometry.json'))
function check(ok,reason){
  if(!ok)throw Error(reason)
}

export function split(bytes){
  check(bytes.length>=28&&bytes.toString('ascii',0,4)==='glTF'&&bytes.readUInt32LE(4)===2&&
    bytes.readUInt32LE(8)===bytes.length&&bytes.readUInt32LE(16)===0x4e4f534a,'invalid GLB header')
  const end=20+bytes.readUInt32LE(12)
  check(end%4===0&&end+8<=bytes.length&&bytes.readUInt32LE(end+4)===0x004e4942&&
    end+8+bytes.readUInt32LE(end)===bytes.length,'invalid binary chunk')
  return {doc:JSON.parse(bytes.toString('utf8',20,end)),bin:bytes.subarray(end+8)}
}

function pad(b,byte=0){return Buffer.concat([b,Buffer.alloc((4-b.length%4)%4,byte)])}

export function join(doc,bin){
  const json=pad(Buffer.from(JSON.stringify(doc)),32)
  const header=Buffer.alloc(20),body=Buffer.alloc(8)
  header.write('glTF')
  header.writeUInt32LE(2,4)
  header.writeUInt32LE(28+json.length+bin.length,8)
  header.writeUInt32LE(json.length,12)
  header.write('JSON',16)
  body.writeUInt32LE(bin.length)
  body.write('BIN',4)
  return Buffer.concat([header,json,body,bin])
}

// Blender's control uses separate tightly packed float3 and uint16 index views.
// Lossless Meshopt, without a second copy of the payload in the file.
export function compress(bytes,encoder){
  const {doc,bin}=split(bytes)
  const chunks=[]
  let offset=0
  for(const [i,view] of doc.bufferViews.entries()){
    const indices=view.target===34963
    const stride=indices?2:12,mode=indices?'TRIANGLES':'ATTRIBUTES'
    const accessors=doc.accessors.filter(a=>a.bufferView===i)
    check(view.buffer===0&&!view.byteStride&&accessors.length&&accessors.every(a=>
      !a.byteOffset&&a.count*stride===view.byteLength&&a.componentType===(indices?5123:5126)&&
      a.type===(indices?'SCALAR':'VEC3')),'unsupported vertex layout')
    const start=view.byteOffset??0
    const count=view.byteLength/stride
    const data=encoder.encodeGltfBuffer(bin.subarray(start,start+view.byteLength),count,stride,mode)
    view.buffer=1
    view.extensions={[ext]:{buffer:0,byteOffset:offset,byteLength:data.length,byteStride:stride,count,mode}}
    const chunk=pad(data)
    chunks.push(chunk)
    offset+=chunk.length
  }
  doc.extensionsUsed=[ext]
  doc.extensionsRequired=[ext]
  doc.buffers=[{byteLength:offset},{byteLength:bin.length,extensions:{[ext]:{fallback:true}}}]
  return join(doc,Buffer.concat(chunks))
}

export function preflight(doc,compressed){
  const allowed=compressed?[ext]:[]
  for(const list of [doc.extensionsUsed??[],doc.extensionsRequired??[]])
    check(Array.isArray(list)&&list.length===allowed.length&&list.every(k=>k===ext),'unsupported extension')
  function inspect(value){
    if(!value||typeof value!=='object')return
    check(!Object.hasOwn(value,'uri'),'external dependency')
    if(value.extensions)check(Object.keys(value.extensions).every(k=>allowed.includes(k)),'unsupported extension')
    Object.values(value).forEach(inspect)
  }
  inspect(doc)
  check(doc.buffers.length===(compressed?2:1)&&!doc.images&&!doc.textures,'unexpected resources')
  check(doc.scenes.length===1&&doc.nodes.length===4&&doc.meshes.length===2&&doc.materials.length===2&&
    !doc.lights&&!doc.cameras&&!doc.animations&&!doc.skins,'unexpected scene contents')
  for(const node of doc.nodes)check(!node.children&&!node.scale&&!node.matrix&&!node.rotation,'unbaked transform')
}

function geometry(scene){
  scene.updateMatrixWorld(true)
  const names=scene.children.map(o=>o.name).sort()
  check(names.join()===['handle','hinge','leaf','threshold'].join(),'unexpected nodes')
  const positions=[]
  let triangles=0,maxError=0
  function near(actual,target,label){
    const delta=actual.distanceTo(new Vector3(...target))
    check(delta<=1e-6,label)
    maxError=Math.max(maxError,delta)
  }
  for(const obj of scene.children){
    const name=obj.name
    if(name==='threshold'||name==='hinge'){
      check(!obj.isMesh,'socket has geometry')
      near(obj.position,expected[name],'socket '+name)
      continue
    }
    check(obj.isMesh&&obj.material.name===materials.find(s=>s.id===name).resource.key,'material '+name)
    near(obj.position,[0,0,0],'mesh origin')
    const g=obj.geometry,index=g.index
    const box=new Box3().setFromObject(obj,true)
    near(box.min,expected[name][0],'min '+name)
    near(box.max,expected[name][1],'max '+name)
    const center=box.getCenter(new Vector3())
    check(index?.count===36&&g.attributes.normal,'expected 12 indexed triangles')
    const areas=new Map()
    for(let i=0;i<index.count;i+=3){
      const ids=[0,1,2].map(k=>index.getX(i+k))
      const pts=ids.map(j=>new Vector3().fromBufferAttribute(g.attributes.position,j))
      const [a,b,c]=pts
      const face=b.clone().sub(a).cross(c.clone().sub(a))
      const area=face.length()/2
      check(area>0&&face.dot(a.clone().sub(center))>0,'winding '+name)
      face.normalize()
      const axis=['x','y','z'].find(k=>Math.abs(face[k])>1-1e-7)
      check(axis,'off-axis face')
      const key=axis+Math.sign(face[axis])
      areas.set(key,(areas.get(key)??0)+area)
      for(const j of ids)near(new Vector3().fromBufferAttribute(g.attributes.normal,j),face.toArray(),'normal '+name)
      // Index compression may rotate the starting corner of each triangle.
      positions.push(...pts.map(v=>v.toArray()).sort((u,v)=>u[0]-v[0]||u[1]-v[1]||u[2]-v[2]).flat())
      triangles++
    }
    const span=box.getSize(new Vector3())
    for(const axis of ['x','y','z'])for(const sign of [-1,1]){
      const target=span.x*span.y*span.z/span[axis]
      check(Math.abs(areas.get(axis+sign)-target)<1e-6,'face coverage '+name)
    }
  }
  return {triangles,maxError,positions}
}

// Khronos reports Meshopt as unsupported. Validate the expanded accessor
// payload separately, then still give the original file to Three.js.
function expand(doc,bin,decoder){
  const length=doc.buffers[1].byteLength
  check(Number.isInteger(length)&&length>0&&length<=65536,'unexpected door payload')
  const raw=Buffer.alloc(length)
  for(const view of doc.bufferViews){
    const e=view.extensions?.[ext]
    check(e&&e.buffer===0&&view.buffer===1&&e.count*e.byteStride===view.byteLength&&
      e.byteOffset>=0&&e.byteLength>0&&e.byteOffset+e.byteLength<=bin.length&&
      view.byteOffset>=0&&view.byteOffset+view.byteLength<=length,'invalid compressed range')
    const dest=raw.subarray(view.byteOffset,view.byteOffset+view.byteLength)
    decoder.decodeGltfBuffer(dest,e.count,e.byteStride,bin.subarray(e.byteOffset,e.byteOffset+e.byteLength),e.mode,e.filter)
    view.buffer=0
    delete view.extensions
  }
  doc.buffers=[{byteLength:length}]
  delete doc.extensionsUsed
  delete doc.extensionsRequired
  return join(doc,raw)
}

async function validate(bytes,validator){
  const {issues}=await validator.validateBytes(new Uint8Array(bytes),{format:'glb'})
  check(!issues.numErrors,JSON.stringify(issues.messages))
  return issues.messages.map(m=>m.code)
}

export async function readback(bytes,validator,decoder){
  const {doc,bin}=split(bytes)
  preflight(doc,!!decoder)
  const issues=await validate(bytes,validator)
  const decodedIssues=decoder?await validate(expand(doc,bin,decoder),validator):undefined
  const loader=new GLTFLoader()
  if(decoder)loader.setMeshoptDecoder(decoder)
  const {scene}=await loader.parseAsync(Uint8Array.from(bytes).buffer,'')
  try{
    return {...geometry(scene),issues,decodedIssues}
  }finally{
    scene.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}})
  }
}
