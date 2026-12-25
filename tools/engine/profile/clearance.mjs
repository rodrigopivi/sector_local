// How much of the search for the nearest obstacle of a resident is needed. The same questions, with all obstacles and with a coarse grid.
//   node tools/engine/profile/clearance.mjs DIST
// The grid here is only a limit for ENG_06. It answers exactly up to `reach` metres, which covers every limit in src/pedestrians.ts.
import {calmly,serve,launch,open,save,about} from './open.mjs'
const [dist='qa-output/ENG_01/dist']=process.argv.slice(2)
const out=await calmly(async()=>{
  const site=await serve(dist),b=await launch()
  try{
    const {page}=await open(b,site.url+'?play&quality=high')
    return {info:await about(b),...await page.evaluate(async()=>{
      const {people,blocks}=__game.residents,feet=__game.walk.feet,reach=.5,cell=4,wait=()=>new Promise(r=>setTimeout(r,60))
      const distance=(list,x,z)=>{let best=Infinity;for(const b of list){const dx=x-b.x,dz=z-b.z,u=b.c*dx-b.s*dz,v=b.s*dx+b.c*dz,du=Math.abs(u)-b.w,dv=Math.abs(v)-b.d;if(du>=best||dv>=best)continue;if(du<=0&&dv<=0)return 0;best=Math.min(best,Math.hypot(Math.max(0,du),Math.max(0,dv)))}return best}
      const grid=new Map(),key=(i,j)=>i*8192+j,none=[]
      const build=()=>{grid.clear();for(const b of blocks){const w=Math.abs(b.c)*b.w+Math.abs(b.s)*b.d+reach,d=Math.abs(b.s)*b.w+Math.abs(b.c)*b.d+reach;for(let i=Math.floor((b.x-w)/cell);i<=Math.floor((b.x+w)/cell);i++)for(let j=Math.floor((b.z-d)/cell);j<=Math.floor((b.z+d)/cell);j++){const k=key(i,j);(grid.get(k)??grid.set(k,[]).get(k)).push(b)}}}
      const near=(x,z)=>distance(grid.get(key(Math.floor(x/cell),Math.floor(z/cell)))??none,x,z)
      const a=performance.now();build();const built=performance.now()-a
      const ask=[];for(let r=0;r<20;r++)for(const p of people)ask.push([p.x+(r%5-2)*.2,p.z+(r%3-1)*.2])
      const time=async f=>{const t=[];for(let r=0;r<12;r++){const s=performance.now();let n=0;for(const [x,z] of ask)n+=f(x,z)<.3?1:0;t.push((performance.now()-s)*1000/ask.length);await wait();void n}return +t.slice(4).sort((x,y)=>x-y)[4].toFixed(3)}
      const all=await time((x,z)=>distance(blocks,x,z)),few=await time(near)
      let wrong=0;for(const [x,z] of ask){const p=distance(blocks,x,z),q=near(x,z);if(Math.min(p,reach)!==Math.min(q,reach)&&Math.abs(Math.min(p,reach)-Math.min(q,reach))>1e-9)wrong++}
      const far=people.map(p=>Math.hypot(p.x-feet.x,p.z-feet.z)),here=m=>far.filter(d=>d<=m).length
      return {people:people.length,obstacles:blocks.length,peopleWithin:{50:here(50),110:here(110),140:here(140),170:here(170)},microsecondsPerQuestion:{all,grid:few},buildMs:+built.toFixed(2),questions:ask.length,differentAnswers:wrong}
    })}
  }finally{await b.close();await site.close()}
})
console.log(JSON.stringify(out),save('clearance',{what:'nearest obstacle',...out}))
