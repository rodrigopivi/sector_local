// Shows the example town of world-builder. window.show(seed, change) draws it and gives its lots.
import * as T from 'three/webgpu'
import {readPack} from 'gen-core'
import {buildWorld,worldKinds} from 'world-builder'
import {showShapes} from '/src/engine/adapters/shapes.ts'
import head from '/packages/world-builder/example/pack.json'
import streets from '/packages/world-builder/example/streets.json'
import houses from '/packages/world-builder/example/houses.json'
const colors={cobble:0x77736c,slab:0xb8b0a2,lime:0xeee6d4,clay:0xd8a070,brick:0xa9573f,blue:0x5b86b5,roof:0x8a5a44,door:0x4b3526,window:0x2f4550,shop:0x5d7f86,balcony:0x3a3a3c}
const renderer=new T.WebGPURenderer({antialias:true});renderer.setSize(1280,720);renderer.shadowMap.enabled=true;document.body.append(renderer.domElement)
const scene=new T.Scene();scene.background=new T.Color(0xbfd4e6);scene.add(new T.HemisphereLight(0xffffff,0x8a7f70,1.6));const sun=new T.DirectionalLight(0xfff0d8,2.6);sun.position.set(-30,80,30);sun.target.position.set(25,16,-30);sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-70,right:70,top:70,bottom:-70,far:220});sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0015;sun.shadow.normalBias=.15;scene.add(sun,sun.target)
const paint=Object.fromEntries(Object.entries(colors).map(([k,color])=>[k,new T.MeshStandardMaterial({color,roughness:.9})])),camera=new T.PerspectiveCamera(50,16/9,.1,400);let shown=[]
// The protected lot. The game would put its landmark there.
const mark=new T.Mesh(new T.CylinderGeometry(3,4,12,20),new T.MeshStandardMaterial({color:0xf4f1ea}));mark.position.set(13,24.6,-19);mark.castShadow=true;scene.add(mark)
const ready=renderer.init()
window.show=async(seed,extra=[])=>{
  await ready;shown.forEach(s=>s.dispose())
  const {pack,diagnostics}=readPack({...head,seed},{s:streets,h:{records:[...houses.records,...extra]}},worldKinds),built=pack?buildWorld(pack):{diagnostics};if(!built.world)throw Error(JSON.stringify(built.diagnostics))
  shown=built.world.sectors.map(s=>showShapes(s.shapes,n=>paint[n]));shown.forEach(s=>scene.add(s.group));camera.position.set(-34,52,30);camera.lookAt(24,15,-26);for(let i=0;i<4;i++){await new Promise(requestAnimationFrame);await renderer.renderAsync(scene,camera)}
  return built.world.houses.map(h=>[h.id,h.design.style,h.design.floors,h.design.wall])
}
