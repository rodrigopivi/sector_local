// The scenes give long runs and shafts in metres. Fill each with whole copies, end to end.
import {parts,repeat} from '/src/houseKit/index.ts'
const long=new Set(['string','cornice','corniceFlat','stringSteps','galleryEdge','pilasterShaft','cornerWall'])
export const filling=put=>(name,x,y,z,sx,sy,color,turn=0,sz=1)=>{
  if(!long.has(name))return put(name,x,y,z,sx,sy,color,turn,sz)
  const up=parts[name].fits==='rise',{count,stretch}=repeat(name,up?sy:sx),step=(up?sy:sx)/count
  for(let i=0;i<count;i++)up?put(name,x,y+step*i,z,sx,stretch,color,turn,sz):put(name,x+Math.cos(turn)*step*i,y,z-Math.sin(turn)*step*i,stretch,sy,color,turn,sz)
}
