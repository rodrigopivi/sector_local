import {DirectionalLight,BufferAttribute,BufferGeometry,Color,Mesh,Vector3,type Material,type PerspectiveCamera,type Scene} from 'three/webgpu'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import file from '../../content/assets/sanFrancisco/portal.glb?url'
import manifest from '../../content/assets/sanFrancisco/portal.json'

// Finish codes are the shared streetFacade joinery shader's timber and forged metal tags.
const palette:Record<string,[number,number]>={
  brick:[0x985e49,255],lip:[0xd39a72,255],umber:[0x794533,255],sand:[0xc6845e,255],
  ochre:[0xb87852,255],rose:[0xa76349,255],wood:[0x623821,128],honey:[0x7c492b,128],
  shadow:[0x422419,128],dark:[0x311913,128],iron:[0x302827,192],gold:[0xb78b49,192]
}

function attributes(g:BufferGeometry,slot:string){
  const [tint,tag]=palette[slot]!,color=new Color(tint)
  const p=g.getAttribute('position'),n=g.getAttribute('normal')
  const uv=new Float32Array(p.count*2),finish=new Uint8Array(p.count*4),colors=new Uint8Array(p.count*4)
  for(let i=0;i<p.count;i++){
    uv[i*2]=(Math.abs(n.getX(i))>.7?p.getZ(i):p.getX(i))/3
    uv[i*2+1]=(Math.abs(n.getY(i))>.7?p.getZ(i):p.getY(i))/3
    colors.set([color.r*255,color.g*255,color.b*255,255],4*i)
    finish.set([255,255,0,tag],4*i)
  }
  g.setAttribute('uv',new BufferAttribute(uv,2))
  g.setAttribute('color',new BufferAttribute(colors,4,true))
  g.setAttribute('stoneFinish',new BufferAttribute(finish,4,true))
}

// Never give the loader unverified content or resolve external glTF resources.
export async function decodePortal(data:ArrayBuffer,material:Material){
  if(data.byteLength!==manifest.bytes)throw Error('Portal size')
  const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',data))
  if(Array.from(digest,b=>b.toString(16).padStart(2,'0')).join('')!==manifest.sha256)throw Error('Portal digest')
  const {scene}=await new GLTFLoader().parseAsync(data,'')
  const result=manifest.levels.map(level=>{
    const pieces=Object.keys(palette).map(slot=>{
      const part=scene.getObjectByName(level+'_'+slot) as Mesh
      attributes(part.geometry,slot)
      return part.geometry
    })
    const mesh=new Mesh(mergeGeometries(pieces),material)
    mesh.name='SanFranciscoPortal-'+level
    mesh.castShadow=mesh.receiveShadow=true
    return mesh
  })
  return {near:result[0]!,middle:result[1]!}
}

type Level='near'|'middle'|'control'
export function levelFor(last:Level,pixels:number):Level{
  if(pixels>=160||last==='near'&&pixels>=132)return 'near'
  if(pixels>=54||last!=='control'&&pixels>=42)return 'middle'
  return 'control'
}

export function installPortal(scene:Scene,camera:PerspectiveCamera,mode:'study'|'control'){
  const door=scene.getObjectByName('SanFranciscoDoor')!
  const anchor=new Vector3().fromArray(door.userData.threshold)
  const base=(door.children[0] as Mesh).material as Material
  let levels:Awaited<ReturnType<typeof decodePortal>>|undefined
  let active:Level='control',enabled=false,pending:AbortController|undefined
  const canvas=document.querySelector('canvas')!
  const state=document.body.dataset
  function update(){
    if(!levels)return
    const depth=anchor.distanceTo(camera.position)
    const pixels=2.25*canvas.height*camera.projectionMatrix.elements[5]!/Math.max(.01,depth)
    const next=enabled?levelFor(active,pixels):'control'
    if(next===active)return
    active=next
    door.visible=active==='control'
    levels.near.visible=active==='near'
    levels.middle.visible=active==='middle'
    state.portal=active
    scene.traverse(light=>{
      if(light instanceof DirectionalLight)light.shadow.needsUpdate=true
    })
  }
  async function switchTo(on:boolean){
    pending?.abort()
    pending=undefined
    enabled=on
    state.portal=on?active:'control'
    if(!on||levels){update();return}
    const request=pending=new AbortController()
    const timer=setTimeout(()=>request.abort(),12000)
    state.portal='loading'
    try{
      const response=await fetch(file,{signal:request.signal})
      if(!response.ok)throw Error('Portal unavailable')
      const models=await decodePortal(await response.arrayBuffer(),base)
      if(request.signal.aborted)throw Error('Cancelled')
      levels=models
      for(const mesh of Object.values(levels)){
        mesh.visible=false
        mesh.position.copy(anchor)
        door.parent!.add(mesh)
      }
      state.portal='control'
      update()
    }catch{
      if(request===pending){enabled=false;state.portal='fallback'}
    }finally{
      clearTimeout(timer)
      if(request===pending)pending=undefined
    }
  }
  window.addEventListener('keydown',event=>{
    if(event.code==='KeyO'&&!event.repeat&&!event.metaKey&&!event.ctrlKey&&!event.altKey)void switchTo(!enabled)
  })
  if(new URLSearchParams(location.search).has('portalAudit')){
    Object.assign(window,{__portal:{switchTo,camera,scene,update}})
  }
  void switchTo(mode==='study')
  return update
}
