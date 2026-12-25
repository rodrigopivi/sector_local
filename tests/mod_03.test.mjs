// MOD_03. Private packages, apart from the game.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdirSync,mkdtempSync,readFileSync,realpathSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {createServer} from 'vite'
import {boundaries} from '../tools/modules/boundaries.mjs'
import {packages} from '../tools/modules/packages.mjs'

const json=f=>JSON.parse(readFileSync(f,'utf8'))
test('the packages of the game keep the rules',()=>assert.deepEqual(boundaries(resolve('.')),[]))
test('every package is a private workspace of the root and of the lock file',()=>{
  const all=packages(resolve('.')),lock=json('package-lock.json').packages
  assert.ok(all.length)
  assert.deepEqual(json('package.json').workspaces,['packages/*'])
  for(const p of all){
    assert.equal(p.manifest.private,true)
    assert.equal(lock['node_modules/'+p.name]?.link,true,p.name)
    assert.ok(lock['node_modules/'+p.name].resolved.startsWith('packages/'),p.name)
  }
})
test('a name leads to this checkout, not to the shared node_modules',async()=>{
  const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},appType:'custom',logLevel:'error'})
  try{
    for(const p of packages(realpathSync('.')))for(const [name,file] of Object.entries(p.entries))
      assert.equal(realpathSync((await server.pluginContainer.resolveId(name,resolve('src/main.ts'))).id),realpathSync(file))
  }finally{await server.close()}
})
test('each broken rule is found',()=>{
  const root=mkdtempSync(join(tmpdir(),'mod03-'))
  const put=(file,text)=>{mkdirSync(join(root,file,'..'),{recursive:true});writeFileSync(join(root,file),typeof text==='string'?text:JSON.stringify(text))}
  const paths=base=>({compilerOptions:{paths:{one:[base+'one/src/index.ts'],two:[base+'two/src/index.ts']}}})
  const good=()=>{
    put('packages/one/package.json',{name:'one',private:true,exports:{'.':'./src/index.ts'}});put('packages/one/src/index.ts','export const a=1\n');put('packages/one/README.md','`src/index.ts`')
    put('packages/two/package.json',{name:'two',private:true,exports:{'.':'./src/index.ts'},dependencies:{one:'0.0.0'}});put('packages/two/src/index.ts',"export {a} from 'one'\n");put('packages/two/README.md','`src/index.ts`')
    put('tsconfig.json',paths('./packages/'));put('packages/tsconfig.json',paths('./'));put('src/main.ts',"import {a} from 'two'\n")
  }
  const broken=(file,text,expected)=>{good();put(file,text);assert.match(boundaries(root).join('\n'),expected);}
  try{
    good();assert.deepEqual(boundaries(root),[])
    const two='packages/two/src/index.ts'
    broken(two,"import '../../../src/main'\n",/two\/src\/index\.ts:1 imports .*outside the package/)
    broken(two,"import {Vector3} from 'three'\n",/imports three/)
    broken(two,"export type T=import('three').Vector3\n",/imports three/)
    broken(two,"import {a} from 'one/src/index.ts'\n",/is private/)
    broken(two,'export const load=(f:string)=>import(f)\n',/chosen at run time/)
    broken(two,'export const r=Math.random()\n',/Math\.random/)
    broken(two,'export const now=()=>new Date()\n',/uses Date/)
    broken(two,'// The arcades of Arequipa\n',/names the game/)
    broken('packages/two/README.md','nothing',/no line about its origin/)
    broken('packages/one/src/index.ts',"import 'two'\n",/does not name/)
    broken('packages/one/package.json',{name:'one',private:true,exports:{'.':'./src/index.ts'},dependencies:{two:'0.0.0'}},/depends on itself/)
    broken('packages/one/package.json',{name:'one',exports:{'.':'./src/index.ts'}},/must be private/)
    broken('packages/two/package.json',{name:'two',private:true,exports:{'.':'./src/index.ts'},dependencies:{one:'0.0.0',three:'1'}},/depends on three/)
    broken('src/main.ts',"import '../packages/one/src/index'\n",/Use the name of the package/)
    broken('src/main.ts',"import 'one/src/index.ts'\n",/is private/)
    broken('tsconfig.json',{compilerOptions:{paths:{}}},/disagree about one/)
  }finally{rmSync(root,{recursive:true,force:true})}
})
