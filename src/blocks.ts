// CORE_34. The one list of what the city is made of and from where each piece
// can be seen. src/plaza.ts draws by it and src/sectors.ts keeps memory by it.
// A new street adds its pieces here and nothing else.
//
// Rules hold for eyes near the ground. From higher than 8 m everything is
// drawn. A piece that is hidden casts no shadow either, so a rule must also
// leave out no shadow: the checks in tasks/evidence/CORE_34 compare pictures.
import {openedAgustin,openedBolivar,openedBolognesi,openedMarina,openedMoralWest,openedUgarteWest} from './bolivar/mode'

export type Eye={readonly x:number,readonly y:number,readonly z:number}
type Seen=(x:number,z:number,y:number)=>boolean
export type Block={
  /** Name of the group or mesh in the scene. */ name:string,
  /** Share of the graphics memory it belongs to. Pieces without one always stay. */ sector?:string,
  seen:Seen,
}
export const roof=8

/** Between the houses of Jerusalén, on either side of Moral, clear of the corners. */
const inJerusalen:Seen=(x,z)=>x>174&&((z< -84&&z> -168)||(z< -206&&z> -290)||(z< -328&&z> -412)||(z< -448&&z> -545))
/** On Moral, Ugarte or Zela, away from the two long streets that look down to the square. */
const awayFromSquare:Seen=(x,z)=>z< -165&&(Math.abs(x)<44||x>92)
/** The raised camera looks over the low houses between the two long streets. */
const over=(z:number,y:number)=>y>3&&z<= -129
/** The three cross streets see both long streets, and so does the back of the Cathedral. */
const links=[-185.3,-308.7,-431.5]
const shared:Seen=(_x,z)=>links.some(l=>Math.abs(z-l)<13)||(z< -54&&z> -129)

/** On Puente Grau between the lane and Jerusalén only its own houses show, and those at its two ends. */
const onGrau:Seen=(x,z,y)=>z< -540&&x>25&&x<180&&y<=3

/** ENV_83. Casa del Moral has one low storey, and the city shows above it. */
const overCasa:Seen=(x,z)=>openedMoralWest&&x> -215&&z> -198
/** ENV_81. Between the houses of Zela west, Simón Bolívar and Villalba down to Zela. */
const onBolivar:Seen=(x,z,y)=>openedBolivar&&x< -90&&z<(openedMoralWest?-140:openedUgarteWest?-250:-405)&&!overCasa(x,z,y)
/** ENV_82. West of Santa Catalina. */
const grid:Seen=x=>x< -44
/** ENV_84. San Agustín opens on the square. Its far part shows only along the street, and the tower also over the arcades from the east side. */
const fromPlaza:Seen=(x,z)=>x< -44||z> -112
const alongAgustin:Seen=(x,z)=>x< -44||(z> -85&&z< -48)
/** ENV_86. The street runs on from the south side of the square and from General Morán. */
const onBolognesi:Seen=(x,z)=>x< -44||z>-30
/** ENV_77. West of the first houses of Puente Grau the city hides behind them, and only that street looks this way. */
const byRiver:Seen=(x,z,y)=>y<=3&&(onBolivar(x,z,y)||(x< -100&&z<(x< -200?-430:-470)))
/** ENV_87. From the corners of Villalba and Cruz Verde down to the river. */
const onSlope:Seen=x=>openedMarina&&x< -236
const river:Seen=(x,z)=>x< -70||(z< -530&&x<215)

const square:Seen=(x,z,y)=>!byRiver(x,z,y)&&!awayFromSquare(x,z,y)&&!(x>174&&z< -90)
/** Ugarte runs straight on to the west. */
const onUgarte:Seen=(x,z)=>openedUgarteWest&&(Math.abs(z+289)<13&&x> -186||openedMoralWest&&Math.abs(z+188)<13)
const cross:Seen=(x,z,y)=>(!byRiver(x,z,y)||onUgarte(x,z,y))&&!inJerusalen(x,z,y)&&!onGrau(x,z,y)&&(z< -112||(x>86&&z< -168))
/** San Francisco also shows from the south side of the square, just west of its line. */
const southEast:Seen=(x,z)=>openedBolognesi&&x>38&&x<60&&z>40
const avenue:Seen=(x,z,y)=>!byRiver(x,z,y)&&!inJerusalen(x,z,y)&&!onGrau(x,z,y)&&(shared(x,z,y)||over(z,y)||x>48||southEast(x,z,y)||(z<= -129&&x> -20))

