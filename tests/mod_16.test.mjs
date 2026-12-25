// MOD_16. Every packed file has a recorded origin, and nothing of the game leaves with a package.
import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {cpSync,mkdirSync,mkdtempSync,readFileSync,rmSync,symlinkSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {dirname,join,resolve} from 'node:path'
import {rights} from '../tools/modules/rights.mjs'

const origins=JSON.parse(readFileSync('tools/modules/origins.json','utf8'))
const git=(args,cwd='.')=>execFileSync('git',args,{cwd,encoding:'utf8',stdio:['ignore','pipe','ignore']})

test('the folder and the packed file hold only files with an origin, and nothing forbidden',()=>{
  const {files,dependencies,problems}=rights(resolve('.'))
  assert.deepEqual(problems,[])
  for(const p of ['gen-core','world-builder'])for(const way of ['folder','built'])assert.ok(files.some(f=>f.package===p&&f.way===way),p+' '+way)
  assert.deepEqual(dependencies.map(d=>[d.package,d.name,d.here]),[['world-builder','gen-core',true]])
})
test('the recorded commits exist and brought the file in',t=>{
  if(git(['rev-parse','--is-shallow-repository']).trim()==='true')return t.skip('needs the whole history')
  const touched=new Map(),of=c=>{if(!touched.has(c))touched.set(c,git(['show','--no-renames','--format=','--name-only',c]).split('\n'));return touched.get(c)}
  for(const [name,files] of Object.entries(origins.packages))for(const [file,{from,commits}] of Object.entries(files)){
    assert.ok(commits.some(c=>of(c).includes(`packages/${name}/${file}`)),`${name}/${file}`)
    const old=/^src\/generative\/\S+\.ts/.exec(from)?.[0]
    if(old)assert.ok(of(commits[0]).includes(old),`${name}/${file} from ${old}`)
  }
})
test('an invented bad file is found',t=>{
  const root=mkdtempSync(join(tmpdir(),'mod16-'));t.after(()=>rmSync(root,{recursive:true,force:true}))
  const put=(file,text)=>{mkdirSync(dirname(join(root,file)),{recursive:true});writeFileSync(join(root,file),text)}
  const fresh=()=>{
    rmSync(join(root,'packages'),{recursive:true,force:true});cpSync('packages',join(root,'packages'),{recursive:true})
    put('content/invented.json',JSON.stringify({line:'The baker hides a key under the bridge',ring:[12.25,-7.5,33.125,8.75,-41.5,6]}))
  }
  const check=(release=false,known=origins)=>rights(root,{release,origins:known}).problems.join('\n')
  mkdirSync(join(root,'node_modules'));for(const p of ['gen-core','world-builder'])symlinkSync(join(root,'packages',p),join(root,'node_modules',p))
  fresh();assert.equal(check(true),'')
  const core='packages/gen-core/',sources=f=>readFileSync(f,'utf8')
  const bad=(file,text,expected,release)=>{fresh();put(core+file,text);const found=check(release);for(const e of [expected].flat())assert.match(found,e,file)}
  const added=(file,line,expected,release)=>bad(file,sources(core+file)+line+'\n',expected,release)

  bad('src/extra.ts','export const extra=1\n',[/src\/extra\.ts \(folder\) has no recorded origin/,/dist\/extra\.js \(built\) has no recorded origin/],true)
  bad('example/photo.jpg',Buffer.from([0xff,0xd8,0xff,0,1]),[/photo\.jpg \(folder\) has no recorded origin/,/photo\.jpg \(built\) is of a kind that is never packed/],true)
  bad('.env','KEY=1\n',[/\.env \(folder\) has no recorded origin/,/never packed/])
  added('src/index.ts',"export * from 'three'",/imports three/)
  added('src/index.ts',"export * from '../../../src/main.ts'",/outside the package/)
  // The example is not covered by the rules for src, so it has checks of its own.
  added('example/ferry.mjs',"import 'three'",[/ferry\.mjs \(folder\) imports three/,/ferry\.mjs \(built\) imports three/],true)
  added('example/ferry.mjs',"import '../../../src/main.ts'",/ferry\.mjs .*is not packed/)
  added('example/ferry.mjs','const x=await import(process.argv[2])',/chosen at run time/)
  added('README.md','Made for Arequipa',/README\.md .*names the game/)
  added('README.md','They steal the Tuturutu',/story of the game/)
  added('README.md','-16.398827, -71.536964',/coordinates of the city/)
  added('README.md','See /Users/'+'somebody/notes',/private path/)
  added('README.md','Ask somebody@'+'example.org',/mail address/)
  added('README.md','Runs on 10.0.'+'0.7',/network address/)
  added('src/globals.d.ts','// -----BEGIN '+'PRIVATE KEY-----',/looks like a secret/)
  added('src/globals.d.ts','// npm_'+'a1'.repeat(18),/looks like a secret/)
  added('src/globals.d.ts','// '+'QUJD'.repeat(60),/binary data/)
  added('example/ferry.mjs','const talk="The baker hides a key under the bridge"',/has a sentence of content\/invented\.json/)
  added('example/ferry.mjs','const ring=[12.25,-7.5,33.125,8.75,-41.5,6]',/has numbers of content\/invented\.json/)
  // A manifest that brings somebody else's package.
  const manifest=JSON.parse(sources(core+'package.json'))
  bad('package.json',JSON.stringify({...manifest,dependencies:{three:'1'}}),/gen-core needs three, whose terms are not recorded/)
  bad('package.json',JSON.stringify({...manifest,private:false}),/must be private/)
  // The record itself.
  fresh()
  const changed=change=>{const o=structuredClone(origins);change(o);return check(false,o)}
  assert.match(changed(o=>{o.packages['gen-core']['src/gone.ts']=o.packages['gen-core']['src/index.ts']}),/src\/gone\.ts has an origin, but is not packed/)
  assert.match(changed(o=>{delete o.packages['gen-core']['src/index.ts'].made}),/src\/index\.ts \(folder\) has no recorded origin/)
  assert.match(changed(o=>{delete o.methods.sfc32}),/uses sfc32, whose terms are not recorded/)
  // Names of contributors come from git.
  const as=['-c','user.name=Invented Person','-c','user.email=nobody@invalid']
  git(['init','-q'],root);git([...as,'commit','-q','--allow-empty','--no-gpg-sign','--no-verify','-m','x'],root)
  added('README.md','Thanks to Invented Person',/names a contributor/)
  fresh();assert.equal(check(),'')
})
