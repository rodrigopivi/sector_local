// Metres in REF_01 coordinates. Vegetation and prop positions are photo-based estimates.
export type Spot=[x:number,z:number,yaw?:number,scale?:number]
export const palms:Spot[]=[
  [-8,29,.2,1.15],[10,27,2,1],[-8,-27,2.6,.89],[10,-30,.6,1.14],
  [-26.2,4.8,1,1.05],[28,0,3,.95],[-32,25,2.3,.9],[30,-28,.7,1.17],
  [30,29,1.4,1.05],[-29,-25,.4,.97],
  [5.7,-23.8,1.36,.75],[-5.9,22.8,1.8,.78],[-26.75,-3.85,4.7,.85],[23,7.1,.5,.93],
]
export const trees:Spot[]=[
  [-35,-11,.4,.84],[35,11,1,.9],[-34,10,1.5,.85],[35,-11,2,.82],
  [-32,-31,2.5,1.2],[34,31,1.5,1.1],[25,24,.36,.86],[-29,32,2.1,1.12],
  [35,-26,.3,1.17],[-23,-28,1,.82],
  [-11,-32,1.35,.98],[12,34.6,5.7,.82],[27,-33,2.5,.76],[36,26,4.5,1.04],
  [-34.2,30.6,5.9,.74],[-35.1,-24,3.2,1.08],[-6.7,-22.3,4.2,.8],[6.5,25,.19,.76],[-11,24,2.3,.9],[9,-23,.3,.81],
]
export const benches:Spot[]=[]
export const lamps:Spot[]=[]
export const planters:Spot[]=[]
export const posts:Spot[]=[]
export const chains:Spot[]=[]
for(const sign of [-1,1]){
  for(const x of [-9,9,-30,30]){
    benches.push([x,sign*39,sign===1?0:Math.PI])
    if(Math.abs(x)<12) benches.push([x,sign*17.9,sign===1?Math.PI:0])
  }
  for(const z of [-28,-8,8,28]){
    benches.push([sign*40.7,z,sign*Math.PI/2])
  }
  for(const side of [-1,1]){
    lamps.push([sign*11.6,side*11.6],[sign*16.4,side*38.9],[sign*40.65,side*15.3])
    planters.push([sign*5.35,side*39],[sign*16.3,side*6.4])
  }
  for(let i=0;i<6;i++){
    const p=-9.6+3.2*i
    posts.push([p*sign,9.6*sign],[-9.6*sign,p*sign])
    chains.push([(p+1.6)*sign,9.6*sign],[-9.6*sign,(p+1.6)*sign,Math.PI/2])
  }
}

// Link centers follow the tangent of a hanging run. The last 18 cm at each
// end belong to the stone collars. Local Y is measured above the paving.
export const links=Array.from({length:29},(_,i)=>{
  const u=i/28
  return {x:(u-.5)*2.84,y:.714-1.48*u*(1-u),tilt:Math.atan(1.48*(2*u-1)/2.84)}
})

export const roses:Spot[]=[]
for(const s of [-1,1])for(const t of [-1,1])for(let j=0;j<4;j++){
  roses.push([s*(6.16+j*.78),t*(8.47-j*.77),j+s*.7,.86+.12*Math.cos(j*3+s+t)])
}

// CylinderGeometry stores its end rings in Float32. Clamp the reconstructed
// height before applying a fractional power, especially on the 10.4 m form.
export function palmBend(y:number,height:number,lean:number){
  return lean*Math.pow(Math.min(1,Math.max(0,y/height)),1.65)
}

// A stable footprint for each palm. Apply to the entire instance so the
// stems, leaf bases and trunk always meet, including on the leaning palms.
export function palmSpread(x:number,z:number){
  const phase=x*1.37+z*2.71
  return [1+.18*Math.sin(phase),1+.15*Math.sin(phase+.94)] as const
}

// Four sides of the chained lawn. Coordinates run clockwise in plan.
// Roll the edge down to paving level, keeping every tip inside the posts.
export function grassEdge(side:number,i:number,count:number){
  const along=19.2*i/count-9.6
  const n=i+count*side
  const patch=.5+.3*Math.sin(n*.112)+.2*Math.sin(n*.273)
  const inset=.015+.06*patch+.012*Math.cos(n*3.14)
  const tip=.014+.047*patch+.011*Math.sin(n*13)
  const point=(depth:number,y:number)=>{
    const d=9.6-depth
    const u=along*d/9.6
    return side===0?[u,y,-d]:side===1?[d,y,u]:side===2?[-u,y,d]:[-d,y,-u]
  }
  return {base:point(inset,.055),root:point(.106,.093),tip:point(.05+.038*Math.sin(n*4),.093+tip)}
}
