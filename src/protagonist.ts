import { stairSampler } from './portalStairs'
import { createTurn } from './turn'
import { createGait } from './gait'
import { createIdle } from './idle'
import { createSway } from './secondaryMotion'
import { footSupport, groundSampler } from './footPlant'
import { fitFace } from './face'
import { bindLeg } from './legSkin'
import { characterTexture } from './characterTexture'
import { BODY, type HandTarget, type Pair, type RiderPose } from './riding'
import {
  Bone, BufferGeometry, Color, Euler, Float32BufferAttribute, Group, Matrix4, Mesh, MeshStandardMaterial,
  Quaternion, SphereGeometry, Vector3, CatmullRomCurve3, TubeGeometry,
} from 'three/webgpu'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Dimensions in metres. The body faces -Z with its origin between the soles.
// A cross-section has height, half width, half depth and optional fore/aft offset.
type Ring=[number,number,number,number?]
type XYZ=[number,number,number]
const blue=0x3082df,fold=0x194b93,denim=0x57584f,boot=0x353940,sole=0x25252a
const skin=0xd58d63,hair=0x241916,leather=0x81482b,brass=0xd0a365
const tau=Math.PI*2
// Deepest knee fold allowed for a swinging leg on steps, radians (135°).
const KNEE_LIMIT=2.35

const _x=new Vector3(),_y=new Vector3(),_z=new Vector3(),_d=new Vector3(),_p=new Vector3(),_basis=new Matrix4()
/**
 * Two-bone IK (ANIM_09). d runs from the upper joint to the end target and
 * pole points where the middle joint should go, both in the upper bone's
 * parent frame. The bones hang along -Y and the middle joint bends about its
 * local X by sign * bend: -1 for a knee, which folds the shin back, and +1
 * for an elbow, which folds the forearm forward. Writes the upper bone's
 * rotation to q and returns the bend.
 */
export function twoBone(d:Vector3,l1:number,l2:number,pole:Vector3,sign:1|-1,q:Quaternion){
  const L=Math.min(l1+l2-1e-6,Math.max(Math.abs(l1-l2)+1e-4,d.length()))
  const dh=_d.copy(d).normalize()
  _p.copy(pole).addScaledVector(dh,-pole.dot(dh))
  if(_p.lengthSq()<1e-12)_p.set(0,0,-sign)
  _p.normalize()
  const bend=Math.acos(Math.min(1,Math.max(-1,(L*L-l1*l1-l2*l2)/(2*l1*l2))))
  const a=Math.acos(Math.min(1,Math.max(-1,(l1*l1+L*L-l2*l2)/(2*l1*L))))
  // Upper bone direction, and the normal toward the pole within the plane.
  _y.copy(dh).multiplyScalar(-Math.cos(a)).addScaledVector(_p,-Math.sin(a))
  _z.copy(dh).multiplyScalar(-Math.sin(a)).addScaledVector(_p,Math.cos(a)).multiplyScalar(sign)
  _x.crossVectors(_y,_z)
  q.setFromRotationMatrix(_basis.makeBasis(_x,_y,_z))
  return bend
}

