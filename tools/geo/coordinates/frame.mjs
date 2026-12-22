// REF_06 local linear approximation. Geographic inputs are [latitude, longitude]
// in WGS84 degrees. Ground outputs are [X,Z] metres. Height is independent.
export const frame='arequipa-fountain-v1'
const lat=-16.398827,lon=-71.536964
const theta=20*Math.PI/180, c=Math.cos(theta), s=Math.sin(theta)

function local(x,z){
  if(!Number.isFinite(x)||!Number.isFinite(z)||Math.hypot(x,z)>2000)
    throw new RangeError('Outside downtown frame')
  return [x,z]
}

export function toGround([latitude,longitude],datum){
  if(datum!=='WGS84'||!Number.isFinite(latitude)||!Number.isFinite(longitude))
    throw new TypeError('Expected WGS84 latitude and longitude')
  const e=(longitude-lon)*106830,n=(latitude-lat)*110660
  return local(e*c-n*s,-e*s-n*c)
}

export function toLatLon([x,z]){
  local(x,z)
  return [lat+(-x*s-z*c)/110660,lon+(x*c-z*s)/106830]
}

export function toY(sample,origin){
  if(typeof origin?.datum!=='string'||!origin.datum.trim()||sample?.datum!==origin.datum||
     !Number.isFinite(sample.metres)||!Number.isFinite(origin.metres))
    throw new TypeError('Need heights in metres with a common vertical datum')
  return sample.metres-origin.metres
}

// Diagnostic only. Fit CAD east/north to X/-Z (same handedness).
export function fitPlan(pairs){
  if(pairs.length<3||!pairs.every(p=>p.length===4&&p.every(Number.isFinite)))
    throw new TypeError('Need three or more [E,N,X,Z] controls')
  const [e,n,x,z]=pairs[0].map((_,i)=>pairs.reduce((sum,p)=>sum+p[i],0)/pairs.length)
  let dot=0,cross=0,rr=0
  for(const [E,N,X,Z] of pairs){
    const u=E-e,v=N-n
    dot+=u*(X-x)-v*(Z-z)
    cross-=u*(Z-z)+v*(X-x)
    rr+=u*u+v*v
  }
  if(!rr||(!dot&&!cross)) throw new RangeError('Degenerate controls')
  const a=dot/rr,b=cross/rr
  return {scale:Math.hypot(a,b),project:([E,N])=>local(x+a*(E-e)-b*(N-n),z-b*(E-e)-a*(N-n))}
}
