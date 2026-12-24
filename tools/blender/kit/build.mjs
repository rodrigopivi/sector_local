// DCC_14, DCC_15, DCC_06. Builds the street kit twice with the pinned Blender and compares.
//   BLENDER_BIN=… node tools/blender/kit/build.mjs          check the packaged file
//   BLENDER_BIN=… node tools/blender/kit/build.mjs --write  replace it
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {mkdirSync,mkdtempSync,readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'

const at=p=>fileURLToPath(new URL(p,import.meta.url)),hash=b=>createHash('sha256').update(b).digest('hex')
const kits=['balcony','doorway','house'],recipe=name=>at(`../../../assets-source/blender/architecture/kit/${name}.py`),target=name=>at(name==='house'?'../../../src/houseKit/parts.json':`../../../src/northPilot/${name}.json`)
const pin=JSON.parse(readFileSync(at('../bootstrap/pin.json'))),binary=process.env.BLENDER_BIN??'/Applications/Blender.app/Contents/MacOS/Blender'
if(hash(readFileSync(binary))!==pin.executableSha256)throw Error('Blender executable mismatch. Expected '+pin.release)
const scratch=at('../../../qa-output/DCC_14');mkdirSync(scratch,{recursive:true})
function build(name){
  const dir=mkdtempSync(join(scratch,'kit-')),env={HOME:dir,TMPDIR:dir,PATH:'/usr/bin:/bin',PYTHONDONTWRITEBYTECODE:'1',BLENDER_USER_RESOURCES:join(dir,'user'),LC_ALL:'C'}
  const run=spawnSync(binary,['--background','--factory-startup','--disable-autoexec','--offline-mode','--python-exit-code','7','--python',recipe(name),'--',dir],
    {cwd:dir,env,encoding:'utf8',timeout:90000})
  if(run.error)throw run.error
  if(run.status!==0)throw Error('Blender failed\n'+run.stdout+run.stderr)
  console.log(run.stdout.split('\n').find(l=>l.startsWith('triangles')))
  return readFileSync(join(dir,'parts.json'))
}
for(const name of kits){
  const first=build(name),second=build(name)
  if(!first.equals(second))throw Error('Two builds differ')
  if(process.argv.includes('--write'))writeFileSync(target(name),first)
  else if(!first.equals(readFileSync(target(name))))throw Error('The packaged parts are not what the recipe builds')
  console.log(name,hash(first),first.length,'bytes')
}
