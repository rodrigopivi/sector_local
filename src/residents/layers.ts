import {BoxGeometry,BufferGeometry,CatmullRomCurve3,Color,Float32BufferAttribute,Mesh,MeshStandardMaterial,TorusGeometry,TubeGeometry,Vector3} from 'three/webgpu'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import type {Look} from '../residentLooks'

// One chest-mounted layer in neck-relative coordinates. The cloth loops
// clear the shoulders while remaining independent of arm swing.
export function layer(l:Look){
  if(l.style!=='pack' && l.style!=='scarf')return
  const parts:BufferGeometry[]=[]
  function add(g:BufferGeometry,c:number,x=0,y=0,z=0){
    const p=g.index?g.toNonIndexed():g
    p.translate(x,y,z)
    const rgb=new Float32Array(p.attributes.position!.count*3),colour=new Color(c)
    for(let i=0;i<rgb.length;i+=3)colour.toArray(rgb,i)
    p.setAttribute('color',new Float32BufferAttribute(rgb,3))
    parts.push(p)
  }
  const dark=0x282731,trim=0xe1c59a
  if(l.style==='pack'){
    const cloth=l.age<13?(l.sex?0xb84c24:0x137671):0x49453b
    add(new RoundedBoxGeometry(.315,.39,.147,3,.064),cloth,0,-.215,.169)
    add(new RoundedBoxGeometry(.255,.146,.063,3,.028),cloth,0,-.299,.246)
    add(new BoxGeometry(.224,.011,.011),trim,0,-.258,.277)
    add(new BoxGeometry(.018,.033,.012),dark,.086,-.273,.282)
    add(new TorusGeometry(.058,.009,8,20,Math.PI),dark,0,-.032,.16)
    for(const s of [-1,1]){
      const path=new CatmullRomCurve3([[.09,-.116,.166],[.12,.01,.036],[.115,-.067,-.105],
        [.133,-.21,-.137],[.15,-.32,.012],[.135,-.36,.152]].map(([x,y,z])=>new Vector3(s*x!,y!,z!)))
      add(new TubeGeometry(path,22,.019,8),cloth)
    }
  }else{
    const colour=[0xa42d33,0x267478,0xb86726,0x754861][l.face%4]!
    for(let i=0;i<3;i++)
      add(new TorusGeometry(.103+i*.009,.031,10,36).rotateX(Math.PI*.39).rotateZ(.11),colour,0,.018-i*.022,-.04)
    for(const s of [-1,1]){
      const end=s<0?-.275:-.208
      const path=new CatmullRomCurve3([new Vector3(s*.07,.012,-.113),new Vector3(s*.064,-.11,-.172),new Vector3(s*.093,end,-.185)])
      add(new TubeGeometry(path,15,.042,10).scale(1,1,.62),colour,0,0,-.076)
      for(const dy of [.02,.037])add(new BoxGeometry(.075,.008,.012),trim,s*.09,end+dy,-.23)
    }
  }
  const mesh=new Mesh(mergeGeometries(parts),new MeshStandardMaterial({vertexColors:true,roughness:.9}))
  mesh.name=l.style
  mesh.receiveShadow=true
  return mesh
}
