import {localize,text} from './language'
import {cathedralLift} from './elevations'
import { barrierLimit } from './barriers'
import { MathUtils, Vector3, type Matrix4, type PerspectiveCamera } from 'three/webgpu'
import plan from '../tasks/evidence/REF_01/plan.json'

const paths = plan.paths
const inbound = (points:number[][]) => [...points].reverse()
const studies:Record<string,[number,number,number,number,number,number]>={
  'Misti':[-54,8.55,32,1.29,20,-72],
  'Chachani':[-36,8.55,54,-78.5,17,-72],
  'Pichu Pichu':[-54,8.55,11,65,15,-13.2],
  'Jardines':[-16.5,1.65,-12.1,0,3.06,0],
  'Paseo':[.6,1.65,32,5,2.64,15],
  'Alameda':[21,1.65,40.8,9,2.35,34],
  'Tuturutu':[.2,7.76,1.99,0,7.62,0],
  'Trompeta':[1.16,8.14,1.17,0,7.91,.12],
  'Cascadas':[10.8,1.65,6.3,0,3.87,0],
  'Calle Flores':[59,1.65,-38,57,5.15,6],
  'Galería municipal':[-31,8.55,58.33,26,9.18,59.3],
  'Bandera':[13,1.65,43,6,13,56],
  'Bóvedas':[-58.2,1.75,18,-58.67,5.08,-26],
  'Fachada':[63,1.65,-24,10,21,-72],
  'Campanario':[-16,1.65,-44,32,16,-72],
  'Pórtico':[7,1.65+cathedralLift,-60,6,5.4,-72],
  'Soportales':[-45,1.65,-31,-56,6,-11],
  'Torre y pileta':[1.85,1.65,14.8,-.66,4.64,0],
  'Vista alta':[61,7.5,9,8,15,-72],
}
// End elevations and an oblique threshold study, outside the standard tour.
if(typeof location!=='undefined' && new URLSearchParams(location.search).has('arcadeDepth')){
  Object.assign(studies,{
    'San Agustín norte':[-48,1.65,-69,-67,6,-56],
    'San Agustín sur':[-48,1.65,54,-66,5.7,43],
    'Flores norte':[57,1.65,-68,76,6,-56],
    'Flores sur':[59,1.65,56,75,5.6,48],
    'Municipal oeste':[-54,1.65,47,-44,5.6,65],
    'Municipal este':[64,1.65,49,58,5.6,66],
    'Cubiertas':[-24,38,-67,-66,6,-36],
    'Umbral':[-58.3,1.65,-9.1,-62,1.9,-5.9],
  })
}
if(typeof location!=='undefined' && new URLSearchParams(location.search).has('weatherAudit')){
  Object.assign(studies,{
    Noroeste:[-47,1.65,-57,-60,1.15,-72],
    Noreste:[56,1.65,-56,69,1.15,-71],
    Suroeste:[-45,1.65,40,-57,1.15,55],
    Sureste:[56,1.65,44,68,1.15,57],
  })
}
if(typeof location!=='undefined' && new URLSearchParams(location.search).has('sceneryAudit')){
  Object.assign(studies,{
    'Arcos de Flores':[56,1.65,-7,66,5.8,-1],
    'Arcos municipales':[11,1.65,45,4,6.3,57],
    'Arcos de San Agustín':[-48,1.65,-3,-56,5,-10],
    'Losas de San Agustín':[-55,1.65,-3,-58,.2,-6],
    Adoquines:[54,1.65,-32,54,0,-29.9],
    Juntas:[54,1.65,-31.5,54,0,-29.4],
  })
  for(let cm=0;cm<=10;cm++){
    const z=-3+cm/100
    studies['Junta '+cm]=[-48,1.65,z,-56,5,z-7]
  }
}
// Telephoto study from the path, offset enough to see the bell in profile.
if(typeof location!=='undefined' && new URLSearchParams(location.search).has('fountainAudit')){
  Object.assign(studies,{
    Bronce:[-1.65,1.65,9.65,0,7.61,0],
    Caída:[4.4,1.65,7.6,0,3.1,0],
  })
}
const cathedralViews:typeof studies={
  Nave:[-29,2.08,-12,25,10,-12],
  Altar:[23,2.08,-11,41,7.13,-12],
  'Órgano':[-26,2.08,-12,-41,7.35,-12],
  'Arco oeste':[-59,1.65,18,-44,9,6],
  'Torre':[14,1.65,30,26,31,-3.14],
  'Puerta oeste':[-38,1.65,8,-38,3,0],
  'Puerta este':[38,1.65,8,38,3,0],
}
// Extra local camera positions only for matched interior lighting comparisons.
if(typeof location!=='undefined' && new URLSearchParams(location.search).has('naveAudit')){
  Object.assign(cathedralViews,{
    Piso:[-19,2.08,-12,-12,.43,-12],
    Izquierda:[-19,2.08,-12.85,-12,.43,-12.85],
    Avance:[-16,2.08,-12.85,-9,.43,-12.85],
    Derecha:[-19,2.08,-11.15,-12,.43,-11.15],
    Santuario:[28,2.08,-15.1,40,5.7,-12],
  })
}
const views = [
  { label:'Apertura', pose:'A', route: inbound(paths[967346769]) },
  { label:'Catedral', pose:'A', route:[[0,38],[0,14]] },
  { label:'San Agustín', pose:'C', route:inbound(paths[967346767]) },
  { label:'Flores', pose:'B', route:inbound(paths[967346775]).concat([[13.8,-13.4]]) },
  { label:'Municipalidad', pose:'F', route:paths[967346766].slice(0,3) },
  { label:'Pileta', pose:'E' },
  { label:'Galería', pose:'G' },
  { label:'Esquina', pose:'D' },
  ...['Ingreso',...Object.keys(cathedralViews)].map(label=>({label,pose:'A',route:undefined})),
  ...Object.keys(studies).map(label=>({label,pose:'A',route:undefined})),
]

