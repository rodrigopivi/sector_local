import test,{after} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {MeshStandardMaterial,Texture} from 'three/webgpu'
const vite=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
after(()=>vite.close())
const load=p=>vite.ssrLoadModule('/src/'+p)
const {cube,far,houseParts,library,paired,sharedParts,ways}=await load('houseParts.ts'),{streetBatch}=await load('streetFacade.ts')
const {drawDesign}=await load('northPilot/build.ts'),{houses,jerusalenBuildings}=await load('jerusalen/build.ts'),{shopSigns}=await load('santaCatalina/shops.ts')
const kits=Object.assign({},...(await Promise.all(['balcony','doorway'].map(f=>load(`northPilot/${f}.json`)))).map(m=>m.default))
/** What the vertex shader of partNodes() does, corner by corner. Triangles as rows of numbers. */
function shown(geometry){
  const a=geometry.attributes,W=library.image.width,shelf=library.image.data,out=[]
  for(let i=0;i<geometry.instanceCount;i++){
    const at=[0,1,2,3].map(k=>a.partAt.array[4*i+k]),size=[0,1,2].map(k=>a.partSize.array[3*i+k])
    const [nx,nz]=[0,1].map(k=>a.partTurn.array[4*i+k]/32767),cut=a.partTurn.array[4*i+2],way=a.partTurn.array[4*i+3]
    const tint=[0,1,2].map(k=>a.partLook.array[4*i+k]/65535),piece=a.partLook.array[4*i+3],perRow=Math.floor(W/48)
    const corner=c=>{
      const from=4*(Math.floor(piece/perRow)*W+piece%perRow*48+2*a.position.array[3*c])
      const p=[0,1,2].map(k=>shelf[from+k]*size[k]),q=[0,1,2].map(k=>shelf[from+4+k]/size[k]),l=Math.hypot(...q),n=q.map(v=>v/l)
      const x=at[0]+p[0]*nz+p[2]*nx,y=at[1]+p[1],z=at[2]-p[0]*nx+p[2]*nz,box=way===ways.box,level=Math.abs(n[1])>.8
      const shade=way!==ways.relief?1:n[2]<.9?.72+.5*n[1]:p[2]<.004?.8:1.1
      const across=box&&level?x:Math.abs(n[0])>Math.abs(n[2])?p[2]:p[0],along=level?box?z:p[2]:y
      return [x,y+at[3],z,n[0]*nz+n[2]*nx,n[1],n[2]*nz-n[0]*nx,across/3+at[0]*.23,along/3+at[2]*.13,
        ...tint.map(v=>Math.min(1,Math.floor(v*shade*255+.5)/255)),cut/255]
    }
    const index=geometry.index.array
    for(let t=0;t<index.length;t+=3){const f=[0,1,2].map(k=>corner(index[t+k]));if(new Set(f.map(v=>v.slice(0,3).join())).size===3)out.push(f)}
  }
  return out
}
function baked(g,level){
  const get=(n,i)=>{const a=g.getAttribute(n),k=a.normalized?a.array.constructor===Uint8Array?255:65535:1;return Array.from(a.array.slice(i*a.itemSize,(i+1)*a.itemSize),v=>v/k)}
  const out=[]
  for(let t=0;t<g.index.count;t+=3){
    const f=[0,1,2].map(k=>{const i=g.index.getX(t+k),p=get('position',i);return [p[0],p[1]+level,p[2],...get('normal',i),...get('uv',i),...get('color',i).slice(0,3),get('stoneFinish',i)[3]]})
    if(new Set(f.map(v=>v.slice(0,3).join())).size===3)out.push(f)
  }
  return out
}
/** Every triangle of a has a partner in b that differs by less than a rounding step. */
function alike(a,b,label){
  assert.equal(a.length,b.length,label+' triangles')
  const step=[.0012,.0012,.0012,.002,.002,.002,.001,.001,.0041,.0041,.0041,.001],cells=new Map(),cell=f=>[0,1,2].map(k=>Math.round(f.reduce((s,v)=>s+v[k],0)/3/.05))
  for(const f of b){const k=cell(f).join();if(!cells.has(k))cells.set(k,[]);cells.get(k).push(f)}
  for(const f of a){
    const [x,y,z]=cell(f);let found
    search:for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(let k=-1;k<2;k++){
      const list=cells.get([x+i,y+j,z+k].join())??[]
      for(const [n,o] of list.entries())for(let s=0;s<3;s++)if(f.every((v,c)=>v.every((q,m)=>Math.abs(q-o[(c+s)%3][m])<=step[m]))){list.splice(n,1);found=true;break search}
    }
    assert.ok(found,label+' '+JSON.stringify(f.map(v=>v.map(n=>+n.toFixed(4)))))
  }
}

