import {mesh} from './mesh.mjs'

export function audit({data,floor,current}){
  const {points,triangles}=mesh(data)
  const edges=new Map()
  let maxCentroidError=0,maxControlDelta=0
  for(const [x,y,z] of points){
    const ref=current.ground({x,z})
    if(!Number.isFinite(ref))throw Error('Missing control surface')
    maxControlDelta=Math.max(maxControlDelta,Math.abs(y-ref))
  }
  for(const t of triangles){
    const [[x,y,z],[a,b,c],[d,e,f]]=t.map(i=>points[i])
    if((c-z)*(d-x)-(a-x)*(f-z)<=0)throw Error('Inverted or collapsed triangle')
    const h=floor((x+a+d)/3,(z+c+f)/3)
    if(!Number.isFinite(h))throw Error('Hole under triangle')
    maxCentroidError=Math.max(maxCentroidError,Math.abs(h-(y+b+e)/3))
    for(let i=0;i<3;i++){
      const u=t[i],v=t[(i+1)%3]
      const k=Math.min(u,v)*points.length+Math.max(u,v)
      const count=edges.get(k)??0
      if(count>=2)throw Error('Non-manifold edge')
      edges.set(k,count+1)
    }
  }
  // One continuous sheet around two blocks has Euler characteristic -1.
  const euler=points.length-edges.size+triangles.length
  const idsByPoint=new Map(points.map((p,i)=>[p.join(),i]))
  const joins=[]
  for(const street of data.streets.filter(s=>s.axis==='x')){
    let shared=0
    for(const {vertices} of [street.rows[0],street.rows.at(-1)]){
      const ids=vertices.map(p=>idsByPoint.get(p.join()))
      for(let i=1;i<ids.length;i++){
        const a=ids[i-1],b=ids[i]
        if(edges.get(Math.min(a,b)*points.length+Math.max(a,b))!==2)throw Error('Open seam '+street.id)
        shared++
      }
    }
    joins.push({id:street.id,shared})
  }
  const widths=data.streets.map(s=>{
    const pairs=s.rows.flatMap(({edges:[a,b,c,d]})=>[b-a,d-c])
    return {id:s.id,min:Math.min(...pairs),max:Math.max(...pairs)}
  })
  return {vertices:points.length,triangles:triangles.length,euler,joins,widths,maxControlDelta,maxCentroidError}
}