export function setupTour(camera:PerspectiveCamera, frame:Matrix4, draw:()=>void, orbit:(dx:number,dy:number)=>boolean) {
  const panel=document.createElement('nav')
  panel.innerHTML = '<label>Vista <select></select></label><input aria-label="Acercarse a la pileta" type="range" min="0" max="100" value="0"><span>Arrastra para mirar</span>'
  document.body.append(panel)
  const select=panel.querySelector('select')!
  const slider=panel.querySelector('input')!
  const canvas=document.querySelector('canvas')!
  views.forEach(({label},i)=>select.add(new Option(label,String(i))))
  const labels:Record<string,string>={
    Apertura:'Opening',Catedral:'Cathedral',Municipalidad:'City Hall',Pileta:'Fountain',Galería:'Gallery',
    Esquina:'Corner',Ingreso:'Entrance',Nave:'Nave',Altar:'Altar',Órgano:'Organ','Arco oeste':'West arch',
    Torre:'Tower','Puerta oeste':'West door','Puerta este':'East door',Jardines:'Gardens',Paseo:'Promenade',
    Alameda:'Tree-lined avenue',Trompeta:'Trumpet',Cascadas:'Cascades','Galería municipal':'Municipal gallery',
    Bandera:'Flag',Bóvedas:'Vaults',Fachada:'Facade',Campanario:'Bell tower',Pórtico:'Portico',Soportales:'Arcades',
    'Torre y pileta':'Tower and fountain','Vista alta':'High view'
  }
  function describe(entering:boolean){
    slider.setAttribute('aria-label',entering?text('Plaza a órgano','Plaza to organ'):text('Acercarse a la pileta','Approach the fountain'))
  }
  localize(en=>{
    panel.querySelector('label')!.firstChild!.nodeValue=en?'View ':'Vista '
    panel.querySelector('span')!.textContent=en?'Drag to look around':'Arrastra para mirar'
    views.forEach(({label},i)=>select.options[i]!.text=en?labels[label]??label:label)
    describe(views[select.selectedIndex]?.label==='Ingreso')
  })
  function update() {
    const view=views[select.selectedIndex]!
    camera.fov=view.label==='Bronce'?10:view.label==='Caída'?43:['Misti','Chachani','Pichu Pichu','Torre','Torre y pileta'].includes(view.label)?33:56
    camera.updateProjectionMatrix()
    const pose=plan.cameras.find(p=>p.id===view.pose)!
    const [x,y,z]=pose.position as [number,number,number]
    const [u,v]=pose.targetXZ as [number,number]
    const start=new Vector3(x,y,z)
    if(view.label==='Catedral') start.set(0,1.65,38)
    const target=new Vector3(u,view.pose==='E'?4:9,v)
    if(view.label==='Apertura') target.set(17.71,13,-72)
    const study=studies[view.label]
    if(study) {
      start.fromArray(study)
      target.fromArray(study,3)
    }
    const entering=view.label==='Ingreso'
    slider.disabled=!view.route&&!entering
    describe(entering)
    const points=[start,...(view.route??[]).map(p=>new Vector3(p[0]!,1.65,p[1]!))]
    const t=Number(slider.value)/100
    let remaining=t*points.slice(1).reduce((sum,p,i)=>sum+p.distanceTo(points[i]!),0)
    camera.position.copy(start)
    for(const next of points.slice(1)) {
      const distance=camera.position.distanceTo(next)
      if(!distance) continue
      const limit=barrierLimit(camera.position,next)
      camera.position.lerp(next,Math.min(remaining/distance,limit))
      if(limit<1)break
      remaining-=distance
      if(remaining<=0) break
    }
    if(view.route) target.lerp(new Vector3(0,3.5,0),Math.min(1,t*4))
    const localPose=cathedralViews[view.label]
    if(localPose){
      camera.position.fromArray(localPose).applyMatrix4(frame)
      target.fromArray(localPose,3).applyMatrix4(frame)
    }
    if(entering){
      // Ease the turn in the central crossing, clear of both pew banks.
      const z=Math.max(-12,9-t*60)
      const x=-28*Math.max(0,t-.4)/.6
      const turn=Math.PI/2*MathUtils.smoothstep(t,.27,.48)
      const elevation=.43*(1-MathUtils.smoothstep(z,.08,2.35))
      camera.position.set(x,1.65+elevation,z).applyMatrix4(frame)
      target.set(x-10*Math.sin(turn),3.7+2.3*MathUtils.smoothstep(t,.65,1),z-10*Math.cos(turn)).applyMatrix4(frame)
    }
    camera.lookAt(target)
    camera.rotation.reorder('YXZ')
    draw()
  }
  select.onchange=()=>{slider.value='0';update()}
  slider.oninput=update
  let lastX=0,lastY=0,look:number|undefined
  function stopLooking(){
    if(look!==undefined && canvas.hasPointerCapture(look))canvas.releasePointerCapture(look)
    look=undefined
  }
  window.addEventListener('blur',stopLooking)
  window.addEventListener('resize',stopLooking)
  document.addEventListener('visibilitychange',stopLooking)
  canvas.onlostpointercapture=e=>{if(e.pointerId===look)look=undefined}
  canvas.onpointerdown=e=>{
    if(document.pointerLockElement===canvas || look!==undefined || e.button!==0)return
    look=e.pointerId
    canvas.setPointerCapture(e.pointerId)
    lastX=e.clientX;lastY=e.clientY
  }
  canvas.onpointermove=e=>{
    if(e.pointerId!==look || !canvas.hasPointerCapture(e.pointerId)) return
    if(orbit(e.clientX-lastX,e.clientY-lastY)){
      lastX=e.clientX;lastY=e.clientY
      return
    }
    camera.rotation.y-=(e.clientX-lastX)*.005
    camera.rotation.x=Math.max(-1.4,Math.min(1.4,camera.rotation.x-(e.clientY-lastY)*.005))
    lastX=e.clientX;lastY=e.clientY
    draw()
  }
  if(new URLSearchParams(location.search).has('rainAudit')){
    canvas.addEventListener('cross',event=>{
      const {name,offset,distance}=(event as CustomEvent).detail
      const [[x,z],[u,v]]=plan.fronts[name as keyof typeof plan.fronts] as [[number,number],[number,number]]
      const sign=x*v-z*u>0?1:-1,length=Math.hypot(u-x,v-z)
      const nx=(z-v)*sign/length,nz=(u-x)*sign/length
      const h=1.65+(name==='Cathedral'?cathedralLift+.43*(1-MathUtils.smoothstep(distance,.08,2.35)):.12)
      camera.position.set((x+u)/2+offset*nz+nx*distance,h,(z+v)/2-offset*nx+nz*distance)
      camera.lookAt(camera.position.clone().add(new Vector3(nx,-.25,nz)))
      draw()
    })
  }
  update()
  return update
}
