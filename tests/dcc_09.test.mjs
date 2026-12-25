import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {createServer} from 'vite'
const vite=await createServer({server:{middlewareMode:true,hmr:false,ws:false,watch:null},optimizeDeps:{noDiscovery:true,entries:[]},appType:'custom',logLevel:'error'})
const load=n=>vite.ssrLoadModule(n)
const {cathedralModel,named,places,shared,matrix}=await load('/src/cathedralModel/cathedral.ts'),{unpack}=await load('/src/cathedralModel/packed.ts')
const parts=unpack(named,new Uint8Array(gunzipSync(readFileSync('src/cathedralModel/cathedral.bin'))).buffer)
const {cathedralLift,cathedralDeck,apron}=await load('/src/elevations.ts')
const {MeshStandardMaterial,Texture,Raycaster,Vector3,FrontSide,DoubleSide}=await load('three/webgpu')
test.after(()=>vite.close())
const map=new Texture(),{root,updateDetail}=cathedralModel(new MeshStandardMaterial({map,normalMap:map,roughnessMap:map}),parts)
root.updateMatrixWorld(true)
const drop=cathedralLift+.05,doors=[[-38,2.02],[0,2.41],[38,2.02]]
/** Corners of everything the root draws, copies included. */
const corners=[],v=new Vector3()
for(const m of root.children){
  const p=m.geometry.getAttribute('position'),own=m.isInstancedMesh?places.filter(q=>q[0]===m.name.replace('-far','')).map(matrix):[null]
  assert.equal(own.length,m.count??1)
  for(const w of own)for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);if(w)v.applyMatrix4(w);corners.push([v.x,v.y,v.z,m.name])}
}
const hits=(from,to,side=DoubleSide)=>{root.children[0].material.side=side;const a=new Vector3(...from),d=new Vector3(...to).sub(a),far=d.length();return new Raycaster(a,d.normalize(),0,far).intersectObject(root,true)}

