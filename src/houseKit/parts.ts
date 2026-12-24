// DCC_06 • What each part is, how far it may be stretched, and where it comes from.
// Photographs are in references/house-parts unless a folder is named.

/** finish: the last byte of stoneFinish in streetFacade, so that one street material draws all of them. */
export const slots={stone:{finish:255},iron:{finish:192},timber:{finish:128}} as const
export type Slot=keyof typeof slots
export type HousePart={
  slot:Slot,
  /** What size [width, height] means: the opening it fits, the part itself, or one length of a part that
   * repeats along the wall (run) or upwards (rise). */ fits:'opening'|'part'|'run'|'rise',
  size:readonly [number,number],
  /** Smallest and largest stretch along the wall and upwards. */ x:readonly [number,number], y:readonly [number,number],
  /** Where x=0, y=0 is. */ origin:string,
  /** Colours of the photograph, for the tint of a copy. */ colors:readonly number[],
  photo:string,
}
const iron=[0x292929] as const,sillar=[0xcdb89c,0xe6e0d3] as const
const white=[0xfbf6ec] as const,start='left end, at its lower edge',corner='where the faces of the two walls would meet'
const opening='middle of the opening, at its foot'

export const parts={
  cage:{slot:'iron',fits:'opening',size:[1.4,2.4],x:[.8,1.1],y:[.8,1.05],origin:opening,colors:iron,photo:'zela.jpg'},
  cageLoops:{slot:'iron',fits:'opening',size:[1.4,2.4],x:[.8,1.1],y:[.8,1.05],origin:opening,colors:iron,photo:'library.jpg'},
  grille:{slot:'iron',fits:'opening',size:[1.2,2.55],x:[.85,1.2],y:[.9,1.05],origin:opening,colors:iron,photo:'catalina.jpg'},
  surroundPlain:{slot:'stone',fits:'opening',size:[1.4,2.4],x:[.75,1.1],y:[.9,1.1],origin:opening,colors:sillar,photo:'zela.jpg'},
  sill:{slot:'stone',fits:'opening',size:[1.4,.3],x:[.75,1.15],y:[.9,1.2],origin:opening,colors:[0xb9b0a1,0x4b4846],photo:'zela.jpg'},
  surroundCut:{slot:'stone',fits:'opening',size:[1.2,2.55],x:[.85,1.2],y:[.9,1.05],origin:opening,colors:sillar,photo:'catalina.jpg'},
  sillBlocks:{slot:'stone',fits:'opening',size:[1.2,.32],x:[.85,1.2],y:[.9,1.1],origin:opening,colors:sillar,photo:'catalina.jpg'},
  surroundDoor:{slot:'stone',fits:'opening',size:[1.95,3.35],x:[.8,1.15],y:[.9,1.1],origin:opening,colors:sillar,photo:'library.jpg'},
  shutter:{slot:'timber',fits:'part',size:[.7,2.4],x:[.7,1.2],y:[.8,1.15],origin:'middle of the leaf, at its foot',colors:[0x5c2626,0x5b4032],photo:'zela.jpg'},
  shutterBars:{slot:'timber',fits:'part',size:[.6,2.5],x:[.8,1.2],y:[.85,1.1],origin:'middle of the leaf, at its foot',colors:[0x5a2f22],photo:'catalina.jpg'},
  surroundArch:{slot:'stone',fits:'opening',size:[2,1],x:[.65,1.1],y:[.65,1.05],origin:'middle of the springing line. size[1] is the rise of the arch',colors:[0xfbf6ec,...sillar],photo:'merced.jpg'},
  keystone:{slot:'stone',fits:'opening',size:[2,1],x:[.65,1.1],y:[.65,1.05],origin:'as surroundArch',colors:[0xfbf6ec],photo:'santa-catalina/moral.jpg'},
  doorArch:{slot:'timber',fits:'part',size:[1,2.36],x:[.6,1.1],y:[.9,1.15],origin:'middle of one leaf, at its foot',colors:[0x7a3a22,0x67402c],photo:'merced.jpg'},
  fanlight:{slot:'timber',fits:'opening',size:[2,1],x:[.65,1.1],y:[.65,1.05],origin:'as surroundArch',colors:[0x7a3a22,0x67402c],photo:'merced.jpg'},
  doorPosada:{slot:'timber',fits:'part',size:[1,3.1],x:[.65,1.15],y:[.9,1.12],origin:'middle of one leaf, at its foot',colors:[0x8a4a22],photo:'posada.jpg'},
  transomGrille:{slot:'iron',fits:'part',size:[1,3.1],x:[.65,1.15],y:[.9,1.12],origin:'as doorPosada',colors:iron,photo:'posada.jpg'},
  shopArch:{slot:'iron',fits:'opening',size:[2.1,3.2],x:[.65,1.25],y:[.85,1.05],origin:opening,colors:[0x9aa39d],photo:'mercaderes/timber.jpg'},
  pilasterShaft:{slot:'stone',fits:'rise',size:[.38,3],x:[.85,1.2],y:[.6,1.5],origin:'middle, at the foot of the shaft',colors:white,photo:'santa-catalina/ugarte.jpg'},
  pilasterFoot:{slot:'stone',fits:'part',size:[.38,1],x:[.85,1.2],y:[.6,1.1],origin:'middle, at the ground',colors:[0x4b4846],photo:'santa-catalina/ugarte.jpg'},
  pilasterCap:{slot:'stone',fits:'part',size:[.38,.42],x:[.85,1.2],y:[.85,1.15],origin:'middle, on top of the shaft',colors:white,photo:'santa-catalina/ugarte.jpg'},
  string:{slot:'stone',fits:'run',size:[3,.22],x:[.6,1.5],y:[.9,1.1],origin:start,colors:white,photo:'santa-catalina/ugarte.jpg'},
  triglyph:{slot:'stone',fits:'part',size:[.34,.45],x:[.85,1.15],y:[.9,1.1],origin:'middle, on top of string',colors:white,photo:'santa-catalina/ugarte.jpg'},
  cornice:{slot:'stone',fits:'run',size:[3,.47],x:[.6,1.5],y:[.85,1.15],origin:start,colors:white,photo:'santa-catalina/ugarte.jpg'},
  corniceBreak:{slot:'stone',fits:'part',size:[.42,.47],x:[.9,1.3],y:[.85,1.15],origin:'middle of the pilaster below',colors:white,photo:'santa-catalina/ugarte.jpg'},
  corniceFlat:{slot:'stone',fits:'run',size:[3,.28],x:[.6,1.5],y:[.85,1.2],origin:start,colors:[0xe6e0d3,...sillar],photo:'library.jpg'},
  stringSteps:{slot:'stone',fits:'run',size:[3,.145],x:[.6,1.5],y:[.85,1.2],origin:start,colors:white,photo:'santa-catalina/facades.jpg'},
  stringBreak:{slot:'stone',fits:'part',size:[.38,.145],x:[.85,1.2],y:[.85,1.2],origin:'middle of the pilaster below',colors:white,photo:'santa-catalina/facades.jpg'},
  balustrade:{slot:'stone',fits:'run',size:[1,.98],x:[.8,1.25],y:[.85,1.1],origin:'left end, on the cornice. z=0 is the middle of the rail',colors:white,photo:'santa-catalina/facades.jpg'},
  pier:{slot:'stone',fits:'part',size:[.38,1],x:[.8,1.3],y:[.85,1.1],origin:'middle, on the cornice',colors:white,photo:'santa-catalina/facades.jpg'},
  cornerWall:{slot:'stone',fits:'rise',size:[.8,3],x:[1,1],y:[.6,1.5],origin:corner,colors:[0xdfa352],photo:'santa-catalina/ugarte.jpg'},
  cornerFoot:{slot:'stone',fits:'part',size:[.8,1],x:[1,1],y:[.6,1.1],origin:corner,colors:[0x4b4846],photo:'santa-catalina/ugarte.jpg'},
  cornerString:{slot:'stone',fits:'part',size:[.8,.22],x:[1,1],y:[.9,1.1],origin:corner,colors:white,photo:'santa-catalina/ugarte.jpg'},
  cornerCornice:{slot:'stone',fits:'part',size:[.8,.47],x:[1,1],y:[.85,1.15],origin:corner,colors:white,photo:'santa-catalina/ugarte.jpg'},
  railWheel:{slot:'iron',fits:'run',size:[1.24,1],x:[.8,1.25],y:[.95,1.05],origin:'left end, on the floor of the gallery',colors:iron,photo:'mercaderes/pierola.jpg'},
  galleryEdge:{slot:'timber',fits:'run',size:[3,.44],x:[.6,1.5],y:[.9,1.1],origin:'left end, top of the floor. z=0 is its front',colors:[0x30231f,0x3a2b24],photo:'mercaderes/pierola.jpg'},
  galleryPost:{slot:'timber',fits:'part',size:[.2,4],x:[1,1],y:[.93,1.1],origin:'middle, on the floor of the gallery',colors:[0x3a2b28],photo:'santa-catalina/moral.jpg'},
  galleryEaves:{slot:'timber',fits:'run',size:[1,.34],x:[.8,1.25],y:[1,1],origin:'left end, on top of the posts. z=0 is their middle',colors:[0x30231f],photo:'santa-catalina/moral.jpg'},
} as const satisfies Record<string,HousePart>
export type PartName=keyof typeof parts

/** How many copies fill a length in metres, end to end, and the stretch of each. For run and rise parts. */
export function repeat(name:PartName,metres:number){
  const part=parts[name],one=part.size[part.fits==='rise'?1:0],count=Math.max(1,Math.round(metres/one))
  return {count,stretch:metres/count/one}
}
