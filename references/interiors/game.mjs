// What stands at and behind each candidate door in today's game.
// Reads the game's own collision, floor and street geometry. No browser, no graphics card.
// node references/interiors/game.mjs [OUT.json]
import {writeFileSync} from 'node:fs'
import {createServer} from 'vite'
import {Box3,BufferGeometry,DoubleSide,Float32BufferAttribute,Mesh,MeshBasicMaterial,MeshStandardMaterial,Raycaster,Texture,Vector3} from 'three/webgpu'
import {sites} from './sites.mjs'

const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},
  appType:'custom',logLevel:'error',optimizeDeps:{noDiscovery:true}})
const get=f=>server.ssrLoadModule('/src/'+f)
const r=v=>Math.round(v*1000)/1000+0
try{
  const {createTraversal,groundSampler,collisionLayout,radius}=await get('traversal.ts')
  const {portalDimensions:{bays,floor}}=await get('portalStairs.ts')
  const {market}=await get('mercaderes/route.ts')
  const {parcels}=await get('mercaderes/frontages.ts')
  const {tradeOf}=await get('mercaderes/displays.ts')
  const {clearance:rainClearance}=await get('rain.ts')
  const {RIDE}=await get('follow.ts')
  const {streets}=await get('streets.ts')
  const {marketBuildings}=await get('mercaderes/build.ts')
  const {buildCatalina}=await get('santaCatalina/build.ts')
  const {crossBuildings}=await get('crossStreets/build.ts')
  const {frontages}=await get('sanFrancisco/frontages.ts')
  const {district}=await get('sanFrancisco/contracts.ts')
  const {court,portal,sides}=await get('santaCatalina/layout.ts')
  const {passageDining}=await get('passageDining.ts')
  const {tables,posts,plantBeds,lane}=await get('passageLayout.ts')
  const stone=()=>new MeshStandardMaterial({map:new Texture(),normalMap:new Texture(),roughnessMap:new Texture()})
  const cross=crossBuildings(stone())
  // Each entry names the source file that owns the pieces.
  const scenery=[['src/streets.ts',streets(stone())],['src/mercaderes/build.ts',marketBuildings(stone()).group],
    ['src/santaCatalina/build.ts',buildCatalina(stone(),()=>{}).group],['src/crossStreets/build.ts',cross.group],
    ['src/sanFrancisco/frontages.ts',frontages({layout:district,stone:stone()}).group]]
  for(const [,g] of scenery)g.updateMatrixWorld(true)
  const blocks=collisionLayout(bays,floor).blocks,ground=groundSampler()
  // Copy only the triangles near one site, so that the ray tests stay quick.
  let near
  function gather(line){
    const box=new Box3(new Vector3(line[0]-20,-2,line[1]-20),new Vector3(line[0]+20,8,line[1]+20)),t=new Box3(),v=new Vector3(),xyz=[]
    for(const [,g] of scenery)g.traverse(m=>{
      if(!m.isMesh)return
      const p=m.geometry.getAttribute('position'),index=m.geometry.index,n=index?index.count:p.count
      for(let i=0;i<n;i+=3){
        const k=[0,1,2].map(j=>index?index.getX(i+j):i+j)
        t.makeEmpty()
        for(const j of k)t.expandByPoint(v.fromBufferAttribute(p,j))
        if(t.intersectsBox(box))for(const j of k)xyz.push(p.getX(j),p.getY(j),p.getZ(j))
      }
    })
    const g=new BufferGeometry()
    g.setAttribute('position',new Float32BufferAttribute(xyz,3))
    near=new Mesh(g,new MeshBasicMaterial({side:DoubleSide}))
  }
  // First surface met by a horizontal ray, metres behind (−) or in front (+) of the wall line.
  const ray=new Raycaster()
  function surface(s,line,u,y){
    const [ox,oz]=s.out,from=new Vector3(line[0]+oz*u+ox*.9,y,line[1]-ox*u+oz*.9)
    ray.set(from,new Vector3(-ox,0,-oz));ray.far=6
    const hit=ray.intersectObject(near)[0]
    return hit?.9-hit.distance:-Infinity
  }
  // Openings that reach the ground: runs where the first surface sits well behind the wall.
  function openings(s,line,base){
    const out=[]
    let start,deep=0
    for(let u=s.span[0];u<=s.span[1]+.0001;u+=.02){
      const d=Math.min(surface(s,line,u,base+.32),surface(s,line,u,base+1.35)),open=surface(s,line,u,base+.32)<-.15
      if(open){start??=u;deep=Math.min(deep,d)}
      if((!open||u+.02>s.span[1])&&start!==undefined){
        if(u-start>.6)out.push({centre:r((start+u-.02)/2),width:r(u-start),deep:Number.isFinite(deep)?r(deep):'open'})
        start=undefined;deep=0
      }
    }
    return out.map(o=>{
      let y=base+.4
      while(y<base+6&&surface(s,line,o.centre,y)<-.15)y+=.02
      return {...o,x:r(line[0]+s.out[1]*o.centre),z:r(line[1]-s.out[0]*o.centre),height:r(y-base)}
    })
  }
  // Triangles whose box meets a volume, by owning file.
  function pieces([x0,x1,z0,z1],y0,y1){
    const volume=new Box3(new Vector3(x0,y0,z0),new Vector3(x1,y1,z1)),t=new Box3(),v=new Vector3(),found={}
    for(const [file,g] of scenery)g.traverse(m=>{
      if(!m.isMesh)return
      const p=m.geometry.getAttribute('position'),index=m.geometry.index
      const n=index?index.count:p.count
      for(let i=0;i<n;i+=3){
        t.makeEmpty()
        for(let k=0;k<3;k++)t.expandByPoint(v.fromBufferAttribute(p,index?index.getX(i+k):i+k))
        if(!t.intersectsBox(volume))continue
        const f=found[file]??={triangles:0,box:new Box3()}
        f.triangles++;f.box.union(t)
      }
    })
    return Object.fromEntries(Object.entries(found).map(([k,f])=>[k,{triangles:f.triangles,
      x:[r(f.box.min.x),r(f.box.max.x)],z:[r(f.box.min.z),r(f.box.max.z)],top:r(f.box.max.y)}]))
  }
  function solids([x0,x1,z0,z1]){
    return blocks.filter(b=>{
      const ex=Math.abs(b.c)*b.w+Math.abs(b.s)*b.d,ez=Math.abs(b.s)*b.w+Math.abs(b.c)*b.d
      return b.x+ex>x0&&b.x-ex<x1&&b.z+ez>z0&&b.z-ez<z1
    }).map(b=>({x:[r(b.x-Math.abs(b.c)*b.w-Math.abs(b.s)*b.d),r(b.x+Math.abs(b.c)*b.w+Math.abs(b.s)*b.d)],
      z:[r(b.z-Math.abs(b.s)*b.w-Math.abs(b.c)*b.d),r(b.z+Math.abs(b.s)*b.w+Math.abs(b.c)*b.d)],
      top:Number.isFinite(b.top)?r(b.top):'any height'}))
  }
  const out={note:'Read from the game code. Plaza metres. Heights are the game’s own estimates, not measurements.',
    player:{radius,cameraBehind:3.5,cameraRiding:RIDE.boom},sites:{}}
  for(const s of sites){
    const lot=s.market&&parcels.find(p=>p.side==='north'&&p.start<s.line[0]&&p.end>s.line[0])
    const line=s.market?[s.line[0],market.section(s.line[0]).north]:s.line
    const [ox,oz]=s.out,at=d=>({x:line[0]+ox*d,z:line[1]+oz*d})
    gather(line)
    const base=ground(at(.6)),doors=openings(s,line,base)
    const main=doors.reduce((a,b)=>!a||Math.abs(b.centre)<Math.abs(a.centre)?b:a,undefined)
    // Walk straight at the door for eight seconds.
    const p=createTraversal(bays,floor,{x:s.street[0],z:s.street[1]})
    for(let i=0;i<480;i++)p.step(1/60,-ox,-oz)
    const passed=(line[0]-p.feet.x)*ox+(line[1]-p.feet.z)*oz
    const zone=[Math.min(line[0],s.room[0]),Math.max(line[0],s.room[1]),Math.min(line[1],s.room[2]),Math.max(line[1],s.room[3])]
    const mid={x:(s.room[0]+s.room[1])/2,z:(s.room[2]+s.room[3])/2}
    out.sites[s.id]={line:line.map(r),facing:s.out,openings:doors,nearest:main,
      ...(lot?{lot:{side:lot.side,from:r(lot.start),to:r(lot.end),height:lot.h,seed:lot.seed,style:lot.style,
        trades:[tradeOf(lot.seed,0,3,1),tradeOf(lot.seed,2,3,1)]}}:{}),
      floor:{street:r(ground({x:s.street[0],z:s.street[1]})),landing:r(base),atWall:r(ground(at(.02))),
        behindWall:r(ground(at(-.6))),room:r(ground(mid))},
      walk:{stopsAt:[r(p.feet.x),r(p.feet.z)],pastWall:r(passed)},
      rain:{landing:r(rainClearance(at(.6).x,at(.6).z)),room:r(rainClearance(mid.x,mid.z))},
      room:s.room,solids:solids(s.room),solidsAtDoor:solids([line[0]-ox*.8-.5*Math.abs(oz),line[0]-ox*.8+.5*Math.abs(oz),
        line[1]-oz*.8-.5*Math.abs(ox),line[1]-oz*.8+.5*Math.abs(ox)]),
      visible:pieces(s.room,base+.15,base+3.2)}
  }
  out.passage={floor:lane.level,front:lane.shops,
    nearDoor:[...tables.map(t=>({kind:t.shade?'table with umbrella':'table',x:t.x,z:t.z,w:2.08,d:1.16})),
      ...posts.map(t=>({kind:'lamp',x:t.x,z:t.z,w:.44,d:.44})),...plantBeds.map(t=>({kind:'plants',x:t.x,z:t.z,w:1.18,d:1.18}))]
      .filter(t=>t.z<-120&&t.x>0&&t.x<21).sort((a,b)=>a.x-b.x)}
  out.convent={portal:[r(sides[0].x),portal],court:{x:[r(court.far),r(court.near)],z:[r(portal-court.half),r(portal+court.half)]},
    passageWidth:r(2*court.throat),
    built:pieces([court.far-1.2,court.mouth-.2,portal-court.half-1,portal+court.half+1],-1,12)}
  // Sizes of comparable things already in the game, for the cost estimate.
  const triangles=g=>(g.index?.count??g.getAttribute('position').count)/3
  const dining={}
  passageDining().traverse(m=>{if(m.isMesh)dining[m.name]=triangles(m.geometry)})
  const n03=out.sites.shop.lot,front=out.sites.shop.line[1]
  out.yardsticks={
    tableAndTwoChairs:dining['Terrazas'],placeSetting:dining['Café y desayuno'],
    conventPortalPassageAndCourt:out.convent.built['src/santaCatalina/build.ts'].triangles,
    oneShopWindow:pieces([n03.from+.4,n03.from+3.7,front-.6,front+.1],0,2.7)['src/mercaderes/build.ts'].triangles}
  writeFileSync(process.argv[2]??new URL('game.json',import.meta.url),JSON.stringify(out,null,1)+'\n')
}finally{await server.close()}
