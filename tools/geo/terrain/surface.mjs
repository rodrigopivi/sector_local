// A continuous base for the northern street corridor. Steps, kerbs, building
// thresholds and collision are separate consumers, never interpolation inputs.
import {frame} from '../coordinates/frame.mjs'

export function surface(grid){
  if(grid.frame!==frame||grid.units!=='m'||grid.datum!=='fountain-pavement'||
     grid.status!=='provisional')throw Error('Unsupported terrain frame or height provenance')
  const {x,z,rows}=grid
  for(const axis of [x,z]){
    if(axis.length<2||axis.some((v,i)=>!Number.isFinite(v)||i>0&&v<=axis[i-1]))
      throw Error('Breaklines must be finite and increasing')
  }
  if(rows.length!==z.length||rows.some(row=>row.length!==x.length||row.some(y=>!Number.isFinite(y))))
    throw Error('Height gap in provisional grid')
  // Screening threshold for this deliberately shallow fallback only.
  for(let j=0;j<z.length;j++)for(let i=0;i<x.length;i++){
    const y=rows[j][i]
    if(i&&Math.abs(y-rows[j][i-1])>.05*(x[i]-x[i-1])||
       j&&Math.abs(y-rows[j-1][i])>.05*(z[j]-z[j-1]))
      throw Error('Review grade outlier')
  }
  function interval(axis,v){
    if(!Number.isFinite(v)||v<axis[0]||v>axis.at(-1))throw RangeError('Outside northern pilot')
    return axis.findIndex((b,i)=>i>0&&v<=b)
  }
  return (east,south)=>{
    const i=interval(x,east),j=interval(z,south)
    const u=(east-x[i-1])/(x[i]-x[i-1]),v=(south-z[j-1])/(z[j]-z[j-1])
    const along=row=>row[i-1]*(1-u)+row[i]*u
    return along(rows[j-1])*(1-v)+along(rows[j])*v
  }
}
