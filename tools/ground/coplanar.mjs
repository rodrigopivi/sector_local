// Finds faces that look the same way and lie in the same place, which flicker.
//   node tools/ground/coplanar.mjs DIST [box=x0,x1,z0,z1] [min=0.01] [near=0.0015] [top=60] [hidden: also what no eye can see]
//   node tools/ground/coplanar.mjs DIST at=x,y,z [at=...]   lists the faces that pass within 2 cm of a place
// DIST is a build with the test hook (tasks/evidence/CORE_25/phone.mjs build).
// Shared house parts are placed by the graphics card, so the game is asked to build every house in full.
// It reads the finished city, so it covers generated houses, Blender models and paving alike.
import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {writeFileSync} from 'node:fs'
const [dist,...flags]=process.argv.slice(2),flag=(n,d)=>flags.find(f=>f.startsWith(n+'='))?.slice(n.length+1)??d
const box=flag('box')?.split(',').map(Number),min=Number(flag('min',.01)),top=Number(flag('top',60)),out=flag('out'),near=Number(flag('near',.0015)),every=flags.includes('hidden'),spots=flags.filter(f=>f.startsWith('at=')).map(f=>f.slice(3).split(',').map(Number))
const port=9200+Math.floor(Math.random()*600),server=spawn('node',['tasks/evidence/CORE_25/phone.mjs','serve',dist,'qa-output/ground',String(port)])
await new Promise(r=>server.stdout.once('data',r))
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-unsafe-webgpu']})
try{
  const page=await browser.newPage({viewport:{width:320,height:200}})
  await page.goto(`http://127.0.0.1:${port}/?play&sectors=off&parts=baked${flag('query','')}`)
  await page.waitForFunction(()=>window.__game?.walk.feet,null,{timeout:90000})
  // Pieces out of sight from the ground are hidden (src/blocks.ts). From above the roofs all are drawn.
  await page.evaluate(()=>{window.__frame=c=>{c.position.set(0,90,.01);c.lookAt(0,0,0);c.updateMatrixWorld();return true}})
  await page.waitForTimeout(1500)
  const regions=[],side=60
  const [X0,X1,Z0,Z1]=box??[-620,260,-640,200]
  if(spots.length)regions.push(...spots.map(([x,,z])=>[x-1,x+1,z-1,z+1]))
  else for(let x=X0;x<X1;x+=side)for(let z=Z0;z<Z1;z+=side)regions.push([x,Math.min(X1,x+side),z,Math.min(Z1,z+side)])
  await page.evaluate(()=>{
    const scene=__game.scene;scene.updateMatrixWorld(true)
    const meshes=[],skipped={}
    const shown=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true}
    scene.traverse(o=>{
      if(!o.isMesh||o.isSkinnedMesh||/Residentes|Palomas|Cielo|Horizonte|Agua|lluvia/i.test(o.name))return
      const m=Array.isArray(o.material)?o.material[0]:o.material,p=o.geometry?.getAttribute('position')
      let label=o.name;for(let q=o.parent;q&&!label;q=q.parent)label=q.name
      const why=!p||!p.count||!p.array?.length?'freed':!shown(o)?'hidden':m.transparent||m.visible===false||m.depthWrite===false?'see-through':undefined
      if(why){(skipped[why]??=[]).push(label||'?');return}
      const at=[]
      if(o.isInstancedMesh)for(let i=0;i<o.count;i++){const k=o.matrix.clone();o.getMatrixAt(i,k);at.push(k.premultiply(o.matrixWorld).elements.slice())}
      else at.push(o.matrixWorld.elements.slice())
      o.geometry.computeBoundingSphere()
      meshes.push({o,label:label||'?',at,sphere:o.geometry.boundingSphere})
    })
    window.__meshes=meshes;window.__skipped=skipped
  })
  const found={triangles:0,spots:[]}
  for(const [i,region] of regions.entries()){
    const r=await page.evaluate(({region:[x0,x1,z0,z1],min,near,every,spot})=>{
      const NEAR=near,SIZE=3,cells=new Map();let triangles=0
      for(const {o,label,at,sphere} of __meshes)for(const e of at){
        const s=Math.max(Math.hypot(e[0],e[1],e[2]),Math.hypot(e[4],e[5],e[6]),Math.hypot(e[8],e[9],e[10]))*sphere.radius,{x,y,z}=sphere.center
        const cx=e[0]*x+e[4]*y+e[8]*z+e[12],cz=e[2]*x+e[6]*y+e[10]*z+e[14]
        if(cx+s<x0||cx-s>x1||cz+s<z0||cz-s>z1)continue
        const g=o.geometry,p=g.getAttribute('position'),ix=g.index,c=g.getAttribute('color'),f=g.getAttribute('stoneFinish'),w=o.material.map?g.getAttribute('uv'):undefined,r=g.drawRange,to=Math.min(ix?ix.count:p.count,r.start+r.count)
        const flip=e[0]*(e[5]*e[10]-e[6]*e[9])-e[4]*(e[1]*e[10]-e[2]*e[9])+e[8]*(e[1]*e[6]-e[2]*e[5])<0
        const point=i=>{const x=p.getX(i),y=p.getY(i),z=p.getZ(i);return [e[0]*x+e[4]*y+e[8]*z+e[12],e[1]*x+e[5]*y+e[9]*z+e[13],e[2]*x+e[6]*y+e[10]*z+e[14]]}
        for(let t=r.start;t+2<to;t+=3){
          // Raw numbers: an index marked as normalized reads as a fraction through getX.
          const ia=ix?ix.array[t]:t,A=point(ia)
          if(!A.every(Number.isFinite))throw Error(label+' has a corner nowhere')
          if(A[0]<x0-30||A[0]>x1+30||A[2]<z0-30||A[2]>z1+30)continue
          let B=point(ix?ix.array[t+1]:t+1),C=point(ix?ix.array[t+2]:t+2);if(flip)[B,C]=[C,B]
          const lo=[0,1,2].map(k=>Math.min(A[k],B[k],C[k])),hi=[0,1,2].map(k=>Math.max(A[k],B[k],C[k]))
          if(hi[0]<x0||lo[0]>x1||hi[2]<z0||lo[2]>z1)continue
          const u=B.map((v,k)=>v-A[k]),v=C.map((w,k)=>w-A[k]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)
          if(l<.002)continue
          for(let k=0;k<3;k++)n[k]/=l
          triangles++
          const tint=(c?[c.getX(ia),c.getY(ia),c.getZ(ia)]:[1,1,1]).map(v=>Math.round(v*99)).join('/')+(f?'~'+Math.round(f.getZ(ia)*255):'')
          const T={A,B,C,n,label,tint,lo,hi,uv:w?[ia,ix?ix.array[t+1]:t+1,ix?ix.array[t+2]:t+2].map(i=>[w.getX(i),w.getY(i)]):undefined}
          if(flip&&T.uv)T.uv=[T.uv[0],T.uv[2],T.uv[1]]
          const from=lo.map((v,k)=>Math.floor((k===0?Math.max(v,x0):k===2?Math.max(v,z0):v)/SIZE)),till=hi.map((v,k)=>Math.floor((k===0?Math.min(v,x1-.001):k===2?Math.min(v,z1-.001):v)/SIZE))
          for(let i=from[0];i<=till[0];i++)for(let j=from[1];j<=till[1];j++)for(let k=from[2];k<=till[2];k++){
            const m=[(i+.5)*SIZE,(j+.5)*SIZE,(k+.5)*SIZE],off=n[0]*(m[0]-A[0])+n[1]*(m[1]-A[1])+n[2]*(m[2]-A[2])
            if(Math.abs(off)>SIZE*.87)continue
            const key=i+','+j+','+k;let cell=cells.get(key);if(!cell)cells.set(key,cell=[]);cell.push([T,off])
          }
        }
      }
      if(spot){
        const here=new Set()
        for(const l of cells.values())for(const [T] of l){
          const off=T.n.reduce((a,v,k)=>a+v*(spot[k]-T.A[k]),0)
          if(Math.abs(off)>.02||T.lo.some((v,k)=>v>spot[k]+.02||T.hi[k]<spot[k]-.02))continue
          here.add(`${T.label} ${T.tint} facing ${T.n.map(v=>+v.toFixed(2))} ${(-off*1000).toFixed(1)} mm out, x ${T.lo[0].toFixed(3)} to ${T.hi[0].toFixed(3)}, y ${T.lo[1].toFixed(2)} to ${T.hi[1].toFixed(2)}, z ${T.lo[2].toFixed(3)} to ${T.hi[2].toFixed(3)}`)
        }
        return {here:[...here].sort()}
      }
      const clip=(poly,ax,ay,bx,by)=>{
        const out=[],side=([x,y])=>(bx-ax)*(y-ay)-(by-ay)*(x-ax)
        for(let i=0;i<poly.length;i++){const p=poly[i],q=poly[(i+1)%poly.length],u=side(p),v=side(q);if(u>=0)out.push(p);if(u>=0!==v>=0){const t=u/(u-v);out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}}
        return out
      }
      const area=p=>{let s=0;for(let i=1;i+1<p.length;i++)s+=(p[i][0]-p[0][0])*(p[i+1][1]-p[0][1])-(p[i][1]-p[0][1])*(p[i+1][0]-p[0][0]);return s/2}
      const texture=({A,B,C,uv},c)=>{
        const sub=(a,b)=>a.map((v,k)=>v-b[k]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
        const u=sub(B,A),v=sub(C,A),w=sub(c,A),uu=dot(u,u),vv=dot(v,v),q=dot(u,v),wu=dot(w,u),wv=dot(w,v),d=uu*vv-q*q
        if(!d)return
        const s=(vv*wu-q*wv)/d,t=(uu*wv-q*wu)/d
        return uv[0].map((o,k)=>o+s*(uv[1][k]-o)+t*(uv[2][k]-o))
      }
      const spots=new Map()
      for(const [key,list] of cells){
        if(list.length<2)continue
        const [ci,cj,ck]=key.split(',').map(Number),low=[ci*SIZE,cj*SIZE,ck*SIZE]
        list.sort((a,b)=>a[1]-b[1])
        for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length&&list[j][1]-list[i][1]<NEAR+.0105;j++){
          const S=list[i][0],T=list[j][0]
          const same=S.label===T.label&&S.tint===T.tint
          if(same&&!(S.uv&&T.uv))continue
          if(S.n[0]*T.n[0]+S.n[1]*T.n[1]+S.n[2]*T.n[2]<(NEAR>.002?.999:.99995))continue
          if([0,1,2].some(k=>S.lo[k]>T.hi[k]+NEAR||T.lo[k]>S.hi[k]+NEAR))continue
          const a=S.n.map(Math.abs),k=a[0]>=a[1]&&a[0]>=a[2]?0:a[1]>=a[2]?1:2,p=(k+1)%3,q=(k+2)%3,turn=S.n[k]<0
          const flat=t=>{const o=[t.A,t.B,t.C].map(v=>[v[p],v[q]]);return turn?o.reverse():o}
          let poly=flat(S);const other=flat(T)
          for(let e=0;e<3&&poly.length>2;e++)poly=clip(poly,...other[e],...other[(e+1)%3])
          // Only the part inside this cell, so that no place counts twice.
          for(const [x,m] of [[0,p],[1,q]]){const box=[[low[m],1],[low[m]+SIZE,-1]];for(const [at,s] of box)if(poly.length>2)poly=x===0?(s>0?clip(poly,at,1e4,at,-1e4):clip(poly,at,-1e4,at,1e4)):(s>0?clip(poly,-1e4,at,1e4,at):clip(poly,1e4,at,-1e4,at))}
          if(poly.length<3)continue
          const size=area(poly)/a[k];if(size<.0005)continue
          const c=[0,0,0];c[p]=poly.reduce((v,w)=>v+w[0],0)/poly.length;c[q]=poly.reduce((v,w)=>v+w[1],0)/poly.length
          const depth=t=>t.A[k]-(t.n[p]*(c[p]-t.A[p])+t.n[q]*(c[q]-t.A[q]))/t.n[k]
          c[k]=depth(S)
          if(c[k]<low[k]||c[k]>=low[k]+SIZE||Math.abs(depth(T)-c[k])*a[k]>NEAR)continue
          // Two layers of one stone show only where their courses do not match.
          if(same){const a=texture(S,c),b=texture(T,c);if(!a||!b||a.every((v,i)=>{const d=Math.abs(v-b[i])%1;return Math.min(d,1-d)<.01}))continue}
          const name=[S.label,T.label].sort().join(' | '),id=name+[S.tint,T.tint].sort()+key+S.n.map(v=>v.toFixed(1)),old=spots.get(id)
          if(old)old.size+=size;else spots.set(id,{who:name,tints:[S.tint,T.tint].sort().join(' '),exact:c,at:c.map(v=>+v.toFixed(2)),n:S.n.map(v=>+v.toFixed(2)),size})
        }
      }
      // A place shows when a line leaves it, straight or aslant, with 1.2 m of free air before it.
      // If the first face it meets within 20 m is seen from behind, the place lies inside something solid.
      const cell=p=>cells.get(p.map(v=>Math.floor(v/SIZE)).join())??[]
      const meets=(o,d,{A,B,C})=>{
        const e=B.map((v,k)=>v-A[k]),f=C.map((v,k)=>v-A[k]),x=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
        const p=x(d,f),det=dot(e,p);if(Math.abs(det)<1e-9)return
        const t=o.map((v,k)=>v-A[k]),u=dot(t,p)/det;if(u<0||u>1)return
        const q=x(t,e),v=dot(d,q)/det;if(v<0||u+v>1)return
        // A wall that touches this one from the other side covers it, so it counts from the place itself.
        const s=dot(f,q)/det,front=dot(d,x(e,f))<0;if(s>(front?-.002:.004)&&s<20)return {s,front}
      }
      const shows=({exact:at,n})=>{
        const from=at
        const a=Math.abs(n[1])>.7?[1,0,0]:[0,1,0],t=[n[1]*a[2]-n[2]*a[1],n[2]*a[0]-n[0]*a[2],n[0]*a[1]-n[1]*a[0]],w=[n[1]*t[2]-n[2]*t[1],n[2]*t[0]-n[0]*t[2],n[0]*t[1]-n[1]*t[0]]
        return [[0,0],[1,0],[-1,0],[0,1],[0,-1]].some(([i,j])=>{
          const d=n.map((v,k)=>v+i*t[k]+j*w[k]),l=Math.hypot(...d),e=d.map(v=>v/l)
          // Undersides are often left out, so a line that goes down from a wall says nothing.
          if(Math.abs(n[1])<.7&&e[1]<-.5)return false
          const near=new Set();let first
          for(let s=0;s<=20;s+=.6)for(const [T] of cell(at.map((v,k)=>v+e[k]*s)))near.add(T)
          for(const T of near){const hit=meets(from,e,T);if(hit&&(!first||hit.s<first.s))first=hit}
          return !first||first.front&&first.s>1.2
        })
      }
      return {triangles,spots:[...spots.values()].filter(s=>s.size>=min&&(every||s.n[1]>-.5&&shows(s))).map(({exact,...s})=>s)}
    },{region,min,near,every,spot:spots[i]})
    if(r.here){console.log(`at ${spots[i]}`);for(const l of r.here)console.log('  '+l);continue}
    found.triangles+=r.triangles;found.spots.push(...r.spots)
  }
  found.spots.sort((a,b)=>b.size-a.size)
  const skipped=await page.evaluate(()=>Object.entries(__skipped).map(([k,v])=>`${k}: ${v.length} (${[...new Set(v)].join(', ')})`))
  console.log('Left out: '+skipped.join('; '))
  const kinds=new Map()
  for(const s of found.spots){const k=s.who;const o=kinds.get(k)??{count:0,size:0,first:s};o.count++;o.size+=s.size;kinds.set(k,o)}
  console.log(`${found.triangles} faces, ${found.spots.length} places, ${found.spots.reduce((a,s)=>a+s.size,0).toFixed(1)} m²`)
  for(const [k,o] of [...kinds].sort((a,b)=>b[1].size-a[1].size).slice(0,top))console.log(`${String(o.count).padStart(5)} ${o.size.toFixed(2).padStart(8)} m²  ${k}  e.g. ${o.first.at} facing ${o.first.n}`)
  if(out)writeFileSync(out,JSON.stringify(found.spots,null,1))
}finally{await browser.close();server.kill()}
