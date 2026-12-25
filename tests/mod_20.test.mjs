// MOD_20. Removed switches and files stay away, and the kept switches still answer.
import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {mapProject} from '../tools/modules/map.mjs'
import {createServer} from 'vite'

const root=new URL('../',import.meta.url).pathname,map=mapProject(root)
const files=Object.keys(map.files),src=files.filter(f=>/^src\/.*\.(ts|css)$/.test(f))
const text=Object.fromEntries(src.map(f=>[f,readFileSync(root+f,'utf8')])),all=Object.values(text).join('\n')

test('the removed files are gone and nothing imports them',()=>{
  for(const f of ['src/cathedral.ts','src/santaCatalina/mode.ts','src/sanFrancisco/portalStudy.ts','src/sanFrancisco/oldChurch.ts','src/sanFrancisco/mode.ts',
    'src/progression','src/sunrise.ts','src/calibration.ts','content/assets/sanFrancisco','tools/webgl-drift.mjs',
    ...['drift','layers','lod','mipmaps','veil'].map(n=>`tools/fountain-${n}.mjs`),...['cost','live','route','views'].map(n=>`tools/geo/pilot/${n}.mjs`)])
    assert.ok(!existsSync(root+f),f)
  const lost=map.missing.filter(m=>!m.from.startsWith('tasks/'))
  assert.deepEqual(lost.filter(m=>/cathedral'?$|portalStudy|oldChurch|progression|sunrise|calibration|-drift|fountain-/.test(m.to)),[])
})

test('no code asks for a removed switch',()=>{
  const asked=[...all.matchAll(/\.(?:get|has)\('([\w-]+)'\)/g)].map(m=>m[1])
  for(const name of ['cathedral','convent','kit','balcony','doors','portal','portalAudit','sanfrancisco','sunrise','calibration','measure','reflections'])
    assert.ok(!asked.includes(name),name)
  assert.doesNotMatch(all,/\bpushHold\b|'control'|Estudio →/)
})

test('the kept switches still exist',async t=>{
  const vite=await createServer({root,configFile:false,server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true},logLevel:'error'})
  t.after(()=>vite.close())
  const {placeOn}=await vite.ssrLoadModule('/src/places.ts'),{sharedParts}=await vite.ssrLoadModule('/src/houseParts.ts')
  const places=['jerusalen','interiors','north','shop','ugarte','zela','moran','grau','graueste','chili','villalba','bolivar','ugarteoeste','moraloeste','agustin','cruzverde','bolognesi','marinasur']
  assert.equal(places.length,18)
  for(const p of places){
    assert.ok(placeOn(p,'')&&!placeOn(p,`?${p}=off`)&&!placeOn(p,'?pilot'),p)
    assert.ok(src.some(f=>f!=='src/places.ts'&&text[f].includes(`placeOn('${p}'`)),p+' is asked for')
  }
  assert.ok(sharedParts('')&&!sharedParts('?parts=baked'))
  for(const [file,ask] of [['src/cities/arequipa/start.ts',"has('pilot')"],['src/cities/arequipa/start.ts',"has('night')"],['src/cities/arequipa/start.ts',"get('sectors')"],
    ['src/main.ts',"has('citySwitch')"],['src/main.ts',"has('cityFrame')"],['src/walk.ts',"get('camera')==='lab'"],['src/houseParts.ts',"get('detail')"],['src/lighting.ts',"get('edges')"]])
    assert.ok(text[file].includes(ask),file+' '+ask)
})

test('the compiler refuses unused names',()=>{
  assert.equal(JSON.parse(readFileSync(root+'tsconfig.json','utf8')).compilerOptions.noUnusedLocals,true)
})
