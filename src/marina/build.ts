// ENV_87 • What stands along La Marina between Ugarte and Puente Bolognesi:
// the hillside with its houses, the low wall, trees, the far end of the avenue
// and the city on the west bank.
//
// Roads and the river follow the map (© OpenStreetMap contributors, ODbL).
// Every building and tree is INVENTED and all heights are estimates.
import {Group} from 'three/webgpu'
import {behind as olderFronts,street} from '../bolivar/layout'
import {behind as dataFronts} from '../dataStreets/layout'
import {avenueHeight,avenueStreet,land,lines,near,parkRuns,southEnd,toRiver,widths,type Line,type Pair} from '../chili/layout'
import {beside,brush,chance,earth,grove,inside,limit,mix,terrace,type Brush,type Grove,type Level} from '../chili/park'
import {southPlain} from '../chili/far'
import {kerbs} from './climbs'
import {bridgeLevel,brink,ways} from './plan'
export {bridgeLevel}

/** Metres behind the nearest front, of the older streets and of those from data. */
const behind=(x:number,z:number)=>Math.min(olderFronts(x,z),dataFronts(x,z))
/** North, south and the last row of houses. */
const north=-401,south=138,last=168
const xAt=(line:readonly (readonly number[])[],z:number)=>{
  const i=Math.max(1,line.findIndex(p=>p[1]!>=z)<0?line.length-1:line.findIndex(p=>p[1]!>=z)),a=line[i-1]!,b=line[i]!
  return a[0]!+(b[0]!-a[0]!)*(z-a[1]!)/(b[1]!-a[1]!)
}
const middle=(line:Line,z:number)=>xAt(lines[line].filter(p=>p[1]>-481||line==='east'&&p[1]>-490),z)
/** The empty lot of the map between Moral and San Agustín. */
const lot=inside([...ways.moral.slice(0,-1),[-388,-200],[-420,-153],[-440,-104],...ways.agustin.slice(0,-1).reverse()] as Pair[])

function hillside(m:Brush,g:Grove){
  const free:Level=(x,z)=>{const E=near('east',x,z);return Math.min(E.side>0?E.d-widths.park-.02:-1,behind(x,z)-.25,-251.8-x)}
  m.ground([-500,-251,north,-90],4,free,land,(x,z)=>lot(x,z)>0&&chance(Math.floor(x/9)*7+Math.floor(z/8)*3)<.4?0x9b9a68:earth,'road')
  m.ground([-500,-251,-90,last+12],5,free,(x,z)=>land(x,z)-.02,earth,'road') // Below the end of the first grid, which reaches a metre further (ENV_90).
  // The big squares cut off sharp corners. A band of earth under every edge closes what they leave open (ENV_89).
  const wide=1.5,band:Level=(x,z)=>{const E=near('east',x,z);return Math.min(E.side>0?E.d-widths.park+wide:-1,behind(x,z)+wide,-251.8-x,6-free(x,z))}
  m.ground([-500,-251,north,last+12],3.2,band,(x,z)=>Math.min(land(x,z),behind(x,z)<.3?street(x,z):Infinity,near('east',x,z).d<widths.park+.3?avenueStreet(x,z):Infinity)-.2,earth,'road')
  // Rows that face the river, one above the other. The houses of the streets stand up to 8 m deep.
  const edge=(z:number)=>xAt(brink.map(([x,z])=>[x,z]),z)
  const clear:Level=(x,z)=>Math.min(behind(x,z)-8.6,edge(z)-1-x,free(x,z)-1,-lot(x,z)-1,z<north+1?-1:1)
  const row=lines.east.filter(p=>p[1]>-420).map(([x,z]):Pair=>[x,z])
  for(let i=0;i<13;i++)terrace(m,beside(row,10.4+i*15.5),{seed:1700+i*37,ground:land,left:false,fine:i<2,clear,deep:9.4,gaps:i?.14:.08})
  const front=beside(row,7.8)
  let k=0
  for(const [x,z] of spots(front,9.5))if(clear(x,z)>-1.5&&behind(x,z)>1.5||lot(x,z)>-2&&behind(x,z)>2)g.tree('round',x,land(x,z),z,4.4+1.5*chance(k+9),k+++1200,true)
  // Dry shrubs on the lot.
  for(let i=0;i<70;i++){const x=mix(-430,-256,chance(i+1300)),z=mix(-196,-76,chance(i+1400));if(lot(x,z)>7)g.tree('round',x,land(x,z)-.4,z,1.5+1.3*chance(i),i+1500,true)}
}
function spots(path:readonly Pair[],step:number):Pair[]{
  const out:Pair[]=[]
  let s=0
  for(let i=1;i<path.length;i++){
    const a=path[i-1]!,b=path[i]!,l=Math.hypot(b[0]-a[0],b[1]-a[1])
    for(;s<l;s+=step)out.push([mix(a[0],b[0],s/l),mix(a[1],b[1],s/l)])
    s-=l
  }
  return out
}
/** The low wall of ENV_79 on the side of the hill, open at the three streets. */
function walls(m:Brush){for(const run of parkRuns){const line=[...run].reverse().filter(p=>p[1]>-482);if(line.length>1)limit(m,line,avenueHeight)}}

