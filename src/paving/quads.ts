// ENG_02. Ground made of quads as plain numbers, so that it can be cut outside the page.
export interface Ground{pos:ArrayLike<number>,indices:ArrayLike<number>}
export function quads(height:(x:number,z:number)=>number){
  const pos:number[]=[],indices:number[]=[]
  /** Rows of columns with the same count. Rows run along the street. */
  function strip(rows:readonly (readonly [number,number][])[],lift=0){
    const n=rows[0]!.length,first=pos.length/3
    for(const row of rows)for(const [x,z] of row)pos.push(x,height(x,z)+lift,z)
    for(let j=1;j<rows.length;j++)for(let i=1;i<n;i++){
      const a=first+(j-1)*n+i-1,b=a+1,c=a+n,d=c+1
      const up=(pos[3*b+2]!-pos[3*a+2]!)*(pos[3*c]!-pos[3*a]!)-(pos[3*b]!-pos[3*a]!)*(pos[3*c+2]!-pos[3*a+2]!)
      indices.push(...(up>0?[a,b,c,b,d,c]:[a,c,b,b,c,d]))
    }
  }
  return {strip,pos,indices,quad(points:readonly [number,number][],lift=0){strip([[points[0]!,points[1]!],[points[2]!,points[3]!]],lift)}}
}
