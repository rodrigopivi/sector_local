import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {MeshStandardMaterial,Texture} from 'three/webgpu'

const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true},logLevel:'error'})
const {frontages,parcels,plan}=await server.ssrLoadModule('/src/sanFrancisco/frontages.ts')
const {district}=await server.ssrLoadModule('/src/sanFrancisco/contracts.ts')
await server.close()
const stone=()=>new MeshStandardMaterial({map:new Texture(),normalMap:new Texture(),roughnessMap:new Texture()})
const built=frontages({layout:district,stone:stone()})
const meshes=[]
built.group.traverse(o=>{if(o.isMesh)meshes.push(o)})
const near=(a,b,e,m='')=>assert.ok(Math.abs(a-b)<=e,`${m} ${a} vs ${b}`)

// Every triangle as three [x,y,z] points, with its unit normal.
const tris=[]
for(const m of meshes){
  const p=m.geometry.getAttribute('position').array,idx=m.geometry.index.array
  for(let t=0;t<idx.length;t+=3){
    const [A,B,C]=[idx[t],idx[t+1],idx[t+2]].map(i=>[p[i*3],p[i*3+1],p[i*3+2]])
    const u=B.map((x,i)=>x-A[i]),v=C.map((x,i)=>x-A[i])
    const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]
    const l=Math.hypot(...n)
    if(l>1e-10)tris.push({A,B,C,n:n.map(x=>x/l)})
  }
}

test('one masonry and one glass draw per block, named for ENV_38',()=>{
  assert.deepEqual(meshes.map(m=>m.name),['passage-moral','passage-moral glass','moral-ugarte','moral-ugarte glass','ugarte-zela','ugarte-zela glass'])
  for(const m of meshes)assert.ok(m.geometry.index.count>0)
  assert.ok(tris.length<60000,'triangles '+tris.length)
})

test('parcels cover every face without gaps and turn ten corners',()=>{
  const list=built.parcels
  for(const f of district.frontages){
    const face=list.filter(p=>p.leg===f.leg && p.side===f.side)
    assert.equal(face.length,plan[`${f.leg}-${f.side}`].length)
    let length=0
    for(const [i,p] of face.entries()){
      // Front walls sit on the layout's wall line.
      for(const e of [p.front.a,p.front.b])near(e.x,district.section(e.z).edges[f.side==='left'?0:3],.05,p.id)
      if(i){
        const prev=face[i-1].front,cur=p.front
        const ends=[prev.a,prev.b].flatMap(a=>[cur.a,cur.b].map(b=>Math.hypot(a.x-b.x,a.z-b.z)))
        assert.ok(Math.min(...ends)<1e-6,'gap before '+p.id)
      }
      length+=p.front.length
    }
    near(length,f.line.reduce((s,q,i)=>i?s+Math.hypot(q.x-f.line[i-1].x,q.z-f.line[i-1].z):0,0),.05,f.leg+f.side)
  }
  const returns=list.flatMap(p=>p.returns.map(r=>({p,r})))
  assert.equal(returns.length,10)
  for(const {p,r} of returns){
    assert.ok(r.length>=10,'short return '+p.id)
    assert.ok(Math.abs(r.n.x)<1e-9 && Math.abs(Math.abs(r.n.z)-1)<1e-9)
  }
})

test('at least four families, varied parcels and no identical neighbours',()=>{
  const list=built.parcels
  const families=new Set(list.map(p=>p.family))
  for(const f of ['shop','sillar','balcony','modern'])assert.ok(families.has(f),'missing '+f)
  assert.ok(families.size>=6)
  for(const f of district.frontages){
    const face=list.filter(p=>p.leg===f.leg && p.side===f.side)
    assert.ok(face.length>=3)
    for(let i=1;i<face.length;i++){
      const a=face[i-1],b=face[i]
      const same=a.family===b.family && a.variant===b.variant && Math.abs(a.height-b.height)<.3 && a.wash===b.wash
      assert.ok(!same,`${a.id} repeats ${b.id}`)
    }
    // Heights vary along each face by at least a storey somewhere.
    const hs=face.map(p=>p.height)
    assert.ok(Math.max(...hs)-Math.min(...hs)>=1.2,f.leg+f.side)
  }
  // The modern gridded corner opens block 3 on the left at Ugarte (09).
  assert.equal(list.find(p=>p.id==='ugarte-zela-left-0').family,'modern')
})

