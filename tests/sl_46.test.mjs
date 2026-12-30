import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'
import {Vector3} from 'three/webgpu'

const server=await createServer({server:{middlewareMode:true,watch:null,ws:false,hmr:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
const {dressed,gear}=await load('cities/arequipa/express/police')
const {residentMesh}=await load('pedestrians'),{looks}=await load('residentLooks'),M=await load('residents/model')
await server.close()
const file=readFileSync('src/residents/residents.bin'),data=M.parse(file.buffer.slice(file.byteOffset,file.byteOffset+file.length))
const cast=looks(60,23).filter(l=>l.age>=24&&l.age<52).filter((_,i)=>i%2===0).slice(0,8)

test('the uniform fits every officer, with letters before and behind (SL_46)',()=>{
  assert.equal(cast.length,8);assert.ok(new Set(cast.map(l=>l.sex)).size===2)
  for(const [i,look] of cast.entries()){
    const {rig,geometry}=residentMesh(data,dressed(look)),names=rig.bones.map(b=>b.name)
    rig.root.updateMatrixWorld(true)
    const rest=n=>new Vector3().setFromMatrixPosition(rig.bones[names.indexOf(n)].matrixWorld),g=gear(geometry,names,rest)
    for(const k of ['position','normal','uv','color','skinWeight'])assert.ok(g.getAttribute(k).array.every(Number.isFinite),i+' '+k)
    const p=g.getAttribute('position'),uv=g.getAttribute('uv'),w=g.getAttribute('skinWeight'),b=g.getAttribute('skinIndex'),reach=Math.abs(rest('armR').x)
    let front=0,back=0
    for(let v=0;v<p.count;v++){
      assert.ok(Math.abs(w.getX(v)+w.getY(v)+w.getZ(v)+w.getW(v)-1)<.03,i+' weight');assert.ok(b.getX(v)<names.length)
      assert.ok(Math.abs(p.getX(v))<reach+.11&&p.getY(v)>rest('hips').y-.18,i+' stays on the trunk '+[p.getX(v),p.getY(v),p.getZ(v),reach,rest('hips').y])
      if(uv.getY(v)<.9)p.getZ(v)<0?front++:back++
    }
    assert.deepEqual([front,back],[72,72],i+' letters')
    assert.ok(p.count/3<4000,i+' triangles '+p.count/3)
  }
})
test('the game says police, and first of all that they must be avoided (SL_46)',()=>{
  const code=readFileSync('src/cities/arequipa/express/index.ts','utf8'),said=[...code.matchAll(/'((?:[^'\\\n]|\\.)*)'/g)].map(m=>m[1]).filter(s=>s!=='sereno.')
  assert.deepEqual(said.filter(s=>/seren(o|a)/i.test(s)),[])
  assert.doesNotMatch(readFileSync('content/scenarios/arequipa.json','utf8'),/seren(o|a)/i)
  const steps=code.slice(code.indexOf('const steps=['))
  assert.match(steps,/^const steps=\[\s*tr\('<b>Evita a la policía\.<\/b>.*'<b>Avoid the police\./)
  assert.match(code,/leg===0\)return tr\('Evita a la policía/)
})
