import test,{after} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {MeshStandardMaterial,Texture} from 'three/webgpu'
import {baked,lookout,overlaps,placed} from '../tasks/evidence/DCC_26/overlap.mjs'
const vite=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
after(()=>vite.close())
const load=p=>vite.ssrLoadModule('/src/'+p)
const shared=await load('houseParts.ts'),{far,houseParts}=shared,{streetBatch}=await load('streetFacade.ts'),{shopSigns}=await load('santaCatalina/shops.ts')
const {drawDesign}=await load('northPilot/build.ts'),{styles}=await load('northPilot/houses.ts'),{endCaps,partForm}=await load('houseKit/fronts.ts')
const streets=Object.fromEntries(await Promise.all(['jerusalen','moran','grau','chili','bolivar'].map(async s=>[s,await load(`${s}/build.ts`)])))
const {walls:enclosures}=await load('bolivar/layout.ts')
const houses=Object.values(streets).flatMap(s=>s.houses),material=()=>{const t=new Texture();return new MeshStandardMaterial({map:t,normalMap:t,roughnessMap:t})}
const eye=z=>({isPerspectiveCamera:true,matrixWorld:{elements:[1,0,0,0,0,1,0,0,0,0,1,0,0,2,z,1]}})
/** A house on a wall along x, with full parts or simple ones. */
function drawn(h,near=true){
  const kit=houseParts(),m=streetBatch(true,false,kit),g=streetBatch(false,true),s=shopSigns(),wall={x:0,z:0,nx:0,nz:1,width:h.wall.width}
  drawDesign(m,g,s,wall,h);kit.lift(0)
  const parts=kit.mesh(),sign=s.build(()=>0);parts.onBeforeRender(null,null,eye(near?4:45))
  return {parts,glass:g.mesh().geometry,stone:m.mesh().geometry,signs:s,
    triangles:[...baked(m.mesh().geometry,'stone'),...baked(g.mesh().geometry,'glass'),...(sign?baked(sign.geometry,'signs'):[]),...placed(parts,shared)],eyes:lookout([{...wall,y:0}])}
}

