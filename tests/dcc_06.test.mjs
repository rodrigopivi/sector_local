import test,{after} from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync,statSync} from 'node:fs'
import {createServer} from 'vite'
const vite=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
after(()=>vite.close())
const {names,parts,repeat,slots,partGeometry,triangles}=await vite.ssrLoadModule('/src/houseKit/index.ts')
const file=new URL('../src/houseKit/parts.json',import.meta.url),packed=JSON.parse(readFileSync(file))
const levels=['near','far']
// Most triangles for the full and the simple version. Some first targets were raised: see the evidence.
const budget={cage:[1200,90],cageLoops:[1200,90],grille:[2200,220],surroundPlain:[250,80],sill:[60,20],surroundCut:[150,50],sillBlocks:[80,20],surroundDoor:[220,50],
  shutter:[400,50],shutterBars:[200,30],surroundArch:[350,100],keystone:[80,10],doorArch:[500,70],fanlight:[300,30],doorPosada:[650,70],transomGrille:[250,20],shopArch:[250,80],
  pilasterShaft:[6,6],pilasterFoot:[60,16],pilasterCap:[90,30],string:[30,10],triglyph:[140,24],cornice:[60,12],corniceBreak:[80,30],corniceFlat:[40,10],stringSteps:[40,10],stringBreak:[50,16],
  balustrade:[460,120],pier:[60,20],cornerWall:[16,8],cornerFoot:[120,20],cornerString:[100,30],cornerCornice:[220,40],railWheel:[650,130],galleryEdge:[30,10],galleryPost:[180,30],galleryEaves:[40,12]}
const box=g=>{g.computeBoundingBox();const {min,max}=g.boundingBox;return {min,max,w:max.x-min.x,h:max.y-min.y,d:max.z-min.z}}
/** Seen from the street only, so a part may be open at the back. Nothing of it may face the wall. */
const flat=['surroundPlain','sill','surroundCut','sillBlocks','surroundDoor','shutter','shutterBars','surroundArch','keystone','doorArch','fanlight','doorPosada','transomGrille','shopArch',
  'pilasterShaft','pilasterFoot','pilasterCap','string','triglyph','cornice','corniceBreak','corniceFlat','stringSteps','stringBreak','galleryEdge']