test('nothing at walking height reaches into the sidewalk',()=>{
  // Below 2.3 m only plinths, sills, grille cages, lamps and steps project.
  let worst=0
  for(const t of tris){
    for(const P of [t.A,t.B,t.C]){
      if(P[1]>2.3 || P[1]<.001)continue
      const z=P[2]
      if(z>district.profile.blendStart || z<district.crossings[2].zone.z0)continue
      if(district.crossings.some(c=>z<c.zone.z1+.5 && z>c.zone.z0-.5))continue
      const e=district.section(z).edges
      const out=Math.max(P[0]<(e[0]+e[3])/2?P[0]-e[0]:e[3]-P[0],0)
      worst=Math.max(worst,out)
    }
  }
  assert.ok(worst<=.45,'projection '+worst)
})

test('no coplanar duplicate faces at trim joints',()=>{
  // Bucket triangles by plane and facing, then clip overlapping pairs.
  const buckets=new Map()
  for(const t of tris){
    const d=t.n[0]*t.A[0]+t.n[1]*t.A[1]+t.n[2]*t.A[2]
    const key=t.n.map(x=>Math.round(x*200)).join()+'|'+Math.round(d/.0015)
    if(!buckets.has(key))buckets.set(key,[])
    buckets.get(key).push({...t,d})
  }
  const dups=[]
  for(const list of buckets.values()){
    if(list.length<2)continue
    const n=list[0].n,ax=[0,1,2].reduce((m,i)=>Math.abs(n[i])>Math.abs(n[m])?i:m,0),[i,j]=[[1,2],[0,2],[0,1]][ax]
    const poly=list.map(q=>({q,P:[q.A,q.B,q.C].map(v=>[v[i],v[j]])}))
    for(const p of poly){p.minx=Math.min(...p.P.map(x=>x[0]));p.maxx=Math.max(...p.P.map(x=>x[0]));p.miny=Math.min(...p.P.map(x=>x[1]));p.maxy=Math.max(...p.P.map(x=>x[1]))}
    poly.sort((a,b)=>a.minx-b.minx)
    for(let k=0;k<poly.length;k++)for(let l=k+1;l<poly.length && poly[l].minx<poly[k].maxx-1e-6;l++){
      const P=poly[k],Q=poly[l]
      if(Q.miny>=P.maxy-1e-6 || Q.maxy<=P.miny+1e-6)continue
      const a=P.q,b=Q.q
      if(a.n[0]*b.n[0]+a.n[1]*b.n[1]+a.n[2]*b.n[2]<.9999)continue
      if([b.A,b.B,b.C].some(p=>Math.abs(a.n[0]*p[0]+a.n[1]*p[1]+a.n[2]*p[2]-a.d)>.001))continue
      const c=clip(P.P,Q.P)
      if(c.area>2e-5){
        const C=[0,0,0];C[i]=c.x;C[j]=c.y;C[ax]=(a.d-a.n[i]*c.x-a.n[j]*c.y)/a.n[ax]
        dups.push({C,n:a.n})
      }
    }
  }
  // A duplicate matters only if a street camera could see it: nothing in
  // front of it along its normal, and a height the camera can face.
  const visible=dups.filter(({C,n})=>{
    if(n[1]>.5 && C[1]>3.6)return false
    if(n[1]<-.5 && C[1]<.3)return false
    return !blocked(C.map((v,i)=>v+n[i]*1.5),n.map(v=>-v),1.5)
  })
  assert.deepEqual(visible.map(x=>x.C.map(v=>+v.toFixed(2))),[])
  // Ray grid along every trim joint seen from the opposite sidewalk: the
  // two nearest hits must never be coplanar and facing the same way.
  let rays=0,fights=0
  for(const p of built.parcels){
    for(const w of [p.front,...p.returns]){
      const along={x:w.n.z,z:-w.n.x}
      const heights=[.12,.5,1,1.5,2,2.6,3.2,4,p.height-.3,p.height-.1,p.height+.1]
      for(let u=.05;u<w.length;u+=.37)for(const y of heights){
        const target=[w.a.x+along.x*u+w.n.x*.4,y,w.a.z+along.z*u+w.n.z*.4]
        const o=[target[0]+w.n.x*6,1.65,target[2]+w.n.z*6]
        const d=target.map((v,k)=>v-o[k]),len=Math.hypot(...d)
        const hits=cast(o,d.map(v=>v/len),len+2)
        rays++
        // A ray along the diagonal of one quad hits both of its triangles at
        // an edge. Two genuinely coplanar faces are both hit inside.
        if(hits.length>1 && hits[1].t-hits[0].t<.001 && hits[0].dot<0 && hits[1].dot<0
          && hits[0].edge>1e-4 && hits[1].edge>1e-4)fights++
      }
    }
  }
  assert.ok(rays>10000)
  assert.equal(fights,0,`${fights} of ${rays} rays hit two coplanar faces`)
})