test('the check finds two faces in one place, and only where the street sees them',()=>{
  const face=(z,colour,flip)=>[[[0,1,z],[1,1,z],[1,2,z]],[[0,1,z],[1,2,z],[0,2,z]]].map(p=>({p:flip?[p[0],p[2],p[1]]:p,colour,finish:255,from:'t'})),red=[200,40,40],blue=[40,40,200],eyes=[[.5,1.7,4]]
  const count=(...f)=>overlaps(f.flat(),eyes).length
  assert.ok(count(face(0,red),face(.004,blue)));assert.equal(count(face(0,red),face(.004,red)),0)
  assert.equal(count(face(0,red),face(.02,blue)),0,'far enough apart');assert.equal(count(face(0,red),face(.004,blue,true)),0,'back to back')
  assert.equal(count(face(0,red),face(.004,blue),face(.1,red)),0,'behind another')
})
test('no two faces of any generated house lie in the same place, with full parts or simple ones',()=>{
  // One house of every width, type and set of windows is drawn: they repeat no plan.
  for(const near of [true,false])for(const h of houses){
    const {triangles,eyes}=drawn(h,near),found=overlaps(triangles,eyes)
    assert.equal(found.length,0,`${h.id} ${h.style} ${near?'near':'far'} ${JSON.stringify(found[0]&&{at:found[0].at,gap:found[0].gap,a:found[0].a,b:found[0].b})}`)
  }
})
test('neighbours, lamps and corners share almost no face either, on every street',()=>{
  const {near,from}=far;Object.assign(far,{near:1e6,from:2e6})
  try{for(const [name,s] of Object.entries(streets)){
    const {group}=s[name+'Buildings'](material()),{feet}=group.userData,eyes=lookout(feet);let area=0,most=0
    // The enclosures and climbs that Simón Bolívar draws besides its houses are not counted here.
    const enclosed=([x,,z])=>name==='bolivar'&&enclosures.some(w=>{const dx=x-(w.a.x+w.b.x)/2,dz=z-(w.a.z+w.b.z)/2;return Math.abs(dx*w.nz-dz*w.nx)<w.length/2+.5&&Math.abs(dx*w.nx+dz*w.nz)<1})
    const inHouse=([x,y,z])=>feet.some(f=>{const dx=x-f.x,dz=z-f.z,v=dx*f.nx+dz*f.nz;return Math.abs(dx*f.nz-dz*f.nx)<f.width/2-.05&&v>-1.5&&v<1.6&&y>f.y})
    for(const o of group.children)if(/ stone$/.test(o.name)){
      const title=o.name.slice(0,-6),triangles=group.children.filter(q=>q.name.replace(/ \w+$/,'')===title).flatMap(q=>baked(q.geometry,'stone'))
      for(const kit of o.children){kit.onBeforeRender(null,null,eye(0));for(const t of placed(kit,shared))triangles.push(t)}
      for(const f of overlaps(triangles,eyes))if(inHouse(f.at)&&!enclosed(f.at)){area+=f.area;most=Math.max(most,f.area)}
    }
    assert.ok(area<.2&&most<.04,`${name}: ${area.toFixed(3)} m2, largest ${most.toFixed(3)}`)
  }}finally{Object.assign(far,{near,from})}
})
test('a course above an opening never counts as lamp, wood or iron, which drew a white line at night',()=>{
  const m=streetBatch(true);m.box(0,4,0,0,1,1.4,2.3,.4,0xcdb89c,'head');const f=m.mesh().geometry.getAttribute('stoneFinish').array
  for(let i=3;i<f.length;i+=4)assert.ok(f[i]<=39||f[i]===255,String(f[i]))
})
// Measured on the houses before the kit, which MOD_20 removed: the height above the wall, whether a window is lit
// and the triangles of the goods, for the first twelve houses of each type in the order of `houses`.
const before={
  pilaster:{top:()=>.24,lit:'010001000000'},sillar:{top:()=>1.015,lit:'110001000001'},hostel:{top:()=>1.015,lit:'111111111111'},
  weathered:{top:seed=>seed%2?1.025:.18,lit:'011111111011'},
  iron:{top:()=>.26,lit:'111111111111',goods:[802,732,444,912,910,64,62,912,514,910,64,802]},
  stucco:{top:()=>1.451,lit:'111111111111',goods:[1480,1262,1384,1480,1886,664,1240,712,1838,2654,1934,1384]},
  timber:{top:()=>.25,lit:'111111101111',goods:[752,1112,1016,654,560,840,256,304,752,304,304,1064]},
}
test('kit houses keep the plot, height, lit windows and goods of the houses before them',()=>{
  const lamps=g=>{const c=g.getAttribute('paneInfo').array;let n=0;for(let i=3;i<c.length;i+=16)n+=c[i]?1:0;return n}
  const goods=t=>t.filter(q=>q.from==='parts'&&q.p.every(p=>p[2]<-.1&&p[2]>-.4&&p[1]<3.4)).length
  const tried={}
  for(const h of houses)if(h.style&&(tried[h.style]=(tried[h.style]??0)+1)<=12){
    const now=drawn(h),old=before[h.style],nth=tried[h.style]-1,box=d=>{const all=[0,1].map(k=>d.triangles.flatMap(t=>t.p.map(p=>p[k])));return all.map(v=>[v.reduce((a,b)=>Math.min(a,b)),v.reduce((a,b)=>Math.max(a,b))])}
    const [[x0,x1],[,top]]=box(now),was=h.height+old.top(h.seed),half=h.wall.width/2
    assert.ok(x0>-half-.021&&x1<half+.021,`${h.id} ${x0} ${x1} of ${half}`)
    assert.ok(Math.abs(top-was)<.6,`${h.id} ${h.style} height ${top} ${was}`)
    if(old.goods)assert.ok(goods(now.triangles)>=old.goods[nth]*.45,h.id+' lost its goods')
    // A door with two leaves shows its light twice, and an arch hides none.
    assert.equal(Math.sign(lamps(now.glass)),+old.lit[nth],`${h.id} ${h.style} ${lamps(now.glass)}`)
  }
  assert.deepEqual(Object.keys(tried).sort(),[...styles].sort())
})
test('nothing stands in the way below 2.5 m, and doors stay open to the sidewalk',()=>{
  for(const h of houses)if(h.style){
    const {triangles}=drawn(h,false)
    for(const {p} of triangles)for(const [,y,z] of p)if(y<2.5)assert.ok(z<.45,`${h.id} ${h.style} ${z}`)
    // Nothing covers the doorway: what stands before the wall there would be a dark foot or a post.
    for(const {p} of triangles)if(p.every(([x,y,z])=>Math.abs(x-h.door)<.5&&y>.2&&y<2.2&&z>.03))assert.fail(h.id+' has something before its door')
  }
})
test('a run is closed at both ends by its own outline, facing out',()=>{
  for(const name of ['cornice','string','corniceFlat','stringSteps','galleryEdge'])for(const [i,cap] of endCaps(name).entries()){
    const {position:p,index}=cap,side=i?1:-1;let area=0
    for(let t=0;t<index.length;t+=3){
      const [a,b,c]=[0,1,2].map(k=>[p[3*index[t+k]+1],p[3*index[t+k]+2]]),turn=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])
      assert.ok(turn*side>=-1e-9,name+' looks inward');area+=Math.abs(turn)/2
    }
    assert.ok(area>.004,name+' '+area);assert.equal(cap.normal[0],side)
  }
})
test('a clean arch reaches both jambs and the crown',()=>{
  for(const [w,rise] of [[2,1],[1.4,.7],[2.1,.42]]){
    const m=streetBatch(true);m.arch(0,2,.02,0,1,w,rise,.4,0xffffff,true);const g=m.mesh().geometry;g.computeBoundingBox()
    const {min,max}=g.boundingBox;assert.ok(Math.abs(max.x-w/2)<1e-3&&Math.abs(min.x+w/2)<1e-3&&Math.abs(max.y-2-rise)<1e-3&&Math.abs(min.y-2)<1e-3)
    const p=g.getAttribute('position'),n=g.getAttribute('normal');for(let i=0;i<p.count;i++)assert.ok(n.getY(i)<=0)
  }
})
test('parts are read once and have a simple version',()=>{
  const a=partForm('cage');assert.equal(a,partForm('cage'));assert.ok(a.simple.index.length<a.index.length/8);assert.equal(a.shade.length*3,a.position.length)
})
