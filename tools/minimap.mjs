// UI_04. Draws the round map from the floor and the walls of the game.
// node tools/minimap.mjs           writes src/cities/arequipa/minimap.png and .json
import {createServer} from 'vite'
import {crc32,deflateSync} from 'node:zlib'
import {writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'

/** One tone (UI_05). The numbers say how solid it is, from 0 to 255. The ground of the map shows through. */
export const TONES={building:0,street:255,garden:130,water:70}
/** Metres of a cell of the flood, and those of a picture element. */
const CELL=.5,SIZE=1
const AREA={x0:-900,x1:700,z0:-900,z1:500}
/** Nobody gets past the walls and barriers. They grow by the shoulders of the player. Low things do not count. */
function wall(b,ground){
  let low=Infinity
  for(const [u,v] of [[0,0],[b.w+.5,0],[-b.w-.5,0],[0,b.d+.5],[0,-b.d-.5]])low=Math.min(low,ground({x:b.x+u*b.c+v*b.s,z:b.z-u*b.s+v*b.c})??Infinity)
  return b.top-low>=.8
}

/** Everything one can reach on foot from the plaza, as a grid. */
export function reachable({ground,blocks,garden,water,deck,radius,starts}){
  const W=(AREA.x1-AREA.x0)/CELL,H=(AREA.z1-AREA.z0)/CELL
  const solid=new Uint8Array(W*H),seen=new Uint8Array(W*H)
  for(const b of blocks){
    if(!wall(b,ground))continue
    const w=b.w+radius,d=b.d+radius,r=Math.hypot(w,d)
    const i0=Math.max(0,Math.floor((b.x-r-AREA.x0)/CELL)),i1=Math.min(W-1,Math.ceil((b.x+r-AREA.x0)/CELL))
    const j0=Math.max(0,Math.floor((b.z-r-AREA.z0)/CELL)),j1=Math.min(H-1,Math.ceil((b.z+r-AREA.z0)/CELL))
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
      const dx=AREA.x0+(i+.5)*CELL-b.x,dz=AREA.z0+(j+.5)*CELL-b.z
      if(Math.abs(dx*b.c-dz*b.s)<w&&Math.abs(dx*b.s+dz*b.c)<d)solid[j*W+i]=1
    }
  }
  const queue=starts.map(p=>Math.floor((p.z-AREA.z0)/CELL)*W+Math.floor((p.x-AREA.x0)/CELL)),at=k=>({x:AREA.x0+(k%W+.5)*CELL,z:AREA.z0+(Math.floor(k/W)+.5)*CELL})
  for(const k of queue){if(solid[k])throw Error('A start lies in a wall: '+JSON.stringify(at(k)));seen[k]=1}
  while(queue.length){
    const k=queue.pop(),i=k%W,j=(k-i)/W
    if(garden(at(k)))seen[k]=2
    for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const u=i+di,v=j+dj,n=v*W+u
      if(u<0||v<0||u>=W||v>=H||seen[n]||solid[n])continue
      if(ground({x:AREA.x0+(u+.5)*CELL,z:AREA.z0+(v+.5)*CELL})===undefined)continue
      seen[n]=1;queue.push(n)
    }
  }
  for(let k=0;k<seen.length;k++)if(seen[k]!==1&&deck(at(k)))seen[k]=1
  // Benches, lamps, trees and tables are too small for a map.
  const known=new Uint8Array(W*H)
  for(let k=0;k<seen.length;k++){
    if(seen[k]||known[k])continue
    const piece=[k];known[k]=1
    for(let n=0;n<piece.length;n++){
      const i=piece[n]%W
      for(const m of [i?piece[n]-1:-1,i<W-1?piece[n]+1:-1,piece[n]-W,piece[n]+W])if(m>=0&&m<seen.length&&!seen[m]&&!known[m]){known[m]=1;piece.push(m)}
    }
    if(piece.length*CELL*CELL<40)for(const n of piece)seen[n]=garden(at(n))?2:1
  }
  // The square block of the fountain around its round water.
  for(let k=0;k<seen.length;k++){const p=at(k);if(!seen[k]&&Math.hypot(p.x,p.z)<16&&!water(p))seen[k]=1}
  let edge=false
  for(let k=0;k<seen.length;k++){
    if(seen[k]&&(k%W===0||k%W===W-1||k<W||k>=W*(H-1)))edge=true
    if(!seen[k]&&water(at(k)))seen[k]=3
  }
  if(edge)throw Error('The streets run out of the map: a wall is missing')
  return {seen,W,H}
}

