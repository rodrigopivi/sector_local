import manifest from './residents/residents.json'
import type { Shape } from './residents/model'

// Resident traits (ART_14). Each resident gets one of the generated face
// photographs (tools/residents/faces.py) and a body whose sex, age and
// ancestry agree with it. Build, height, clothing, hair and colours are
// drawn from a seeded generator, so no two neighbours look alike and every
// run is identical. Statures follow adult Peruvian means: about 1.65 m for
// men and 1.53 m for women, a few centimetres less in old age.

export interface FaceInfo{readonly id:string,readonly sex:number,readonly age:number,readonly ancestry:string,readonly tone:readonly number[],readonly features:readonly number[]}
export const FACES:readonly FaceInfo[]=((manifest as {faces?:FaceInfo[]}).faces??[])

export interface Look{
  /** Stature in metres. */
  readonly height:number
  readonly sex:0|1
  /** Age in years. */
  readonly age:number
  /** Index into FACES. */
  readonly face:number
  readonly shape:Shape
  readonly features:readonly number[]
  readonly outfit:string,readonly shoes:string,readonly hat:string|null,readonly hair:string|null
  /** Clothing and hair colours, 0xRRGGBB. */
  readonly top:number,readonly bottom:number,readonly hairColour:number
  /** Skin tone of the face photograph, 0xRRGGBB. */
  readonly skin:number
}

export function seeded(seed:number){
  let a=seed>>>0
  return ()=>{
    a=(a+0x6D2B79F5)>>>0
    let t=a
    t=Math.imul(t^t>>>15,t|1)
    t^=t+Math.imul(t^t>>>7,t|61)
    return ((t^t>>>14)>>>0)/4294967296
  }
}
/** Euclidean distance between two colours in 0–255 RGB. */
export function contrast(a:number,b:number){
  return Math.hypot((a>>16&255)-(b>>16&255),(a>>8&255)-(b>>8&255),(a&255)-(b&255))
}

// Ancestry weights for the MakeHuman body: Asian stands in for Andean.
const ANCESTRY:Record<string,{asian:number,african:number}>={
  andean:{asian:.8,african:0},mestizo:{asian:.5,african:.04},criollo:{asian:.08,african:0},criolla:{asian:.08,african:0},
  afro:{asian:.05,african:.8},nikkei:{asian:.95,african:0},
}
/** MakeHuman age value: 0.1875 at 11 years, 0.5 at 25, 1 at 90. */
export function ageValue(years:number){
  return years<25?.1875+(years-11)/14*.3125:Math.min(1,.5+(years-25)/130)
}

// Everyday Arequipa clothing: muted tops with some brighter knits, dark or
// earth-coloured trousers and skirts.
const TOPS=[0x2f4a6d,0x7d2f2f,0xd8d2c4,0x3f5f3a,0x5a5560,0xc79a3c,0x2a2a2e,0x9a6b8f,0x4f7c8c,0xb4573a,0xe3dccb,0x6b4a35,
  0x8c2f3e,0x1f3b57,0x7a7f86,0xa88b5c]
const BOTTOMS=[0x2c3446,0x3d3b38,0x1f2227,0x6a5d4d,0x4a5568,0x7a6a58,0x2b2f3a,0x3b4a63,0x5b4636]
const HAIR_YOUNG=[0x15110f,0x1e1714,0x2a1d17,0x3b2a20]
const HAIR_FAIR=[0x5b4030,0x7a5a3a,0x9a7a52]
const greyed=(age:number)=>age>=70?0xc9c6c0:age>=58?0x8c8780:age>=48?0x4a4440:0

const OUTFITS={
  male:['male_casualsuit02','male_casualsuit03','male_casualsuit04','male_casualsuit05','male_casualsuit06','male_worksuit01','male_elegantsuit01'],
  female:['female_casualsuit01','female_casualsuit02','female_elegantsuit01','female_sportsuit01'],
}
// Cropped sports tops and shorts are for younger women.
const YOUNG_ONLY:Record<string,number>={female_sportsuit01:35,female_casualsuit02:45}
const HAIR={
  male:['short01','short02','short04'],
  female:['long01','ponytail01','ponytail01','short03'],
}

const hex=(rgb:readonly number[])=>(Math.round(rgb[0]!*255)<<16)|(Math.round(rgb[1]!*255)<<8)|Math.round(rgb[2]!*255)

/** Height in metres. The other controls use the fitted MakeHuman ranges.
 * Facial overrides are signed deviations from the mean, in [-1,1]. */
export interface Build{
  height?:number
  weight?:number
  muscle?:number
  proportions?:number
  jaw?:number
  nose?:number
  mouth?:number
  chin?:number
  eyeSpacing?:number
}
export const limits={
  height:[1.38,1.94],weight:[0,1],muscle:[.2,.85],proportions:[.3,.85],
  jaw:[-1,1],nose:[-1,1],mouth:[-1,1],chin:[-1,1],eyeSpacing:[-1,1],
} as const

