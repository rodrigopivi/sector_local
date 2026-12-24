// Goes over the streets on a grid and reports sidewalks that are missing, strips
// of kerb where none belong, and paving that is not where the feet are.
//   node tools/ground/sidewalks.mjs [all]
import {createServer} from 'vite'
import {pathToFileURL} from 'node:url'

export async function check(load){
  const {groundSampler}=await load('/src/traversal.ts'),ground=groundSampler()
  const module=async n=>load(`/src/${n}.ts`)
  const [J,M,G,B,C,X,S]=await Promise.all(['jerusalen/layout','moran/layout','grau/layout','bolivar/layout','santaCatalina/layout','crossStreets/layout','sanFrancisco/contracts'].map(module))
  /** Road level without kerbs. */
  const plain=(x,z)=>x>150&&z>-45?-.01:X.base(x,z)
  const faults=[]
  // 1. One metre in front of every house there is a sidewalk.
  const fronts=[]
  const add=(street,w)=>fronts.push({street,...w})
  for(const [name,L] of [['jerusalen',J],['moran',M],['grau',G],['bolivar',B]])for(const w of L.walls??[])add(name+'/'+w.street,w)
  for(const s of C.sides)for(const r of s.runs)add('santa-catalina',{a:{x:s.x,z:r.north},b:{x:s.x,z:r.south},length:r.south-r.north,nx:-s.sign,nz:0})
  for(const l of X.links)for(const f of l.faces)add('cruce/'+l.id,{a:{x:f.x-f.nz*f.length/2,z:f.z+f.nx*f.length/2},b:{x:f.x+f.nz*f.length/2,z:f.z-f.nx*f.length/2},length:f.length,nx:f.nx,nz:f.nz})
  for(const f of S.district.frontages??[])if(f.a&&f.b)add('san-francisco',f)
  for(const w of fronts){
    const n=Math.max(1,Math.ceil(w.length/.5));let run=0,first
    const end=()=>{if(run>=2)faults.push({kind:'missing',street:w.street,at:first,length:run*w.length/n});run=0}
    for(let i=0;i<=n;i++){
      const t=i/n,x=w.a.x+(w.b.x-w.a.x)*t+w.nx*.45,z=w.a.z+(w.b.z-w.a.z)*t+w.nz*.45,y=ground({x,z,y:0})
      // The way down to the river is judged by its own street level.
      const base=x<-250&&B.street?B.street(x,z):plain(x,z)
      if(y!==undefined&&y-base<.035){if(!run)first=[+x.toFixed(1),+z.toFixed(1)];run++}else end()
    }
    end()
  }
  // 2. Raised strips thinner than 45 cm.
  const step=.15,box=[-250,212,-566,76],nx=Math.round((box[1]-box[0])/step),nz=Math.round((box[3]-box[2])/step),up=new Uint8Array(nx*nz)
  const inPlaza=(x,z)=>x>-55&&x<62&&z>-128&&z<62
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
    const x=box[0]+(i+.5)*step,z=box[2]+(j+.5)*step
    if(inPlaza(x,z)||x>-34&&x<50&&z<-430)continue
    const y=ground({x,z,y:0});if(y!==undefined&&y-plain(x,z)>.02)up[i*nz+j]=1
  }
  const at=(i,j)=>i<0||j<0||i>=nx||j>=nz?0:up[i*nz+j],thin=new Map()
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)if(at(i,j)){
    const reach=(a,b)=>{let n=1;for(let k=1;k<5&&at(i+a*k,j+b*k);k++)n++;for(let k=1;k<5&&at(i-a*k,j-b*k);k++)n++;return n}
    if(Math.min(reach(1,0),reach(0,1))<3){const x=box[0]+(i+.5)*step,z=box[2]+(j+.5)*step,k=Math.round(x/6)+','+Math.round(z/6),o=thin.get(k)??{x,z,n:0};o.n++;thin.set(k,o)}
  }
  for(const {x,z,n} of thin.values())if(n>=8)faults.push({kind:'strip',street:'',at:[+x.toFixed(1),+z.toFixed(1)],length:n*step})
  return faults
}
if(import.meta.url===pathToFileURL(process.argv[1]).href){
  const v=await createServer({server:{middlewareMode:true,hmr:false,ws:false},appType:'custom',logLevel:'error',optimizeDeps:{noDiscovery:true}})
  const faults=await check(p=>v.ssrLoadModule(p))
  for(const f of faults.sort((a,b)=>a.kind.localeCompare(b.kind)||b.length-a.length))console.log(f.kind.padEnd(8),f.street.padEnd(26),String(f.at).padEnd(16),f.length.toFixed(1)+' m')
  console.log(faults.filter(f=>f.kind==='missing').length,'fronts without a sidewalk,',faults.filter(f=>f.kind==='strip').length,'thin strips')
  await v.close()
}
