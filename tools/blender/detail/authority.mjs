import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {MeshStandardMaterial,Texture} from 'three/webgpu'
import p from '../../../content/fixtures/dcc05/portal.json' with {type:'json'}

// Local XZ, height above apron. Only compare the central +/-7.5 m.
export function proxy(){
  const {outer,split,landing,tread,run,columns}=p
  const boxes=[[0,-6,15,12,12.2]]
  for(const side of [-1,1]){
    boxes.push([side*3.35,.19,3.46,.38,6.7])
    for(const x of columns)boxes.push([side*x,.35,.6,.7,6.3])
  }
  const end=landing+3*tread
  boxes.push([-outer,end/2,.1,end,1.5],[outer,(landing+run)/2,.1,landing+run,1.5],
    [split,landing+run/2,.1,run,1.5])
  return {boxes,threshold:[0,p.rise,0]}
}

export async function authority(){
  const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
  const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
  try{
    const {district:layout,churchLevel:y}=await load('sanFrancisco/contracts')
    const {buildChurch}=await load('sanFrancisco/church')
    const {clearance}=await load('generative/city/clearance')
    const {radius}=await load('traversal')
    const stone=new MeshStandardMaterial({map:new Texture(),normalMap:new Texture(),roughnessMap:new Texture()})
    const {height,solids}=buildChurch({layout,stone})
    const {x,z,height:h}=layout.church.portal
    assert.equal(h,p.height)
    const round=v=>+v.toFixed(6)
    const local=solids.map(b=>{
      assert.equal(b.yaw,0)
      const a=Math.max(-7.5,b.x-x-b.width/2),c=Math.min(7.5,b.x-x+b.width/2)
      if(a>=c||b.z-z-b.depth/2>=10||b.z-z+b.depth/2<0)return
      return [(a+c)/2,b.z-z,c-a,b.depth,b.top-y].map(round)
    }).filter(Boolean)
    const blocks=boxes=>boxes.map(([x,z,w,d,top])=>({x,z,w:w/2,d:d/2,c:1,s:0,top}))
    const reference=blocks(local)
    return function verify(candidate=proxy()){
      const {boxes,threshold}=candidate
      assert.deepEqual([...boxes].sort(),[...local].sort(),'blockers')
      const ground=(u,v)=>round(height(x+u,z+v)-y)
      assert.deepEqual(threshold,[0,ground(0,0),0],'threshold')
      const stairs=[0,1,2,3,4].map(i=>ground(0,p.landing+(i-.5)*p.tread))
      assert.deepEqual(stairs,[.48,.36,.24,.12,0])
      for(let i=0;i<=60;i++)assert.equal(ground(6,p.landing+p.run*i/60),round(p.rise*(1-i/60)))
      const sample=blocks(boxes)
      const boom=(list,u,v,dx,dz)=>round(clearance({x:u,z:v},dx,dz,4,ground(u,v)+1,list))
      let probes=0
      for(const u of [-1,0,1,6])for(let i=1;i<=90;i++)for(const [dx,dz] of [[1,0],[-1,0],[0,-1],[0,1]]){
        const args=[u,i/10,dx,dz]
        assert.equal(boom(sample,...args),boom(reference,...args))
        probes++
      }
      // Distance between opposing blocker edges, then erode for the player capsule.
      function width(u,v){
        const row=sample.filter(b=>Math.abs(b.z-v)<b.d)
        const gap=Math.min(...row.filter(b=>b.x>u).map(b=>b.x-b.w))-
          Math.max(...row.filter(b=>b.x<u).map(b=>b.x+b.w))
        return [round(gap),round(gap-2*radius)]
      }
      return {world:[x,round(y+threshold[1]),z],stairs,probes,closed:boom(reference,0,1,0,-1),
        mouth:width(0,.2),flight:width(0,4),ramp:width(6,4)}
    }
  }finally{await server.close()}
}
