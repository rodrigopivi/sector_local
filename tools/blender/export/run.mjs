import {spawnSync} from 'node:child_process'
import {createRequire} from 'node:module'
import {mkdirSync,mkdtempSync,readFileSync,renameSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {compress,hash,readback,size} from './glb.mjs'
import {installation} from '../contract/demo.mjs'
import {compileEntry} from '../contract/exchange.mjs'

const here=fileURLToPath(new URL('.',import.meta.url))
const root=resolve(here,'../../..')
export const scratch=join(root,'qa-output/DCC_03')
const recipe=join(here,'export.py')
const pin=JSON.parse(readFileSync(join(here,'../bootstrap/pin.json')))
const approved={
  manifest:'9ae1e243069cef4fffec8decde25f12a9a225f85656ad0c1cd832b80fc89a1cb',
  plain:'5c9b48b17a4b9c1c6ae2b0b93b9101e2fc2f01e5bf6fc42ca9a0ae0665b054d3',
  meshopt:'556129b2279ff41cd92798406ddf6b20c37bf29b3b4bfc69a6bb80d0c03b25c8'
}

export async function dependencies(){
  const dep=createRequire(join(scratch,'offline.cjs'))
  const validator=dep('gltf-validator')
  const {MeshoptEncoder:encoder,MeshoptDecoder:decoder}=dep('meshoptimizer')
  if(validator.version()!=='2.0.0-dev.3.10'||dep('meshoptimizer/package.json').version!=='0.22.0')
    throw Error('Install the pinned offline tools')
  await Promise.all([encoder.ready,decoder.ready])
  const decoderCost=size(readFileSync(dep.resolve('meshoptimizer/meshopt_decoder.module.js')))
  return {validator,encoder,decoder,decoderCost}
}

function exportDoor(binary,dir,encoder){
  mkdirSync(dir)
  const env={HOME:dir,TMPDIR:dir,PATH:'/usr/bin:/bin',BLENDER_USER_RESOURCES:join(dir,'user'),LC_ALL:'C'}
  const args=['--background','--factory-startup','--disable-autoexec','--offline-mode',
    '--python-exit-code','7','--python',recipe,'--',dir]
  const child=spawnSync(binary,args,{cwd:dir,env,encoding:'utf8',timeout:90000})
  if(child.error)throw child.error
  if(child.status!==0)throw Error('Blender failed: '+(child.signal??child.status)+'\n'+child.stdout+child.stderr)
  const plain=readFileSync(join(dir,'door.glb'))
  const meshopt=compress(plain,encoder)
  writeFileSync(join(dir,'door.meshopt.glb'),meshopt)
  return {plain,meshopt}
}

// The approval file is reviewed separately from each candidate build.
function checkContract(plain){
  const env=installation()
  const manifest=readFileSync(join(here,'door.v2.json'))
  env.assets=new Map([[approved.manifest,{asset:'architecture.door',version:2,variant:'left',key:'study.door.left'}]])
  env.inputs.set('door.glb',plain)
  env.inputs.set('tools/blender/export/export.py',readFileSync(recipe))
  const {shipping}=compileEntry(manifest,env)
  if(shipping.files[0].sha256!==approved.plain||shipping.lods[0].triangles!==24||
    shipping.lods[0].draws!==2)throw Error('Mismatched catalog metadata')
  return shipping.sha256
}

export async function publish(first,second,tools,dir){
  // Snapshot caller-owned buffers before any asynchronous validation.
  const control=Buffer.from(first.plain),packed=Buffer.from(first.meshopt)
  if(!control.equals(second.plain)||!packed.equals(second.meshopt))throw Error('Clean exports differ')
  const plain=await readback(control,tools.validator)
  const candidate=await readback(packed,tools.validator,tools.decoder)
  const report={decoder:tools.decoderCost}
  for(const [name,bytes,mesh] of [['plain',control,plain],['meshopt',packed,candidate]]){
    const sha256=hash(bytes)
    if(sha256!==approved[name])throw Error('Unreviewed export drift: '+name+' '+sha256)
    report[name]={sha256,...size(bytes),triangles:mesh.triangles,maxError:mesh.maxError,issues:mesh.issues,decodedIssues:mesh.decodedIssues}
  }
  report.maxDelta=Math.max(...plain.positions.map((v,i)=>Math.abs(v-candidate.positions[i])))
  if(report.maxDelta!==0)throw Error('Meshopt altered geometry')
  report.manifest=checkContract(control)
  // Single artifact, same filesystem. Never replace the previous good GLB until all gates pass.
  const stage=mkdtempSync(join(dir,'stage-'))
  const path=join(stage,'door.glb')
  writeFileSync(path,control,{flag:'wx'})
  if(!readFileSync(path).equals(control))throw Error('Staged bytes differ')
  renameSync(path,join(dir,'door.glb'))
  return report
}

export async function run(binary,dir=scratch){
  if(!binary)throw Error('Set BLENDER_BIN to the DCC_01 executable')
  binary=resolve(binary)
  if(hash(readFileSync(binary))!==pin.executableSha256)throw Error('Blender pin mismatch')
  const tools=await dependencies()
  const work=mkdtempSync(join(dir,'study-'))
  const first=exportDoor(binary,join(work,'first'),tools.encoder)
  const second=exportDoor(binary,join(work,'second'),tools.encoder)
  const report=await publish(first,second,tools,dir)
  writeFileSync(join(work,'measurements.json'),JSON.stringify(report,null,2)+'\n')
  return {work,report}
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  console.log(await run(process.env.BLENDER_BIN))
}
