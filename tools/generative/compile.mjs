import {lstatSync,readFileSync,mkdirSync,mkdtempSync,renameSync,rmSync,writeFileSync} from 'node:fs'
import {dirname,join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {PackError,validatePack,binding,maxPackBytes} from '../../src/generative/validate.ts'
import {installArequipa} from '../../src/generative/pilotCity.ts'

const encode = value => JSON.stringify(value)+'\n'

function asset(root,path,remaining,expected,at) {
  // Only schema-approved relative paths reach here. Refuse links in every segment.
  let file=root
  try {
    for (const segment of path.split('/')) {
      file=join(file,segment)
      if (lstatSync(file).isSymbolicLink()) throw Error('Symlink in '+path)
    }
    const stat=lstatSync(file)
    if (!stat.isFile() || !stat.size || stat.size>remaining) throw Error('Invalid file or over byte budget')
    const bytes=readFileSync(file)
    if (bytes.length!==stat.size || createHash('sha256').update(bytes).digest('hex')!==expected)
      throw Error('File differs from approved asset')
    return bytes
  } catch (e) { throw new PackError('asset',at,e.message) }
}

export function prepare(input,city,installation) {
  const stat=lstatSync(input)
  if (!stat.isFile() || stat.size>maxPackBytes) throw new PackError('limit','','Expected regular file up to 1 MiB')
  const text=new TextDecoder('utf-8',{fatal:true}).decode(readFileSync(input))
  const pack=validatePack(text,city)
  installation?.checkPack(pack)
  const files=new Map()
  const approved=new Map()
  let total=0
  const resources=pack.catalog.resources.map(r=>{
    if (r.source.type==='registered') return r
    const {path}=r.source
    const {sha256}=binding(r,city)
    if (!files.has(path)) {
      const index=JSON.parse(text).catalog.resources.findIndex(item=>item.id===r.id)
      const bytes=asset(dirname(input),path,Math.min(8*1024**2,32*1024**2-total),sha256,
        '/catalog/resources/'+index+'/source/path')
      files.set(path,bytes)
      approved.set(path,sha256)
      total+=bytes.length
    }
    if (approved.get(path)!==sha256)
      throw new PackError('asset','/catalog/resources','Conflicting content for '+path)
    return {...r,sha256,bytes:files.get(path).length}
  })
  const {cityId,id,contentVersion,schemaVersion,generatorVersion}=pack
  const manifest={cityId,id,contentVersion,schemaVersion,generatorVersion,total,resources}
  const data=encode(pack)
  if (Buffer.byteLength(data)>maxPackBytes) throw new PackError('limit','','Normalized pack exceeds 1 MiB')
  files.set('pack.json',data)
  files.set('resources.json',encode(manifest))
  return {manifest,files}
}

export function compile(input,city,output,installation) {
  const {manifest,files}=prepare(input,city,installation)
  const target=resolve(output)
  if (lstatSync(target,{throwIfNoEntry:false})) throw Error('Choose an unused output directory')
  const stage=mkdtempSync(join(dirname(target),'.gen03-'))
  try {
    for (const [name,data] of files) {
      const file=join(stage,name)
      mkdirSync(dirname(file),{recursive:true})
      writeFileSync(file,data,{flag:'wx'})
    }
    renameSync(stage,target)
  } catch (e) {
    rmSync(stage,{recursive:true,force:true})
    throw e
  }
  return manifest
}

// Check original bytes before JSON module normalization can hide duplicate keys.
export function installedCity(){
  const file=new URL('../../content/cities/arequipa/manifest.json',import.meta.url)
  return installArequipa(new TextDecoder('utf-8',{fatal:true}).decode(readFileSync(file)))
}

export function cli(checkOnly) {
  const fixture=process.argv[2]==='--fixtures'
  const args=process.argv.slice(fixture?3:2)
  const [id,input,output]=args
  try {
    if (args.length!==(checkOnly?2:3)) throw Error('Expected [--fixtures] CITY INPUT'+(checkOnly?'':' NEW_DIRECTORY'))
    const installation=fixture?undefined:installedCity()
    const inventory=fixture
      ? JSON.parse(readFileSync(new URL('../../content/fixtures/gen03/cities.json',import.meta.url),'utf8'))
      : [installation.policy]
    const city=inventory.find(c=>c.cityId===id)
    if (!city) throw new PackError('city','/cityId','Unknown host city')
    const manifest=checkOnly?prepare(input,city,installation).manifest:compile(input,city,output,installation)
    process.stdout.write(encode(manifest))
  } catch (e) {
    const at=e.at??''
    const i=at.lastIndexOf('/')
    console.error(JSON.stringify({file:input??'<input>',at,object:at.slice(0,i)||'<root>',
      field:at.slice(i+1)||'<document>',code:e.code??'io',detail:e.message}))
    process.exitCode=1
  }
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) cli(false)
