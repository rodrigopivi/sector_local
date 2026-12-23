import test,{after} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'
const vite=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
after(()=>vite.close())
const {compania}=await vite.ssrLoadModule('/src/compania/church.ts'),{reliefAt}=await vite.ssrLoadModule('/src/compania/relief.ts')
const {MeshStandardMaterial,Texture}=await vite.ssrLoadModule('three/webgpu')
const map=new Texture(),[front,cloister]=compania(new MeshStandardMaterial({map,normalMap:map,roughnessMap:map}))

test('the carving is one piece that hides with the church',()=>{
  assert.deepEqual(front.children.map(m=>m.name),['Talla de La Compañía'])
  assert.equal(cloister.children.length,0)
  // Without a picture it keeps the stone of the church.
  assert.equal(front.children[0].material,front.material)
})
test('carved faces lie on the picture, and side faces on plain stone',()=>{
  const uv=front.children[0].geometry.getAttribute('uv1')
  let plain=0
  for(let i=0;i<uv.count;i++){
    const u=uv.getX(i),v=uv.getY(i)
    assert.ok(u>=0&&u<=1&&v>=0&&v<=1,`${u} ${v}`)
    if(Math.abs(u-.5)<1e-6&&Math.abs(v-.02)<1e-6)plain++
  }
  assert.ok(plain>0&&plain<uv.count)
  assert.deepEqual(reliefAt(-7,1.4,1),[0,0]);assert.deepEqual(reliefAt(7,15.4,1),[1,1])
})
test('the picture stays small and its author is credited',()=>{
  assert.ok(readFileSync('src/compania/relief.jpg').length<400e3)
  assert.match(readFileSync('README.md','utf8'),/Unukorno, \[CC BY 3\.0\]/)
})