/** Past the south rail both roads go on as mapped, and houses close the view. */
function beyond(m:Brush,g:Grove){
  const n=16,zs=Array.from({length:n+1},(_,i)=>mix(southEnd,south,i/n)),half=widths.road,out=half+.14
  const strip=(a:(z:number)=>number,b:(z:number)=>number,level:Level,tint:number,kind:'road'|'wall',lift=0,only:(i:number)=>boolean=()=>true)=>{
    for(let i=1;i<=n;i++)if(only(i)){
      const p=(f:(z:number)=>number,z:number)=>[f(z),level(f(z),z)+lift,z] as const
      m.face([p(a,zs[i-1]!),p(a,zs[i]!),p(b,zs[i]!),p(b,zs[i-1]!)],tint,kind)
    }
  }
  const at=(line:Line,by:number)=>(z:number)=>middle(line,z)+by,W=(by:number)=>at('west',by),E=(by:number)=>at('east',by)
  for(const r of [W,E]){
    strip(r(-half),r(half),avenueStreet,0x4b4a49,'road')
    strip(r(-half),r(-out),avenueHeight,0x99938a,'road');strip(r(half),r(out),avenueHeight,0x99938a,'road')
    strip(r(-.07),r(.07),avenueStreet,0xd8d5cb,'wall',.02,i=>i%2===0)
    for(const u of [.22-half,half-.22])strip(r(u-.05),r(u+.05),avenueStreet,0xc99b2e,'wall',.015)
  }
  strip(W(-widths.river-.1),W(-out),avenueHeight,0x99938a,'road');strip(W(out),E(-out),avenueHeight,0x646b40,'road');strip(E(out),E(widths.park+.1),avenueHeight,0x99938a,'road')
  // La Marina bends away behind a last row of houses.
  const low:Level=(x,z)=>z>south-.5?avenueStreet(x,south)-.02:land(x,z)
  terrace(m,[[-512,last-12],[-470,last-12]],{seed:2177,ground:low,left:true,fine:true,deep:10,gaps:0,floors:s=>chance(s+.7)<.5?2:3})
  m.ground([-514,-478,south-1,last+8],5,()=>1,low,earth,'road')
  for(let i=0;i<9;i++)g.tree(i%2?'round':'tall',-514+i*5.6,low(-514+i*5.6,last-17),last-17,6+4*chance(i+1617),i+2680,true)
}
function median(g:Grove){
  let i=0
  for(let z=-470;z<south;z+=8.5,i++){
    if(Math.abs(z-53)<9)continue
    const x=(middle('west',z)+middle('east',z))/2
    if(middle('east',z)-middle('west',z)>9.6)g.tree('round',x,avenueHeight(x,z),z,3.6+1.3*chance(i+2013),i+2640,true)
  }
}

/** Alameda Pardo behind the last rail, and houses above the west bank down to it. */
function westSide(m:Brush,g:Grove){
  m.ground([-790,-425,-400,190],9,(x,z)=>{const r=toRiver(x,z);return !r.west?-1:z>149?9:r.bank-13.2},(x,z)=>southPlain(x,z)-.06,(x,z)=>chance(Math.floor(x/38)*13+Math.floor(z/29)*5)<.3?0x828c5a:chance(Math.floor(x/38)*7+Math.floor(z/29)*11)<.5?0xa39a78:0xaaa08a,'grass')
  const clear:Level=(x,z)=>Math.min(toRiver(x,z).bank-26,z>34&&z<66&&x>-608?-1:1),deck=()=>bridgeLevel+1.72
  for(const [z,left,seed] of [[41,true,2301],[58.6,false,2341]] as const)terrace(m,[[-555,z],[-604,z-2]],{seed,ground:deck,left,fine:true,deep:9,gaps:0})
  terrace(m,[[-607,70],[-607,28]],{seed:2377,ground:deck,left:true,fine:true,deep:9,gaps:0})
  for(const [j,by] of [30,47,64,86,112].entries()){
    const line=Array.from({length:14},(_,i):Pair=>{const z=-330+i*36;let x=-640;for(let k=0;k<50;k++){const r=toRiver(x,z);x+=(r.west?r.bank-by:14)*.7}return [x,z]})
    terrace(m,line,{seed:2400+j*41,ground:southPlain,left:true,fine:j===0,deep:9,clear,gaps:.3})
  }
  for(let i=0;i<64;i++){
    const z=mix(-332,150,(i+.7*chance(i+2511))/64),want=16+10*chance(i+2523)
    if(Math.abs(z-51)<17)continue
    let x=-640
    for(let k=0;k<50;k++){const r=toRiver(x,z);x+=(r.west?r.bank-want:14)*.7}
    g.tree(i%3===0?'round':'tall',x,southPlain(x,z),z,i%3===0?6+3*chance(i):9+6*chance(i+5),i+2740,true)
  }
}

export function marinaSouth():Group{
  const root=new Group(),m=[brush(),brush()] as const,g=[grove(),grove()] as const
  root.name='La Marina a Bolognesi'
  hillside(m[0],g[0]);kerbs(m[0]);walls(m[0]);median(g[0]);beyond(m[0],g[0]);westSide(m[1],g[1])
  root.add(m[0].mesh('Ladera de La Marina · casas inventadas',true),g[0].mesh('Ladera de La Marina · árboles',true),m[1].mesh('Orilla oeste · casas inventadas'),g[1].mesh('Orilla oeste · árboles'))
  return root
}
