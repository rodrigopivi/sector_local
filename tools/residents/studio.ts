// Authoring preview only. Uses the same portrait, fit and rig as the game.
import {
  Color, DirectionalLight, DoubleSide, HemisphereLight, Matrix4, MeshStandardMaterial, PerspectiveCamera,
  Scene, Skeleton, SkinnedMesh, SRGBColorSpace, TextureLoader,
} from 'three/webgpu'
import { createRenderer } from '../../src/renderer'
import { customize, facialKeys, FACES, limits, looks, plazaBuilds, type Build } from '../../src/residentLooks'
import { residentMesh } from '../../src/pedestrians'
import * as M from '../../src/residents/model'

const canvas=document.querySelector('canvas')!,menu=document.querySelector('select')!
const code=document.querySelector('textarea')!,turn=document.querySelector('footer input') as HTMLInputElement
const el=(id:string)=>document.getElementById(id)!
const renderer=await createRenderer(canvas,true)
const camera=new PerspectiveCamera(28,1,.02,12),scene=new Scene()
scene.background=new Color(0xe5dfd5)
scene.add(new HemisphereLight(0xfffaff,0xaca39a,1.65))
const key=new DirectionalLight(0xffedda,2.5)
key.position.set(-3,4,-5)
scene.add(key)
const texture=async(url:string)=>{
  const map=await new TextureLoader().loadAsync(url)
  map.colorSpace=SRGBColorSpace
  map.anisotropy=4
  return map
}
const [data,skin,clothes]=await Promise.all([
  fetch(M.DATA_URL).then(r=>r.arrayBuffer()).then(M.parse),texture(M.FACES_URL),texture(M.CLOTHES_URL),
])
const materials=[new MeshStandardMaterial({map:skin,roughness:.77}),
  new MeshStandardMaterial({map:clothes,roughness:.86,vertexColors:true,side:DoubleSide,alphaTest:.3})]
const cast=looks(FACES.length,10,{}).sort((a,b)=>a.face-b.face)
const preset=(i:number)=>({...plazaBuilds[FACES[i]!.id]})
const edits:Build[]=cast.map((_,i)=>preset(i))
for(const l of cast)menu.add(new Option('Retrato '+FACES[l.face]!.id+' · '+l.age+' años',String(l.face)))
const names={height:'Estatura',weight:'Peso',muscle:'Musculatura',proportions:'Proporciones',
  jaw:'Mandíbula',nose:'Nariz',mouth:'Boca',chin:'Mentón',eyeSpacing:'Entre ojos'}
let mesh:SkinnedMesh|undefined,close=false,pending=false,configuration=""
function draw(){
  const i=menu.selectedIndex,l=customize(cast[i]!,edits[i]!)
  const entry='"'+FACES[l.face]!.id+'": '+JSON.stringify(edits[i])+','
  if(!mesh || entry!==configuration){
    configuration=entry
    if(mesh){
      mesh.removeFromParent()
      mesh.geometry.dispose()
      mesh.skeleton.dispose()
    }
    const {rig,geometry}=residentMesh(data,l)
    mesh=new SkinnedMesh(geometry,materials)
    mesh.add(rig.root)
    mesh.bind(new Skeleton(rig.bones),new Matrix4())
    mesh.frustumCulled=false
    rig.root.scale.setScalar(l.height/1.75)
    for(const limb of rig.limbs){
      limb.arm.rotation.set(.05,0,limb.s*(.1+.1*Math.max(0,l.shape.weight-.4)))
      limb.elbow.rotation.set(.12,0,0)
    }
    scene.add(mesh)
  }
  mesh.skeleton.bones[0]!.rotation.y=Number(turn.value)*Math.PI/180
  const w=canvas.clientWidth,h=canvas.clientHeight
  renderer.setDrawingBufferSize(w,h,Math.min(2,devicePixelRatio))
  camera.aspect=w/h
  const y=close?l.height*(l.age<13?.91:.927):.90
  camera.position.set(0,y,-Math.max(close?1.02:4.65,(close?.7:1.95)/camera.aspect))
  camera.lookAt(0,y,0)
  camera.updateProjectionMatrix()
  renderer.render(scene,camera)
  document.querySelector('footer output')!.textContent=turn.value+'°'
  code.value=entry
  canvas.dataset.ready='1'
}
function refresh(){
  if(pending)return
  pending=true
  requestAnimationFrame(()=>{pending=false;draw()})
}
function controls(){
  const i=menu.selectedIndex,l=customize(cast[i]!,edits[i]!)
  el('controls').replaceChildren()
  const clothes=document.createElement('select')
  clothes.setAttribute('aria-label','Vestuario')
  for(const [key,name] of Object.entries({plain:'Conjunto básico',bands:'Franjas',diamonds:'Rombos',scarf:'Bufanda',pack:'Mochila'}))
    clothes.add(new Option(name,key))
  clothes.value=l.style
  clothes.onchange=()=>{edits[i]!.style=clothes.value as typeof l.style;refresh()}
  el('controls').append(clothes)
  for(const k of Object.keys(limits) as (keyof typeof limits)[]){
    if(l.age<13 && ['weight','muscle','proportions'].includes(k))continue
    if(k==='height'||k==='jaw'){
      const h=document.createElement('h2')
      h.textContent=k==='height'?'Complexión':'Rasgos'
      el('controls').append(h)
    }
    const row=document.createElement('label'),input=document.createElement('input'),out=document.createElement('output')
    const v=k==='height'?l.height:k==='weight'||k==='muscle'||k==='proportions'?l.shape[k]:l.features[facialKeys.indexOf(k)]!
    input.type='range';input.name=k;input.min=String(limits[k][0]);input.max=String(limits[k][1]);input.step='.01'
    if(l.age<13 && k==='height'){input.min='1.20';input.max='1.50'}
    input.value=v.toFixed(2)
    const display=()=>{out.value=Number(input.value).toFixed(2)+(k==='height'?' m':'')}
    display()
    input.oninput=()=>{edits[i]![k]=Number(input.value);display();refresh()}
    row.append(names[k],input,out)
    el('controls').append(row)
  }
  refresh()
}
menu.onchange=controls
el('reset').onclick=()=>{edits[menu.selectedIndex]=preset(menu.selectedIndex);controls()}
for(const id of ['body','face'])el(id).onclick=()=>{
  close=id==='face'
  for(const key of ['body','face'])el(key).setAttribute('aria-pressed',String(id===key))
  refresh()
}
el('copy').onclick=async()=>{
  code.select()
  try{await navigator.clipboard.writeText(code.value);el('copy').textContent='Copiado'}
  catch{el('copy').textContent='Seleccionado · ⌘/Ctrl+C'}
  setTimeout(()=>el('copy').textContent='Copiar configuración',1500)
}
turn.oninput=refresh
new ResizeObserver(refresh).observe(canvas)
controls()
