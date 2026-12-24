// ENV_79 • What lies beyond the crossing: the west bank and its oval, La Marina
// to the south, the valley to the north and two roads east of the way down.
//
// The oval, the river and the roads follow the map (© OpenStreetMap contributors,
// ODbL). Every building and tree is INVENTED and all heights are estimates.
import {BufferGeometry,Group,Mesh,type Material,type MeshStandardMaterial} from 'three/webgpu'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {clamp01} from '../elevations'
import {openedVillalba} from './mode'
import {openedAgustin,openedBolognesi,openedCruzVerde,openedBolivar,openedMarina,openedMoralWest,openedUgarteWest} from '../bolivar/mode'
import {behind,beyond,street as cityLevel} from '../bolivar/layout'
import {coursedStone,facadeWriter,streetBatch,windowGlass} from '../streetFacade'
import {avenueHeight,avenueStreet,land,near,outline,road,southEnd,toRiver,waterLevel,westTop,type Pair} from './layout'
import {beside,brush,chance,earth,grove,hill,hillEnd,inside,lawn,mix,smooth,terrace,white,type Brush,type Grove,type Level} from './park'

// ---- Fronts close enough to be seen in detail
type Front={x:number,z:number,nx:number,nz:number,width:number,h:number,seed:number,y:number,low:number}
let cut:Material|undefined,panes:Material|undefined
function fronts(source:MeshStandardMaterial,name:string,list:readonly Front[]){
  const parts:BufferGeometry[][]=[[],[]],none=undefined as unknown as Material
  for(const [i,{x,z,nx,nz,width,h,seed,y,low}] of list.entries()){
    const less=.02*(i%3) // Where the masses of two fronts cross, their tops differ (ENV_90).
    const m=streetBatch(true),g=streetBatch(false,true)
    facadeWriter(m,g,true)(x,z,nx,nz,width,h,seed,false)
    m.box(x-4.2*nx,h/2-.15-less,z-4.2*nz,nx,nz,width-.02,h,6,0xd9ccb5,'ashlar')
    m.box(x-3.63*nx,(low-y)/2-less/2,z-3.63*nz,nx,nz,width-.04,y-low-less,7.2,0xa39788)
    parts[0]!.push(m.mesh(none).geometry.translate(0,y,0));parts[1]!.push(g.mesh(none).geometry.translate(0,y,0))
  }
  if(!cut){const stone=source.clone();stone.vertexColors=true;cut=coursedStone(stone);panes=windowGlass()}
  return parts.map((p,i)=>{
    const mesh=new Mesh(mergeGeometries(p),i?panes!:cut!)
    mesh.name=`${name} · ${i?'vidrios':'piedra'}`;mesh.receiveShadow=!i
    return mesh
  })
}

