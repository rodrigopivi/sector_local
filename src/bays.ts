// Local X spans the entire survey edge. The bay count stays independent of puzzle data.
export function bayLayout(length:number,count:number,floor:number) {
  if(!Number.isInteger(count)||count<1||!(length>0)||!(floor>0)) throw RangeError('Invalid arcade dimensions')
  const pitch=length/count
  const pier=pitch*.16
  const radius=(pitch-pier)/2
  const spring=Math.min(3.35,floor-radius-.65)
  if(spring<1.9 || radius<1) throw RangeError('Opening does not fit the storey')
  const columns=Array.from({length:count+1},(_,i)=>i*pitch-length/2)
  const centers=columns.slice(1).map(x=>x-pitch/2)
  return {pitch,pier,radius,spring,columns,centers}
}
