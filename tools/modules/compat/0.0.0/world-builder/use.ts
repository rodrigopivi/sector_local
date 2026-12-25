// A program with types, as somebody wrote it for world-builder 0.0.0.
import {readPack,type Diagnostic} from 'gen-core'
import {buildStreets,buildWorld,cutLots,designHouse,formBlocks,placeHouse,sculptor,shapeHouse,shapeStreets,wallsOf,worldKinds,type Catalogue,type HouseRule,type Shapes,type Street,type Style,type World,type XYZ} from 'world-builder'

const road=(id:string,line:Street['line']):Street=>({id,line,road:5,walks:[1.5,1.5],surface:'cobble',walkSurface:'slab'})
const plan=buildStreets([road('north',[[0,-40,3],[50,-40,2]]),road('east',[[50,-40,2],[50,0,1]]),road('south',[[50,0,1],[0,0,2]]),road('west',[[0,0,2],[0,-40,3]])])
const style:Style={id:'cottage',floors:[1,2],storey:[2.7,3.1],bay:[2.4,3.4],door:{width:1,height:2.1},window:{width:1,height:1.2,sill:.9},walls:['lime','clay']}
const catalogue:Catalogue={styles:[style],seed:7,generator:1,pack:'old.town'},rule:HouseRule={wall:'blue'}
const [block]=formBlocks(plan),{lots,conflicts}=cutLots(block!,{width:9,depths:[10,7]})
const origin:XYZ=[0,0,0],shapes=sculptor(origin)
shapeStreets(shapes,plan)
lots.forEach((lot,i)=>shapeHouse(shapes,placeHouse(lot,designHouse({id:lot.id,walls:wallsOf(lot),...i?{}:{rule}},catalogue))))
const done:Shapes=shapes.finish()

const none:{readonly world:World|undefined,readonly diagnostics:readonly Diagnostic[]}=buildWorld(readPack({format:'world-pack/2',id:'a',revision:1,generator:1,seed:1},{'a.json':{records:[]}},worldKinds).pack!)
// @ts-expect-error a style needs walls
export const bad:Style={id:'a',floors:[1,1]}
console.log(JSON.stringify({lots:lots.map(l=>l.id),conflicts:conflicts.length,triangles:done.meshes.map(m=>[m.material,m.index.length/3]),empty:none.world?.lots.length??none.diagnostics.map(d=>d.code)}))
