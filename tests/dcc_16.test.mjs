import test,{after} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
const vite=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
after(()=>vite.close())
const {default:data}=await vite.ssrLoadModule('/src/compania/church.json'),{church,stand}=await vite.ssrLoadModule('/src/compania/church.ts')
const meshes=church(),{Vector3}=await vite.ssrLoadModule('three/webgpu')
const ground=(x,z)=>new Vector3(x,0,z).applyAxisAngle(new Vector3(0,1,0),stand.yaw).add(new Vector3(stand.x,0,stand.z))
const near=(p,x,z,by)=>assert.ok(Math.hypot(p.x-x,p.z-z)<by,`${p.x.toFixed(2)}, ${p.z.toFixed(2)} is not near ${x}, ${z}`)

test('every part is whole, and every placed part exists',()=>{
  for(const [name,p] of Object.entries(data.parts)){
    assert.ok(p.index.length&&p.index.length%3===0&&p.position.every(Number.isInteger),name)
    assert.ok(Math.max(...p.index)<p.position.length/3,name)
  }
  for(const [name,...at] of data.places)assert.ok(data.parts[name]&&at.length===6&&at.every(Number.isFinite),name)
  for(const [finish,g] of meshes){
    const n=g.getAttribute('normal').array
    for(let i=0;i<n.length;i+=3)assert.ok(Math.abs(Math.hypot(n[i],n[i+1],n[i+2])-1)<1e-3,finish+' has a face without area')
  }
})

test('the church stands on its mapped corners and faces General Morán',()=>{
  near(ground(-10.1,0),97.49,76.23,.05)
  near(ground(10.95,0),76.42,75.55,.3)
  near(ground(-9.23,13.56),97.05,62.65,.2)
  assert.ok(ground(0,10).z<ground(0,0).z-9.9)
})

test('sizes stay within the estimates taken from the photographs',()=>{
  const top=meshes.get('dressed').clone();top.computeBoundingBox()
  assert.ok(top.boundingBox.max.y>19.5&&top.boundingBox.max.y<21)
  const span=name=>{const x=data.parts[name].position.filter((_,i)=>i%3===0);return (Math.max(...x)-Math.min(...x))/1000}
  assert.ok(Math.abs(span('entablature-low')-12.7)<.3);assert.ok(Math.abs(span('entablature-high')-7.3)<.3)
})

test('carved places stay separate until the carving is made',()=>{
  const fields=Object.entries(data.parts).filter(([,p])=>p.material==='field').map(([n])=>n).sort()
  assert.deepEqual(fields,['field-beside-portal','field-between-columns','field-frieze-high','field-frieze-low','field-gable','field-half-gables','field-upper','yard-field'])
  const triangles=[...meshes.values()].reduce((n,g)=>n+g.getAttribute('position').count/3,0)
  assert.ok(triangles<18500,triangles+' triangles')
})