test('the packed file holds a near and a far version of every part, and nothing else',()=>{
  assert.deepEqual(Object.keys(packed).sort(),names.flatMap(n=>[n,n+'/far']).sort())
  assert.deepEqual(Object.keys(budget).sort(),[...names].sort())
  for(const [name,p] of Object.entries(packed)){
    const size=k=>Buffer.from(p[k],'base64').length
    assert.deepEqual([size('position'),size('normal'),size('shade'),size('index')],[6*p.vertices,3*p.vertices,p.vertices,6*p.triangles],name)
  }
  assert.ok(statSync(file).size<400_000)
})
test('every part keeps to its triangle budget and the far version is simpler',()=>{
  for(const n of names){
    levels.forEach((l,i)=>assert.ok(triangles(n,l)<=budget[n][i],`${n} ${l} ${triangles(n,l)}`))
    if(n!=='pilasterShaft')assert.ok(triangles(n,'far')<=triangles(n)*.55,n)
  }
})
test('geometry is whole, finite and faces the way its normals say',()=>{
  for(const n of names)for(const l of levels){
    const g=partGeometry(n,l),p=g.attributes.position,q=g.attributes.normal,c=g.attributes.color,at=(a,i)=>[a.getX(i),a.getY(i),a.getZ(i)]
    assert.equal(g.index.count,3*triangles(n,l));assert.equal(g.attributes.uv.count,p.count);assert.equal(c.count,p.count)
    for(const a of Object.values(g.attributes))for(const v of a.array)assert.ok(Number.isFinite(v),n)
    for(let i=0;i<p.count;i++){
      assert.ok(Math.abs(Math.hypot(...at(q,i))-1)<1e-5)
      assert.ok(c.getX(i)>0&&c.getX(i)===c.getY(i)&&c.getY(i)===c.getZ(i),'the shade is grey, so a tint keeps its hue')
    }
    for(let t=0;t<g.index.count;t+=3){
      const ids=[0,1,2].map(k=>g.index.getX(t+k)),[a,b,d]=ids.map(i=>at(p,i)),e=b.map((v,i)=>v-a[i]),f=d.map((v,i)=>v-a[i])
      const cross=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]]
      assert.ok(Math.hypot(...cross)>0,n+' has an empty triangle')
      for(const i of ids)assert.ok(cross.reduce((s,v,k)=>s+v*at(q,i)[k],0)>0,`${n} ${l} is inside out`)
    }
  }
})
test('faces point outward',()=>{
  for(const n of flat)for(const l of levels){
    const q=partGeometry(n,l).attributes.normal
    for(let i=0;i<q.count;i++)assert.ok(q.getZ(i)>-.02,`${n} ${l} looks into the wall`)
  }
  // Look at each part from the street, from both sides and from below. The first surface met must face the eye.
  const free=['balustrade','pier','galleryPost']
  for(const n of names)for(const l of levels){
    const g=partGeometry(n,l),p=g.attributes.position,tri=[]
    for(let t=0;t<g.index.count;t+=3)tri.push([0,1,2].map(k=>{const i=g.index.getX(t+k);return [p.getX(i),p.getY(i),p.getZ(i)]}))
    const eyes=n.startsWith('corner')?[[1,0,1],[.3,0,1],[1,-.4,.3]]:[[0,0,1],[1,0,1],[-1,0,1],free.includes(n)?[.4,.7,1]:[.4,-.7,1],...(free.includes(n)?[[0,0,-1],[1,0,-1]]:[])]
    for(const e of eyes){
      // Two directions across the line of sight.
      const u=[e[2],0,-e[0]],v=[e[1]*u[2]-e[2]*u[1],e[2]*u[0]-e[0]*u[2],e[0]*u[1]-e[1]*u[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
      const flat=tri.map(q=>q.map(c=>[dot(c,u),dot(c,v),dot(c,e)])),range=k=>[Math.min(...flat.flat().map(c=>c[k])),Math.max(...flat.flat().map(c=>c[k]))]
      const [a0,a1]=range(0),[b0,b1]=range(1);let met=0,wrong=0
      for(let i=0;i<23;i++)for(let j=0;j<23;j++){
        const x=a0+(a1-a0)*(i+.37)/23,y=b0+(b1-b0)*(j+.41)/23;let best=-Infinity,front=true,deep=0
        for(const [k,[A,B,C]] of flat.entries()){
          const area=(B[0]-A[0])*(C[1]-A[1])-(C[0]-A[0])*(B[1]-A[1]);if(Math.abs(area)<1e-12)continue
          const s=((x-A[0])*(C[1]-A[1])-(C[0]-A[0])*(y-A[1]))/area,t=((B[0]-A[0])*(y-A[1])-(x-A[0])*(B[1]-A[1]))/area
          if(s<0||t<0||s+t>1)continue
          const z=A[2]+s*(B[2]-A[2])+t*(C[2]-A[2]);if(z>best+1e-6){best=z;front=area>0;const [P,Q,R]=tri[k];deep=P[2]+s*(Q[2]-P[2])+t*(R[2]-P[2])}
        }
        // What lies behind the face of the wall is seen only through the opening.
        if(best>-Infinity&&(deep>-.001||free.includes(n)||n.startsWith('corner')||e[0]===0)){met++;if(!front)wrong++}
      }
      // The ends of a run are open, where the next one or a pier stands.
      assert.ok(wrong<=met*(['run','rise'].includes(parts[n].fits)?.12:.03),`${n} ${l} from ${e}: ${wrong} of ${met} looks turned round`)
    }
  }
  for(const n of ['cornerWall','cornerFoot','cornerString','cornerCornice']){
    const q=partGeometry(n).attributes.normal
    for(let i=0;i<q.count;i++)assert.ok(q.getX(i)>-.02&&q.getZ(i)>-.02,n)
  }
})
test('near and far fill the same space, so a change of distance does not jump',()=>{
  for(const n of names){
    const [a,b]=levels.map(l=>box(partGeometry(n,l)))
    for(const k of ['x','y'])for(const e of ['min','max'])assert.ok(Math.abs(a[e][k]-b[e][k])<.09,`${n} ${e}.${k} ${a[e][k]} ${b[e][k]}`)
  }
})
test('sizes agree with the table, and runs join end to end',()=>{
  const size=n=>box(partGeometry(n))
  for(const n of ['string','cornice','corniceFlat','stringSteps','balustrade','galleryEdge','galleryEaves','railWheel']){
    const b=size(n),e=n==='railWheel'?.008:1e-4;assert.ok(Math.abs(b.min.x)<e&&Math.abs(b.max.x-parts[n].size[0])<e,n)
  }
  for(const n of ['shutter','shutterBars','doorArch','doorPosada']){
    const b=size(n);assert.ok(Math.abs(b.w-parts[n].size[0])<1e-3&&Math.abs(b.h-parts[n].size[1])<1e-3,n)
  }
  // The cage covers its opening, and stone keeps clear of it.
  for(const n of ['cage','cageLoops']){const b=size(n);assert.ok(b.w>parts[n].size[0]&&b.w<1.8&&b.max.y>parts[n].size[1]&&b.d<.35,n)}
  const g=size('grille');assert.ok(g.w<=1.2+.03&&g.h<=2.55+.01,`${g.w} ${g.h}`)
  for(const n of ['surroundPlain','surroundDoor']){
    const p=partGeometry(n).attributes.position,[w,h]=parts[n].size
    for(let i=0;i<p.count;i++)assert.ok(Math.abs(p.getX(i))>w/2-.11||p.getY(i)>h,`${n} covers its opening`)
  }
})
test('runs fill any length of wall within their stretch',()=>{
  for(const n of names){
    const p=parts[n];if(p.fits!=='run'&&p.fits!=='rise')continue
    const k=p.fits==='rise'?1:0,range=k?p.y:p.x,b=box(partGeometry(n))
    if(k)assert.ok(Math.abs(b.min.y)<1e-4&&Math.abs(b.max.y-p.size[1])<1e-4,n)
    for(let L=2;L<=30;L+=.1){
      const {count,stretch}=repeat(n,L)
      assert.ok(Math.abs(count*stretch*p.size[k]-L)<1e-9&&stretch>=range[0]-1e-9&&stretch<=range[1]+1e-9,`${n} ${L.toFixed(1)} m: ${stretch}`)
    }
  }
})
test('the stated stretch covers the openings of the seven house types',async()=>{
  const {rules,layoutOf}=await vite.ssrLoadModule('/src/northPilot/houses.ts')
  const fits=(n,w,h)=>{const p=parts[n],sx=w/p.size[0],sy=h/p.size[1];assert.ok(sx>=p.x[0]-.01&&sx<=p.x[1]+.01&&sy>=p.y[0]-.01&&sy<=p.y[1]+.01,`${n} ${w.toFixed(2)}x${h} ${sx.toFixed(2)} ${sy.toFixed(2)}`)}
  for(let L=6;L<=16;L+=.1){
    const wide=(s,want)=>Math.min(want,layoutOf(s,L).pitch-1.3)
    if(L<rules.stucco.least&&L<rules.weathered.least)continue
    for(const [s,want,h] of [['pilaster',1.45,2.35],['sillar',1.45,2.4],['iron',1.45,2.2],['hostel',1.4,2.3]])if(L>=rules[s].least)for(const n of ['cage','cageLoops'])fits(n,wide(s,want),h)
    fits('grille',wide('weathered',1.35),2.55);fits('surroundCut',wide('weathered',1.35),2.55);fits('surroundPlain',wide('weathered',1.35),2.55)
    fits('doorPosada',wide('hostel',1.95)/2,3.38);fits('surroundDoor',Math.max(1.56,wide('weathered',1.8)),3.18)
  }
})
test('every part names a photograph that is kept with its credit',()=>{
  const credit=readFileSync(new URL('../references/house-parts/README.md',import.meta.url),'utf8')
  for(const n of names){
    const {photo,slot,colors}=parts[n],own=!photo.includes('/')
    assert.ok(slots[slot]&&colors.length,n)
    assert.ok(existsSync(new URL('../references/'+(own?'house-parts/':'')+photo,import.meta.url)),photo)
    if(own)assert.ok(credit.includes(`(${photo})`),photo)
  }
})