export function protagonist(){
  const root=new Group()
  root.name='Caminante'
  // Yaw, then the bicycle's pitch and roll while riding (ANIM_09).
  root.rotation.order='YXZ'
  const material=new MeshStandardMaterial({vertexColors:true,roughness:.79,map:characterTexture()})
  const parts:BufferGeometry[]=[]
  function joint(parent:Group | Bone,x:number,y:number,z:number){
    const g=new Bone()
    parent.add(g)
    g.position.set(x,y,z)
    return g
  }
  function add(geometry:BufferGeometry,tint:number){
    const g=geometry.index ? geometry.toNonIndexed() : geometry
    const p=g.getAttribute('position'),colors=[],color=new Color(tint)
    const fabric=tint===blue||tint===denim||tint===fold
    const uv=g.getAttribute('uv')
    for(let i=0;i<p.count;i++){
      const y=p.getY(i),x=p.getX(i),z=p.getZ(i)
      const grain=Math.sin(88*y+15*x+6*z)
      const shade=g.getAttribute('shade')?.getX(i)??1
      const variation=shade*(fabric ? 1.12+.09*grain:.96+.04*grain)
      colors.push(color.r*variation,color.g*variation,color.b*variation)
      if(fabric)uv.setXY(i,.75+x*.81+z*.31,.48+y*.9)
      else if(!geometry.userData.ink)uv.setXY(i,.01,.01)
    }
    g.deleteAttribute('shade')
    g.setAttribute('color',new Float32BufferAttribute(colors,3))
    parts.push(g)
  }
  function oval(tint:number,x:number,y:number,z:number,w:number,h:number,d:number,tilt=0){
    add(new SphereGeometry(1,14,10).scale(w,h,d).rotateZ(tilt).translate(x,y,z),tint)
  }
  function cord(tint:number,r:number,...points:XYZ[]){
    const path=new CatmullRomCurve3(points.map(p=>new Vector3(...p)))
    add(new TubeGeometry(path,points.length*3,r,6),tint)
  }
  function form(tint:number,x:number,rings:Ring[],power=1,ink=false){
    const p:number[]=[],indices:number[]=[],uv:number[]=[],shade:number[]=[],n=32
    const shape=(a:number)=>Math.sign(a)*Math.pow(Math.abs(a),power)
    for(const [j,[y,w,d,z=0]] of rings.entries()){
      for(let i=0;i<=n;i++){
        // Put the texture seam along the front of the shin.
        const a=i*tau/n-Math.PI/2
        const cloth=tint===denim || tint===blue
        const wave=Math.sin(5*a+29*y)+.53*Math.sin(11*a-48*y)+.4*Math.cos(3*a+123*y)
        const crease=cloth ? .0034*wave:0
        p.push(x+(w+crease)*shape(Math.cos(a)),y+crease,z+(d+crease)*shape(Math.sin(a)))
        uv.push(.5*(1-i/n),Math.min(1,1+y/.36))
        shade.push(cloth ? .96+.115*wave : ink || tint===skin ? .94+.06*Math.cos(3*a+y*12):1)
        const u=j*(n+1)+i,v=u+1
        if(j && i<n)indices.push(u-n-1,u,v-n-1,v-n-1,u,v)
      }
    }
    const last=(rings.length-1)*(n+1)
    for(let i=1;i<n-1;i++)indices.push(0,i,i+1,last,last+i+1,last+i)
    const g=new BufferGeometry()
    g.setAttribute('position',new Float32BufferAttribute(p,3))
    g.setAttribute('uv',new Float32BufferAttribute(uv,2))
    g.setAttribute('shade',new Float32BufferAttribute(shade,1))
    g.userData.ink=ink
    g.setIndex(indices)
    g.computeVertexNormals()
    // Share normals across the UV seam.
    const normal=g.getAttribute('normal')
    for(let i=0;i<p.length/3;i+=n+1){
      const v=new Vector3().fromBufferAttribute(normal,i).add(new Vector3().fromBufferAttribute(normal,i+n)).normalize()
      for(const k of [i,i+n])normal.setXYZ(k,v.x,v.y,v.z)
    }
    add(g,tint)
  }
  // Merge rigid clothing and accessories once per bone. Parts built in the
  // parent's frame are shifted to a pivot placed at offset (ANIM_07).
  function finish(parent:Bone,offset?:Vector3){
    const merged=mergeGeometries(parts)
    if(offset)merged.translate(-offset.x,-offset.y,-offset.z)
    const mesh=new Mesh(merged,material)
    mesh.castShadow=mesh.receiveShadow=true
    parent.add(mesh)
    parts.length=0
  }
  const hips=joint(root,0,.93,0)
  form(denim,0,[[-.111,.112,.067],[-.089,.148,.096,.006],[-.051,.155,.1,.006],[.01,.148,.085]],.7)
  finish(hips)
  const chest=joint(hips,0,.035,0)
  form(blue,0,[[-.066,.144,.101],[-.029,.168,.129],[-.018,.177,.139],[.01,.165,.124],
    [.036,.15,.112],[.064,.157,.115],[.084,.149,.106],[.11,.144,.102],[.132,.15,.109],
    [.17,.141,.102],[.213,.145,.104],[.3,.169,.119],[.37,.18,.121],[.421,.193,.111],
    [.453,.194,.098],[.477,.162,.086],[.509,.09,.078]],.86)
  form(fold,0,[[-.072,.168,.129],[-.061,.169,.132],[-.031,.17,.133],[-.024,.167,.131]],.85)
  // Slouching hood, rolled edges and drawcords.
  form(skin,0,[[.48,.055,.061],[.53,.051,.056],[.557,.049,.056],[.585,.05,.058,-.003],[.63,.05,.059,-.009]])
  const neck=parts[parts.length-1]!
  const neckColors=neck.getAttribute('color')
  for(let i=0;i<neckColors.count;i++){
    const y=neck.getAttribute('position').getY(i)
    const light=.38+.49*Math.exp(-(((y-.53)/.034)**2))
    neckColors.setXYZ(i,neckColors.getX(i)*light,neckColors.getY(i)*light,neckColors.getZ(i)*light)
  }
  form(fold,0,[[.364,.041,.029,.12],[.415,.126,.063,.112],[.474,.144,.074,.089],[.52,.116,.064,.066]])
  form(blue,0,[[.41,.115,.04,.135],[.455,.142,.066,.117],[.5,.131,.069,.09],[.528,.103,.056,.058]])
  form(blue,0,[[.465,.1,.09],[.51,.102,.101],[.535,.088,.078]])
  form(blue,0,[[.003,.123,.026,-.109],[.063,.126,.029,-.096],[.121,.083,.023,-.1],[.149,.07,.016,-.099]],.74)
  for(const s of [-1,1]){
    cord(fold,.005,[s*.125,.05,-.108],[s*.099,.091,-.116],[s*.072,.136,-.108])
    cord(0x437fc9,.012,[0,.471,-.102],[s*.09,.524,-.048],[s*.123,.498,.072],[s*.097,.449,.16],[0,.432,.178])
    oval(sole,s*.034,.48,-.101,.009,.009,.005)
  }
  finish(chest)
  // Drawcords hang from their eyelets and swing with the body (ANIM_07).
  const cords=[-1,1].map(s=>{
    const at=new Vector3(s*.034,.48,-.105),eyelet=joint(chest,at.x,at.y,at.z)
    eyelet.name=s<0?'Cordón izquierdo':'Cordón derecho'
    const h=.293+s*.023
    cord(0xdcd4c1,.003,[s*.034,.48,-.105],[s*.049,.392,-.125],[s*.036,h,-.125])
    cord(brass,.0036,[s*.036,h,-.125],[s*.035,h-.016,-.124])
    finish(eyelet,at)
    return eyelet
  })

  const head=joint(chest,0,.55,-.018)
  fitFace(head)
  for(const s of [-1,1])oval(skin,s*.078,.089,.002,.014,.029,.018)
  // Overlapping, tapered locks travel from a part to the shoulders.
  form(hair,0,[[-.079,.073,.038,.125],[-.049,.104,.063,.095],[.023,.104,.077,.062],[.095,.102,.076,.042],
    [.17,.098,.101,.01],[.206,.084,.099],[.236,.062,.073],[.249,.02,.032]])
  function lock(tint:number,w:number,...points:XYZ[]){
    const path=new CatmullRomCurve3(points.map(p=>new Vector3(...p)))
    const g=new TubeGeometry(path,18,1,7)
    const p=g.getAttribute('position')
    for(let i=0;i<p.count;i++){
      const t=Math.floor(i/8)/18,c=path.getPointAt(t)
      const radius=w*(.12+.88*Math.sin(Math.PI*(t**.78))**.48)
      const v=new Vector3().fromBufferAttribute(p,i).sub(c).multiplyScalar(radius).add(c)
      p.setXYZ(i,v.x,v.y,v.z)
    }
    g.computeVertexNormals()
    add(g,tint)
  }
  // Sweep a short fringe across the temples, breaking up the hairline.
  for(let i=0;i<6;i++){
    const f=i*.004
    lock(i%2?hair:0x30201c,.01,[-.037,.218,-.076],[.002,.2+f,-.101+f*.4],
      [.05,.17+f,-.091],[.069+f,.131+f,-.076],[.075+f,.089,-.063])
  }
  // Fine stray hairs break up the smooth outline where the fringe meets skin.
  for(let i=0;i<14;i++){
    const s=i%2?1:-1,f=Math.sin(i*17),h=.003*f
    lock(i%3?0x291b16:0x392721,.00065+.00017*f,
      [s*.013,.19+h,-.097],[s*.038,.177+2*h,-.093],
      [s*.058,.157+3*h,-.082],[s*(.063+h),.115+4*h,-.073])
  }
  finish(head)
  // Long locks hang from a crown pivot and lag behind the head (ANIM_07).
  const crownAt=new Vector3(0,.235,-.03),crown=joint(head,crownAt.x,crownAt.y,crownAt.z)
  crown.name='Melena'
  for(let i=0;i<43;i++){
    const a=(i/42-.5)*4.38,x=Math.sin(a),z=Math.cos(a),k=Math.sin(13*i),h=.023*Math.cos(i*3)
    const tone=[0x241815,0x30211c,0x211817,0x38251d,0x2d1e18][i%5]!
    lock(tone,.017+.006*k,[-.016,.244,-.042],[.068*x,.219+h*.25,.078*z-.009],
      [.095*x,.16,.104*z+.006],[.099*x+.009*k,.089,.103*z+.012],
      [.094*x-.008*k+.016*Math.cos(a*4),.025,.096*z+.038],[.114*x+h*.55,-.056+h,.122*z+.071],
      [.105*x+.016*k+.016*Math.sin(4*a),-.119+h,.137*z+.091])
  }
  for(const s of [-1,1]){
    for(let i=0;i<7;i++){
      const f=i*.004
      lock(i%2?hair:0x38231b,.011,[-.016,.24,-.038],[s*.044,.214,-.086+f],
        [s*(.068+f),.157,-.083+f],[s*(.081+f),.089,-.034+f],[s*(.082+f),.02,-.043+f],
        [s*(.086+f),-.035-f,-.054],[s*(.084+f),-.084-2*f,-.1])
    }
  }
  finish(crown,crownAt)

  const limbs=[-1,1].map(s=>{
    const thigh=joint(hips,s*.081,0,0)
    form(denim,0,[[-.327,.076,.08],[-.312,.08,.084],[-.263,.076,.081],[-.204,.083,.086],
      [-.168,.081,.089],[-.095,.089,.103,.009],[-.056,.086,.096,.005],[.032,.076,.093]],.87)
    form(0x43453f,0,[[-.333,.08,.084],[-.317,.081,.085]],.86)
    cord(0x817b69,.002,[s*.081,-.327,0],[s*.083,-.219,.003],[s*.09,-.075,.02])
    cord(0x323432,.003,[s*.067,-.144,-.057],[s*.08,-.095,-.044],[s*.085,-.056,-.026])
    finish(thigh)
    const shin=joint(thigh,0,-.438,0)
    form(skin,0,[[-.355,.033,.037,.005],[-.318,.032,.039,.006],[-.278,.035,.044,.01],
      [-.208,.047,.055,.016],[-.156,.054,.062,.016],[-.117,.055,.064,.012],
      [-.088,.052,.058,.006],[-.056,.046,.051],[-.022,.047,.05,-.003],
      [-.011,.048,.053,-.005],[0,.049,.055,-.006],[.012,.05,.055,-.005],
      [.026,.05,.053,-.002],[.045,.051,.055],[.073,.055,.06],[.107,.061,.067],
      [.144,.066,.071]],1,s>0)
    // Soft contact shadow beneath the shorts, fading down to the kneecap.
    const leg=parts[0]!
    const colors=leg.getAttribute('color'),points=leg.getAttribute('position')
    for(let i=0;i<points.count;i++){
      const occlusion=1-.45*Math.min(1,Math.max(0,(points.getY(i)-.052)/.06))
      colors.setXYZ(i,colors.getX(i)*occlusion,colors.getY(i)*occlusion,colors.getZ(i)*occlusion)
    }
    form(0xe0d8c8,0,[[-.402,.04,.048],[-.36,.038,.043],[-.309,.037,.043,.006]])
    for(const y of [-.322,-.338])form(sole,0,[[y,.038,.044,.006],[y+.007,.038,.044,.006]])
    const knee=bindLeg(mergeGeometries(parts),material,thigh,shin)
    parts.length=0
    const foot=joint(shin,0,-.432,0)
    form(boot,0,[[-.083,.057,.134,-.052],[-.049,.057,.131,-.052],[-.034,.054,.108,-.037],
      [.012,.049,.075,-.012],[.045,.047,.056]],.76)
    form(sole,0,[[-.099,.054,.132,-.05],[-.088,.06,.139,-.05]],.66)
    form(0xd8cbb2,0,[[-.089,.06,.139,-.05],[-.069,.06,.14,-.05],[-.062,.058,.135,-.051]],.66)
    cord(leather,.009,[-.039,.012,.038],[0,.009,.058],[.039,.012,.038])
    cord(0xb9ac94,.004,[s*.057,-.049,-.101],[s*.056,-.023,-.03],[s*.046,.001,.031])
    for(let i=0;i<5;i++){
      const y=.015-i*.012,z=-.083-i*.016
      cord(0xd6d0bd,.003,[-.032,y-.006,z+.012],[0,y,z],[.032,y-.011,z+.009])
    }
    finish(foot)
    const arm=joint(chest,s*.189,.408,0)
    form(blue,0,[[-.332,.048,.049],[-.296,.055,.054],[-.273,.05,.051],[-.254,.059,.062],
      [-.233,.055,.058],[-.18,.058,.061],[-.105,.064,.07],[-.043,.068,.077],
      [.007,.066,.074],[.039,.054,.059],[.056,.038,.041],[.065,.01,.017]])
    finish(arm)
    const elbow=joint(arm,0,-.303,0)
    form(blue,0,[[-.258,.042,.045],[-.237,.05,.055],[-.215,.045,.047],[-.193,.052,.054],
      [-.169,.047,.051],[-.123,.056,.058],[-.079,.057,.06],[-.056,.053,.056],
      [-.035,.061,.061],[-.009,.057,.056],[.025,.048,.05]])
    form(fold,0,[[-.29,.034,.037],[-.282,.038,.039],[-.252,.042,.045]])
    oval(skin,0,-.317,0,.024,.051,.038)
    for(let i=0;i<4;i++)oval(skin,-s*.009,-.369+.003*i,(i-1.5)*.016,.011,.038-.002*i,.009,-s*.28)
    oval(skin,-s*.017,-.332,-.032,.011,.035,.014)
    finish(elbow)
    elbow.name=s<0?'elbowL':'elbowR'
    return {s,thigh,knee,shin,foot,arm,elbow}
  })

  const gait=createGait(),turn=createTurn(),idle=createIdle(),sway=createSway()
  const mix=(a:number,b:number,t:number)=>a+(b-a)*t
  const smooth=(n:number)=>{
    const t=Math.min(1,Math.max(0,n))
    return t*t*(3-2*t)
  }
  const sampleStairs=stairSampler()
  let stepping=0,striding=0
  let previousY:number|undefined
  // Foot placement (ANIM_06). Ground heights are read-only. Each foot keeps
  // its support height in world Y so a root snap onto a step does not move
  // a planted shoe. settle carries the pelvis smoothly over such a snap.
  const ground=groundSampler()
  const planted=[NaN,NaN],liftoff=[0,0],landing=[NaN,NaN],swung=[NaN,NaN]
  let settle=0,crouch=0,mapped=false,riding=false
  // Share left of the arms that held a rifle (ANIM_12).
  let braced=false,loosen=0
  function pose(dt:number,speed:number,air:boolean,reduced:boolean,heading?:number){
    if(riding){
      // Back on foot: forget the ride's lean and the walk's old contacts.
      riding=false
      root.rotation.x=root.rotation.z=0
      hips.position.z=0
      hips.rotation.x=0
      gait.reset()
      idle.reset()
      settle=crouch=0
      planted.fill(NaN)
      landing.fill(NaN)
      swung.fill(NaN)
      liftoff.fill(0)
      previousY=undefined
    }
    const settling=gait.active || turn.active
    // Walk sets the root from the resolved capsule before posing.
    const y=root.position.y
    const vertical=dt>0 && previousY!==undefined?(y-previousY)/Math.min(dt,.15):0
    const snap=previousY===undefined?0:y-previousY
    previousY=y
    const body=gait.update(dt,speed,air,reduced,vertical)
    const pivot=turn.update(dt,heading,speed,air,reduced)
    // Idle motion only moves bones below the root, never the root or camera.
    const rest=idle.update(dt,speed,air,reduced)
    root.rotation.y=pivot.yaw
    // Hair and drawcords follow the body's acceleration and turn.
    const motion=sway.update(dt,root.position,pivot.yaw,reduced,air)
    crown.rotation.set(motion.hair.pitch,0,motion.hair.roll)
    for(const [i,c] of cords.entries())c.rotation.set(motion.cord.pitch,0,motion.cord.roll*(i?1:.85))
    hips.rotation.y=-pivot.lag
    hips.rotation.z=rest.roll
    hips.position.x=rest.shift
    const flight=air?undefined:sampleStairs(root.position)
    const blend=flight?smooth(1+Math.min(flight.depth,flight.stairs.front-flight.stairs.back-flight.depth)/.55):0
    const facing=flight?Math.cos(pivot.yaw-flight.yaw):0
    stepping=mix(stepping,Math.min(1,speed/.36),1-Math.exp(-dt*22))
    if(stepping<.001)stepping=0
    // A stair run takes two treads per stride. Blend from single treads
    // between a brisk walk (1 m/s) and the stair run (2.2 m/s, CORE_08).
    striding=mix(striding,flight?smooth((speed-1)/.8):0,1-Math.exp(-dt*12))
    if(striding<.001)striding=0
    // Keep the pelvis moving along the incline. Bend the uphill knee
    // instead of hoisting the whole skeleton on each new contact.
    hips.position.y=mix(body.height,.838-.025*striding,blend)-pivot.drop
    // Traversal lifts the root a whole riser or curb in one frame. Hold the
    // pelvis where it was and let it catch up over about a tenth of a second.
    // Place feet only while the root stands on ground this sampler knows,
    // exactly as traversal resolved it. Elsewhere (upper floors, synthetic
    // test poses, ground added later) the legs keep the flat-ground solve.
    if(!air){
      const under=ground(root.position)
      mapped=under!==undefined && Math.abs(under-y)<1e-9
    }
    if(!mapped){settle=0;planted.fill(NaN);landing.fill(NaN);swung.fill(NaN)}
    if(mapped && !air && !flight && Math.abs(snap)>.02 && Math.abs(snap)<.3)settle-=snap
    // A runner crosses a step in a fraction of a second, so the pelvis
    // catches up faster at pace: 110 ms walking, about 30 ms sprinting.
    if(dt>0)settle*=Math.exp(-dt/(.11*Math.min(1,2.2/Math.max(speed,.01))))
    if(Math.abs(settle)<1e-4)settle=0
    const yaw=pivot.yaw,cy=Math.cos(yaw),sy=Math.sin(yaw)
    const support=limbs.map(({s},i)=>{
      const f=body.feet[i]!,place=mapped?1-blend:0
      if(!place){planted[i]=NaN;return {lift:0,pitch:0,floor:-Infinity,swinging:false,settling:false}}
      const at=(z:number)=>footSupport(ground,root.position.x+s*.081*cy+z*sy,root.position.z-s*.081*sy+z*cy,-sy,-cy,y)
      const here=at(f.z)
      let lift:number,pitch=0,settling=false
      if(air){
        // Only keep an airborne shoe out of a step it passes over.
        lift=Math.max(0,here.offset-f.lift)
        planted[i]=NaN
      }else if(f.swing>0 && f.swing<1){
        // Carry the swing from the lift-off height to the landing height,
        // never below the surface under the shoe. The predicted landing
        // slides with the body and can cross a riser mid-swing, so ease it.
        const land=at(f.land-f.ahead).offset
        landing[i]=Number.isNaN(landing[i]!)?liftoff[i]!:mix(landing[i]!,land,1-Math.exp(-dt/.02))
        lift=Math.max(here.offset,mix(liftoff[i]!,landing[i]!,smooth(f.swing)))
        // Past a nosing the shoe lowers toward the next tread at up to 3 m/s
        // instead of dropping a riser in one frame. Rising is immediate.
        if(!Number.isNaN(swung[i]!) && dt>0)lift=Math.max(lift,swung[i]!-3*dt)
        swung[i]=lift
        planted[i]=NaN
      }else{
        // A planted shoe eases onto its support in world height, then holds.
        const target=y+here.offset
        // Touch down from the swing height, not from wherever the target is.
        if(Number.isNaN(planted[i]!) && !Number.isNaN(swung[i]!))planted[i]=y+swung[i]!
        planted[i]=Number.isNaN(planted[i]!)||!(dt>0)?target:mix(planted[i]!,target,1-Math.exp(-dt/.035))
        lift=planted[i]!-y
        settling=Math.abs(target-planted[i]!)>.002
        pitch=here.pitch
        liftoff[i]=lift
        landing[i]=NaN
        swung[i]=NaN
      }
      return {lift:lift*place,pitch:pitch*place,floor:here.offset*place,swinging:!air && f.swing>0 && f.swing<1,settling}
    })
    hips.position.y+=settle*(1-blend)
    // Each leg must still reach its shoe, as in the gait solver. A planted
    // shoe ahead on a lower step holds the pelvis down over the stance knee,
    // as when stepping down. The pelvis eases toward a swinging shoe, which
    // carries no weight and may touch down a moment later. A trailing shoe
    // left on a lower step crouches at most 8 cm, then rises onto its toe.
    const reaches=body.feet.map((f,i)=>.099+f.lift+support[i]!.lift+Math.sqrt(Math.max(0,.869**2-f.z**2)))
    let ahead=0,behind=0,reaching=0
    for(const [i,r] of reaches.entries()){
      const need=hips.position.y-r
      if(support[i]!.swinging || support[i]!.settling)reaching=Math.max(reaching,need)
      else if(body.feet[i]!.z<=0)ahead=Math.max(ahead,need)
      else behind=Math.max(behind,need)
    }
    const trail=Math.max(Math.min(behind,.08),Math.min(reaching,.14))
    crouch=!mapped || !(dt>0)?trail:mix(crouch,trail,1-Math.exp(-dt/.05))
    if(crouch<1e-5)crouch=0
    hips.position.y-=Math.max(ahead,crouch)
    for(const [i,r] of reaches.entries()){
      const short=hips.position.y-r
      if(short>0){
        support[i]!.lift+=short
        if(body.feet[i]!.z>0)support[i]!.pitch-=Math.asin(Math.min(1,short/.17))
      }
    }
    const lean=mix(body.lean,-.06-(.084+.11*striding)*facing*stepping,blend)
    chest.rotation.set(lean+rest.chest[0],body.twist+pivot.lead+rest.chest[1],body.roll+pivot.bank+rest.chest[2])
    head.rotation.set(-lean*.78+rest.head[0],-body.twist*.8+pivot.lead*.38+rest.head[1],-pivot.bank*.48+rest.head[2])
    for(const [i,{s,thigh,knee,shin,foot,arm,elbow}] of limbs.entries()){
      const target=body.feet[i]!
      let {z,lift,pitch,arm:swing}=target
      let elbowX=target.elbow
      if(flight && blend){
        const {stairs,base,depth}=flight
        const {going,rise,steps}=stairs
        const u=depth/going
        // Reverse the same trajectory downhill. One foot stays at a tread
        // centre while the other clears the nosings and passes it. With n
        // treads per stride the support foot sits on tread centre n·k + ½.
        const tread=(n:number)=>{
          const v=(u-.5)/n+.5,k=Math.floor(v),t=v-k
          const support=(k&1)===i
          const arc=support?0:Math.sin(Math.PI*t)**2*stepping
          const offset=support?0:(2*smooth(t)-1)*stepping
          const centre=n*k+.5+offset*n
          const level=Math.min(steps,Math.max(0,centre+.5))
          return {z:(u-centre)*going*facing+.043,lift:base+level*rise-y+(.145+.07*(n-1))*arc,
            pitch:-.08*arc,swing:-.13+s*(.23+.22*(n-1))*stepping*facing*Math.cos(Math.PI*v)}
        }
        const one=tread(1),two=striding?tread(2):one
        z=mix(z,mix(one.z,two.z,striding),blend)
        lift=mix(lift,mix(one.lift,two.lift,striding),blend)
        pitch=mix(pitch,mix(one.pitch,two.pitch,striding),blend)
        swing=mix(swing,mix(one.swing,two.swing,striding),blend)
        elbowX=mix(elbowX,1.5,striding*blend)
      }
      lift+=support[i]!.lift
      pitch+=support[i]!.pitch
      // A swinging shoe lifted onto a higher step can fold the knee past a
      // sprinter's range. Lower it toward the step, never into it.
      if(support[i]!.swinging){
        const fold=.438**2+.432**2+2*.438*.432*Math.cos(KNEE_LIMIT)-z*z
        const low=hips.position.y-.099-Math.sqrt(Math.max(0,fold))
        if(lift>low)lift=Math.max(low,support[i]!.floor)
      }
      let down=hips.position.y-.099-lift,side=0
      if(rest.amount){
        // A shifted, rolled pelvis keeps each sole where it stood. Express
        // the ankle target in the rolled hip frame and solve in 3D.
        const r=rest.roll,c=Math.cos(r),n=Math.sin(r)
        const dx=s*.081*(1-c)-rest.shift,dy=-down-s*.081*n
        side=c*dx+n*dy
        down=-(c*dy-n*dx)
      }
      const bend=Math.acos(Math.min(1,(down*down+z*z+side*side-.438**2-.432**2)/(2*.438*.432)))
      const reach=.438+.432*Math.cos(bend),splay=side?Math.asin(Math.max(-1,Math.min(1,side/reach))):0
      thigh.rotation.x=Math.atan2(-z,down)+Math.atan2(.432*Math.sin(bend),reach*Math.cos(splay))
      thigh.rotation.y=0
      thigh.rotation.z=splay
      shin.rotation.x=-bend
      knee.rotation.x=-bend*.5
      foot.rotation.y=-s*.075
      foot.rotation.z=-splay-rest.roll
      foot.rotation.x=-thigh.rotation.x+bend+pitch
      const loose=rest.arms[i]!
      arm.position.y=.408+rest.shoulder
      arm.rotation.set(swing+loose.swing,0,s*(body.spread+Math.abs(pivot.bank)-s*pivot.bank*.42+loose.spread))
      elbow.rotation.z=-s*.22
      elbow.rotation.x=elbowX+loose.elbow
    }
    const loosening=loosen>0
    if(loosening){
      loosen=reduced?0:Math.max(0,loosen-dt/.2)
      turnTo(before,smooth(loosen),upper)
    }
    return loosening || settling || gait.active || turn.active || air || rest.changed || settle!==0 || crouch!==0 || sway.active
  }
  const _target=new Vector3(),_pole=new Vector3(),_inverse=new Matrix4(),_q=new Quaternion(),_r=new Quaternion()
  const _qLoose=new Quaternion(),_e=new Euler()
  /** Put hand i (left first) on a target in the root frame, by weight. */
  function reachFor(i:number,h:HandTarget){
    if(!(h.weight>0))return
    const {arm,elbow}=limbs[i]!
    hips.updateMatrix()
    chest.updateMatrix()
    _inverse.multiplyMatrices(hips.matrix,chest.matrix).invert()
    _target.set(...h.at).applyMatrix4(_inverse).sub(arm.position)
    _r.multiplyQuaternions(hips.quaternion,chest.quaternion).invert()
    _pole.set(...h.pole).applyQuaternion(_r)
    const bend=twoBone(_target,BODY.upperArm,BODY.forearm,_pole,1,_q)
    _qLoose.copy(arm.quaternion)
    arm.quaternion.slerpQuaternions(_qLoose,_q,h.weight)
    const x=elbow.rotation.x,z=elbow.rotation.z
    elbow.rotation.set(x+(bend-x)*h.weight,0,z*(1-h.weight))
  }
  // Poses to ease from and to when getting on and off a bicycle (ANIM_11).
  const bones=[hips,chest,head,...limbs.flatMap(l=>[l.thigh,l.knee,l.shin,l.foot,l.arm,l.elbow])]
  const snapshot=()=>({at:new Vector3(),turns:bones.map(()=>new Quaternion())})
  const before=snapshot(),stance=snapshot()
  let kept=1
  function remember(p:typeof before){
    p.at.copy(hips.position)
    for(const [i,b] of bones.entries())p.turns[i]!.copy(b.quaternion)
  }
  const upper=[chest,head,...limbs.flatMap(l=>[l.arm,l.elbow])]
  function turnTo(p:typeof before,share:number,only=bones){
    for(const [i,b] of bones.entries())if(only.includes(b))b.quaternion.slerp(p.turns[i]!,share)
    // Walking never sets this angle, so leave none behind.
    for(const {elbow} of limbs)elbow.rotation.y=0
  }
  function approach(p:typeof before,share:number){
    // The rider's pelvis has its own place beside the bicycle: take the height and the sway only.
    hips.position.x+=p.at.x*share
    hips.position.y=mix(hips.position.y,p.at.y,share)
    turnTo(p,share)
  }
  /**
   * Ride pose (ANIM_09). The caller puts the root on the bicycle's ground
   * point with its yaw; the rider supplies pitch, roll and every joint, so
   * feet stay on the pedals and hands on the grips while the bicycle leans.
   * keep is the share left of the pose before, settle the share of the plain
   * stance that follows (ANIM_11).
   */
  function ride(dt:number,r:RiderPose,reduced:boolean,keep=0,settle=0){
    riding=true
    if(keep>kept)remember(before)
    kept=keep
    const yaw=root.rotation.y
    root.rotation.set(r.pitch,yaw,-r.roll)
    // Keep the turn state facing the bicycle, so walking resumes facing it.
    turn.update(dt,yaw,0,false,reduced)
    // Hair and drawcords follow the ride's speed and turns (ANIM_07).
    const motion=sway.update(dt,root.position,yaw,reduced,false)
    crown.rotation.set(motion.hair.pitch,0,motion.hair.roll)
    for(const [i,c] of cords.entries())c.rotation.set(motion.cord.pitch,0,motion.cord.roll*(i?1:.85))
    hips.position.set(...r.hips)
    hips.rotation.set(r.hipsPitch,0,r.hipsRoll)
    chest.rotation.set(...r.chest)
    head.rotation.set(...r.head)
    hips.updateMatrix()
    _inverse.copy(hips.matrix).invert()
    _r.copy(hips.quaternion).invert()
    for(const [i,{s,thigh,knee,shin,foot}] of limbs.entries()){
      const f=r.feet[i]!
      _target.set(...f.ankle).applyMatrix4(_inverse)
      _target.x-=thigh.position.x
      _pole.set(...f.pole).applyQuaternion(_r)
      const bend=twoBone(_target,BODY.thigh,BODY.shin,_pole,-1,thigh.quaternion)
      shin.rotation.set(-bend,0,0)
      knee.rotation.set(-bend*.5,0,0)
      // Foot pitch is given in the root frame: undo the chain above it.
      _q.setFromEuler(_e.set(f.pitch,-s*.06,0))
      foot.quaternion.copy(hips.quaternion).multiply(thigh.quaternion).multiply(shin.quaternion).invert().multiply(_q)
    }
    // Arms start from a relaxed hang, then reach for the grips.
    for(const [i,{s,arm,elbow}] of limbs.entries()){
      arm.position.y=.408
      arm.rotation.set(.05,0,s*.07)
      elbow.rotation.set(.25,0,-s*.22)
      reachFor(i,r.hands[i]!)
    }
    if(keep)approach(before,keep)
    if(settle)approach(stance,settle)
    return true
  }
  function reset(){
    remember(before)
    kept=1
    loosen=0
    sway.reset()
    gait.reset()
    turn.reset()
    idle.reset()
    settle=crouch=0
    planted.fill(NaN)
    landing.fill(NaN)
    swung.fill(NaN)
    liftoff.fill(0)
    previousY=undefined
    pose(0,0,false,false)
    stepping=0
    striding=0
    previousY=undefined
    remember(stance)
    // The rifle has gone: let the arms down from where they held it.
    loosen=Number(braced)
    braced=false
  }
  reset()
  function resetFacing(yaw=0){
    reset()
    turn.reset(yaw)
    root.rotation.y=yaw
  }
  // Layer a braced upper body over the current stride without moving the feet.
  // hold is how far the arms have taken the rifle.
  function brace({hands,raised,side,kick,pitch,hold}:{hands:Pair<HandTarget>,raised:number,side:number,kick:number,pitch:number,hold:number}){
    braced=true
    chest.rotation.x+=hold*(raised*(-.13+Math.max(-.35,Math.min(.27,pitch*.32)))+.043*kick)
    chest.rotation.y-=hold*side*(.18+.22*raised)
    chest.rotation.z-=hold*side*.065*raised
    head.rotation.x+=hold*.104*raised
    head.rotation.y+=hold*side*(.18+.22*raised)
    head.rotation.z-=hold*side*.16*raised
    for(const [i,h] of hands.entries())reachFor(i,h)
  }
  return {root,pose,ride,brace,reset:import.meta.env.DEV?resetFacing:reset,
    /** Joints for tooling and tests (ANIM_09): pelvis, chest, head and limbs, left first. */
    joints:{hips,chest,head,limbs},
    /** Pivots for tooling: the crown carrying the long hair and both drawcords. */
    sway:{crown,cords}}
}