// ---- East of the top of the way down
/** Two roads begin at the openings in the fronts of ENV_77 and climb to the level of the city. */
const roads=[{z:-623.2,half:4.25},{z:-649.5,half:5.35}] as const
const climb=(x:number)=>road-2.2+2.2*smooth((x+238)/50)
const topGround:Level=(x,z)=>{
  const d=Math.min(...roads.map(r=>Math.abs(z-r.z)-r.half))
  return mix(climb(x),road-.02,smooth(d/2.5)*smooth((x+237)/4))
}
function top(stone:MeshStandardMaterial,m:Brush,g:Grove){
  const free=inside(outline)
  m.ground([-247,-129,-722,-568],2.5,(x,z)=>Math.min(-free(x,z)-.02,x+244.2,Math.abs(z+636)<21?99:x+240.5,z< -655.8?x+240.5:99),(x,z)=>x< -242&&Math.abs(z+636)<21?avenueHeight(x,z)-.03:topGround(x,z)-(x>-152?.03:0), // ENV_90: past the last fronts the ground of Puente Grau lies over it.
    (x,z)=>roads.some(r=>Math.abs(z-r.z)<r.half-1.2)?0x4b4a49:0x99938a,'road')
  const list:Front[]=[]
  for(const [i,r] of roads.entries())for(const s of [-1,1])for(let k=0,x=i?s<0?-240.2:-239:-240.6;x<-184;k++){
    const width=9.4+3.2*chance(i*9+k*3+s),mid=x+width/2,z=r.z+s*r.half,y=climb(mid),seed=Math.floor(90*chance(i*31+k*7+s*3+2))
    list.push({x:mid,z,nx:0,nz:-s,width:width-.03,h:chance(seed+.5)<.35?4.7:7.4+.8*chance(seed),seed,y:y-.03,low:climb(x)-.6})
    x+=width
  }
  // The city stands above the fields.
  m.wall([[-241.2,-663],[-241.2,-880]],(x,z)=>valley(x-1,z)-.6,()=>road+.7,.4,0xc9bfae)
  // Both roads turn at a last front.
  for(const r of roads)list.push({x:-176,z:r.z,nx:-1,nz:0,width:15,h:7.8,seed:Math.round(-r.z)%17,y:road-.05,low:road-.6})
  const level=()=>road
  for(const [j,[z,left]] of ([[-606,true],[-596,false],[-580,true],[-667,true],[-677,false],[-694,true],[-704,false]] as const).entries())
    terrace(m,[[-231-j*.03,z],[-132,z]],{seed:400+j*37,ground:level,left,deep:9,clear:x=>Math.abs(x+176)-9})
  for(let i=0;i<9;i++)g.tree(i%3?'round':'conifer',-226+i*10.5,road,i%2?-588:-686,7+5*chance(i+31),i+500,true)
  return fronts(stone,'Subida · fachadas inventadas',list)
}

// ---- The city behind the hillside
function city(m:Brush){
  // ENV_81. Clear of the new streets and their houses. The convent's grounds have no rows.
  const level:Level=openedBolivar?(x,z)=>cityLevel(x,z)-.12:()=>road-.03
  const clear:Level|undefined=openedBolivar?(x,z)=>x>-172&&z>-484&&z< -290||openedMoralWest&&x>-182&&x< -128&&z> -188&&z< -141||openedAgustin&&x>-178&&x< -140&&z> -66&&z<16||openedAgustin&&x>-90&&z>-95?-1:Math.min(behind(x,z)-7.6,beyond(x,z)-13):undefined
  for(const [j,[x,left]] of ([[-241,true],[-223,false],[-216,true],[-198,false],[-191,true],[-158,false],[-152,true],[-134,false]] as const).entries())if(j||!openedVillalba)
    terrace(m,[[x,j?-532:-509],[x,openedAgustin?-28:openedMoralWest?-118:openedUgarteWest?-228:-344]],{seed:700+j*41,ground:level,...(clear?{clear}:{}),left:!left,deep:8.5,floors:s=>chance(s+.7)<.2?1:chance(s+.7)<.7?2:chance(s+.7)<.94?3:4})
  m.ground([-252,openedUgarteWest?-77:-125,-541,openedBolognesi?134:openedCruzVerde?100:openedAgustin?30:openedMoralWest?-112:openedUgarteWest?-222:-326],openedBolognesi?45:openedCruzVerde?32:openedAgustin?24:openedMoralWest?12:openedBolivar?7:21,()=>1,level,earth,'road')
  if(openedMarina)m.ground([-266,-252,-466,-400.8],7,()=>1,level,earth,'road')
  else if(openedVillalba)m.ground([openedBolognesi?-340:openedCruzVerde?-324:openedAgustin?-306:openedMoralWest?-294:-266,-252,-466,openedBolognesi?134:openedCruzVerde?100:openedAgustin?4:openedMoralWest?-130:openedUgarteWest?-277:-400],openedBolognesi?45:openedCruzVerde?32:openedAgustin?24:openedMoralWest?12:openedBolivar?7:14,()=>1,level,earth,'road')
}

