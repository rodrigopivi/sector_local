// DCC_09. Builds the Cathedral twice with the pinned Blender and compares.
//   BLENDER_BIN=… node tools/blender/cathedral/build.mjs          check the packaged files
//   BLENDER_BIN=… node tools/blender/cathedral/build.mjs --write  replace them
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {mkdirSync,mkdtempSync,readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {gunzipSync} from 'node:zlib'
import {pack} from './pack.mjs'

const at=p=>fileURLToPath(new URL(p,import.meta.url)),hash=b=>createHash('sha256').update(b).digest('hex')
const kits=['cathedral'],recipe=name=>at(`../../../assets-source/blender/architecture/cathedral/${name}.py`),target=file=>at('../../../src/cathedralModel/'+file)
const pin=JSON.parse(readFileSync(at('../bootstrap/pin.json'))),binary=process.env.BLENDER_BIN??'/Applications/Blender.app/Contents/MacOS/Blender'
if(hash(readFileSync(binary))!==pin.executableSha256)throw Error('Blender executable mismatch. Expected '+pin.release)
const scratch=at('../../../qa-output/DCC_09');mkdirSync(scratch,{recursive:true})
function build(name){
  const dir=mkdtempSync(join(scratch,'build-')),env={HOME:dir,TMPDIR:dir,PATH:'/usr/bin:/bin',PYTHONDONTWRITEBYTECODE:'1',BLENDER_USER_RESOURCES:join(dir,'user'),LC_ALL:'C'}
  const run=spawnSync(binary,['--background','--factory-startup','--disable-autoexec','--offline-mode','--python-exit-code','7','--python',recipe(name),'--',dir],{cwd:dir,env,encoding:'utf8',timeout:300000})
  if(run.error)throw run.error
  if(run.status!==0)throw Error('Blender failed\n'+run.stdout+run.stderr)
  console.log(run.stdout.split('\n').find(l=>l.startsWith('triangles')))
  return readFileSync(join(dir,name+'.json'))
}
for(const name of kits){
  const first=build(name),second=build(name)
  if(!first.equals(second))throw Error('Two builds differ')
  const {definition,raw,file}=pack(JSON.parse(first))
  if(process.argv.includes('--write')){
    writeFileSync(target(name+'.json'),definition)
    writeFileSync(target(name+'.bin'),file)
  }else if(definition!==readFileSync(target(name+'.json'),'utf8')||!raw.equals(gunzipSync(readFileSync(target(name+'.bin')))))throw Error('The packaged '+name+' is not what the recipe builds')
  console.log(name,hash(raw),definition.length,'and',file.length,'bytes')
}
