import {Vector3,Raycaster} from 'three'
import p from '../../../content/fixtures/dcc05/portal.json' with {type:'json'}

// Project the vertical span of the opening in physical viewport pixels.
export function select(previous,pixels){
  if(!Number.isFinite(pixels)||pixels<0) throw Error('Invalid projection')
  if(pixels>=160 || (previous==='near'&&pixels>=132))return 'near'
  if(pixels>=54 || (previous && previous!=='distant'&&pixels>=42))return 'middle'
  return 'distant'
}

export function swap(parent,next){
  if(parent.children[0]===next)return
  parent.clear()
  parent.add(next)
}

function check(ok,label){if(!ok)throw Error(label)}

export function inspect(scene,level){
  const slots=['stone','wood','iron']
  const names=[...slots,...Object.keys(p.sockets)].sort()
  check(JSON.stringify(scene.children.map(c=>c.name).sort())===JSON.stringify(names),'unexpected node')
  scene.updateMatrixWorld(true)
  let triangles=0,bytes=0
  const buffers=new Set()
  for(const child of scene.children){
    check(!child.children.length && child.scale.equals(new Vector3(1,1,1)) && child.quaternion.w===1,'transform')
    if(!slots.includes(child.name)){
      check(!child.isMesh && child.position.distanceTo(new Vector3(...p.sockets[child.name]))<1e-5,'socket '+child.name)
      continue
    }
    check(!child.position.length() && child.material.name===child.name,'origin or material')
    const g=child.geometry,{position,normal}=g.attributes
    for(const a of [g.index,...Object.values(g.attributes)])buffers.add(a.array.buffer)
    triangles+=g.index.count/3
    const vertex=i=>new Vector3().fromBufferAttribute(position,g.index.getX(i))
    for(let i=0;i<g.index.count;i+=3){
      const a=vertex(i),face=vertex(i+1).sub(a).cross(vertex(i+2).sub(a)).normalize()
      for(let j=i;j<i+3;j++)
        check(face.dot(new Vector3().fromBufferAttribute(normal,g.index.getX(j)))>.999,'inverted or degenerate face')
    }
  }
  // Read back the curved aperture at each authored segment midpoint.
  const stone=scene.getObjectByName('stone'),wood=scene.getObjectByName('wood')
  const ray=new Raycaster(new Vector3(),new Vector3(0,0,-1))
  const n=p.segments[level], spring=p.height-p.radius
  function probe(x,y,solid){
    ray.ray.origin.set(x,y,2)
    check(!!ray.intersectObject(stone).length===solid,'arch opening')
    if(!solid)check(ray.intersectObject(wood).length,'closed leaf')
  }
  for(let i=0;i<n;i++){
    const theta=Math.PI*(i+.5)/n
    for(const sign of [-1,1]){
      const d=p.radius*Math.cos(Math.PI/(2*n))+sign*.001
      probe(d*Math.cos(theta),spring+d*Math.sin(theta),sign>0)
    }
  }
  for(const side of [-1,1])for(const sign of [-1,1])
    probe(side*(p.radius+sign*.001),1,sign>0)
  for(const b of buffers)bytes+=b.byteLength
  return {triangles,bytes,groups:slots.length}
}
