// BLENDER_BIN=... node tools/blender/nave/build.mjs [--write]
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {mkdirSync,mkdtempSync,readFileSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'

const root=fileURLToPath(new URL('../../../',import.meta.url))
const binary=resolve(process.env.BLENDER_BIN??'/Applications/Blender.app/Contents/MacOS/Blender')
const pin=JSON.parse(readFileSync(join(root,'tools/blender/bootstrap/pin.json')))
if(createHash('sha256').update(readFileSync(binary)).digest('hex')!==pin.executableSha256)
  throw Error('Expected '+pin.release)
const scratch=join(root,'qa-output/DCC_29')
mkdirSync(scratch,{recursive:true})
const source=process.argv.find(arg=>arg.startsWith('--from='))?.slice(7)
function build(scene){
  const dir=mkdtempSync(join(scratch,'export-'))
  const recipe=join(root,'assets-source/blender/architecture/nave',source?'export_scene.py':'nave.py')
  const run=spawnSync(binary,['--background','--factory-startup','--disable-autoexec','--offline-mode',
    ...(source?[resolve(source)]:[]),'--python-exit-code','7','--python',recipe,'--',dir,...(scene?['--scene']:[])],{
    cwd:dir,encoding:'utf8',timeout:180000,
    env:{HOME:dir,TMPDIR:dir,PATH:'/usr/bin:/bin',PYTHONDONTWRITEBYTECODE:'1',BLENDER_USER_RESOURCES:join(dir,'user'),LC_ALL:'C'},
  })
  if(run.error)throw run.error
  if(run.status!==0)throw Error('Blender failed '+run.signal+'\n'+run.stdout+run.stderr)
  if(scene)console.log('Editable scene:',join(dir,'nave.blend'))
  console.log(run.stdout.split('\n').find(line=>line.startsWith('Nave:')))
  return readFileSync(join(dir,'nave.json'))
}
const file=join(root,'src/cathedralModel/nave.json'),first=build(!source)
if(!first.equals(build(false)))throw Error('Nave exports differ')
if(process.argv.includes('--write'))writeFileSync(file,first)
else if(!first.equals(readFileSync(file)))throw Error('Packaged nave differs')
console.log(first.length,'bytes',createHash('sha256').update(first).digest('hex'))