// ---- La Marina to the south
const last=-402
/** Beyond the mapped roads the valley keeps its section and falls 1.2 in 100. */
export const country:Level=(x,z)=>{
  if(z>-324)return mix(country(x,-324),road-1,smooth((z+324)/34))
  if(z<=last)return z>=-552&&x>-372?hill(x,z):land(x,z)
  const k=z-last
  return land(x-.07*k,last)-.012*k
}
const street:Level=(x,z)=>z<=last?avenueStreet(x,z):avenueStreet(x-.07*(z-last),last)-.012*(z-last)
const walk:Level=(x,z)=>z<=last?avenueHeight(x,z):avenueHeight(x-.07*(z-last),last)-.012*(z-last)
/** X of a road's middle at a Z. */
function middle(line:'west'|'east',z:number){
  const k=Math.max(0,z-last),Z=Math.min(z,last)
  let lo=-398,hi=-355
  for(let i=0;i<22;i++){const x=(lo+hi)/2;if(near(line,x,Z).side<0)lo=x;else hi=x}
  return lo+.07*k
}
const south=-324
function avenue(m:Brush,g:Grove){
  const zs=Array.from({length:42},(_,i)=>mix(southEnd,south,i/41)),w=zs.map(z=>middle('west',z)),e=zs.map(z=>middle('east',z)),c=1.009
  const strip=(a:(i:number)=>number,b:(i:number)=>number,level:Level,tint:number,kind:'road'|'grass'|'wall',lift=0,only:(i:number)=>boolean=()=>true)=>{
    for(let i=1;i<zs.length;i++)if(only(i)){
      const p=(x:number,j:number)=>[x,level(x,zs[j]!)+lift,zs[j]!] as const
      m.face([p(a(i-1),i-1),p(a(i),i),p(b(i),i),p(b(i-1),i-1)],tint,kind)
    }
  }
  const at=(list:number[],by:number)=>(i:number)=>list[i]!+by*c,half=3.5,out=half+.14
  strip(at(w,-half),at(w,half),street,0x4b4a49,'road');strip(at(e,-half),at(e,half),street,0x4b4a49,'road')
  for(const [a,b,k,l] of [[w,w,-4.8,-out],[w,e,out,-out],[e,e,out,5.7]] as const){
    strip(at(a,k),at(b,l),walk,a===w&&b===e?0x646b40:0x99938a,'road')
  }
  for(const [a,s] of [[w,-1],[w,1],[e,-1],[e,1]] as const)strip(at(a,s>0?half:-out),at(a,s>0?out:-half),(x,z)=>street(x,z)+.13*clamp01((Math.min(Math.abs(x-middle('west',z)),Math.abs(x-middle('east',z)))/c-half)/.14),0x99938a,'road')
  for(const a of [w,e])strip(at(a,-.07),at(a,.07),street,0xd8d5cb,'wall',.02,i=>i%2===0)
  for(const a of [w,e])for(const u of [.22-half,half-.22])strip(at(a,u-.05),at(a,u+.05),street,0xc99b2e,'wall',.015)
  // ENV_78 ends the river wall at Z -345 and the bank at -340.
  const line=zs.map((z,i):Pair=>[w[i]!-4.8*c,z]).filter(([,z])=>z>-347).reverse()
  m.wall(line,(x,z)=>country(x-1,z)-1.2,(x,z)=>walk(x,z)+.95,.45,0xb9b1a3)
  m.ground([-424,-364,-341,south],3,(x,z)=>Math.min(middle('west',z)-5-x,toRiver(x,z).west?-1:1),country,0x9b958b,'road')
  m.ground([-450,-364,-326,-270],4,()=>1,(x,z)=>country(x,z)-.05,earth,'road')
  const row=zs.map((z,i):Pair=>[e[i]!+10.4,z]).filter(([,z])=>z>hillEnd+1)
  for(const by of [0,15.5,31,46.5,62,78,94])terrace(m,beside(row,by),{seed:900+by,ground:country,left:false,fine:by<20,deep:9.5,gaps:.08})
  m.ground([-376,-250,hillEnd,-300],5,(x,z)=>x-middle('east',Math.min(z,south))-5.6,country,earth,'road')
  // La Marina bends away behind a last row of houses.
  terrace(m,[[-440,-300],[-318,-300]],{seed:977,ground:country,left:true,fine:true,deep:10,gaps:0,floors:s=>chance(s+.7)<.5?2:3})
  m.ground([-392,-310,south,-300],6,()=>1,country,earth,'road')
  for(let i=0;i<14;i++){const z=-398+i*6.2;if(z<-322)g.tree('round',middle('east',z)+7.8,country(middle('east',z)+7.8,z),z,4.4+1.5*chance(i+3),i+600,true)}
  for(let i=0;i<20;i++){const z=-476+i*8,x=(middle('west',z)+middle('east',z))/2;if(z<-324)g.tree('round',x,walk(x,z),z,3.6+1.3*chance(i+13),i+640,true)}
  for(let i=0;i<9;i++)g.tree(i%2?'round':'tall',-436+i*6.3,country(-436+i*6.3,-311),-311,7+4*chance(i+17),i+680,true)
  // A low road bridge ends the view down the river. Its place is a guess.
  const z=-340,y=waterLevel(z)+3.4,low=waterLevel(z)-1
  m.block(-405,y,z,0,1,46,.55,8,0xb4ada1);m.block(-405,y+.55,z-3.8,0,1,46,.85,.2,0xc9c2b5);m.block(-405,y+.55,z+3.8,0,1,46,.85,.2,0xc9c2b5)
  m.block(-405,low,z+3.7,0,1,46,y-low,.3,0x2a2d2b)
}

