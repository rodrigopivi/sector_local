import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'
const vite=await createServer({server:{middlewareMode:true,hmr:false,ws:false,watch:null},optimizeDeps:{noDiscovery:true,entries:[]},appType:'custom',logLevel:'error'})
const load=name=>vite.ssrLoadModule('/src/sanFrancisco/'+name+'.ts')
const {MeshStandardMaterial,Texture,Raycaster,Vector3,DoubleSide}=await vite.ssrLoadModule('three/webgpu')
const {stonework}=await load('model'),{buildChurch}=await load('church'),{district:layout,precinct}=await load('contracts'),{churchFrame}=await load('forecourt')
test.after(()=>vite.close())
const map=new Texture(),stone=new MeshStandardMaterial({map,normalMap:map,roughnessMap:map})
const mesh=stonework(stone),{X,Y,Z}=churchFrame(layout)
mesh.material.side=DoubleSide;mesh.updateMatrixWorld()
const hits=(from,to,far=80)=>new Raycaster(new Vector3(...from),new Vector3(...to).normalize(),0,far).intersectObject(mesh)
const faces=(from,to)=>{const h=hits(from,to)[0];assert.ok(h,`nothing at ${from}`);return h.face.normal.dot(new Vector3(...to).normalize())<0}

test('no wall, pier, window bar or lath can be looked through from behind',()=>{
  const from=[]
  // The four sides of the belfry from outside and inside, every front, every roof.
  for(const [dx,dz] of [[0,1],[1,0],[0,-1],[-1,0]])for(const y of [14,17.5,18.5]){
    from.push([[-9.8+dx*20+dz*2.4,y,-3.6+dz*20+dx*2.4],[-dx,0,-dz]],[[-9.8+dz*2.2,y,-3.6+dx*2.2],[dx,0,dz]])
  }
  for(let x=-12;x<13;x+=1.7)from.push([[x,2.9,25],[0,0,-1]],...(x<6.8?[[[x,11.3,25],[0,0,-1]]]:[]))
  for(const x of [-3,0,3])from.push([[x,12.4,-20],[0,0,1]],[[x,11.4,-60],[0,0,1]])
  for(let z=-31;z<-13;z+=1.3)from.push([[-12,4,z],[1,0,0]],[[-12,9.2,z],[1,0,0]])
  for(let z=.7;z<17;z+=1.3)from.push([[9,3,z],[1,0,0]],[[40,3,z],[-1,0,0]])
  for(let x=-57;x<-7;x+=1.1)from.push([[x,1,-20],[0,0,-1]],[[x,7.5,-20],[0,0,-1]],[[x,5,-60],[0,0,1]])
  for(let z=-30;z<17;z+=1.1)from.push([[-55,1.5,z],[-1,0,0]],[[-90,1.5,z],[1,0,0]])
  for(let x=-70;x<23;x+=4.7)for(const z of [-37,-35,-25,-5,4,12])if(hits([x,40,z],[0,-1,0]).length)from.push([[x,40,z],[0,-1,0]])
  for(const [a,b] of from)assert.ok(faces(a,b),`back of a face from ${a} towards ${b}`)
})
test('the doorway is brick with one ring, no keystone and closed leaves',()=>{
  const data=JSON.parse(readFileSync('src/sanFrancisco/church.json','utf8')),ring=data.parts['doorway-arch']
  assert.equal(ring.material,'brick')
  assert.deepEqual(ring.ring,[0,3720,1700])
  // Nothing stands out from the ring at its top.
  const [,cy]=ring.ring.map(v=>v/1000)
  for(const x of [-.3,0,.3])assert.ok(Math.abs(hits([x,cy+1.68,5],[0,0,-1])[0].point.z-.3)<.01)
  for(const x of [-1.2,-.6,.6,1.2])assert.ok(Math.abs(hits([x,2.03,5],[0,0,-1])[0].point.z+.3)<.08)
})
test('no two surfaces share a plane, which would flicker',()=>{
  const rays=[]
  // Doors of the church, the Third Order, the convent, the nave and El Fierro, then the walls around them.
  for(let u=-2.9713;u<3;u+=.1371)for(const y of [1.9,2.71,3.63,5.3,6.9,8.37])rays.push([[u,y,9],[0,0,-1]],[[-38.3+u,y-1,-20],[0,0,-1]],[[0,y,11.6+u],[1,0,0]],[[-12,y,-20.95+u],[1,0,0]],[[-55,y,-8.35+u],[-1,0,0]])
  for(let x=-13.937;x<24;x+=1.1313)for(const y of [.6,4.1,9.9,12.75,14.2])rays.push([[x,y,30],[0,0,-1]])
  for(const [a,b] of rays){
    const h=hits(a,b).filter(v=>v.face.normal.dot(new Vector3(...b))<-.01)
    if(h.length>1)assert.ok(h[1].distance-h[0].distance>.004,`${a} ${b} ${h[1].distance-h[0].distance}`)
  }
})
test('the bells hang in four open arches under a roof',()=>{
  for(const s of [-.95,.95]){
    assert.equal(hits([-9.8+s,15.2,30],[0,0,-1]).length,0)
    assert.equal(hits([-40,15.2,-3.6+s],[1,0,0]).length,0)
  }
  assert.ok(hits([-9.8,15.2,30],[0,0,-1])[0].point.z<0)
  assert.ok(hits([-9.8,16.4,-3.6],[0,1,0]).length>0)
})
test('every front stays on the line where the game stops the player',()=>{
  const p=mesh.geometry.getAttribute('position')
  for(let i=0;i<p.count;i++){
    const x=X+p.getX(i),y=p.getY(i),z=Z+p.getZ(i)
    if(y>2.2||y<-1.04)continue
    // Garden, up to the walls on its west and north sides. Pilasters stand out less than a body's radius.
    assert.ok(!(x>precinct.west+.25&&x<precinct.divide-.05&&z>precinct.north+.12&&z<precinct.south),`${x} ${y} ${z}`)
    // Forecourt, in front of the doorway's pilasters and short of the convent.
    assert.ok(!(p.getX(i)>-13.8&&p.getX(i)<13.5&&p.getZ(i)>.8),`${x} ${y} ${z}`)
  }
})
test('old and new look share their footprints and heights',()=>{
  const now=buildChurch({layout,stone})
  globalThis.location={search:'?sanfrancisco=old'}
  let before
  try{before=buildChurch({layout,stone})}finally{delete globalThis.location}
  // Only the invented arch right of the front is gone.
  const gone=before.solids.filter(p=>!now.solids.some(q=>JSON.stringify(q)===JSON.stringify(p)))
  assert.deepEqual(gone.map(p=>[p.width,p.depth]),[[3.4,.3]])
  assert.deepEqual(before.solids.filter(p=>p!==gone[0]),now.solids)
  for(let x=56;x<82;x+=.7)for(let z=-483;z<-438;z+=.7)assert.equal(now.height(x,z),before.height(x,z))
  assert.ok(now.group.getObjectByName('Templo de San Francisco'))
  assert.equal(before.group.getObjectByName('Templo de San Francisco'),undefined)
})
test('the file stays within its budget',()=>{
  assert.ok(readFileSync('src/sanFrancisco/church.json').length<600000)
  assert.ok(mesh.geometry.getAttribute('position').count/3<60000)
  assert.ok(Y>2&&Y<2.3)
})
