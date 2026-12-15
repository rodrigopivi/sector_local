import {
  BufferGeometry, Color, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial,
  SphereGeometry, Vector3, CatmullRomCurve3, TubeGeometry,
} from 'three/webgpu'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Dimensions in metres. The body faces -Z with its origin between the soles.
// A cross-section has height, half width, half depth and optional fore/aft offset.
type Ring=[number,number,number,number?]
type XYZ=[number,number,number]
const rust=0xb4512d,fold=0x843a25,denim=0x283440,boot=0x493329,sole=0x211e20
const skin=0xad6948,hair=0x241917,canvas=0x254949,leather=0x81482b,brass=0xd0a365
const tau=Math.PI*2

export function protagonist(){
  const root=new Group()
  root.name='Caminante'
  const material=new MeshStandardMaterial({vertexColors:true,roughness:.79})
  const parts:BufferGeometry[]=[]
  function joint(parent:Group,x:number,y:number,z:number){
    const g=new Group()
    parent.add(g)
    g.position.set(x,y,z)
    return g
  }
  function add(geometry:BufferGeometry,tint:number){
    const g=geometry.index ? geometry.toNonIndexed() : geometry
    g.deleteAttribute('uv')
    const p=g.getAttribute('position'),colors=[],color=new Color(tint)
    for(let i=0;i<p.count;i++){
      const fabric=tint===rust||tint===denim||tint===canvas
      const grain=Math.sin(88*p.getY(i)+15*p.getX(i)+6*p.getZ(i))
      const variation=fabric ? .91+.09*grain:.96+.04*grain
      colors.push(color.r*variation,color.g*variation,color.b*variation)
    }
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
  function form(tint:number,x:number,rings:Ring[],power=1){
    const p:number[]=[],indices:number[]=[],n=20
    const shape=(a:number)=>Math.sign(a)*Math.pow(Math.abs(a),power)
    for(const [j,[y,w,d,z=0]] of rings.entries()){
      for(let i=0;i<n;i++){
        const a=i*tau/n
        const cloth=tint===denim || tint===rust
        const crease=cloth ? .004*Math.sin(5*a+82*y):0
        p.push(x+(w+crease)*shape(Math.cos(a)),y+crease,z+(d+crease)*shape(Math.sin(a)))
        const u=j*n+i,v=j*n+(i+1)%n
        if(j)indices.push(u-n,u,v-n,v-n,u,v)
      }
    }
    const last=(rings.length-1)*n
    for(let i=1;i<n-1;i++)indices.push(0,i,i+1,last,last+i+1,last+i)
    const g=new BufferGeometry()
    g.setAttribute('position',new Float32BufferAttribute(p,3))
    g.setIndex(indices)
    g.computeVertexNormals()
    add(g,tint)
  }
  // One draw per rigid segment. Joint overlaps are hidden inside the folds.
  function finish(parent:Group){
    const mesh=new Mesh(mergeGeometries(parts),material)
    mesh.castShadow=mesh.receiveShadow=true
    parent.add(mesh)
    parts.length=0
  }
  const hips=joint(root,0,.93,0)
  oval(denim,0,.005,.012,.168,.11,.124)
  finish(hips)
  const chest=joint(hips,0,.035,0)
  form(rust,0,[[-.048,.176,.135],[-.01,.185,.139],[.04,.178,.126],[.096,.187,.13],
    [.14,.166,.124],[.26,.188,.139],[.37,.21,.142],[.439,.232,.124],
    [.478,.208,.101],[.51,.105,.085]],.82)
  form(fold,0,[[-.052,.175,.13],[-.04,.18,.137],[-.021,.182,.14]],.81)
  cord(0x352722,.005,[0,-.045,-.137],[0,.141,-.128],[0,.355,-.144],[0,.51,-.09])
  // Gathered hood, high collar and the stitched shoulder yoke.
  oval(fold,0,.444,.115,.165,.08,.077)
  oval(0xc96435,0,.477,.102,.156,.07,.08)
  form(rust,0,[[.465,.114,.092],[.53,.106,.109],[.554,.097,.094]])
  form(skin,0,[[.49,.068,.067],[.626,.061,.072,-.009]])
  // Waxed canvas pack with a leather base, rolled flap, straps and brass tabs.
  form(canvas,0,[[.028,.113,.062,.169],[.067,.149,.093,.175],[.313,.152,.089,.171],
    [.369,.137,.082,.169],[.405,.102,.054,.166]],.59)
  form(leather,0,[[.026,.117,.065,.171],[.049,.143,.087,.175],[.094,.153,.096,.175]],.59)
  form(0x325657,0,[[.242,.136,.077,.201],[.265,.15,.086,.19],[.35,.15,.084,.18],[.389,.12,.071,.173]],.59)
  form(0x1e3839,0,[[.12,.097,.028,.268],[.133,.115,.037,.266],[.213,.114,.038,.264],[.23,.1,.03,.264]],.54)
  cord(0xb68457,.003,[-.1,.2,.298],[0,.2,.305],[.097,.2,.298])
  cord(boot,.009,[-.057,.375,.166],[0,.423,.166],[.057,.375,.166])
  for(const s of [-1,1]){
    cord(0x233737,.023,[s*.135,.355,.168],[s*.139,.48,.069],[s*.144,.48,-.068],
      [s*.139,.332,-.134],[s*.162,.171,-.092],[s*.167,.092,.046],[s*.123,.11,.154])
    cord(leather,.013,[s*.086,.357,.249],[s*.086,.269,.274],[s*.086,.233,.271])
    oval(brass,s*.086,.255,.281,.017,.012,.004)
    cord(fold,.006,[s*.067,.045,-.135],[s*.131,.126,-.1],[s*.159,.162,-.067])
  }
  // Embroidered ridge patch and a small zipper pull.
  oval(0xd39855,0,.311,.277,.039,.03,.005)
  cord(0xffedcf,.004,[-.029,.305,.282],[-.01,.323,.282],[.002,.31,.282],[.013,.318,.282],[.028,.304,.282])
  cord(brass,.004,[.071,.2,.305],[.066,.179,.309],[.073,.175,.309])
  finish(chest)

  const head=joint(chest,0,.55,-.018)
  form(skin,0,[[.008,.041,.04,-.057],[.042,.08,.078,-.031],[.113,.094,.102,-.009],
    [.164,.092,.102],[.209,.071,.087],[.233,.03,.046]])
  oval(hair,0,.168,.023,.104,.108,.11)
  oval(hair,0,.101,.071,.084,.085,.051)
  for(let i=0;i<27;i++){
    const a=i*tau/27
    oval(i%3?hair:0x362622,.076*Math.sin(a),.164+.029*Math.cos(a*4)-.021*Math.cos(a),.088*Math.cos(a)+.008,.029,.047,.036)
  }
  for(let i=0;i<16;i++){
    const a=i*tau/16
    oval(0x30211d,.072*Math.sin(a),.212+.01*Math.sin(i*3),.085*Math.cos(a),.038,.046,.042)
  }
  for(const s of [-1,1]){
    oval(skin,s*.092,.095,.005,.016,.028,.019)
    oval(hair,s*.089,.135,.007,.012,.044,.038)
    oval(hair,s*.039,.126,-.103,.025,.005,.006,s*.12)
    oval(0x39251c,s*.038,.107,-.103,.016,.005,.006)
    oval(hair,s*.064,.046,-.057,.019,.044,.031,-s*.48)
  }
  oval(skin,0,.086,-.109,.014,.024,.018)
  oval(hair,0,.023,-.078,.058,.025,.033)
  oval(0x74382a,0,.047,-.11,.025,.004,.004)
  finish(head)

  const limbs=[-1,1].map(s=>{
    const thigh=joint(hips,s*.094,0,0)
    form(denim,0,[[-.48,.059,.061],[-.421,.07,.076,-.007],[-.365,.074,.073],
      [-.333,.07,.071],[-.194,.092,.094],[-.064,.096,.115,.01],[.043,.081,.093]],.89)
    oval(0x34404a,s*.079,-.19,.002,.02,.085,.072)
    cord(0x43505a,.0025,[s*.07,-.39,0],[s*.089,-.212,.019],[s*.094,-.054,.027])
    finish(thigh)
    const shin=joint(thigh,0,-.438,0)
    form(denim,0,[[-.398,.061,.064],[-.35,.069,.072],[-.322,.057,.061],
      [-.17,.073,.085,.015],[-.061,.061,.065],[.015,.064,.068]],.86)
    oval(0x1d2731,0,-.326,.015,.065,.013,.06,s*.15)
    finish(shin)
    const foot=joint(shin,0,-.432,0)
    form(boot,0,[[-.078,.073,.143,-.047],[-.046,.071,.14,-.047],
      [-.022,.069,.122,-.033],[.026,.066,.077],[.093,.065,.071]],.7)
    form(sole,0,[[-.099,.07,.143,-.046],[-.084,.075,.15,-.046],[-.066,.075,.149,-.046]],.62)
    form(0x916649,0,[[-.071,.076,.15,-.046],[-.063,.075,.148,-.046]],.62)
    cord(0x866549,.004,[-.058,-.035,-.118],[0,.009,-.113],[.058,-.035,-.118])
    finish(foot)
    const arm=joint(chest,s*.22,.409,0)
    form(rust,0,[[-.34,.061,.063],[-.299,.072,.07],[-.256,.067,.072],[-.09,.082,.089],
      [-.009,.078,.085],[.047,.06,.065],[.067,.026,.033]])
    oval(fold,s*.075,-.116,.005,.009,.045,.043)
    oval(0xcf9b61,s*.083,-.116,.005,.004,.026,.026)
    finish(arm)
    const elbow=joint(arm,0,-.303,0)
    form(rust,0,[[-.265,.045,.048],[-.23,.056,.057],[-.199,.05,.053],
      [-.129,.066,.067],[-.049,.075,.073],[.025,.063,.058]])
    form(fold,0,[[-.286,.041,.043],[-.259,.049,.051]])
    oval(skin,0,-.319,0,.031,.055,.046)
    for(let i=0;i<4;i++)oval(skin,-s*.008,-.376+.002*i,(i-1.5)*.019,.017,.042-.002*i,.012,-s*.22)
    oval(skin,-s*.025,-.333,-.039,.018,.043,.02)
    finish(elbow)
    return {s,thigh,shin,foot,arm,elbow}
  })

  let phase=0,weight=0
  function pose(dt:number,speed:number,air:boolean,reduced:boolean){
    const settling=weight>0
    const run=Math.min(1,Math.max(0,(speed-2)/3))
    const stride=1.52+run*1.48
    weight+=(Math.min(1,speed/1.3)-weight)*(1-Math.exp(-dt*18))
    if(!air)phase=(phase+dt*speed/stride)%1
    if(weight<.001)weight=0
    const swing=Math.cos(phase*tau)*weight
    const rest=air?0:1-weight
    hips.position.y=.96-weight*(.068+.043*run+.021*Math.cos((phase-.02)*2*tau)*(reduced?0:1))
    chest.rotation.set(-weight*(.08+run*.21),swing*.13+rest*.065,rest*.018)
    head.rotation.set(-chest.rotation.x*.78,-chest.rotation.y*.8,0)
    for(const {s,thigh,shin,foot,arm,elbow} of limbs){
      // Plant the sole for the stance interval, then swing the ankle back
      // to the next contact. Solve the two leg lengths at the knee.
      const t=(phase+(s===1 ? .5 : 0))%1,stance=.52-.24*run
      const u=Math.max(0,(t-stance)/(1-stance))
      const reach=stride*stance/2
      const z=air?s*.19:s*rest*.063+weight*reach*(u?Math.cos(Math.PI*u):2*t/stance-1)
      const lift=air?(s>0 ? .21 : .1):weight*(.13+.17*run)*Math.sin(Math.PI*u)**2
      const down=hips.position.y-.099-lift
      const bend=Math.acos(Math.min(1,(down*down+z*z-.438**2-.432**2)/(2*.438*.432)))
      thigh.rotation.x=Math.atan2(-z,down)+Math.atan2(.432*Math.sin(bend),.438+.432*Math.cos(bend))
      thigh.rotation.z=s*.045*rest
      shin.rotation.x=-bend
      foot.rotation.y=-s*.16*rest
      foot.rotation.z=-thigh.rotation.z
      foot.rotation.x=-thigh.rotation.x+bend-lift*1.8
      arm.rotation.set(air?s*.57:s*swing*(.43+run*.28)-.16,0,s*(air ? .54 : .104))
      elbow.rotation.z=-s*.22
      elbow.rotation.x=air ? .87 : .31+weight*(.21+run*.78)
    }
    return settling || weight>0 || air
  }
  function reset(){
    phase=weight=0
    root.rotation.y=0
    pose(0,0,false,false)
  }
  reset()
  return {root,pose,reset}
}
