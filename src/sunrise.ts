import {text} from './language'
import {
  Float32BufferAttribute, BoxGeometry, CanvasTexture, Color, MeshBasicMaterial, PlaneGeometry, CylinderGeometry, DirectionalLight, EquirectangularReflectionMapping,
  ExtrudeGeometry, Fog, HemisphereLight, Mesh, MeshStandardMaterial, PerspectiveCamera,
  Scene, Shape, SRGBColorSpace, Vector3, type BufferGeometry,
  type WebGPURenderer,
} from 'three/webgpu'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { estimates } from './plaza'
import plan from '../tasks/evidence/REF_01/plan.json'
import sky from '../assets/lighting/kiara_1_dawn_2k.hdr?url'

import { surface, streetPreview } from './surface'

// Local X follows the west portal, +Z faces the plaza. Keep the study isolated
// until the visual gate approves replicating it around the square.
export async function sunriseScene(renderer?:WebGPURenderer) {
  const street=renderer?import('./textureLoader').then(m=>m.detailedPaving(renderer)).catch(()=>streetPreview()):streetPreview()
  const [stone,paving,env] = await Promise.all([
    surface('sillar/','.png'),street,
    new HDRLoader().loadAsync(sky),
  ])
  env.mapping=EquirectangularReflectionMapping
  const scene=new Scene()
  const skyCanvas=document.createElement('canvas')
  skyCanvas.width=2
  skyCanvas.height=512
  const skyContext=skyCanvas.getContext('2d')!
  const dawn=skyContext.createLinearGradient(0,0,0,512)
  dawn.addColorStop(0,'#83b5da')
  dawn.addColorStop(.55,'#fce5c4')
  dawn.addColorStop(1,'#faeede')
  skyContext.fillStyle=dawn
  skyContext.fillRect(0,0,2,512)
  scene.background=new CanvasTexture(skyCanvas)
  scene.background.colorSpace=SRGBColorSpace
  scene.fog=new Fog(0xffebd7,14,85)
  scene.environment=env
  scene.environmentIntensity=.075
  scene.add(new HemisphereLight(0xe6f5ff,0xe8e5dd,.83))
  const camera=new PerspectiveCamera(54,1,.1,160)
  const sun=new DirectionalLight(0xffdfb8,3.15)
  sun.position.set(-18,9,14)
  sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-19,right:19,top:16,bottom:-12,near:.1,far:66})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.set(2048,2048)
  sun.shadow.bias=-.00012
  sun.shadow.normalBias=.016
  sun.shadow.radius=3.5
  scene.add(sun)
  const trim=stone.clone(), base=stone.clone()
  trim.color.set(0xfffaf0)
  base.color.set(0xd0c9bc)
  const iron=new MeshStandardMaterial({color:0x282722,metalness:.6,roughness:.53})
  const oak=new MeshStandardMaterial({color:0x432e20})
  const woodPanel=new MeshStandardMaterial({color:0x33251c})
  const recess=new MeshStandardMaterial({color:0x16191c})
  const glazing=new MeshStandardMaterial({color:0x536066,roughness:.28,metalness:.18})
  const light=new MeshStandardMaterial({emissive:0xffb35e,emissiveIntensity:1.4})
  const batches=new Map<MeshStandardMaterial,BufferGeometry[]>()
  function put(g:BufferGeometry,m:MeshStandardMaterial,x:number,y:number,z:number) {
    const geo=g.index ? g.toNonIndexed() : g
    geo.translate(x,y,z)
    const p=geo.getAttribute('position'), uv=geo.getAttribute('uv')
    const scale=m===paving ? .5 : 1
    // Meter-scale repeats retain a different grain origin and tint on each cut block.
    const masonry=m===stone || m===trim || m===base
    const phase=Math.sin(x*7.1+y*13.4+z*17.1)
    const tint=masonry ? .925+.075*phase : 1
    m.vertexColors=true
    geo.setAttribute('color',new Float32BufferAttribute(new Float32Array(p.count*3).fill(tint),3))
    for(let i=0;i<p.count;i+=3) {
      const a=new Vector3().fromBufferAttribute(p,i)
      const b=new Vector3().fromBufferAttribute(p,i+1).sub(a)
      const c=new Vector3().fromBufferAttribute(p,i+2).sub(a)
      const face=b.cross(c).normalize()
      const horizontal=Math.abs(face.y)>.7
      const side=Math.abs(face.x)>Math.abs(face.z)
      for(let j=i;j<i+3;j++) {
        const u=horizontal?p.getX(j):side?-p.getZ(j)*Math.sign(face.x):p.getX(j)*Math.sign(face.z)
        uv.setXY(j,u*scale+(masonry?phase:0),(horizontal?-p.getZ(j)*Math.sign(face.y):p.getY(j))*scale)
      }
    }
    if(!batches.has(m)) batches.set(m,[])
    batches.get(m)!.push(geo)
  }
  function box(m:MeshStandardMaterial,x:number,y:number,z:number,w:number,h:number,d:number,r=0) {
    put(r?new RoundedBoxGeometry(w,h,d,1,r):new BoxGeometry(w,h,d),m,x,y,z)
  }
  function arch(x:number,y:number,z:number,r:number,border:number,depth:number) {
    for(let i=0;i<19;i++){
      const a=i*Math.PI/19+.0018,b=(i+1)*Math.PI/19-.0018
      const outer=r+border+(i===9?.11:0)
      const shape=new Shape()
      shape.absarc(0,0,r,a,b,false)
      shape.absarc(0,0,outer,b,a,true)
      shape.closePath()
      put(new ExtrudeGeometry(shape,{depth,bevelThickness:.012,bevelSize:.006,
        bevelSegments:1,curveSegments:4}),trim,x,y,z)
    }
  }
  const [[x,z],[u,v]]=plan.fronts['San Agustín'] as [[number,number],[number,number]]
  const bay=Math.hypot(u-x,v-z)/estimates.bays['San Agustín']
  const floor=estimates.floor
  box(paving,0,-.18,12,180,.2,180)
  // Soft near-field occlusion at fixed masonry contacts complements the sun shadows.
  const mask=document.createElement('canvas')
  mask.width=mask.height=128
  const ctx=mask.getContext('2d')!
  const fade=ctx.createRadialGradient(64,64,15,64,64,64)
  fade.addColorStop(0,'rgba(0,0,0,.85)')
  fade.addColorStop(.5,'rgba(0,0,0,.35)')
  fade.addColorStop(1,'rgba(0,0,0,0)')
  ctx.fillStyle=fade
  ctx.fillRect(0,0,128,128)
  const shadow=new MeshBasicMaterial({map:new CanvasTexture(mask),transparent:true,depthWrite:false})
  function contact(x:number,z:number,w:number,d:number,y=.004) {
    const patch=new Mesh(new PlaneGeometry(w,d),shadow)
    patch.rotation.x=-Math.PI/2
    patch.position.set(x,y,z)
    scene.add(patch)
  }
  box(base,0,-.125,-2,68,.09,7.2)
  for(let j=0;j<9;j++) for(let i=-42;i<42;i++)
    box(base,(i+.5)*.8,-.041,1.1-j*.8,.794,.082,.794)
  for(let i=-33;i<=33;i++) box(trim,i,-.03,1.62,.994,.082,.36,.012)
  for(let i=-4;i<=4;i++) {
    const center=i*bay, pier=center-bay/2
    contact(pier,0,3.3,3.3)
    contact(center,-5.31,12,2.2)
    // Transverse gallery ribs above the shop walk, from reference 24.
    const vault=new Shape()
    vault.moveTo(-2.75,0)
    vault.absarc(0,0,2.75,Math.PI,0,true)
    vault.lineTo(2.75,3.26)
    vault.lineTo(-2.75,3.26)
    vault.closePath()
    put(new ExtrudeGeometry(vault,{depth:.36,bevelEnabled:false,curveSegments:24})
      .rotateY(Math.PI/2),trim,pier-.18,3.32,-2.65)
    // Intersect the two vaults so the soffit clears every street opening.
    const soffit=new PlaneGeometry(bay,5.5,48,40)
    const positions=soffit.getAttribute('position')
    for(let j=0;j<positions.count;j++) {
      const dx=positions.getX(j), dz=positions.getY(j)
      const barrel=3.61+Math.sqrt(Math.max(0,2.75**2-dz**2))
      const opening=3.35+Math.sqrt(Math.max(0,(bay/2-.55)**2-dx**2))
      positions.setXYZ(j,dx,Math.max(barrel,opening),dz)
    }
    soffit.computeVertexNormals()
    put(soffit,stone,center,0,-2.65)
    for(const h of [0,floor]) {
      const radius=bay/2-.55, spring=h+3.35
      const fill=new Shape()
      fill.moveTo(-bay/2,0)
      fill.lineTo(-radius,0)
      fill.absarc(0,0,radius,Math.PI,0,true)
      fill.lineTo(bay/2,0)
      fill.lineTo(bay/2,3.45)
      fill.lineTo(-bay/2,3.45)
      fill.closePath()
      put(new ExtrudeGeometry(fill,{depth:.92,bevelEnabled:false,curveSegments:32}),stone,center,spring,-.55)
      arch(center,spring,.37,radius,.39,.17)
      for(let j=0;j<7;j++) {
        box(j===0?base:stone,pier,h+(j+.5)*3.35/7,0,1.1,3.35/7-.006,1.1,.015)
      }
      for(const [offset,width,height] of [[.18,1.38,.36],[.4,1.26,.09],[2.92,1.2,.09],
        [3.08,1.31,.18],[3.25,1.45,.14]] as const)
        box(trim,pier,h+offset,0,width,height,width,.022)
      box(trim,pier,h+1.65,.57,.78,2.3,.06,.015)
      box(base,pier,h+1.65,.604,.64,2.13,.018)
      box(stone,center,h+3.4,-5.45,bay,6.8,.44)
      box(base,center,h+.32,-5.17,bay,.64,.14)
      // Molded impost and a stepped console supporting the balcony.
      for(const sign of [-1,1]) {
        put(new CylinderGeometry(.135,.135,.095,20).rotateX(Math.PI/2),trim,
          pier+sign*.47,h+3.06,.72)
        box(trim,pier+sign*.39,h+1.62,.608,.048,2.31,.08)
      }
      for(let k=0;k<4;k++) box(trim,pier,h+5.97+k*.13,.51,.42+.12*k,.14,.24+.13*k,.016)
      box(stone,center,h+6.68,-2.3,bay,.26,6.1)
      box(trim,center,h+6.43,.51,bay,.13,.32)
      box(trim,center,h+6.82,.5,bay,.14,.65)
      const shop=h===0 && i%3!==1
      if(shop) {
        for(const sign of [-1,1]) {
          const sx=center+sign*2.12
          box(glazing,sx,1.94,-5.085,1.18,2.63,.09)
          for(let k=-3;k<=3;k++) box(iron,sx+k*.156,1.94,-5,.029,2.63,.04)
          for(const y of [.6,3.26])box(trim,sx,y,-5,1.35,.13,.34)
        }
        if(i%2===0) {
          put(new CylinderGeometry(1.3,1.3,.13,40).rotateX(Math.PI/2),recess,center,3.67,-5.16)
          arch(center,3.67,-5.07,1.3,.17,.15)
        }
      }
      box(recess,center,h+1.87,-5.18,2.64,3.74,.15)
      for(const dir of [-1,1]) {
        box(oak,center+dir*1.37,h+1.87,-5.06,.16,3.74,.26)
        for(let j=0;j<3;j++) box(oak,center+dir*.64,h+.56+j*1.04,-5.08,1.22,.96,.08,.025)
      }
      box(oak,center,h+3.82,-5.05,3.06,.22,.3)
      for(let k=-5;k<=5;k++) box(iron,center+k*.223,h+3.44,-5.045,.028,.54,.04)
      for(const side of [-1,1]) {
        for(const level of [.56,1.6,2.64]) {
          box(woodPanel,center+side*.64,h+level,-5.028,1.01,.77,.03,.012)
        }
        box(iron,center+side*.16,h+1.29,-4.97,.055,.36,.08)
      }
      put(new CylinderGeometry(.05,.35,.22,6),iron,center,h+5.39,-2.52)
      put(new CylinderGeometry(.19,.04,.16,6),iron,center,h+4.61,-2.52)
      box(iron,center,h+5.91,-2.52,.033,1.45,.033)
      box(light,center,h+4.99,-2.52,.28,.45,.28)
      for(const level of [4.73,5.24]) box(iron,center,h+level,-2.52,.42,.07,.42)
      for(const a of [-.15,.15]) for(const b of [-.15,.15])
        box(iron,center+a,h+5,-2.52+b,.025,.5,.025)
      if(h) {
        box(trim,pier,13.93,0,.51,.32,.51)
        put(new CylinderGeometry(.045,.23,.76,4),trim,pier,14.43,0)
        for(let j=-13;j<=13;j++) box(iron,center+j*.2,h+.6,.03,.038,1.16,.044)
        for(const l of [.23,1.18]) box(iron,center,h+l,.03,bay,.07,.085)
      }
    }
  }
  // Independent Cathedral entrance study opposite the camera at the far end.
  const wall=33
  for(let row=0;row<28;row++){
    for(let col=-10;col<=10;col++){
      const px=col*1.25+(row%2 && Math.abs(col)<10?.55:0)
      const width=row%2 && Math.abs(col)===10 ? 1.242+Math.sign(-col)*.55 : 1.242
      box(stone,px+(width-1.242)*Math.sign(-col)/2,.3+row*.6,wall,width,.593,.8)
    }
  }
  box(base,0,-.037,wall+1.15,27,.09,3.4)
  for(const px of [-10,-7,-4,4,7,10]) {
    contact(px,wall+.91,4,4,.012)
    for(let j=0;j<5;j++)put(new CylinderGeometry(.62+j*.05,.59+j*.05,.15,24),trim,px,11.57+j*.15,wall+.91)
    for(const y of [1.25,1.42,11.28,11.46])put(new CylinderGeometry(.76,.76,.11,32),base,px,y,wall+.91)
    put(new CylinderGeometry(.56,.71,11.3,24),trim,px,6.55,wall+.91)
    for(const y of [.56,12.4])box(trim,px,y,wall+.91,1.68,1,1.68,.042)
    for(const y of [1.1,11.9,12.86])box(base,px,y,wall+.91,1.78,.17,1.78,.025)
  }
  for(const side of [-1,1]) {
    for (const offset of [5.5,8.5]) {
      const sx=side*offset
      box(glazing,sx,9,wall+.46,1.33,3.2,.12)
      for(const dir of [-1,1]) {
        box(trim,sx+dir*.76,9,wall+.58,.17,3.45,.29)
        put(new BoxGeometry(1.17,.16,.45).rotateZ(-dir*.38),trim,sx+dir*.51,11.07,wall+.61)
      }
      for(const y of [7.31,10.74])box(trim,sx,y,wall+.64,2,.19,.44)
      for(let k=-2;k<=2;k++)box(iron,sx+k*.23,9,wall+.57,.033,3.2,.04)
    }
  }
  box(recess,0,3.5,wall+.44,5.6,7,.1)
  put(new CylinderGeometry(2.8,2.8,.12,64).rotateX(Math.PI/2),recess,0,7,wall+.45)
  arch(0,7,wall+.52,2.8,.51,.45)
  for(let i=-8;i<=8;i++)box(oak,i*.31,3.42,wall+.53,.299,6.84,.12,.012)
  for(let k=-7;k<=7;k++) {
    const dx=k*.34
    const h=Math.sqrt(2.8**2-dx**2)
    box(iron,dx,7+h/2,wall+.55,.045,h,.06)
  }
  for(const sign of [-1,1]) {
    box(trim,sign*2.99,3.5,wall+.69,.4,7,.5,.018)
    box(trim,sign*2.99,6.94,wall+.69,.65,.24,.72,.024)
    for(let row=0;row<3;row++) {
      box(woodPanel,sign*1.34,1.2+row*2.21,wall+.61,2.25,1.85,.075,.028)
      for(const side of [-1,1]) box(oak,sign*1.34+side*.99,1.2+row*2.21,wall+.665,.06,1.64,.06)
    }
  }
  for(const y of [.16,2.29,4.52,6.78])box(iron,0,y,wall+.67,5.36,.14,.065)
  for(const y of [13.1,15.5,16.8])box(trim,0,y,wall+.63,26,.46,1.55,.035)

  for(const [mat,parts] of batches) {
    const mesh=new Mesh(mergeGeometries(parts),mat)
    mesh.castShadow=mesh.receiveShadow=true
    scene.add(mesh)
  }
  return {scene,camera}
}

