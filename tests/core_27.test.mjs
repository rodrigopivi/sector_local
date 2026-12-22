import {test} from 'node:test'
import assert from 'node:assert/strict'
import {DirectionalLight,PerspectiveCamera,Vector3,Matrix4,WebGPUCoordinateSystem} from 'three/webgpu'
import {createServer} from 'vite'

const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true},logLevel:'error'})
const {covers,shadowHold}=await server.ssrLoadModule('/src/shadowHold.ts')
const {PlazaShadows}=await server.ssrLoadModule('/src/lighting.ts')
const {pixelCap}=await server.ssrLoadModule('/src/quality.ts')
await server.close()

const box=(x,r=10)=>({x0:x-r,x1:x+r,y0:-r,y1:r,z0:-20,z1:20})
const cover=(x,half=20)=>({x,y:0,half,top:190,depth:530})
const drawn=(hold,list,boxes)=>list.forEach(i=>hold.drawn(i,cover((boxes[i].x0+boxes[i].x1)/2)))

test('all layers start fresh, the nearest is drawn in every moving frame, the others rarely',()=>{
  const hold=shadowHold(),boxes=[box(0),box(0),box(0)],count=[0,0,0]
  for(let f=0;f<240;f++){
    const list=hold.pick(true,boxes)
    if(f===0)assert.deepEqual(list,[0,1,2])
    else assert.ok(list.filter(i=>i>0).length<=1,'no two aged layers in one frame')
    list.forEach(i=>count[i]++)
    drawn(hold,list,boxes)
  }
  assert.equal(count[0],240)
  assert.ok(count[1]>=25&&count[1]<=32,String(count[1]))
  assert.ok(count[2]>=7&&count[2]<=10,String(count[2]))
})

test('a layer is drawn at once when the view leaves its box, also several together',()=>{
  const hold=shadowHold(),start=[box(0),box(0),box(0)]
  drawn(hold,hold.pick(true,start),start)
  assert.deepEqual(hold.pick(true,[box(0),box(9),box(0)]),[0])
  assert.deepEqual(hold.pick(true,[box(0),box(11),box(0)]),[0,1])
  assert.deepEqual(hold.pick(true,[box(0),box(11),box(-11)]),[0,1,2])
})

test('after a stop every kept layer catches up, one a frame, and then rests',()=>{
  const hold=shadowHold(),boxes=[box(0),box(0),box(0)]
  drawn(hold,hold.pick(true,boxes),boxes)
  drawn(hold,hold.pick(true,boxes),boxes)
  const seen=[]
  for(let f=0;f<5;f++){const list=hold.pick(false,boxes);seen.push(list);drawn(hold,list,boxes)}
  assert.deepEqual(seen.slice(0,2).flat().sort(),[1,2])
  assert.deepEqual(seen.slice(2),[[],[],[]])
  hold.reset()
  assert.deepEqual(hold.pick(false,boxes),[0,1,2])
})

test('casters toward the sun stay inside a kept layer',()=>{
  assert.ok(covers(cover(0),{...box(0),z1:60}))
  assert.ok(!covers(cover(0),{...box(0),z1:61}))
})

test('a kept layer holds every point of the view that reads it, through turns and steps',t=>{
  const light=new DirectionalLight();light.position.set(86,55,56);light.shadow.mapSize.set(1536,1536);light.shadow.camera.far=530
  const camera=new PerspectiveCamera(55,2.2,.1,700);camera.coordinateSystem=WebGPUCoordinateSystem
  const sun=new PlazaShadows(light,{cascades:3,maxFar:185,lightMargin:170});sun.fade=true
  sun.setup({camera,renderer:{coordinateSystem:WebGPUCoordinateSystem}})
  light.parent={add(){}}
  const toSun=new Matrix4().lookAt(light.position,light.target.position,new Vector3(0,1,0)).invert(),hold=shadowHold(),kept=[],count=[0,0,0]
  const frames=300
  for(let f=0;f<frames;f++){
    const a=f*.035,at=new Vector3(Math.sin(f/60)*20,2,30-f*.1)
    camera.position.copy(at);camera.lookAt(at.x+Math.sin(a),1.9,at.z-Math.cos(a));camera.updateMatrixWorld()
    sun.updateFrustums()
    const boxes=sun.slices()
    sun.updateBefore()
    for(const i of hold.pick(true,boxes)){
      const c=sun.lights[i].shadow.camera,p=sun.lights[i].position.clone().applyMatrix4(toSun)
      kept[i]={x:p.x,y:p.y,half:c.right,top:p.z,depth:Math.max(530,p.z-boxes[i].z0+40)}
      hold.drawn(i,kept[i]);count[i]++
    }
    boxes.forEach((b,i)=>{if(i)assert.ok(covers(kept[i],b),`layer ${i}, frame ${f}`)})
  }
  t.diagnostic(`drawn ${count} of ${frames} frames`)
  assert.equal(count[0],frames)
  assert.ok(count[1]<frames/3 && count[2]<frames/3,String(count))
})

test('phones draw two pixels per CSS pixel, desktop tiers keep theirs',()=>{
  assert.deepEqual(['low','medium','high'].map(t=>pixelCap(t,false)),[1,1.5,2])
  assert.deepEqual(['low','medium','high'].map(t=>pixelCap(t,true)),[2,2,2])
})
