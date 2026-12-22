// Keep the schedule independent of observed captures. Portal studies supply their own poses.
export const backends=['gpu','gl']
export const roles=['control','candidate']
export const starts=3, visits=10, samples=30
export const poses={front:[0,1.2,-3.6],oblique:[2,1.4,-3.2]}
export function schedule(views=poses){
  const rows=[]
  for(const [view,position] of Object.entries(views))
    for(const quality of ['High','Low'])
      for(const touch of [false,true])
        for(const night of [false,true]){
          const lighting=night?'night':'sunrise'
          rows.push({id:[view,quality,touch?'touch':'desktop',lighting].join('-'),
            camera:{position,target:[0,1.2,0],fov:46},quality,touch,
            viewport:touch?[844,390]:[960,600],scale:quality==='High'?1:.75,
            seed:33,lighting,weather:night?'wet':'dry'})
        }
  return rows
}
