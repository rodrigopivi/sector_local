// ENV_89. The older sidewalks are fine grids that leave out what lies flush
// with the road. Cut the triangles on the edge where the kerb begins, instead
// of leaving out whole ones, so that a rounded corner is round.
type Tri=readonly [number,number,number]

/** Adds a triangle, or the part of it that stands above the road. `pos` grows by the points of the cut. */
export function trimmer(pos:number[],indices:number[],/** Height above the road. */rise:(x:number,z:number)=>number,road:(x:number,z:number)=>number,least=.00001){
  const cuts=new Map<string,number>()
  function cut(up:number,down:number){
    const key=up+' '+down,known=cuts.get(key)
    if(known!==undefined)return known
    let a=0,b=1
    const at=(t:number)=>[pos[3*up]!+(pos[3*down]!-pos[3*up]!)*t,pos[3*up+2]!+(pos[3*down+2]!-pos[3*up+2]!)*t] as const
    for(let i=0;i<12;i++){const t=(a+b)/2;if(rise(...at(t))>least)a=t;else b=t}
    const [x,z]=at(b),k=pos.length/3
    pos.push(x,road(x,z),z)
    cuts.set(key,k)
    return k
  }
  return (tri:Tri)=>{
    const high=tri.map(k=>rise(pos[3*k]!,pos[3*k+2]!)>least),n=high.filter(Boolean).length
    if(n===3)indices.push(...tri)
    if(n===0||n===3)return
    // Turn it so that the odd corner comes first.
    const i=high.indexOf(n===1),[a,b,c]=[tri[i]!,tri[(i+1)%3]!,tri[(i+2)%3]!]
    if(n===1)indices.push(a,cut(a,b),cut(a,c))
    else{const p=cut(b,a),q=cut(c,a);indices.push(p,b,c,p,c,q)}
  }
}
