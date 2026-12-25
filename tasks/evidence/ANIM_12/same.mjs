// How far the hands jump, and whether the arms are the same as before once the easing is over.
// node tasks/evidence/ANIM_12/same.mjs BEFORE
import {resolve} from 'node:path'
import {PerspectiveCamera,Vector3} from 'three/webgpu'
import {createServer} from 'vite'
async function film(path,reduced,pace){
  const root=resolve(path),server=await createServer({root,configFile:root+'/vite.config.js',server:{middlewareMode:true,watch:null,ws:false,hmr:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
  const {protagonist}=await server.ssrLoadModule('/src/protagonist.ts'),{airRifle}=await server.ssrLoadModule('/src/airRifle.ts');await server.close()
  const actor=protagonist(),{hips,chest,head,limbs}=actor.joints,camera=new PerspectiveCamera(65,1.6,.18,600),log=[]
  let rifle,z=30
  camera.rotation.set(-.1,0,0,'YXZ')
  for(let i=0;i<420;i++){
    if(i===60)rifle=airRifle(actor.root)
    if(i===200||i===230)rifle.fire()
    if(i===300){rifle.dispose();rifle=undefined;actor.reset();z=30;actor.root.position.set(0,.055,z);actor.pose(0,0,false,reduced)}
    const v=i>=100&&i<270?pace:0;z-=v/60
    actor.root.position.set(0,.055,z);camera.position.set(.53,1.8,z+1.8);camera.updateMatrixWorld()
    actor.pose(1/60,v,false,reduced,0)
    if(rifle)actor.brace(rifle.update(camera,1/60,i>=150&&i<260,1,true,reduced))
    actor.root.updateMatrixWorld(true)
    log.push({hands:limbs.map(l=>actor.root.worldToLocal(l.elbow.localToWorld(new Vector3(0,-.335,0)))),
      all:[...[hips,chest,head,...limbs.flatMap(l=>[l.thigh,l.shin,l.foot,l.arm,l.elbow])].flatMap(b=>[...b.position,...b.quaternion]),
        ...(rifle?[...rifle.root.position,...rifle.root.quaternion]:[])]})
  }
  return log
}
const worst=(log,from,to)=>{let w=0;for(let i=from;i<to;i++)for(const k of [0,1])w=Math.max(w,1e3*log[i].hands[k].distanceTo(log[i-1].hands[k]));return w.toFixed(0)+' mm'}
for(const reduced of [false,true])for(const pace of [1.5,5]){
  const [a,b]=[await film(process.argv[2],reduced,pace),await film('.',reduced,pace)]
  const other=a.flatMap((f,i)=>f.all.every((v,k)=>v===b[i].all[k])?[]:[i])
  console.log(reduced?'reduced motion':'full motion','pace',pace,'given',worst(a,60,90),'→',worst(b,60,90),'taken away',worst(a,300,330),'→',worst(b,300,330),'frames that differ:',other.length?other.join(' '):'none')
}
