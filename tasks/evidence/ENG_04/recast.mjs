// Recast and Detour on the trial street. Needs @recast-navigation/core and /wasm 0.44.0 (MIT), which are not in the project.
import * as R from '@recast-navigation/core'
import factory from '@recast-navigation/wasm/wasm'
export {R}
/** In Node the separate file does not load by itself, so give the compiled module. A browser needs nothing. */
export const start=module=>R.init(()=>factory(module?{instantiateWasm(imports,done){WebAssembly.instantiate(module,imports).then(i=>done(i,module));return {}}}:{}))
const WALK=63,ROAD=2
/** Triangles between samples of the ground, left out where something solid stands. */
export function shape({ground,clear,bounds:b},step=.15){
  const nx=Math.floor((b.x1-b.x0)/step)+1,nz=Math.floor((b.z1-b.z0)/step)+1,verts=new Float32Array(nx*nz*3),open=new Uint8Array(nx*nz),tris=[]
  for(let k=0;k<nz;k++)for(let i=0;i<nx;i++){const n=k*nx+i,x=b.x0+i*step,z=b.z0+k*step,y=ground({x,z});verts.set([x,y??-99,z],3*n);open[n]=y!==undefined&&clear(x,z)>0?1:0}
  for(let k=0;k<nz-1;k++)for(let i=0;i<nx-1;i++){const a=k*nx+i,c=a+nx;if(open[a]&&open[a+1]&&open[c]&&open[c+1])tris.push(a,c,a+1,a+1,c,c+1)}
  return {verts,tris:Int32Array.from(tris)}
}
/** The usual steps of a single mesh. Sizes in metres. A riser of .15 m between two samples looks like a slope of 45 degrees, so the limit lies above that and `climb` decides about steps. */
export function build({verts,tris},{bounds:b,zela},{cs=.15,ch=.02,radius=.4,climb=.2,slope=60,error=1.1,road=true}={}){
  const vx=v=>Math.round(v/cs),c=R.createRcConfig({cs,ch,walkableSlopeAngle:slope,walkableHeight:Math.ceil(1.9/ch),walkableClimb:Math.floor(climb/ch+1e-6),walkableRadius:Math.ceil(radius/cs-1e-6),maxEdgeLen:vx(12),maxSimplificationError:error,minRegionArea:64,mergeRegionArea:400,maxVertsPerPoly:6,detailSampleDist:cs*6,detailSampleMaxError:ch})
  const ctx=new R.RecastBuildContext(),ok=(v,what)=>{if(!v)throw Error('Recast: '+what)},lo=[b.x0,-3,b.z0],hi=[b.x1,8,b.z1],V=new R.VerticesArray(),T=new R.TrianglesArray(),A=new R.TriangleAreasArray();V.copy(verts);T.copy(tris);A.resize(tris.length/3);for(let i=0;i<tris.length/3;i++)A.set(i,0)
  const g=R.calcGridSize(lo,hi,cs),hf=R.allocHeightfield();ok(R.createHeightfield(ctx,hf,g.width,g.height,lo,hi,cs,ch),'heightfield')
  R.markWalkableTriangles(ctx,slope,V,verts.length/3,T,tris.length/3,A);ok(R.rasterizeTriangles(ctx,V,verts.length/3,T,A,tris.length/3,hf,c.walkableClimb),'triangles')
  R.filterLowHangingWalkableObstacles(ctx,c.walkableClimb,hf);R.filterLedgeSpans(ctx,c.walkableHeight,c.walkableClimb,hf);R.filterWalkableLowHeightSpans(ctx,c.walkableHeight,hf)
  const ch2=R.allocCompactHeightfield();ok(R.buildCompactHeightfield(ctx,c.walkableHeight,c.walkableClimb,hf,ch2),'compact');R.freeHeightfield(hf);ok(R.erodeWalkableArea(ctx,c.walkableRadius,ch2),'erode')
  if(road&&zela)R.markBoxArea(ctx,[zela.x0,-3,zela.z0],[zela.x1,8,zela.z1],ROAD,ch2)
  ok(R.buildDistanceField(ctx,ch2),'distance');ok(R.buildRegions(ctx,ch2,0,c.minRegionArea,c.mergeRegionArea),'regions')
  const cs2=R.allocContourSet();ok(R.buildContours(ctx,ch2,c.maxSimplificationError,c.maxEdgeLen,cs2),'contours');const pm=R.allocPolyMesh();ok(R.buildPolyMesh(ctx,cs2,c.maxVertsPerPoly,pm),'polygons');const pd=R.allocPolyMeshDetail();ok(R.buildPolyMeshDetail(ctx,pm,ch2,c.detailSampleDist,c.detailSampleMaxError,pd),'detail');R.freeCompactHeightfield(ch2);R.freeContourSet(cs2)
  const polys=pm.npolys();for(let i=0;i<polys;i++){if(pm.areas(i)===WALK)pm.setAreas(i,0);pm.setFlags(i,1)}
  const p=new R.NavMeshCreateParams();p.setPolyMeshCreateParams(pm);p.setPolyMeshDetailCreateParams(pd);p.setWalkableHeight(1.9);p.setWalkableRadius(radius);p.setWalkableClimb(climb);p.setCellSize(cs);p.setCellHeight(ch);p.setBuildBvTree(true)
  const d=R.createNavMeshData(p);ok(d.success,'data');R.freePolyMesh(pm);R.freePolyMeshDetail(pd);for(const a of [V,T,A])a.destroy()
  const mesh=new R.NavMesh();mesh.initSolo(d.navMeshData);return {bytes:R.exportNavMesh(mesh),polys}
}
export function open(bytes,{price=3,nodes=4096}={}){
  const {navMesh}=R.importNavMesh(bytes),query=new R.NavMeshQuery(navMesh,{maxNodes:nodes}),filter=query.defaultFilter;filter.includeFlags=1;filter.excludeFlags=0;filter.setAreaCost(0,1);filter.setAreaCost(ROAD,price);const half={x:1.3,y:3,z:1.3}
  return {navMesh,query,filter,ask(from,to){
    const s=query.findNearestPoly(from,{halfExtents:half}),e=query.findNearestPoly(to,{halfExtents:half});if(!s.nearestRef||!e.nearestRef)return null
    const p=query.findPath(s.nearestRef,e.nearestRef,s.nearestPoint,e.nearestPoint,{maxPathPolys:1024}),n=p.polys.size,last=n?p.polys.get(n-1):0;if(last!==e.nearestRef){p.polys.destroy();return null}
    const t=query.findStraightPath(s.nearestPoint,e.nearestPoint,p.polys,{maxStraightPathPoints:512}),v=t.straightPath.getHeapView(),out=[from];for(let i=0;i<t.straightPathCount;i++)out.push({x:v[3*i],z:v[3*i+2]});out.push(to)
    p.polys.destroy();t.straightPath.destroy();t.straightPathFlags.destroy();t.straightPathRefs.destroy();return out.filter((q,i)=>!i||Math.hypot(q.x-out[i-1].x,q.z-out[i-1].z)>.01)
  },close(){query.destroy();navMesh.destroy()}}
}