test('cutting a part into pieces keeps every triangle and its diagonal',()=>{
  for(const [name,p] of Object.entries({...kits,cube})){
    const turn=t=>{const i=t.indexOf(Math.min(...t));return [t[i],t[(i+1)%3],t[(i+2)%3]].join()}
    const before=Array.from({length:p.index.length/3},(_,i)=>turn(p.index.slice(3*i,3*i+3))).sort()
    const after=paired(p.index).flatMap(([a,b,c,d])=>c===d?[turn([a,b,c])]:[turn([a,b,c]),turn([a,c,d])]).sort()
    assert.deepEqual(after,before,name)
  }
})
test('a house with shared parts shows the triangles, normals, colours and picture coordinates of the baked one',()=>{
  const one=new Map(houses.map(h=>[h.style??'first',h]))
  for(const [style,h] of one){
    const all=streetBatch(true),kit=houseParts(),m=streetBatch(true,false,kit),glass=()=>streetBatch(false,true)
    drawDesign(all,glass(),shopSigns(),h.wall,h);drawDesign(m,glass(),shopSigns(),h.wall,h)
    kit.lift(.37)
    const own=m.mesh(undefined).geometry
    alike([...baked(own,.37),...(kit.count?shown(kit.mesh(undefined).geometry):[])],baked(all.mesh(undefined).geometry,.37),style)
  }
})
test('the sphere holds everything, and one set of corners serves every street',()=>{
  const a=houseParts(),b=houseParts()
  for(const [i,p] of Object.values(kits).entries())a.place(p,i*3,2,-i,Math.sin(i),Math.cos(i),1+i%3,1+i%2,1,1,1,1,255,ways.form)
  a.lift(-4);b.place(cube,0,0,0,0,1,2,2,2,1,1,1,255,ways.box)
  const m=a.mesh(undefined).geometry,{center:c,radius}=m.boundingSphere
  for(const f of shown(m))for(const [x,y,z] of f)assert.ok(Math.hypot(x-c.x,y-c.y,z-c.z)<=radius+1e-6)
  const n=b.mesh(undefined).geometry
  assert.equal(m.index,n.index);assert.equal(m.attributes.position,n.attributes.position)
})
test('from afar a street leaves out small parts only, and the sun keeps the choice of the player',()=>{
  const k=houseParts();for(let i=0;i<6;i++)k.place(cube,i,1,0,0,1,...(i%2?[.1,.2,.1]:[.02,.9,.02]),1,1,1,255,ways.box)
  k.lift(0);const m=k.mesh(undefined),look=(x,kind)=>m.onBeforeRender(null,null,{[kind]:true,matrixWorld:{elements:[1,0,0,0,0,1,0,0,0,0,1,0,x,1,0,1]}})
  const tall=()=>Array.from({length:m.geometry.instanceCount},(_,i)=>m.geometry.attributes.partSize.array[3*i+1])
  look(5+far.from-1,'isPerspectiveCamera');assert.equal(tall().length,6)
  look(6+far.from,'isPerspectiveCamera');assert.deepEqual(tall().map(v=>v.toFixed(1)),['0.9','0.9','0.9'])
  look(0,'isOrthographicCamera');assert.equal(tall().length,3);look(0,'isPerspectiveCamera');assert.equal(tall().length,6)
})
test('raising a house leaves those placed before it where they are',()=>{
  const k=houseParts();k.place(cube,0,0,0,0,1,1,1,1,1,1,1,255,ways.box);k.lift(1);k.place(cube,0,0,0,0,1,1,1,1,1,1,1,255,ways.box);k.lift(2)
  assert.deepEqual([3,7].map(i=>k.mesh(undefined).geometry.attributes.partAt.array[i]),[1,2])
})
test('Jerusalén keeps its parts below the stone of each street, and takes less memory than baked',()=>{
  const build=search=>{globalThis.location={search};try{const t=new Texture();return jerusalenBuildings(new MeshStandardMaterial({map:t,normalMap:t,roughnessMap:t})).group}finally{delete globalThis.location}}
  const weigh=g=>{const seen=new Set();let bytes=0;g.traverse(o=>{if(o.geometry)for(const a of [o.geometry.index,...Object.values(o.geometry.attributes)])if(!seen.has(a)){seen.add(a);bytes+=a.array.byteLength}});return bytes}
  assert.equal(sharedParts('?play'),true);assert.equal(sharedParts('?play&parts=baked'),false)
  const now=build('?play'),old=build('?play&parts=baked'),kits=[]
  now.traverse(o=>{if(/ parts$/.test(o.name))kits.push(o)});assert.ok(kits.length>=4)
  for(const k of kits){assert.equal(k.parent.name,k.name.replace(/parts$/,'stone'));assert.ok(k.castShadow&&k.receiveShadow&&k.geometry.boundingSphere.radius>1)}
  assert.deepEqual(now.children.map(m=>m.name),old.children.map(m=>m.name))
  assert.ok(weigh(now)<weigh(old)*.8,`${weigh(now)} of ${weigh(old)}`)
})