// Cast by portrait ID, independent of route ordering and wardrobe draws.
export const plazaBuilds:Readonly<Record<string,Build>>={
  '34':{height:1.61,weight:.98,muscle:.31,proportions:.38},
  '12':{height:1.86,weight:.36,muscle:.78,proportions:.77},
  '37':{height:1.44,weight:.89,muscle:.35,proportions:.4},
  '19':{height:1.42,weight:.24,proportions:.36},
  '00':{height:1.75,weight:1,muscle:.51},
  '09':{height:1.51,weight:.95,muscle:.32},
  '30':{height:1.89,weight:.55,muscle:.82},
  '02':{height:1.56,weight:.92,muscle:.4},
}
export function customize(look:Look,build:Build):Look{
  const value=(key:keyof Build,fallback:number)=>{
    const [lo,hi]=limits[key],v=build[key]
    return v===undefined || !Number.isFinite(v)?fallback:Math.min(hi,Math.max(lo,v))
  }
  const height=value('height',look.height)
  const shape={...look.shape,weight:value('weight',look.shape.weight),muscle:value('muscle',look.shape.muscle),
    proportions:value('proportions',look.shape.proportions),
    height:Math.min(.7,Math.max(.3,look.shape.height+(height-look.height)*.8))}
  const features=facialKeys.map((key,i)=>value(key,look.features[i]!))
  return {...look,height,shape,features}
}
export const facialKeys=['jaw','nose','mouth','chin','eyeSpacing'] as const

/** Seeded looks, one face each, cycling through the faces in a shuffled order. */
export function looks(count:number,seed=10,builds:Readonly<Record<string,Build>>=plazaBuilds):Look[]{
  const r=seeded(seed),pick=<T,>(a:readonly T[])=>a[Math.floor(r()*a.length)]!
  const normal=()=>{let s=0;for(let i=0;i<6;i++)s+=r();return Math.max(-1.8,Math.min(1.8,(s-3)/Math.sqrt(.5)))}
  const order=FACES.map((_,i)=>i)
  for(let i=order.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[order[i],order[j]]=[order[j]!,order[i]!]}
  const out:Look[]=[]
  for(let n=0;out.length<count;n++){
    const face=order.length?order[n%order.length]!:0
    const info=FACES[face]??{id:'',sex:n%2,age:40,ancestry:'mestizo',tone:[.7,.5,.4],features:[0,0,0,0,0]}
    const sex=info.sex?1:0,age=info.age,old=age>=60
    const ancestry=ANCESTRY[info.ancestry]??ANCESTRY.mestizo!
    // Build: weight skews heavier with age; muscle a little higher in men.
    const weight=Math.min(1,Math.max(0,.45+.2*normal()+(age>40?.1:0)))
    const shape:Shape={gender:sex?.98:.02,age:ageValue(age),muscle:Math.min(.85,Math.max(.2,.45+.1*normal()+(sex?.06:0))),
      weight,height:.5+.06*normal(),proportions:.5+.12*r(),asian:ancestry.asian,african:ancestry.african}
    const height=(sex?1.65:1.53)+(sex?.07:.06)*normal()-(age>65?.03:0)-(info.ancestry==='andean'?.03:0)
    const group=sex?'male':'female'
    let outfit=pick(OUTFITS[group])
    while(age>(YOUNG_ONLY[outfit]??200))outfit=pick(OUTFITS[group])
    if(old && sex && r()<.45)outfit='male_elegantsuit01'
    // Hats sit on bare heads: men only, as hair would pierce the crown.
    const hatted=sex===1 && (old || info.ancestry==='andean') && r()<.45
    let hair:string|null=info.ancestry==='afro'?(sex?'short04':'afro01'):pick(HAIR[group])
    if(!sex && info.ancestry==='andean' && r()<.6)hair='braid01'
    if(hatted && sex)hair=null
    const g=greyed(age)
    const fair=info.ancestry.startsWith('crioll') && r()<.5
    const hairColour=g || (fair?pick(HAIR_FAIR):pick(HAIR_YOUNG))
    const skin=hex(info.tone)
    const look:Look={features:info.features,height,sex,age,face,shape,outfit,shoes:pick(['shoes01','shoes02','shoes03','shoes04','shoes05','shoes06']),
      hat:hatted?'fedora01':null,hair,top:pick(TOPS),bottom:pick(BOTTOMS),hairColour,skin}
    // Neighbours share benches and routes: never the same top, and a top
    // close to the skin tone reads as bare skin at a distance.
    if(out.at(-1)?.top===look.top || contrast(look.top,look.skin)<60){n--;continue}
    out.push(customize(look,builds[info.id]??{}))
  }
  return out
}
