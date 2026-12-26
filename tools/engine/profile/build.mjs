// Production build with source maps, for measuring only. Hands the game's objects to the page as __game.
//   node tools/engine/profile/build.mjs DIST [ROOT]
import {resolve} from 'node:path';import {pathToFileURL} from 'node:url'
export function expose(){
  const swap=(c,a,b)=>{if(!c.includes(a))throw Error('missing '+a);return c.replace(a,b)}
  return {name:'measure',enforce:'pre',transform(c,id){
    // ?measure asks Three for the times of the graphics chip. The game itself has no such switch.
    if(/src\/renderer\.ts$/.test(id)&&!c.includes('trackTimestamp'))return {code:swap(c,'forceWebGL, antialias }',"forceWebGL, antialias, trackTimestamp:new URLSearchParams(location.search).has('measure') }"),map:null}
    if(!/arequipa\/start\.ts$/.test(id))return
    // ?cap=off draws as often as it can. The clock of the game then follows the real one.
    c=swap(c,'framePacer(touch.matches?30:60)',"(new URLSearchParams(location.search).get('cap')==='off'?((p:any)=>({step(ms:number){const d=p===undefined?0:(ms-p)/1000;p=ms;return d},reset(){p=undefined}}))(undefined):framePacer(touch.matches?30:60))")
    // One line, so that the line numbers of the source maps stay right.
    // Versions before MOD_22 also drew for the shop encounter.
    const older="lighting.render(moved||framing?'moving':false)",call=c.includes(older)?older:"lighting.render(moved?'moving':false)"
    const args=call.slice('lighting.render('.length,-1)
    return {code:swap(c,call,`;(window as any).__game??={renderer,scene,walk,residents,camera,lighting,flocks,traffic,audio,streaming,data,get visitor(){return visitor}};{const own=(window as any).__frame,turned=own?.(camera);if(turned)updateDetail(camera);lighting.render(own?(turned?'moving':false):${args});(window as any).__after?.()}`),map:null}
  }}
}
export async function make(dist,root=process.cwd()){
  const {build}=await import('vite')
  await build({root:resolve(root),plugins:[expose()],build:{outDir:resolve(dist),emptyOutDir:true,sourcemap:true,chunkSizeWarningLimit:1e5},logLevel:'error'})
}
if(import.meta.url===pathToFileURL(process.argv[1]).href){await make(process.argv[2]??'qa-output/ENG_01/dist',process.argv[3]);console.log('built')}