test('every front is closed from plinth to cornice and trim turns each corner',()=>{
  // Horizontal rays from the street must stop within the 0.82 m backing
  // slab at every height below the cornice. A gap reaches the house mass.
  let rays=0
  const open=[]
  for(const p of built.parcels){
    for(const w of [p.front,...p.returns]){
      const along={x:w.n.z,z:-w.n.x},street=district.section((w.a.z+w.b.z)/2).street
      for(let u=.6;u<w.length-.6;u+=1.1)for(let y=.6;y<p.height-.35;y+=.7){
        const at=[w.a.x+along.x*u,street+y,w.a.z+along.z*u]
        const o=[at[0]+w.n.x*6,at[1],at[2]+w.n.z*6]
        const hit=cast(o,[-w.n.x,0,-w.n.z],9)[0]
        rays++
        if(!hit || hit.t>6.85)open.push(`${p.id} ${u.toFixed(1)} ${y.toFixed(1)}`)
      }
    }
  }
  assert.ok(rays>3000)
  assert.deepEqual(open.slice(0,8),[],`${open.length} of ${rays} rays pass the wall`)
  // Just outside each return face, the cornice, eaves or roof slab covers
  // the first two metres from the corner: no gap above the street.
  const gaps=[]
  for(const p of built.parcels)for(const r of p.returns){
    const along={x:r.n.z,z:-r.n.x},start=r.corner==='a'?0:r.length
    for(const d of [.3,.8,1.4,2]){
      const u=r.corner==='a'?start+d:start-d
      const x=r.a.x+along.x*u+r.n.x*.1,z=r.a.z+along.z*u+r.n.z*.1
      const top=district.section(z).street+p.height
      const hit=cast([x,top+3,z],[0,-1,0],6)[0]
      if(!hit || top+3-hit.t<top-.5)gaps.push(`${p.id} ${d}`)
    }
  }
  assert.deepEqual(gaps,[])
})

test('no base course crosses a doorway or shop front',()=>{
  // A ray into each doorway, above the modern entrance step and below the
  // tallest base, passes the wall face first: the plinth stops at the jambs.
  assert.ok(built.doorways.length>60,'doorways '+built.doorways.length)
  const blocked=[]
  for(const d of built.doorways){
    for(const y of [.35,.6,1.1]){
      const o=[d.x+d.nx*3,d.y+y,d.z+d.nz*3]
      const hit=cast(o,[-d.nx,0,-d.nz],6)[0]
      if(hit && hit.t<3.02)blocked.push([d.x,d.z,y].map(v=>+v.toFixed(2)))
    }
  }
  assert.deepEqual(blocked,[])
})

test('solids line every facade and stay behind the wall face',()=>{
  const {solids,cameraBlockers}=built
  // At least one solid per parcel and return; bending parcels add facets.
  assert.ok(solids.length>=built.parcels.length+10)
  assert.equal(cameraBlockers,solids)
  for(const s of solids){
    assert.ok(s.top>=4 && s.width===1 && s.depth>2)
    if(s.z<=district.profile.blendStart && s.z>=district.crossings[2].zone.z0 && !district.crossings.some(c=>s.z<c.zone.z1+1 && s.z>c.zone.z0-1)){
      const e=district.section(s.z).edges
      assert.ok(s.x<e[0]-.45 || s.x>e[3]+.45,'solid in the street at '+s.z)
    }
  }
})

