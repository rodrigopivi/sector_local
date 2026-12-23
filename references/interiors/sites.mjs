// The five candidates. World X/Z in plaza metres (REF_01), +X right, −Z away from the plaza.
// line: a point on today's façade. out: unit vector from the wall into the street.
// room: footprint to test for free space, [x0, x1, z0, z1]. Every room here is proposed.
export const sites=[
  {id:'cafe',line:[10.5,-125],out:[0,1],span:[-8.5,8.5],street:[10.5,-121.5],
    room:[7.1,13.5,-134.3,-126.4]},
  {id:'shop',line:[122.8,null],out:[0,1],span:[-6.2,6.2],street:[122.8,-67],market:true,
    room:[120.4,124.4,-81.8,-72.4]},
  {id:'courtyard',line:[73.3,-111.2],out:[-1,0],span:[-16,16],street:[69.5,-111.2],
    room:[77,92.8,-118.5,-103.9]},
  {id:'hotel',line:[-50,-326.2],out:[-1,0],span:[-13,13],street:[-54,-326.2],
    room:[-44.8,-35.4,-333.4,-318.9]},
  {id:'convent',line:[-63.6,-304.9],out:[1,0],span:[-6,6],street:[-59.5,-304.9],
    room:[-84.6,-69.6,-312.4,-297.4]},
]
