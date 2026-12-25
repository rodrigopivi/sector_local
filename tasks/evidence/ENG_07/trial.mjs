// Makes the two candidates as files the game can read today, and prints what they are worth without a browser.
//   node tasks/evidence/ENG_07/trial.mjs OUT      (about 20 s)
import * as L from './lib.mjs';import {createServer} from 'vite';import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
const out=process.argv[2]??'qa-output/ENG_07/candidates';mkdirSync(out,{recursive:true})
const vite=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
const load=f=>vite.ssrLoadModule(f),three=await import('three/webgpu'),result={},mean=a=>a.reduce((s,x)=>s+x,0)/a.length,r=(x,n=1)=>+x.toFixed(n)
try{
  // ── The building. Every part simplified until its surface would move more than `limit` where it is drawn largest.
  const source=readFileSync('src/cathedralModel/cathedral.json'),d=JSON.parse(source),scale={},count={}
  for(const [n,,,,x,y,z] of d.places){scale[n]=Math.max(scale[n]??0,Math.abs(x),Math.abs(y),Math.abs(z));count[n]=(count[n]??0)+1}
  const simplified=(limit,flags=[])=>({...d,parts:Object.fromEntries(Object.entries(d.parts).map(([n,p])=>{
    const [i]=L.S.simplify(new Uint32Array(p.index),new Float32Array(p.position),3,0,limit/(scale[n]??1),['ErrorAbsolute',...flags]);if(!i.length)return [n,p]
    const t=L.tidy(i,[p.position,3]);return [n,{...p,position:t.lists[0],index:t.index,...p.open?{open:t.order.map(v=>p.open[v]).join('')}:{}}]}))})
  const {cathedralModel,parts}=await load('/src/cathedralModel/cathedral.ts'),{compact}=await load('/src/compact.ts')
  const stone=()=>{const t=()=>new three.Texture();return new three.MeshStandardMaterial({map:t(),normalMap:t(),roughnessMap:t()})}
  const built=model=>{
    const keep={...parts};Object.assign(parts,model.parts);const t=performance.now(),{root}=cathedralModel(stone()),ms=performance.now()-t;Object.assign(parts,keep);compact(root)
    const seen=new Set();let bytes=0,triangles=0,draws=0
    for(const m of root.children){if(!m.visible)continue;draws++;triangles+=(m.geometry.index?.count??m.geometry.getAttribute('position').count)/3*(m.count??1)}
    root.traverse(m=>{if(m.geometry)for(const a of [m.geometry.index,...Object.values(m.geometry.attributes),m.instanceMatrix])if(a&&!seen.has(a)){seen.add(a);bytes+=a.array.byteLength}})
    return {triangles,draws,bytes,ms:r(ms,0)}
  }
  // The library's own error is an average. Keep a part as it was if its surface really moves more than twice the limit.
  const moved=(n,m)=>{const a={position:d.parts[n].position,index:d.parts[n].index},b={position:m.parts[n].position,index:m.parts[n].index};return (scale[n]??1)*Math.max(L.distance(a,b,1500).most,L.distance(b,a,500).most)}
  const checked=limit=>{const m=simplified(limit);for(const n of Object.keys(d.parts))if(moved(n,m)>2*limit)m.parts[n]=d.parts[n];return m}
  built(d);const rows=result.cathedral=[]
  for(const [name,model] of [['ships',d],['2 mm',simplified(2)],['5 mm',simplified(5)],['10 mm',simplified(10)],['10 mm, borders kept',simplified(10,['LockBorder'])],['10 mm, checked',checked(10)],['20 mm',simplified(20)],['20 mm, checked',checked(20)]]){
    const text=Buffer.from(JSON.stringify(model)),row={name,...built(model),json:text.length,gzip:L.size(text).gzip}
    if(model!==d){const far=Object.keys(d.parts).map(n=>{const a={position:d.parts[n].position,index:d.parts[n].index},b={position:model.parts[n].position,index:model.parts[n].index},k=scale[n]??1,x=L.distance(a,b,500),y=L.distance(b,a,500);return {n,most:k*Math.max(x.most,y.most),border:L.openEdges(b.index)-L.openEdges(a.index)}}).sort((a,b)=>b.most-a.most)
      row.most_mm=r(far[0].most);row.where=far[0].n;row.overLimit=far.filter(x=>x.most>parseFloat(name)).length;row.newBorderEdges=far.filter(x=>x.border>0).map(x=>x.n).join()
      if(name==='10 mm, checked')writeFileSync(out+'/cathedral.json',text)}
    rows.push(row)}
  // ── The repeated asset: the far shape of the house parts of iron.
  const kit=await load('/src/houseKit/index.ts'),{paired}=await load('/src/houseParts.ts'),pack=L.read('src/houseKit/parts.json'),next=structuredClone(pack)
  const shape=(n,l)=>{const g=kit.partGeometry(n,l),a=k=>Array.from(g.getAttribute(k).array);return {position:a('position'),normal:a('normal'),shade:a('color').filter((_,i)=>i%4===0),index:Array.from(g.index.array)}}
  const pieces=i=>Math.ceil(paired(i).length/6),point=30*2*Math.tan(28*Math.PI/180)/780
  result.pointAt30m_mm=r(1000*point);result.iron=[]
  for(const n of ['grille','cage','cageLoops','railWheel','transomGrille']){
    const full=shape(n,'near'),hand=shape(n,'far'),m=full.position.length/3,attr=new Float32Array(4*m);for(let i=0;i<m;i++)attr.set([...full.normal.slice(3*i,3*i+3),full.shade[i]/255],4*i)
    const T=hand.index.length/3,row=(name,x)=>{const s=L.seen(full,x,point),a=L.distance(full,x),b=L.distance(x,full);result.iron.push({n,name,triangles:x.index.length/3,pieces:pieces(x.index),changeSeen:r(mean(s),0),alongStreet:r(s[2],0),alongStreetArea:r(L.outlineChange(full,x,views75[1],0,.004).area,0),gone_mm:r(1000*a.p99),added_mm:r(1000*b.p99)})},views75=[0,75*Math.PI/180]
    row('full',full);row('far, by hand',hand)
    for(const k of [1,2,3,4]){
      const [i]=L.S.simplifyWithAttributes(new Uint32Array(full.index),new Float32Array(full.position),3,attr,4,[.3,.3,.3,.1],null,Math.min(k*T,full.index.length/3)*3,1e9,['Prune']);if(!i.length)continue
      const c={position:full.position,index:Array.from(i)};row('far, meshoptimizer ×'+k,c)
      if(n==='grille'&&k===3){
        const p=pack.grille,b=(s,V)=>{const u=Buffer.from(s,'base64');return new V(u.buffer.slice(u.byteOffset,u.byteOffset+u.length))},t=L.tidy(i,[b(p.position,Int16Array),3],[b(p.normal,Int8Array),3],[b(p.shade,Uint8Array),1]),text=(v,V)=>Buffer.from(V.from(v).buffer).toString('base64')
        next['grille/far']={...pack['grille/far'],vertices:t.order.length,triangles:t.index.length/3,position:text(t.lists[0],Int16Array),normal:text(t.lists[1],Int8Array),shade:text(t.lists[2],Uint8Array),index:text(t.index,Uint16Array)}
        const file=Buffer.from(JSON.stringify(next));writeFileSync(out+'/parts.json',file);result.grilleFile={before:L.size(readFileSync('src/houseKit/parts.json')),after:L.size(file)}
      }
    }
  }
  // The capitals already have a far shape that costs no memory, because it is the capital of the small columns.
  const cap={position:d.parts.capital.position.map(v=>v/1000),index:d.parts.capital.index},small={position:d.parts['capital-small'].position.map(v=>v/1000),index:d.parts['capital-small'].index},[i]=L.S.simplify(new Uint32Array(cap.index),new Float32Array(cap.position),3,small.index.length,1e9),far80=80*2*Math.tan(28*Math.PI/180)/1800
  result.capital=[['small capital, ships',small],['meshoptimizer',{...cap,index:Array.from(i)}]].map(([name,m])=>({name,triangles:m.index.length/3,changeSeenAt80m:r(mean(L.seen(cap,m,far80*2)),1)}))
  // ── Storage of the same Cathedral, nothing simplified.
  const mesh=[],plain=[];for(const p of Object.values(d.parts)){
    const n=p.position.length/3,rows=new Int32Array(4*n);for(let i=0;i<n;i++)rows.set([...p.position.slice(3*i,3*i+3),p.open?p.open.charCodeAt(i):0],4*i)
    const e=L.encode(p.index,new Uint8Array(rows.buffer),16);mesh.push(e)
    // Nothing may be lost: the same triangles at the same places, in another order.
    const back=L.decode(e),v=new Int32Array(back.rows.buffer),set=(index,at)=>{const o=[];for(let i=0;i<index.length;i+=3){const t=[0,1,2].map(k=>at(index[i+k])),m=t.indexOf([...t].sort()[0]);o.push([t[m],t[(m+1)%3],t[(m+2)%3]].join('|'))}return o.sort().join()}
    if(set(back.index,j=>v.slice(4*j,4*j+4).join())!==set(p.index,j=>rows.slice(4*j,4*j+4).join()))throw Error('changed')
    const q=p.position.map((v,i)=>v-(p.position[i-3]??0));plain.push(Buffer.from((q.some(v=>Math.abs(v)>32767)?Int32Array:Int16Array).from(q).buffer),Buffer.from(p.open??''),Buffer.from(Int16Array.from(p.index,(v,i)=>v-(p.index[i-1]??0)).buffer))
  }
  const time=f=>{const t=[];for(let i=0;i<15;i++){const a=performance.now();f();t.push(performance.now()-a)}return r(t.sort((a,b)=>a-b)[7],2)},partsText=JSON.stringify(d.parts)
  result.storage=[{name:'JSON, ships',...L.size(Buffer.from(partsText)),decode_ms:time(()=>JSON.parse(partsText))},
    {name:'meshoptimizer format',...L.size(Buffer.concat(mesh.flatMap(m=>[m.vertices,m.index]))),decode_ms:time(()=>mesh.forEach(L.decode))},
    {name:'its decoder',...L.size(readFileSync('node_modules/three/examples/jsm/libs/meshopt_decoder.module.js'))},
    {name:'differences in 16 bits, no library',...L.size(Buffer.concat(plain)),decode_ms:time(()=>{for(const b of plain){const a=b.length%2?b:new Int16Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length));let s=0;const o=new Int32Array(a.length);for(let i=0;i<a.length;i++)o[i]=s+=a[i]}})}]
  result.sources={cathedral:L.hash(source),parts:L.hash(readFileSync('src/houseKit/parts.json'))}
}finally{await vite.close()}
for(const k of ['cathedral','iron','capital','storage'])console.table(result[k]);console.log(result.grilleFile,result.pointAt30m_mm,result.sources)
writeFileSync(out+'/results.json',JSON.stringify(result,null,1))