test('the build is deterministic',()=>{
  const again=frontages({layout:district,stone:stone()})
  const list=[]
  again.group.traverse(o=>{if(o.isMesh)list.push(o)})
  for(const [i,m] of list.entries()){
    assert.deepEqual(m.geometry.getAttribute('position').array,meshes[i].geometry.getAttribute('position').array)
  }
  assert.deepEqual(parcels(district).map(p=>p.seed),built.parcels.map(p=>p.seed))
})

// Grid-accelerated ray casting over the triangle list.
const cell=4,grid=new Map()
for(const [k,t] of tris.entries()){
  const xs=[t.A[0],t.B[0],t.C[0]],zs=[t.A[2],t.B[2],t.C[2]]
  for(let gx=Math.floor(Math.min(...xs)/cell);gx<=Math.floor(Math.max(...xs)/cell);gx++)
    for(let gz=Math.floor(Math.min(...zs)/cell);gz<=Math.floor(Math.max(...zs)/cell);gz++){
      const key=gx+','+gz
      if(!grid.has(key))grid.set(key,[])
      grid.get(key).push(k)
    }
}
function cast(o,d,max){
  const out=[],seen=new Set()
  for(let s=0;s<=max+cell;s+=cell/2){
    const key=Math.floor((o[0]+d[0]*s)/cell)+','+Math.floor((o[2]+d[2]*s)/cell)
    for(const k of grid.get(key)??[]){
      if(seen.has(k))continue
      seen.add(k)
      const {A,B,C,n}=tris[k]
      const e1=B.map((x,i)=>x-A[i]),e2=C.map((x,i)=>x-A[i])
      const pv=[d[1]*e2[2]-d[2]*e2[1],d[2]*e2[0]-d[0]*e2[2],d[0]*e2[1]-d[1]*e2[0]]
      const det=e1[0]*pv[0]+e1[1]*pv[1]+e1[2]*pv[2]
      if(Math.abs(det)<1e-12)continue
      const tv=o.map((x,i)=>x-A[i]),u=(tv[0]*pv[0]+tv[1]*pv[1]+tv[2]*pv[2])/det
      if(u<0||u>1)continue
      const q=[tv[1]*e1[2]-tv[2]*e1[1],tv[2]*e1[0]-tv[0]*e1[2],tv[0]*e1[1]-tv[1]*e1[0]]
      const v=(d[0]*q[0]+d[1]*q[1]+d[2]*q[2])/det
      if(v<0||u+v>1)continue
      const t=(e2[0]*q[0]+e2[1]*q[1]+e2[2]*q[2])/det
      // Distance to the nearest edge in barycentric terms, scaled to metres.
      const edge=Math.min(u,v,1-u-v)*Math.min(Math.hypot(...e1),Math.hypot(...e2))
      if(t>1e-4 && t<max)out.push({t,edge,dot:n[0]*d[0]+n[1]*d[1]+n[2]*d[2]})
    }
  }
  return out.sort((a,b)=>a.t-b.t)
}
function blocked(o,d,max){
  for(const h of cast(o,d,max+.01)){
    if(h.t<max-.003)return true
    // A coincident face turned the other way seals the duplicate inside.
    if(Math.abs(h.t-max)<.003 && h.dot>0)return true
  }
  return false
}
function signedArea(P){let s=0;for(let k=0;k<P.length;k++){const a=P[k],b=P[(k+1)%P.length];s+=a[0]*b[1]-a[1]*b[0]}return s/2}
function clip(P,Q){
  if(signedArea(P)<0)P=[...P].reverse()
  if(signedArea(Q)<0)Q=[...Q].reverse()
  let out=P
  for(let k=0;k<Q.length && out.length;k++){
    const a=Q[k],b=Q[(k+1)%Q.length],inp=out
    out=[]
    const side=p=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])
    for(let m=0;m<inp.length;m++){
      const p=inp[m],q=inp[(m+1)%inp.length],sp=side(p),sq=side(q)
      if(sp>=0)out.push(p)
      if((sp>=0)!==(sq>=0)){const t=sp/(sp-sq);out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}
    }
  }
  const n=out.length||1
  return {area:out.length>2?Math.abs(signedArea(out)):0,x:out.reduce((s,p)=>s+p[0],0)/n,y:out.reduce((s,p)=>s+p[1],0)/n}
}
