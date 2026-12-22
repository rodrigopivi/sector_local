// A welded preview, with one index per XYZ sample. Connect unequal rows by
// advancing the nearer lateral sample. The outer rows share junction edges.
export function mesh({streets}){
  const points=[],triangles=[],index=new Map()
  function add(p){
    const key=p.join()
    if(!index.has(key)){index.set(key,points.length);points.push(p)}
    return index.get(key)
  }
  for(const street of streets){
    const axis=street.axis==='x'?2:0
    let last
    for(const row of street.rows){
      const ids=row.vertices.map(add)
      if(last){
        let i=0,j=0
        while(i+1<last.length||j+1<ids.length){
          const a=last[i],b=ids[j]
          const advance=j+1===ids.length||i+1<last.length&&
            points[last[i+1]][axis]-points[b][axis]<=points[ids[j+1]][axis]-points[a][axis]
          const c=advance?last[++i]:ids[++j]
          triangles.push(axis===2?[a,c,b]:[a,b,c])
        }
      }
      last=ids
    }
  }
  return {points,triangles}
}
