// Exact tie-ins read from the game code. No browser, no graphics card.
// node references/expansion/jerusalen/game.mjs [OUT.json]
import {writeFileSync} from 'node:fs'
import {createServer} from 'vite'
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},
  appType:'custom',logLevel:'error',optimizeDeps:{noDiscovery:true}})
const get=f=>server.ssrLoadModule('/src/'+f)
const r=v=>Math.round(v*1000)/1000
try{
  const {market}=await get('mercaderes/route.ts')
  const {clearWidth}=await get('mercaderes/layout.ts')
  const {district}=await get('sanFrancisco/contracts.ts')
  const {groundSampler}=await get('traversal.ts')
  const {estimates}=await get('plaza.ts')
  const floor=groundSampler(estimates),y=(x,z)=>r(floor({x,z}))
  const j=market.crossings[0],moral=district.crossings.find(c=>c.id==='moral')
  const rail=j.returns[0],east=moral.closures[1],cross=district.profile.cross.Moral
  const front=x=>r(market.section(x).north)
  const out={note:'Read from the game code. Metres. Heights are the game’s own estimates, not measurements.',
    mercaderes:{rail:{axis:'z',at:r(rail.at),lo:r(rail.lo),hi:r(rail.hi)},
      walls:{west:[[r(j.x0),front(j.x0)],[r(j.x0),r(rail.at)]],east:[[r(j.x1),front(j.x1)],[r(j.x1),r(rail.at)]]},
      axis:[r(j.x),r(j.z)],cycle:j.cycle,sidewalk:clearWidth,roadHalf:r(j.x-j.x0-clearWidth),
      height:{road:y(j.x,rail.at+.1),besideWall:y(j.x0+.5,rail.at+.1)}},
    moral:{rail:{axis:'x',at:r(east.at),lo:r(east.lo),hi:r(east.hi)},
      walls:{plaza:[[r(moral.corners[1].building.x),r(moral.zone.z1)],[r(east.at),r(moral.zone.z1)]],
        far:[[r(moral.corners[3].building.x),r(moral.zone.z0)],[r(east.at),r(moral.zone.z0)]]},
      axis:[66,r(moral.z)],sidewalk:cross.walk,roadHalf:r(cross.width/2-cross.walk),backdropFace:r(east.at+5.5),
      traffic:moral.traffic.direction.x<0?'west':'east',
      height:{road:y(east.at-.1,moral.z),besideWall:y(east.at-.1,moral.zone.z1-.5)}},
    grades:{'San Francisco, passage to Moral':district.profile.grade['passage-moral'],
      'San Francisco, Moral to Ugarte':district.profile.grade['moral-ugarte'],
      'San Francisco, Ugarte to Zela':district.profile.grade['ugarte-zela'],
      'Moral between Santa Catalina and San Francisco':Math.round((y(0,moral.z)-y(-40,moral.z))/34*1e4)/1e4,
      'Mercaderes':r((y(300,-63.4)-y(90,-64.6))/210)}}
  writeFileSync(process.argv[2]??new URL('game.json',import.meta.url),JSON.stringify(out,null,1)+'\n')
}finally{await server.close()}
