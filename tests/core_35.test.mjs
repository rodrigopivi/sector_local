import test,{after} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {BoxGeometry,BufferAttribute,BufferGeometry,Float32BufferAttribute,Group,InstancedBufferAttribute,Line,Mesh,MeshBasicMaterial} from 'three/webgpu'
const vite=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
after(()=>vite.close())
const {compact,compactGeometry}=await vite.ssrLoadModule('/src/compact.ts'),{renewed}=await vite.ssrLoadModule('/src/sectors.ts')
const painted=value=>{const g=new BoxGeometry();g.setAttribute('color',new Float32BufferAttribute(new Float32Array(72).map((_,i)=>value*((i*37%72)/71)),3));return g}

test('normals and colours keep their values within one step of sixteen bits',()=>{
  const g=painted(1),n=g.getAttribute('normal').array.slice(),c=g.getAttribute('color').array.slice()
  compactGeometry(g)
  const N=g.getAttribute('normal'),C=g.getAttribute('color')
  assert.ok(N.array instanceof Int16Array&&N.normalized&&C.array instanceof Uint16Array&&C.normalized)
  for(let i=0;i<24;i++){
    for(const [k,get] of ['getX','getY','getZ'].entries()){
      assert.ok(Math.abs(N[get](i)-n[3*i+k])<=1/32767);assert.ok(Math.abs(C[get](i)-c[3*i+k])<=1/65535)
    }
    assert.equal(C.getW(i),1)
  }
  assert.ok(N.array.byteLength<n.byteLength&&C.array.byteLength<c.byteLength)
})
test('colours over one are never cut off',()=>{
  const g=painted(2.6),c=g.getAttribute('color').array.slice();compactGeometry(g)
  const C=g.getAttribute('color')
  for(let i=0;i<24;i++)assert.ok(Math.abs(C.getX(i)-c[3*i])<=.002)
  if(typeof Float16Array==='undefined')assert.ok(C.array instanceof Float32Array)
})
test('what several geometries share stays shared, and changing or instanced data is left alone',()=>{
  const a=painted(1),b=new BufferGeometry(),group=new Group(),m=new MeshBasicMaterial()
  b.setAttribute('position',a.getAttribute('position'));b.setAttribute('color',a.getAttribute('color'))
  const each=new BoxGeometry();each.setAttribute('color',new InstancedBufferAttribute(new Float32Array(3),3))
  const live=painted(1);live.getAttribute('color').setUsage(35048)
  group.add(new Mesh(a,m),new Mesh(b,m),new Mesh(each,m),new Mesh(live,m));compact(group)
  assert.equal(a.getAttribute('color'),b.getAttribute('color'))
  assert.ok(each.getAttribute('color').array instanceof Float32Array&&live.getAttribute('color').array instanceof Float32Array)
})
test('triangle lists are marked to stay at sixteen bits, lines are not, and a released street keeps the mark',()=>{
  const g=painted(1),line=new BufferGeometry(),group=new Group()
  line.setAttribute('position',new Float32BufferAttribute(9,3));line.setIndex(new BufferAttribute(new Uint16Array([0,1,2]),1))
  group.add(new Mesh(g,new MeshBasicMaterial()),new Line(line));compact(group)
  assert.equal(g.index.normalized,true);assert.equal(line.index.normalized,false)
  const back=renewed(g)
  assert.equal(back.index.normalized,true);assert.equal(back.getAttribute('normal').normalized,true);assert.equal(back.getAttribute('color').array,g.getAttribute('color').array)
})
test('odd values are left as they were',()=>{
  const g=painted(-1),n=g.getAttribute('normal');n.array[0]=NaN;compactGeometry(g)
  assert.equal(g.getAttribute('normal'),n);assert.ok(g.getAttribute('color').array instanceof Float32Array)
})