// ---- The west bank
const oval={x:-503,z:-556,r:17}
const fromOval=(x:number,z:number)=>Math.hypot(x-oval.x,z-oval.z)
/** ENV_87. South of La Marina's old rail it comes down with the river. */
export const southPlain:Level=(x,z)=>{
  const {bank}=toRiver(x,z)
  return bank<14.05&&z<149?land(x,z)-.3:mix(Math.min(land(x,z),westTop(z)),westTop(z),smooth((bank-14)/6))
}
/** The bank climbs to a plain. It is level with the bridge where the street reaches the oval. */
export const plain:Level=(x,z)=>{
  if(z<-799)return valley(x,z)
  if(openedMarina&&z>-400)return southPlain(x,z)
  const {bank}=toRiver(x,Math.min(z,-331)),y=land(x,z),s=Math.max(0,z+331)*.01
  const close=1-smooth((Math.min(fromOval(x,z)-24,Math.max(Math.abs(z+556)-9,-456-x>0?0:x+456))-3)/16)
  return (bank<14.05&&z>-801&&z<-339?y-.3:mix(y,road-.03,smooth((bank-23)/8)*close))-s
}
const exits=[0,Math.PI/2+.25,Math.PI,-Math.PI/2+.2]
function westBank(m:Brush,g:Grove){
  const room:Level=(x,z)=>{const r=toRiver(x,Math.min(z,-331));return z<-831?(x< -419?9:-1):!r.west?-1:z<-799||z>-342?9:r.bank-13.2}
  const carriage:Level=(x,z)=>Math.max(-Math.abs(fromOval(x,z)-oval.r)+4,x>oval.x&&x<-452.1?3.5-Math.abs(z+556):-9,...exits.slice(1).map(a=>{
    const u=(x-oval.x)*Math.cos(a)+(z-oval.z)*Math.sin(a),v=(z-oval.z)*Math.cos(a)-(x-oval.x)*Math.sin(a);return u>oval.r&&u<95?3.6-Math.abs(v):-9}))
  const local:Level=(x,z)=>Math.min(x+572,-425-x,z+625,-487-z)
  m.ground([-575,-422,-628,-484],3,(x,z)=>Math.min(room(x,z),local(x,z)+.01),(x,z)=>plain(x,z)-(carriage(x,z)>0?.22:0),(x,z)=>fromOval(x,z)<34||Math.abs(z+556)<11&&x<-452?0x99938a:toRiver(x,z).bank<34?0x9b9a68:0x97925f,'road')
  m.ground([-790,-250,-940,openedMarina?-400:-290],10,(x,z)=>Math.min(room(x,z),-local(x,z)+12),(x,z)=>plain(x,z)-(local(x,z)>0?.35:0),(x,z)=>chance(Math.floor(x/38)*13+Math.floor(z/29)*5)<.3?0x828c5a:chance(Math.floor(x/38)*7+Math.floor(z/29)*11)<.5?0xa39a78:0xaaa08a,'grass')
  m.ground([-603,-452,-656,-456],1.5,(x,z)=>Math.min(carriage(x,z),fromOval(x,z)-oval.r+4,99),()=>road-.02,0x4b4a49,'road')
  // The round lawn has a white kerb.
  const ring=Array.from({length:41},(_,i):Pair=>[oval.x+(oval.r-4)*Math.cos(i*Math.PI/20),oval.z+(oval.r-4)*Math.sin(i*Math.PI/20)])
  m.wall(ring,()=>road-.3,()=>road+.28,.3,white)
  m.ground([-518,-488,-571,-541],2,(x,z)=>oval.r-4.1-fromOval(x,z),(x,z)=>road+.12+.75*(1-(fromOval(x,z)/13)**2),lawn,'grass')
  for(let i=0;i<8;i++)m.block(-456-i*3.6,road-.01,-556,0,1,1.8,.015,.14,0xe8e4d8)
}
function ovalFronts(){
  const list:Front[]=[],base={y:road-.05,low:road-.7}
  for(const s of [-1,1])for(let k=0;k<2;k++)list.push({x:-460.5-k*10.4,z:-556+s*9.6,nx:0,nz:-s,width:10.35,h:k?7.6:4.8,seed:11+k*5+s*3,...base})
  // The corners look back at the bridge, so these houses have a second front.
  for(const s of [-1,1])list.push({x:-454.4,z:-556+s*14.3,nx:1,nz:0,width:8.1,h:4.8,seed:11+s*3+6,...base,low:road-3})
  const n=16,r=31
  for(let i=0;i<n;i++){
    const a=(i+.5)*2*Math.PI/n
    if(exits.some((e,j)=>Math.abs(Math.atan2(Math.sin(a-e),Math.cos(a-e)))<(j?.23:.6)))continue
    list.push({x:oval.x+r*Math.cos(a),z:oval.z+r*Math.sin(a),nx:-Math.cos(a),nz:-Math.sin(a),width:2*r*Math.tan(Math.PI/n)-.05,h:[7.5,4.9,8,7.3,11.2][i%5]!,seed:23+i*3,...base})
  }
  return list
}
function westTrees(m:Brush,g:Grove){
  const spots:readonly (readonly ['conifer'|'round'|'tall',number,number,number])[]=[['round',-503,-556,9],['round',-497,-562,6.5],['round',-509,-550,7],['conifer',-498,-549,9],['conifer',-509,-563,10],['round',-450.6,-568.2,5],['round',-450.4,-543.6,5.5]]
  spots.forEach(([k,x,z,h],i)=>g.tree(k,x,x>-460?plain(x,z):road+.4,z,h,i+700))
  // Gums and willows on top of the bank, open where they would hide the volcanoes.
  for(let i=0;i<74;i++){
    const z=mix(-800,-335,(i+.7*chance(i+11))/74),want=17+22*chance(i+23)
    if(Math.abs(z+556)<24)continue
    let x=-470
    for(let k=0;k<40;k++){const r=toRiver(x,z);x+=(r.west?r.bank-want:12)*.7}
    const up=z<-575,h=up?6+4*chance(i+5):11+8*chance(i+5)
    g.tree(i%5===0?'round':up&&i%2?'round':'tall',x,plain(x,z),z,i%5===0?6+3*chance(i):h,i+740,true)
  }
  const clear:Level=(x,z)=>Math.min(fromOval(x,z)-41,toRiver(x,z).bank-27,Math.abs(z+556)-17)
  for(const [j,[x,z0,z1,left]] of ([[-474,-690,-575,true],[-474,-538,-340,true],[-492,-690,-592,false],[-492,-520,-340,false],[-516,-700,-600,true],[-516,-512,-340,true],[-548,-650,-450,true],[-566,-650,-450,false]] as const).entries())
    terrace(m,[[x,z0],[x,z1]],{seed:1100+j*43,ground:plain,left,deep:9,clear,gaps:.45})
  for(let i=0;i<26;i++){const x=-640+165*chance(i+61),z=-700+370*chance(i+71);if(clear(x,z)>8)g.tree(i%3?'round':'tall',x,plain(x,z),z,7+6*chance(i),i+840,true)}
}

