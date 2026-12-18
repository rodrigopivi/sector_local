import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {MeshStandardMaterial,Matrix4,Vector3,Raycaster} from 'three/webgpu'
const server=await createServer({server:{middlewareMode:true,watch:null,ws:false},optimizeDeps:{noDiscovery:true}})
const {buildFurniture}=await server.ssrLoadModule('/src/sanFrancisco/furniture.ts')
const {sanFranciscoLayout}=await server.ssrLoadModule('/src/sanFrancisco/layout.ts')
const {broadleaf}=await server.ssrLoadModule('/src/broadleaf.ts')
const {createTraversal}=await server.ssrLoadModule("/src/traversal.ts")
const {portalDimensions}=await server.ssrLoadModule("/src/portalStairs.ts")
await server.close()
const layout=sanFranciscoLayout(),stone=new MeshStandardMaterial(),trees=[]
const plant=broadleaf(...Array.from({length:3},()=>new MeshStandardMaterial()))
const {group,solids,lights}=buildFurniture({layout,stone,plantTrees:(g,spots)=>{trees.push(...spots);plant(g,spots)}})
const boxes=solids.filter(b=>b.depth>1)
function distance({x,z},b){
  const dx=x-b.x,dz=z-b.z,c=Math.cos(b.yaw),s=Math.sin(b.yaw)
  return Math.hypot(Math.max(0,Math.abs(dx*c-dz*s)-b.width/2),Math.max(0,Math.abs(dx*s+dz*c)-b.depth/2))
}
test('red boxes stay in the planter strips beyond crossing gaps and clear of the gate',()=>{
  assert.ok(boxes.length>45 && trees.length>boxes.length)
  assert.ok(new Set(trees.map(t=>t.size)).size>10)
  for(const b of boxes){
    assert.ok(trees.some(t=>t.x===b.x && t.z===b.z))
    const zone=layout.planters.find(p=>b.z<=p.from && b.z>=p.to && (b.x<layout.section(b.z).axis)===(p.side==='left'))
    assert.ok(zone && b.z+.71<=zone.from && b.z-.71>=zone.to)
    for(const dx of [-b.width/2,b.width/2])for(const dz of [-.71,.71]){
      const z=b.z+dz*Math.cos(b.yaw)-dx*Math.sin(b.yaw)
      const x=b.x+dx*Math.cos(b.yaw)+dz*Math.sin(b.yaw)
      const edge=layout.section(z).edges[zone.side==='left'?1:2]
      const d=Math.abs(edge-x)-layout.profile.planters.offset
      assert.ok(d>=0 && d<=layout.profile.planters.width)
      assert.equal(layout.height(x,z),layout.section(z).street)
    }
  }
})
test('player and stroller envelopes clear both walks, the centre and lines of sight',()=>{
  const camera=layout.cameras[0],eye=new Vector3(...camera.position)
  for(const target of [new Vector3(...camera.target),new Vector3(layout.church.tower.x,layout.church.tower.height,layout.church.tower.z)]){
    const ray=new Raycaster(eye,target.sub(eye).normalize())
    const hits=ray.intersectObject(group,true)
    assert.equal(hits.length,0,hits[0]?.object.name+' '+hits[0]?.point.toArray())
  }
  for(let z=-127;z>=-431;z-=.1){
    const {axis,edges:[a,b,c,d]}=layout.section(z)
    for(const x of [(a+b)/2,axis,(c+d)/2]){
      for(const solid of solids)assert.ok(distance({x,z},solid)>.48,[x,z,solid.x,solid.z].join())
    }
  }
})
test('instanced geometry follows graded cobbles, keeping markings and drains passable',()=>{
  const slope=sanFranciscoLayout({grade:{'passage-moral':.02,'moral-ugarte':-.015,'ugarte-zela':.01}})
  const result=buildFurniture({layout:slope,stone})
  assert.equal(result.solids.length,solids.length)
  for(const mesh of result.group.children){
    assert.ok(mesh.isInstancedMesh && mesh.count<=240)
    if(mesh.name!=='Jardineras')continue
    const m=new Matrix4()
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,m)
      for(const dz of [-.71,0,.71]){
        const p=new Vector3(0,0,dz).applyMatrix4(m)
        assert.ok(Math.abs(slope.height(p.x,p.z)-p.y)<.001)
      }
    }
  }
})
test('one lantern at the gate and one light per pole, only ground obstacles collide',()=>{
  assert.ok(lights.length>=10)
  assert.equal(lights.length,solids.length-boxes.length+1)
  assert.equal(group.getObjectByName('Farol del pasaje').count,1)
  assert.equal(solids.length,group.getObjectByName('Jardineras').count+group.getObjectByName('Postes').count)
  assert.ok(group.getObjectByName('Cruces').count>20)
})

test('real movement crosses markings and passes furniture in both directions',()=>{
  for(const path of layout.paths.slice(0,3)){
    const route=path.samples.filter(p=>p.z<=-127 && p.z>=layout.crossings[2].z)
    const player=createTraversal(portalDimensions.bays,portalDimensions.floor,route[0])
    for(const b of solids)player.blocks.push({...b,w:b.width/2,d:b.depth/2,c:Math.cos(b.yaw),s:Math.sin(b.yaw)})
    for(const target of [...route,...route.slice().reverse()]){
      for(let i=0;i<280;i++){
        const dx=target.x-player.feet.x,dz=target.z-player.feet.z,d=Math.hypot(dx,dz)
        if(d<.15)break
        player.step(1/60,.85*dx/d,.85*dz/d,false,false)
        assert.equal(player.airborne,false)
      }
      assert.ok(Math.hypot(target.x-player.feet.x,target.z-player.feet.z)<.15,path.id+' near '+target.z)
    }
  }
})

test('crossings run across each cross street at the corners, in line with both sidewalks',()=>{
  // ENV_43: the user reported zebras in the middle of the intersections.
  const m=new Matrix4(),p=new Vector3()
  const marks=[]
  group.traverse(o=>{
    if(o.name!=='Cruces')return
    for(let i=0;i<o.count;i++){o.getMatrixAt(i,m);marks.push(p.setFromMatrixPosition(m).clone())}
  })
  assert.ok(marks.length>40)
  const lanes={left:0,right:0}
  for(const q of marks){
    const c=layout.crossings.find(c=>q.z>=c.road.z0 && q.z<=c.road.z1)
    assert.ok(c,'mark outside a carriageway at '+q.z)
    const [a,b,e,f]=layout.section(q.z).edges
    const left=q.x>a+.6 && q.x<b-.6,right=q.x>e+.6 && q.x<f-.6
    assert.ok(left||right,'mark off the sidewalk lines at '+[q.x,q.z])
    lanes[left?'left':'right']++
  }
  // Both corners of all three crossings, curb to curb.
  for(const c of layout.crossings)for(const [lo,hi] of [[0,1],[2,3]]){
    const zs=marks.filter(q=>q.z>=c.road.z0 && q.z<=c.road.z1).filter(q=>{
      const e=layout.section(q.z).edges;return q.x>e[lo] && q.x<e[hi]})
    assert.ok(zs.length>=6,c.id+' corner '+lo)
    assert.ok(Math.min(...zs.map(q=>q.z))<c.road.z0+.6 && Math.max(...zs.map(q=>q.z))>c.road.z1-1)
  }
  assert.ok(lanes.left>10 && lanes.right>10)
})