/** The picture, cropped to what can be reached and a margin around it. */
export function picture({seen,W,H}){
  let i0=W,i1=0,j0=H,j1=0
  for(let k=0;k<seen.length;k++)if(seen[k]&&seen[k]<3){const i=k%W,j=(k-i)/W;i0=Math.min(i0,i);i1=Math.max(i1,i);j0=Math.min(j0,j);j1=Math.max(j1,j)}
  const n=SIZE/CELL,margin=30*n,snap=v=>Math.floor(v/n)*n
  i0=snap(Math.max(0,i0-margin));j0=snap(Math.max(0,j0-margin));i1=Math.min(W,i1+margin);j1=Math.min(H,j1+margin)
  const w=Math.floor((i1-i0)/n),h=Math.floor((j1-j0)/n),rows=Buffer.alloc((w*2+1)*h),kinds=[TONES.building,TONES.street,TONES.garden,TONES.water]
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    let sum=0
    for(let b=0;b<n;b++)for(let a=0;a<n;a++)sum+=kinds[seen[(j0+y*n+b)*W+i0+x*n+a]]
    rows[y*(w*2+1)+1+x*2]=255;rows[y*(w*2+1)+2+x*2]=Math.round(sum/n/n)
  }
  const chunk=(type,data)=>{
    const body=Buffer.concat([Buffer.from(type),data]),out=Buffer.alloc(body.length+8)
    out.writeUInt32BE(data.length);body.copy(out,4);out.writeUInt32BE(crc32(body),body.length+4)
    return out
  }
  const head=Buffer.alloc(13);head.writeUInt32BE(w);head.writeUInt32BE(h,4);head[8]=8;head[9]=4
  return {png:Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',head),chunk('IDAT',deflateSync(rows,{level:9})),chunk('IEND',Buffer.alloc(0))]),
    place:{x:AREA.x0+i0*CELL,z:AREA.z0+j0*CELL,width:w*SIZE,depth:h*SIZE}}
}

export async function city(){
  const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
  try{
    const {collisionLayout,groundSampler,radius,spawn}=await server.ssrLoadModule('/src/traversal.ts')
    const {portalDimensions}=await server.ssrLoadModule('/src/portalStairs.ts')
    const {surfaceAt}=await server.ssrLoadModule('/src/vehicles/surface.ts')
    const {onDeck,onArch,solid,toRiver}=await server.ssrLoadModule('/src/chili/layout.ts')
    const ground=groundSampler(),{blocks}=collisionLayout(portalDimensions.bays,portalDimensions.floor)
    // The bridges and the avenue below them have walls of their own. The map takes all, and lays the bridges on top.
    const more=[...solid.lower,...solid.arch].map(p=>({x:p.x,z:p.z,top:p.top,c:Math.cos(p.yaw),s:Math.sin(p.yaw),w:p.width/2,d:p.depth/2}))
    const avenue=[{x:-372,z:-450},{x:-496,z:70},{x:-360,z:-610}],fountain=9.5
    return {ground,blocks:[...blocks,...more],radius,starts:[spawn,...avenue],garden:p=>surfaceAt(p,ground(p)??0)==='grass',
      deck:p=>onDeck(p.x,p.z)||onArch(p.x,p.z),water:p=>Math.hypot(p.x,p.z)<fountain||p.x<-280&&toRiver(p.x,p.z).bank<0}
  }finally{await server.close()}
}

if(import.meta.url===pathToFileURL(process.argv[1]??'').href){
  const {png,place}=picture(reachable(await city())),at=new URL('../src/cities/arequipa/',import.meta.url)
  writeFileSync(new URL('minimap.png',at),png)
  writeFileSync(new URL('minimap.json',at),JSON.stringify(place)+'\n')
  console.log(png.length,'bytes',JSON.stringify(place))
}
