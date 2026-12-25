// MOD_03. The packages of this checkout and the file behind each public name.
import {existsSync,readFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'

/** @returns {{name:string,dir:string,manifest:any,entries:Record<string,string>}[]} `entries`: import name → absolute file */
export function packages(root){
  const base=join(root,'packages')
  if(!existsSync(base))return []
  return readdirSync(base,{withFileTypes:true}).filter(d=>d.isDirectory()&&existsSync(join(base,d.name,'package.json'))).map(d=>{
    const dir=join(base,d.name),manifest=JSON.parse(readFileSync(join(dir,'package.json'),'utf8'))
    return {name:manifest.name,dir,manifest,entries:Object.fromEntries(Object.entries(manifest.exports??{}).map(([at,file])=>[manifest.name+at.slice(1),join(dir,file)]))}
  }).sort((a,b)=>a.name<b.name?-1:1)
}
/** For Vite. Whole names only, so that a file inside a package is not reachable by its path. */
export const aliases=root=>packages(root).flatMap(p=>Object.entries(p.entries)).map(([name,replacement])=>({find:new RegExp('^'+name.replace(/[.*+?^${}()|[\]\\/]/g,'\\$&')+'$'),replacement}))
