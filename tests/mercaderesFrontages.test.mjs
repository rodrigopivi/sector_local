import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {MeshStandardMaterial,Ray,Texture,Vector3} from 'three/webgpu'

const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
const {parcels,cornerFaces}=await load('mercaderes/frontages')
const {market}=await load('mercaderes/route')
const {marketBuildings}=await load('mercaderes/build')
const {entryWidth}=await load('streetFacade')
await server.close()
const stone=new MeshStandardMaterial({map:new Texture(),normalMap:new Texture(),roughnessMap:new Texture()})
const {group}=marketBuildings(stone)
const bank=parcels.find(p=>p.style==='bank')
const iron=parcels.find(p=>p.style==='iron')
const close=(a,b,t=.001)=>assert.ok(Math.abs(a-b)<t,a+' vs '+b)
const local=(p,u,y,v)=>new Vector3(p.x+p.nz*u+p.nx*v,y-.01,p.z-p.nx*u+p.nz*v)

test('all eight faces meet the layout and the three galleries stay on parcel seams',()=>{
  for(const lot of market.lots){
    const row=parcels.filter(p=>p.block===lot.block && p.side===lot.side)
    assert.ok(row.length>=6)
    let x=lot.block===1?(lot.side==='north'?86.6:89.7):lot.x0
    for(const p of row){
      close(p.start,x)
      close(p.z,market.section(p.x)[p.side])
      assert.ok(p.width>8)
      x=p.end
    }
    close(x,lot.x1)
  }
  for(const c of market.corridors)assert.ok(parcels.some(p=>p.side==='south' && p.end===c.x))
  assert.equal(bank.block,2)
  assert.equal(bank.side,'north')
  assert.equal(iron.block,2)
  assert.equal(iron.side,'south')
})

// Index triangles by horizontal metre for repeated street-level rays.
const cells=new Map()
let triangles=0
for(const {geometry:g} of group.children){
  const position=g.attributes.position
  for(let i=0;i<g.index.count;i+=3){
    const tri=[0,1,2].map(k=>new Vector3().fromBufferAttribute(position,g.index.getX(i+k)))
    const xs=tri.map(a=>a.x)
    for(let k=Math.floor(Math.min(...xs));k<=Math.max(...xs);k++){
      if(!cells.has(k))cells.set(k,[])
      cells.get(k).push(tri)
    }
    triangles++
  }
}
function cast(p,u,y,planes=false){
  const origin=local(p,u,1.65,6)
  const ray=new Ray(origin,local(p,u,y,0).sub(origin).normalize()),point=new Vector3()
  const x=local(p,u,y,-3).x,hits=[]
  for(let i=Math.floor(Math.min(x,origin.x));i<=Math.max(x,origin.x);i++){
    for(const tri of cells.get(i)??[]){
      if(ray.intersectTriangle(...tri,true,point)&&Math.floor(point.x)===i){
        const depth=(point.x-p.x)*p.nx+(point.z-p.z)*p.nz
        if(!planes)hits.push(depth)
        else{
          const [a,b,c]=tri
          const normal=b.clone().sub(a).cross(c.clone().sub(a)).normalize()
          hits.push({depth,normal})
        }
      }
    }
  }
  return planes?hits.sort((a,b)=>b.depth-a.depth):hits.sort((a,b)=>b-a)
}

test('both materials stay batched per block and trim does not flicker from across the lane',()=>{
  assert.equal(group.children.length,8)
  assert.ok(triangles<340000)
  const overlaps=[]
  const faces=parcels.flatMap(p=>p===iron?cornerFaces(p):[p])
  for(const {x,from,to,side} of market.returnWalls){
    if(x===iron.end && side==='south')continue
    faces.push({x,z:(from+to)/2,nx:market.crossings.some(j=>j.x0===x)?1:-1,nz:0,width:Math.abs(to-from)})
  }
  for(const p of faces){
    for(let u=.087-p.width/2;u<p.width/2;u+=.321){
      for(const y of [.29,1.09,1.77,2.15,3.11,4.05,5.19,6.41,7.87,9.31]){
        const hits=cast(p,u,y,true)
        if(y<2.4)assert.ok(hits.length && hits[0].depth>=-2.7,'open wall at '+[p.x,u,y])
        // Two different planes may legitimately intersect at a bevel.
        if(hits.length>1 && hits[0].depth-hits[1].depth<.0001 && hits[0].normal.dot(hits[1].normal)>.99999)
          overlaps.push([p.x,u,y,hits[0].depth].map(n=>+n.toFixed(3)))
      }
    }
  }
  assert.deepEqual(overlaps.slice(0,10),[],overlaps.length+' overlapping samples '+JSON.stringify(overlaps.slice(0,10)))
})

test('doorways have standing clearance and shop doors sit behind level thresholds',()=>{
  for(const p of parcels){
    if(['house','peach','gallery'].includes(p.style)){
      const rise=p.h/(p.h<6?1:p.h>11?3:2)
      assert.ok(rise-.78-.53-.12>2,p.x+' door height')
      const pitch=p.width/Math.round(p.width/3.65)
      for(const secondary of [false,true])assert.ok(entryWidth(pitch,rise-.78,secondary)>=1.8)
    }else if(['shutters','display'].includes(p.style)){
      const pitch=p.width/Math.max(2,Math.round(p.width/4.1))
      const center=(Math.floor(Math.round(p.width/pitch)/2)+.5)*pitch-p.width/2
      for(const edge of [-.91,.91])assert.ok(cast(p,center+edge,1.65)[0]<-.18,'door '+p.x)
    }
  }
  for(const u of [-1,1])assert.ok(cast(bank,u,1.65)[0]<-1.4)
  for(const x of [-3,3]){
    for(let i=0;i<3;i++){
      const o=local(bank,x,1,-.24-i*.36),r=new Ray(o,new Vector3(0,-1,0)),hit=new Vector3()
      let y=-Infinity
      for(const tri of cells.get(Math.floor(o.x)))if(r.intersectTriangle(...tri,true,hit))y=Math.max(y,hit.y)
      close(y,.15*(i+1)-.01)
    }
  }
})

test('Piérola balcony turns through the chamfer and clears the ground-floor opening',()=>{
  const [a,b,c]=cornerFaces(iron)
  close(local(a,-a.width/2,0,0).distanceTo(local(b,b.width/2,0,0)),0)
  close(local(b,-b.width/2,0,0).distanceTo(local(c,c.width/2,0,0)),0)
  for(const p of [a,b,c])assert.ok(cast(p,.02,4.73)[0]>.87)
  for(const u of [-.92,.92])assert.ok(cast(b,u,1.65)[0]<-.24)
})
