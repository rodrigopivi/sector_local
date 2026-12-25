// MOD_08. Makes the file somebody else would install: JavaScript, types, the README and the example of one package.
//   node tools/modules/pack.mjs NAME OUT
// This is the only way to pack. The repository itself uses the TypeScript sources. Nothing is published.
// `npm pack` in the folder of a package would leave the sources out, so its prepack step calls this with --refuse.
import ts from 'typescript'
import {execFileSync} from 'node:child_process'
import {cpSync,existsSync,mkdirSync,mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {dirname,join,relative,resolve} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {packages} from './packages.mjs'

const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),'../..')
/** @returns {string} the packed file */
export function pack(name,out,root=ROOT){
  const p=packages(root).find(p=>p.name===name)
  if(!p)throw Error('No package '+name)
  const stage=mkdtempSync(join(tmpdir(),'pack-'))
  try{
    const config=ts.getParsedCommandLineOfConfigFile(join(root,'packages/tsconfig.json'),{noEmit:false,declaration:true,rootDir:join(root,'packages'),outDir:join(stage,'all'),rewriteRelativeImportExtensions:true,
      // Other packages are found in this checkout, not through node_modules, which may belong to another one or be missing.
      paths:Object.fromEntries(packages(root).flatMap(q=>Object.entries(q.entries).map(([at,f])=>[at,[f]])))},{...ts.sys,onUnRecoverableConfigFileDiagnostic(d){throw Error(ts.flattenDiagnosticMessageText(d.messageText,'\n'))}})
    // Another package may be imported. It has a file of its own, so only this one is written.
    const write=(file,text)=>{const to=join(stage,'dist',relative(join(stage,'all',relative(join(root,'packages'),p.dir),'src'),file));mkdirSync(dirname(to),{recursive:true});writeFileSync(to,text)}
    const program=ts.createProgram(config.fileNames.filter(f=>f.startsWith(join(p.dir,'src'))||f.endsWith('.d.ts')),config.options),done={diagnostics:program.getSourceFiles().filter(f=>f.fileName.startsWith(join(p.dir,'src'))&&!f.isDeclarationFile).flatMap(f=>program.emit(f,write).diagnostics)}
    const wrong=[...ts.getPreEmitDiagnostics(program),...done.diagnostics]
    if(wrong.length)throw Error(ts.formatDiagnostics(wrong,{getCanonicalFileName:f=>f,getCurrentDirectory:()=>root,getNewLine:()=>'\n'}))
    const js=file=>file.replace(/^\.\/src\//,'./dist/').replace(/\.ts$/,'')
    const {exports:entries,scripts,...manifest}=p.manifest
    writeFileSync(join(stage,'package.json'),JSON.stringify({...manifest,exports:Object.fromEntries(Object.entries(entries).map(([at,f])=>[at,{types:js(f)+'.d.ts',default:js(f)+'.js'}]))},null,2)+'\n')
    for(const extra of ['README.md',...(p.manifest.files??['example']).filter(f=>f!=='dist')])if(existsSync(join(p.dir,extra)))cpSync(join(p.dir,extra),join(stage,extra),{recursive:true})
    mkdirSync(out,{recursive:true})
    const [made]=JSON.parse(execFileSync('npm',['pack','--json','--ignore-scripts','--pack-destination',resolve(out)],{cwd:stage,encoding:'utf8'}))
    return join(resolve(out),made.filename)
  }finally{rmSync(stage,{recursive:true,force:true})}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  if(process.argv.includes('--refuse')){console.error('Pack with: node tools/modules/pack.mjs NAME OUT');process.exit(1)}
  console.log(pack(process.argv[2]??'gen-core',process.argv[3]??'qa-output/packages'))
}
