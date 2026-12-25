// Draws the invented town of the test twice: through the adapter, and as plain Three.js geometry with a normal of its own for each triangle.
import * as T from 'three/webgpu'
import {buildStreets,cutLots,designHouse,formBlocks,placeHouse,sculptor,shapeHouse,shapeStreets,wallsOf} from 'world-builder'
import {showShapes} from '/src/engine/adapters/shapes.ts'
const styles=[{id:'cottage',floors:[1,2],storey:[2.7,3.1],bay:[2.4,3.4],door:{width:1,height:2.1},window:{width:1,height:1.2,sill:.9},walls:['lime','clay']},
  {id:'arcade',floors:[2,3],storey:[3.6,4.2],bay:[3,3.8],least:8,door:{width:1.6,height:2.6},window:{width:1.2,height:1.9,sill:.7},shop:{share:.6,width:2.2,height:2.5,sill:.4},balconies:.5,walls:['brick']}]
const s=(id,line)=>({id,line,road:6,walks:[2,2],surface:'cobble',walkSurface:'slab'})
const colors={cobble:0x77736c,slab:0xb8b0a2,lime:0xeee6d4,clay:0xd8a070,brick:0xa9573f,roof:0x8a5a44,door:0x4b3526,window:0x2f4550,shop:0x5d7f86,balcony:0x3a3a3c}
window.run=async gl=>{
  const t0=performance.now(),plan=buildStreets([s('a',[[0,0,10],[70,0,14.9]]),s('b',[[70,0,14.9],[70,-60,14.9]]),s('c',[[0,-60,10],[30,-64,12],[70,-60,14.9]]),s('d',[[0,0,10],[0,-60,10]])]),{lots}=cutLots(formBlocks(plan)[0]),to=sculptor([35,12,-30])
  shapeStreets(to,plan);lots.forEach(l=>shapeHouse(to,placeHouse(l,designHouse({id:l.id,walls:wallsOf(l)},{styles,seed:11,generator:1,pack:'hill'}))))
  const shapes=to.finish(),milliseconds=performance.now()-t0
  const renderer=new T.WebGPURenderer({forceWebGL:gl,antialias:true});renderer.setSize(1280,720);renderer.shadowMap.enabled=true;await renderer.init();document.body.append(renderer.domElement)
  const scene=new T.Scene();scene.background=new T.Color(0xbfd4e6);scene.add(new T.HemisphereLight(0xffffff,0x8a7f70,1.6));const sun=new T.DirectionalLight(0xfff0d8,2.6);sun.position.set(-20,70,40);sun.target.position.set(35,12,-30);sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-60,right:60,top:60,bottom:-60,far:200});sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0015;sun.shadow.normalBias=.15;scene.add(sun,sun.target)
  const paint=Object.fromEntries(Object.entries(colors).map(([k,color])=>[k,new T.MeshStandardMaterial({color,roughness:.9})])),camera=new T.PerspectiveCamera(50,16/9,.1,400)
  const plain=()=>{const group=new T.Group();for(const m of shapes.meshes){const g=new T.BufferGeometry(),p=[];for(const v of m.index)p.push(...[0,1,2].map(k=>m.position[v*3+k]+shapes.origin[k]));g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals();const mesh=new T.Mesh(g,paint[m.material]);mesh.castShadow=mesh.receiveShadow=true;group.add(mesh)}return {group,dispose(){group.children.forEach(m=>m.geometry.dispose());group.removeFromParent()}}}
  const bytes=group=>group.children.reduce((n,m)=>n+Object.values(m.geometry.attributes).reduce((k,a)=>k+a.array.byteLength,m.geometry.index?.array.byteLength??0),0)
  const views={over:[[-14,44,34],[38,10,-26]],street:[[4,12.1,1.6],[60,14.5,-5]]},out={},facts={buildMilliseconds:Math.round(milliseconds*10)/10}
  // The renderer makes a shape of its own with the first picture. It does not count.
  for(let i=0;i<2;i++)await renderer.renderAsync(scene,camera)
  for(const [way,make] of [['adapter',()=>showShapes(shapes,n=>paint[n])],['plain',plain]]){
    const before=renderer.info.memory.geometries,made=make();scene.add(made.group);await renderer.compileAsync(scene,camera);const pictures={}
    for(const [name,[eye,look]] of Object.entries(views)){camera.position.set(...eye);camera.lookAt(...look);for(let i=0;i<3;i++)await renderer.renderAsync(scene,camera);const c=document.createElement('canvas');c.width=renderer.domElement.width;c.height=renderer.domElement.height;const x=c.getContext('2d');x.drawImage(renderer.domElement,0,0);pictures[name]=c.toDataURL('image/png');out[way]??={};out[way][name]=x.getImageData(0,0,c.width,c.height).data;facts[way+' '+name]={draws:renderer.info.render.drawCalls,triangles:renderer.info.render.triangles}}
    facts[way]={meshes:made.group.children.length,bytes:bytes(made.group),geometries:renderer.info.memory.geometries-before,pictures};made.dispose();await renderer.renderAsync(scene,camera);facts[way].left=renderer.info.memory.geometries-before
  }
  facts.difference=Object.fromEntries(Object.keys(views).map(v=>{const a=out.adapter[v],b=out.plain[v];let most=0,many=0;for(let i=0;i<a.length;i+=4){const d=Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]));most=Math.max(most,d);if(d>2)many++}return [v,{largest:most,pixelsOver2:many,of:a.length/4}]}))
  return facts
}