test('packaged data is whole',()=>{
  for(const [name,p] of Object.entries(parts)){
    assert.ok(p.position.length%3===0&&p.index.length%3===0&&p.index.length>0,name)
    assert.ok(p.position.every(Number.isInteger)&&p.index.every(i=>Number.isInteger(i)&&i>=0&&i<p.position.length/3),name)
    if(p.open)assert.equal(p.open.length,p.position.length/3)
  }
  for(const p of places){assert.ok(p.length===8&&p[0] in parts,String(p));assert.ok(p.slice(1).every(Number.isFinite)&&p[4]&&p[5]&&p[6],String(p))}
  for(const name of Object.keys(shared))assert.ok(places.some(p=>p[0]===name),name)
  assert.ok(corners.every(c=>c.slice(0,3).every(Number.isFinite)))
  for(const m of root.children)for(const [name,size,type] of [['normal',4,Int16Array],['color',4,Uint8Array],['stoneFinish',4,Uint8Array],['uv',2,Float32Array]]){
    const a=m.geometry.getAttribute(name);assert.ok(a.itemSize===size&&a.array instanceof type,m.name+name)
  }
})
test('stays on the present footprint and platform',()=>{
  for(const [x,y,z,name] of corners){
    assert.ok(Math.abs(x)<49.2&&z>-25.5&&z<17.6&&y>-drop-.001&&y<50,`${name} ${x} ${y} ${z}`)
    // Below the top of the pedestals nothing leaves the solids of the present corner.
    if(y<0&&Math.abs(z)<15.3&&Math.abs(x)<43)assert.ok(y>-.09,`${name} ${x} ${y} ${z}`)
  }
  assert.ok(Math.abs(drop-1.07)<1e-9&&apron.half===46.2&&Math.abs(cathedralDeck-1.13)<1e-9)
})
test('walking height keeps to the solids the player already meets',()=>{
  // Solids of src/traversal.ts, in this frame, with the .32 m of the player and .04 m to spare.
  const near=(x,z,a,b,c,d)=>x>a-.36&&x<b+.36&&z>c-.36&&z<d+.36
  const bad=new Set()
  for(const [x0,y,z,name] of corners){
    const x=Math.abs(x0)
    if(y<.5||y>2||z<-.7)continue
    const ok=near(x,z,2.3,36.1,-1.45,1.45)||near(x,z,40,45.7,-1.45,1.45)||near(x,z,43.5,47.7,-.5,3.7)||near(x,z,43.2,48.15,11.86,16.6)||near(x,z,45.3,46,3.3,12)||
      near(x,z,3.4,34.8,14.61,15.39)||near(x,z,41.2,45.7,14.61,15.39)
    if(!ok)bad.add([name,x0.toFixed(2),y.toFixed(2),z.toFixed(2)].join(' '))
  }
  assert.deepEqual([...bad].slice(0,12),[])
})
test('three doorways are open at their full width',()=>{
  for(const [x,r] of doors){
    for(let u=-r+.3;u<=r-.29;u+=.15)for(const y of [.6,1.7,2.6,3.6,4.3])assert.deepEqual(hits([x+u,y,8],[x+u,y,-3]).filter(h=>h.point.y>.45).map(h=>h.point.toArray().map(q=>+q.toFixed(2))),[],`${x} ${u} ${y}`)
    // Three steps at the heights of the present ones.
    for(let j=0;j<3;j++)assert.ok(Math.abs(hits([x,3,2.315-.48*j-.1],[x,-.05,2.315-.48*j-.1])[0].point.y-(.128+.115*j+.0695))<.002)
    assert.ok(hits([x,1.7,8],[x+r+.35,1.7,-3]).length)
  }
})
test('platform and its three ways in are clear',()=>{
  for(let x=-42.5;x<=42.5;x+=.5)for(const y of [.5,1.2,1.9])assert.deepEqual(hits([x,y,2.6],[x,y,14.5]),[],`${x} ${y}`)
  for(const [a,b] of [[-3.3,3.3],[34.9,41],[-41,-34.9]])for(let x=a;x<=b;x+=.3)assert.deepEqual(hits([x,1.4,20],[x,1.4,3]),[],String(x))
})
test('gates close the side arches below, the arches are open above',()=>{
  for(const m of [-1,1])for(let z=3.8;z<11.5;z+=.35){
    let met=false
    for(let d=0;d<.34&&!met;d+=.02)met=hits([m*51,1.2,z+d],[m*42,1.2,z+d]).length>0
    assert.ok(met,`${m} ${z}`)
    assert.deepEqual(hits([m*51,3.1,z],[m*42,3.1,z]),[],`${m} ${z}`)
  }
})
test('no surface shows its back',()=>{
  const bad=[]
  const look=(from,to,name)=>{const h=hits(from,to)[0];if(h&&!h.object.isInstancedMesh&&h.face.normal.dot(new Vector3(...to).sub(new Vector3(...from)).normalize())>.02)bad.push([name,...h.point.toArray().map(q=>q.toFixed(2))].join(' '))}
  const eyes=[[0,1.7,30],[-30,1.7,22],[33,1.7,25],[60,2,25],[-62,2,20],[70,20,-30],[-70,20,-30],[0,40,50],[60,60,30],[-60,60,-20],[10,30,-60],[24,40,20]]
  for(const [k,e] of eyes.entries())for(let i=0;i<170;i++){
    const u=(i*.754877)%1,w=(i*.56984)%1,q=(i*.324718)%1
    look(e,[-47+94*u,(k>6?16:0)+(k>6?20:17)*w,k<5?.1:-24*q],'eye '+k)
  }
  for(const c of [-27.1,24.3])for(let i=0;i<160;i++){const a=i*2.399963,y=18.5+28*((i*.754877)%1);look([c+22*Math.sin(a),Math.max(20,y+6*Math.sin(i)),-3.2+22*Math.cos(a)],[c,y,-3.2],'tower')}
  assert.deepEqual(bad,[])
})
test('roof is closed from above and the walls hold the nave',()=>{
  for(let x=-45.6;x<45.7;x+=2.1)for(let z=-.8;z>-24.4;z-=1.3){const h=hits([x,70,z],[x,0,z],FrontSide)[0];assert.ok(h&&h.point.y>11,`${x} ${z} ${h?.point.y}`)}
  // The walls of src/nave.ts reach 18 m at x 45.8 and z -7 to -17.
  for(const m of [-1,1])for(let z=-7.2;z>-17;z-=1.5)assert.ok(hits([m*60,17.9,z],[m*45.85,17.9,z],FrontSide).length,`${m} ${z}`)
})
test('budgets',()=>{
  const kept=new Set(),bytes=()=>[...kept].reduce((s,a)=>s+a.array.byteLength,0)
  for(const m of root.children)for(const a of [...Object.values(m.geometry.attributes),m.geometry.index,m.instanceMatrix])if(a)kept.add(a)
  const drawn=z=>{updateDetail({position:new Vector3(0,2,z)});const seen=root.children.filter(m=>m.visible);return [seen.length,seen.reduce((s,m)=>s+m.geometry.index.count/3*(m.count??1),0)]}
  assert.ok(bytes()<6.5e6,String(bytes()))
  const [near,close]=drawn(30),[far,distant]=drawn(130)
  assert.ok(near<=8&&far<=7,`${near} ${far}`)
  // Today's outside draws 282,660 at every distance and holds 37.3 MB.
  assert.ok(close<230000&&distant<180000,`${close} ${distant}`)
  // CORE_50 took the shapes out of the JSON. Both files together, as they lie in the project.
  assert.ok(['json','bin'].reduce((sum,kind)=>sum+readFileSync(new URL('../src/cathedralModel/cathedral.'+kind,import.meta.url)).length,0)<2e5)
  assert.equal(new Set(root.children.map(m=>m.material)).size,1)
})
test('small detail rests from afar, and every great capital stays',()=>{
  const seen=z=>{updateDetail({position:new Vector3(0,2,z)});return ['dentil','capital','capital-far'].map(n=>root.getObjectByName(n).visible)}
  assert.deepEqual(seen(130),[false,false,true])
  assert.deepEqual(seen(30),[true,true,false])
  assert.equal(root.getObjectByName('capital').count,root.getObjectByName('capital-far').count)
})