/** The square and the streets south of it. San Francisco looks across the square to the church. */
const southSide:Seen=(x,z)=>z> -60||(x>(openedAgustin?34:44)&&x<72)

const onMoral:Seen=(_x,z)=>Math.abs(z+185.3)<13
const each=(street:string,seen:Seen):Block[]=>['stone','glass','signs'].map(kind=>({name:`${street} ${kind}`,seen}))

export const blocks:readonly Block[]=[
  {name:'Calle Mercaderes',sector:'mercaderes',seen:(x,z)=>((z<(openedAgustin?-25:-45)&&z> -112)||x>64)&&!(z< -168&&x<172)},
  {name:'Calle San Francisco',sector:'san-francisco',seen:avenue},
  // The block between Ugarte and Zela does not show from the east end of Moral,
  // and the church square shows from neither east end.
  {name:'ugarte-zela',seen:(x,z,y)=>avenue(x,z,y)&&!(x>92&&z> -290)},
  {name:'ugarte-zela glass',seen:(x,z,y)=>avenue(x,z,y)&&!(x>92&&z> -290)},
  {name:'Plaza San Francisco',seen:(x,z,y)=>avenue(x,z,y)&&(x<=92||z< -403)},
  {name:'Calle Santa Catalina',sector:'santa-catalina',seen:(x,z,y)=>!inJerusalen(x,z,y)&&(shared(x,z,y)||over(z,y)||x< -48||(openedAgustin&&x< -25&&z> -56)||(z<= -129&&x<= -20))},
  {name:'Moral · Ugarte · Zela',sector:'moral-ugarte-zela',seen:cross},
  {name:'Piloto norte',sector:'moral-ugarte-zela',seen:cross},
  // Seen from Mercaderes near its corner, along Moral and Ugarte, and from itself.
  {name:'Calle Jerusalén',sector:'jerusalen',seen:(x,z,y)=>x>86||onMoral(x,z,y)||Math.abs(z+308.7)<28||z< -403},
  // The blocks between Mercaderes, Moral, Ugarte and Zela hide each street from the others.
  ...each('Jerusalén',(x,z)=>!(z< -250&&x<178)),
  ...each('Moral',(x,z)=>!(z> -100&&x<178)&&!(z< -250&&x<178)),
  ...each('Jerusalén norte',(x,z)=>(x>178||z< -280||(z< -165&&(x>86||onMoral(x,z,0))))&&!(z< -340&&x<178)),
  ...each('Ugarte este',(x,z)=>z< -200&&!(z< -340&&x<178)),
  ...each('Jerusalén a Zela',(x,z)=>x>178||z< -280),
  ...each('Zela este',(x,z,y)=>x>178||z< -340||southEast(x,z,y)),
  ...each('General Morán',southSide),
  ...each('San Juan de Dios',(x,z)=>x>150||z>30),
  ...each('San Francisco norte',(x,z)=>(z< -415&&x<92)||z< -530),
  ...each('Puente Grau',(x,z)=>(z< -415&&x<92)||x< -48||z< -530),
  ...each('Puente Grau este',(x,z,y)=>z< -415||x>178||southEast(x,z,y)),
  ...each('Jerusalén a Puente Grau',(x,z)=>z< -415||x>178),
  ...each('Santa Catalina norte',(x,z)=>x< -44||z< -490),
  ...each('Puente Grau oeste',(x,z,y)=>river(x,z,y)||(x< -44&&z< -440)),
  ...each('Bajada a La Marina',(x,z)=>x< -160&&z<(openedMoralWest?-262:openedUgarteWest?-290:-405)),
  ...each('Calle Villalba',river),
  ...each('Zela oeste',grid),
  ...each('Simón Bolívar',grid),
  ...each('Zela a Villalba',grid),
  ...each('Bolívar a Ugarte',grid),
  ...each('Villalba a Ugarte',grid),
  ...each('Ugarte oeste',grid),
  ...each('Bolívar a Moral',grid),
  ...each('Villalba a Moral',grid),
  ...each('Moral oeste',grid),
  {name:'Casa del Moral',seen:grid},
  ...each('Bolívar a San Agustín',grid),
  ...each('Villalba a San Agustín',grid),
  ...each('Calle San Agustín',fromPlaza),
  ...each('San Agustín y Sucre',alongAgustin),
  ...each('Cruz Verde',alongAgustin),
  ...each('Bolognesi a Sucre',onBolognesi),
  ...each('Sucre a Bolognesi',onBolognesi),
  ...each('Bolognesi a Cruz Verde',onBolognesi),
  {name:'Templo de San Agustín',seen:(x,z,y)=>alongAgustin(x,z,y)||(x>25&&z> -112)},
  {name:'Portal de Villalba',seen:river},
  {name:'Puente Grau · arcos',seen:river},
  {name:'Avenida La Marina',seen:(x,z)=>x< -200&&z< -430||onSlope(x,z,0)},
  {name:'Río Chili',seen:(x,z)=>x< -180&&z< -430||onSlope(x,z,0)},
  {name:'Riberas del Chili',seen:(x,z)=>x< -180&&(z< -430||openedMarina)},
  {name:'La Marina a Bolognesi',seen:river},
  {name:'Puente Bolognesi',seen:onSlope},
  ...each('Ugarte a La Marina',grid),
  ...each('Moral a La Marina',grid),
  ...each('San Agustín a La Marina',alongAgustin),
  ...each('Bolognesi a su puente',onBolognesi),
  {name:'Parque del Puente Grau',seen:river},
  {name:'Riberas lejanas',seen:(x,z,y)=>river(x,z,y)||(openedBolognesi&&x< -20&&z>0)},
  // Its towers stand above the south side of the square.
  {name:'La Compañía',seen:(x,z,y)=>southSide(x,z,y)||(openedAgustin&&z> -85&&x> -66&&x<72)},
  {name:'Claustros de La Compañía',seen:southSide},
  // The blocks around the passage hide the café from everywhere else.
  {name:'Café del pasaje',seen:(x,z)=>z< -100&&z> -140&&x> -50&&x<72},
  {name:'Comedores del pasaje',seen:(x,z,y)=>(z>(openedMoralWest?-250:-190)||y>3)&&Math.abs(x)<92},
  ...['Jardines','Flores','Municipal','San Agustín','Pileta del Tuturutu','Bicicletas de la plaza'].map(name=>({name,seen:square})),
]
export const visible=(b:Block,{x,y,z}:Eye)=>y>roof||b.seen(x,z,y)

type Node<N>={name:string,visible:boolean,children:N[]}
/** Find the pieces once the city is built. Returns the step that shows or hides them. */
export function sight<N extends Node<N>>(scene:{children:N[]}){
  const found:{block:Block,node:N}[]=[],wanted=new Map(blocks.map(b=>[b.name,b]))
  const look=(node:N,depth:number)=>{
    const block=wanted.get(node.name)
    if(block)found.push({block,node})
    if(depth)for(const child of node.children)look(child,depth-1)
  }
  for(const child of scene.children)look(child,2)
  // Two things under one name cannot share a rule. Draw both and say so.
  const clash=found.filter(f=>found.some(o=>o!==f&&o.block===f.block))
  if(clash.length){
    console.warn('Piezas con el mismo nombre:',[...new Set(clash.map(f=>f.block.name))].join(', '))
    for(const f of clash)found.splice(found.indexOf(f),1)
  }
  return {pieces:found.map(f=>f.node),
    apply(eye:Eye,all=false){for(const {block,node} of found)node.visible=all||visible(block,eye)}}
}
