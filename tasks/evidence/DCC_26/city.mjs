// Looks for faces that lie in the same place, in every generated street as the game builds it.
//   node tasks/evidence/DCC_26/city.mjs [near|far] [QUERY] [LINES]
import {createServer} from 'vite'
import {MeshStandardMaterial,Texture} from 'three/webgpu'
import {baked,lookout,overlaps,placed,summary} from './overlap.mjs'
const [mode='near',query='',lines='40']=process.argv.slice(2)
const v=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
globalThis.location={search:'?play'+query}
const t=new Texture(),stone=new MeshStandardMaterial({map:t,normalMap:t,roughnessMap:t}),hp=await v.ssrLoadModule('/src/houseParts.ts'),all=[]
const eye=near=>({isPerspectiveCamera:true,matrixWorld:{elements:[1,0,0,0,0,1,0,0,0,0,1,0,0,near?0:1e4,0,1]}})
if(mode==='near')hp.far.near=1e5;else hp.far.from=1e6
for(const [s,f] of [['jerusalen','jerusalenBuildings'],['moran','moranBuildings'],['grau','grauBuildings'],['chili','chiliBuildings'],['bolivar','bolivarBuildings']]){
  const {group}=(await v.ssrLoadModule(`/src/${s}/build.ts`))[f](stone),eyes=lookout(group.userData.feet)
  for(const o of group.children)if(/ stone$/.test(o.name)){
    // The stone, glass and signs of one street belong together.
    const title=o.name.slice(0,-6),triangles=[]
    for(const q of group.children)if(q.name.replace(/ \w+$/,'')===title)for(const x of baked(q.geometry,q.name.split(' ').at(-1)))triangles.push(x)
    for(const kit of o.children){kit.onBeforeRender(null,null,eye(mode==='near'));for(const x of placed(kit,hp))triangles.push(x)}
    for(const x of overlaps(triangles,eyes))all.push({...x,street:title})
  }
}
console.log(mode,all.length,'places,',all.reduce((a,f)=>a+f.area,0).toFixed(2),'m2');console.log(summary(all).slice(0,+lines).join('\n'))
if(process.env.SHOW)for(const f of all.filter(f=>f.area>+process.env.SHOW).slice(0,24))console.log(f.street,'n',f.n.map(v=>v.toFixed(2)).join(),'at',f.at.map(v=>v.toFixed(2)).join(),(f.gap*1e3).toFixed(1),'\n  ',...[f.a,f.b].map(t=>t.from+' '+t.finish+' '+t.colour.map(Math.round)+' '+t.p.map(p=>p.map(v=>v.toFixed(2)).join()).join(' | ')+'\n  '))
await v.close()
