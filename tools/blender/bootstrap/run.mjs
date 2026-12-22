import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {accessSync,constants,createReadStream,mkdirSync,mkdtempSync,readFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {fileURLToPath} from 'node:url'

const root=fileURLToPath(new URL('../../../',import.meta.url))
const pin=JSON.parse(readFileSync(new URL('pin.json',import.meta.url)))
const recipe=fileURLToPath(new URL('door.py',import.meta.url))

async function verify(binary){
  try{accessSync(binary,constants.X_OK)}
  catch{throw Error('Blender unavailable at '+binary+'. Set BLENDER_BIN to the pinned executable.')}
  const hash=createHash('sha256')
  for await(const chunk of createReadStream(binary))hash.update(chunk)
  if(hash.digest('hex')!==pin.executableSha256)
    throw Error('Blender executable mismatch. Expected '+pin.release)
  if(process.platform!==pin.runtime.platform||process.arch!==pin.runtime.machine)
    throw Error('Unsupported host. Use native macOS arm64.')
}

function build(binary,dir,fail){
  mkdirSync(dir)
  const env={HOME:dir,TMPDIR:dir,PATH:'/usr/bin:/bin',BLENDER_USER_RESOURCES:join(dir,'user'),LC_ALL:'C'}
  const args=['--background','--factory-startup','--disable-autoexec','--offline-mode',
    '--python-exit-code','7','--python',recipe,'--',dir]
  if(fail)args.push('fail-probe')
  const result=spawnSync(binary,args,{cwd:dir,env,encoding:'utf8',timeout:90000})
  if(result.error)throw result.error
  if(result.status!==0)throw Error('Blender failed ('+(result.signal??result.status)+')\n'+result.stdout+result.stderr)
  return readFileSync(join(dir,'report.json'),'utf8')
}

try{
  const flags=process.argv.slice(2)
  if(flags.length&&!(flags.length===1&&flags[0]==='--fail-probe'))throw Error('Only --fail-probe is supported')
  const binary=resolve(process.env.BLENDER_BIN??'/Applications/Blender.app/Contents/MacOS/Blender')
  await verify(binary)
  const scratch=join(root,'qa-output/DCC_01')
  mkdirSync(scratch,{recursive:true})
  const dir=mkdtempSync(join(scratch,'door-'))
  console.log('Run directory',dir)
  const a=build(binary,join(dir,'first'),flags.length>0)
  const b=build(binary,join(dir,'second'),false)
  if(a!==b)throw Error('Normalized door reports differ')
  console.log('Matched reports',createHash('sha256').update(a).digest('hex'))
}catch(error){
  console.error(error.message)
  process.exitCode=1
}
