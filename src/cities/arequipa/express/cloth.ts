import {Vector3,type BufferGeometry} from 'three/webgpu'

// SL_46, SL_48. Pieces cut out of the clothes or the face of a person, so that what lies over them fits every body.
export type Corner={p:Vector3,n:Vector3,skin:number[],weight:number[],arm:number,/** The vertex of the clothes it comes from. */from:number}
export type Cut=(c:Corner)=>number
/** The bones at rest, in the frame of the body. */
export type Rest=(bone:string)=>Vector3

/** Triangles of the clothes between two heights and where every cut is positive, with clean edges. */
export function pieces(source:BufferGeometry,arms:ReadonlySet<number>,low:number,high:number,cuts:readonly Cut[],part=1):Corner[][]{
  const at=source.getAttribute('position'),normal=source.getAttribute('normal'),bone=source.getAttribute('skinIndex'),weight=source.getAttribute('skinWeight'),index=source.getIndex()!
  const corner=(v:number):Corner=>{
    const skin=[0,1,2,3].map(k=>bone.getComponent(v,k)),w=[0,1,2,3].map(k=>weight.getComponent(v,k))
    return {from:v,p:new Vector3().fromBufferAttribute(at,v),n:new Vector3().fromBufferAttribute(normal,v),skin,weight:w,arm:w.reduce((s,x,k)=>s+(arms.has(skin[k]!)?x:0),0)}
  }
  const between=(a:Corner,b:Corner,t:number):Corner=>({...t<.5?a:b,p:a.p.clone().lerp(b.p,t),n:a.n.clone().lerp(b.n,t).normalize(),arm:a.arm+(b.arm-a.arm)*t})
  const out:Corner[][]=[],group=source.groups[part]!,all=[(c:Corner)=>c.p.y-low,(c:Corner)=>high-c.p.y,...cuts],y=at.array,order=index.array
  for(let i=group.start;i<group.start+group.count;i+=3){
    // Most of a person is somewhere else.
    const a=y[order[i]!*3+1]!,b=y[order[i+1]!*3+1]!,c=y[order[i+2]!*3+1]!
    if(a<low&&b<low&&c<low||a>high&&b>high&&c>high)continue
    let shape=[0,1,2].map(k=>corner(order[i+k]!))
    for(const cut of all){
      const f=shape.map(cut),next:Corner[]=[]
      for(const [k,c] of shape.entries()){
        const j=(k+1)%shape.length
        if(f[k]!>=0)next.push(c)
        if(f[k]!>=0!==f[j]!>=0)next.push(between(c,shape[j]!,f[k]!/(f[k]!-f[j]!)))
      }
      shape=next
      if(shape.length<3)break
    }
    for(let k=2;k<shape.length;k++)out.push([shape[0]!,shape[k-1]!,shape[k]!])
  }
  return out
}

/** The cloth before (-1) or behind (1) a point, as it lies on the body. */
export function surface(list:Corner[][],x:number,y:number,side:number):Corner|undefined{
  let best:Corner|undefined,far=-Infinity
  for(const [a,b,c] of list as [Corner,Corner,Corner][]){
    const d=(b.p.y-c.p.y)*(a.p.x-c.p.x)+(c.p.x-b.p.x)*(a.p.y-c.p.y)
    if(Math.abs(d)<1e-10)continue
    const s=((b.p.y-c.p.y)*(x-c.p.x)+(c.p.x-b.p.x)*(y-c.p.y))/d,t=((c.p.y-a.p.y)*(x-c.p.x)+(a.p.x-c.p.x)*(y-c.p.y))/d,r=1-s-t
    if(s<-.001||t<-.001||r<-.001)continue
    const z=a.p.z*s+b.p.z*t+c.p.z*r
    if(z*side>far){far=z*side;best={...a,p:new Vector3(x,y,z)}}
  }
  return best
}