export async function showStudy(renderer:WebGPURenderer) {
  const {displayScene}=await import('./renderer')
  const {scene,camera}=await sunriseScene(renderer)
  const poses = [
    ['Portal', 6.6, 7, -4, 3.75, 0],
    ['Piedra', 4.12, 2.04, 3.23, 1.6, .5],
    ['Galería', -9, -2.92, 11, 5.48, -1.72],
    ['Conjunto', 5, 18, 0, 6.3, 0],
    ['Fachada', 7, 49, 0, 6.5, 33],
  ] as const
  const nav=document.createElement('nav')
  document.body.append(nav)
  function choose(index:number) {
    const [,x,z,u,y,v]=poses[index]!
    camera.position.set(x,1.65,z)
    camera.lookAt(u,y,v)
    nav.querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)))
  }
  poses.forEach(([name],i)=>{
    const button=document.createElement('button')
    button.textContent=text(name,['Arcade','Stone','Gallery','Overview','Facade'][i]!)
    button.onclick=()=>{choose(i); renderer.render(scene,camera)}
    nav.append(button)
  })
  choose(0)
  renderer.toneMappingExposure=.86
  const backend=displayScene(renderer,scene,camera)
  document.querySelector('footer')!.textContent=text('Amanecer · ','Dawn · ')+backend
  if(new URLSearchParams(location.search).has('measure')) {
    const times:number[]=[]
    let drawCalls=0, triangles=0
    for(let i=0;i<14;i++) {
      renderer.render(scene,camera)
      drawCalls=renderer.info.render.drawCalls
      triangles=renderer.info.render.triangles
      const duration=await renderer.resolveTimestampsAsync()
      if(i>=4 && duration && duration>0) times.push(duration)
    }
    nav.dataset.metrics=JSON.stringify({backend, exposure:renderer.toneMappingExposure,
      drawCalls,triangles,times})
  }
}