// ---- Up the river
/** North of La Marina. The valley floor rises at its far end, so the fields close the view. */
export const valley:Level=(x,z)=>{
  const y=land(x,Math.max(z,-829))
  return mix(y,road-1.5,smooth((-z-800)/62))
}
function upstream(m:Brush,g:Grove){
  const free=inside(outline)
  const room:Level=(x,z)=>{const r=toRiver(x,z);return Math.min(z<-831?99:r.west?-1:z<-799?99:r.bank-13,-free(x,z)-.35,-240.9-x,-652.5-z)}
  const field=(x:number,z:number)=>Math.floor((x*.8+z*.6)/27)*7+Math.floor((x*.6-z*.8)/34)*3
  m.ground([-420,-238,-940,-648],5,room,(x,z)=>valley(x,z)-(z>-656.3||z>-801&&toRiver(x,z).bank<14.05?.3:0),(x,z)=>toRiver(x,Math.max(z,-829)).bank<9?0x9b958b:[0x74804d,0x848a58,0x989168,0x6b7a49][Math.floor(4*chance(field(x,z)))]!,'grass')
  m.ground([-246,-129,-940,-718],12,()=>1,(x,z)=>mix(road-.4,road-1.5,smooth((-z-800)/62)),0x909661,'grass')
  const dry:Level=(x,z)=>Math.min(toRiver(x,z).bank-14,-649-z-15)
  // Houses among the fields, low enough to leave the horizon open.
  for(const [j,p] of ([[[-268,-684],[-262,-760]],[[-300,-700],[-275,-775]],[[-330,-735],[-300,-790]],[[-255,-700],[-248,-800]],[[-262,-858],[-160,-846]]] as readonly Pair[][]).entries())
    terrace(m,p,{seed:1500+j*47,ground:valley,left:false,deep:8.5,gaps:.6,clear:dry,floors:s=>chance(s+.7)<.6?1:2})
  for(let i=0;i<64;i++){
    const z=-668-172*chance(i+91),x=mix(-392,-246,chance(i+101)),{bank,west}=toRiver(x,z)
    if(west||bank<3)continue
    g.tree(bank<16||i%4?'round':'tall',x,valley(x,z),z,bank<16?3.5+3*chance(i):5+3.5*chance(i),i+900,true)
  }
  for(let i=0;i<26;i++){const x=-400+i*10.5,z=-826-34*chance(i+111);g.tree(i%3?'round':'tall',x,x<-330?plain(x,z):valley(x,z),z,6+4*chance(i+7),i+980,true)}
}

export function far(stone:MeshStandardMaterial):Group{
  const root=new Group(),m=[brush(),brush(),brush(),brush(),brush()] as const,g=[grove(),grove(),grove(),grove()] as const
  root.name='Riberas lejanas'
  westBank(m[0],g[0]);westTrees(m[0],g[0]);if(!openedMarina)avenue(m[1],g[1]);upstream(m[2],g[2])
  const rise=top(stone,m[3],g[3]);city(m[4])
  root.add(m[0].mesh('Ribera oeste · terreno y casas inventadas'),g[0].mesh('Ribera oeste · árboles'),...fronts(stone,'Óvalo · fachadas inventadas',ovalFronts()),
    ...(openedMarina?[]:[m[1].mesh('La Marina sur · vías y casas inventadas'),g[1].mesh('La Marina sur · árboles')]),m[2].mesh('Río arriba · campos y casas inventadas'),g[2].mesh('Río arriba · árboles'),
    m[3].mesh('Subida · terreno y casas inventadas'),g[3].mesh('Subida · árboles'),...rise,m[4].mesh('Ciudad · casas inventadas'))
  return root
}
