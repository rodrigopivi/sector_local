import {BufferGeometry,CatmullRomCurve3,Color,Float32BufferAttribute,Mesh,MeshStandardMaterial,TubeGeometry,Vector3} from 'three/webgpu'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

type XYZ=readonly [number,number,number]
/** Height, half the width, half the depth and the middle of the depth. */
type Ring=readonly [number,number,number,number]
const GREEN=0x3c9760,DEEP=0x2a7547,BASE=0x263d33,DARK=0x18211e,PAD=0x24332d,METAL=0xb9bdb8,GLOW=0xd8dccb

/**
 * SL_44. The backpack of the courier, in the frame of the chest of the protagonist, whose front is −Z and whose back
 * reaches z = .12. One mesh with the colours in its vertices, so it costs one draw.
 */
export function backpack(){
  const parts:BufferGeometry[]=[]
  function add(p:number[],shade:number[],index:number[],tint:number){
    const g=new BufferGeometry(),c=new Color(tint)
    g.setAttribute('position',new Float32BufferAttribute(p,3)).setIndex(index)
    g.setAttribute('color',new Float32BufferAttribute(shade.flatMap(s=>[c.r*s,c.g*s,c.b*s]),3))
    g.computeVertexNormals()
    parts.push(g)
  }
  /** A soft closed form through rings from the bottom to the top. A lower `e` is squarer. `slack` creases the cloth. */
  function soft(tint:number,rings:readonly Ring[],e=.62,slack=.0022,x=0){
    const n=40,rows=[...rings],p:number[]=[],shade:number[]=[],index:number[]=[]
    const [low,high]=[rings[0]!,rings.at(-1)!]
    rows.unshift([low[0],0,0,low[3]]);rows.push([high[0],0,0,high[3]])
    for(const [j,[y,w,d,z]] of rows.entries())for(let i=0;i<n;i++){
      const a=i/n*Math.PI*2,c=Math.cos(a),s=Math.sin(a)
      const crease=w?slack*(Math.sin(3*a+y*41)+.6*Math.sin(7*a-y*67)):0
      p.push(x+Math.sign(c)*Math.abs(c)**e*(w+crease),y,z+Math.sign(s)*Math.abs(s)**e*(d+crease))
      shade.push(1+crease*38)
      if(j){const u=j*n+i,v=j*n+(i+1)%n;index.push(u-n,u,v-n,v-n,u,v)}
    }
    add(p,shade,index,tint)
  }
  function cord(tint:number,r:number,...points:XYZ[]){
    const g=new TubeGeometry(new CatmullRomCurve3(points.map(q=>new Vector3(...q))),points.length*6,r,6)
    add([...g.getAttribute('position').array],Array(g.getAttribute('position').count).fill(1),[...g.getIndex()!.array],tint)
    g.dispose()
  }
  /** A flat padded band. It lies on the body, whose middle is `core`. */
  function band(tint:number,half:number,thick:number,core:XYZ,...points:XYZ[]){
    const path=new CatmullRomCurve3(points.map(q=>new Vector3(...q))),rows=points.length*6,p:number[]=[],shade:number[]=[],index:number[]=[]
    const middle=new Vector3(...core),edge=[[-1,0],[-.86,1],[0,1.25],[.86,1],[1,0],[.86,-.6],[-.86,-.6]] as const,n=edge.length
    for(let j=0;j<=rows;j++){
      const at=path.getPoint(j/rows),t=path.getTangent(j/rows)
      const out=at.clone().sub(middle).addScaledVector(t,-at.clone().sub(middle).dot(t)).normalize(),side=t.clone().cross(out)
      for(const [i,[u,v]] of edge.entries()){
        const q=at.clone().addScaledVector(side,u*half).addScaledVector(out,v*thick)
        p.push(q.x,q.y,q.z);shade.push(Math.abs(u)===1?.72:1)
        if(j){const a=j*n+i,b=j*n+(i+1)%n;index.push(a-n,b-n,a,b-n,b,a)}
      }
    }
    for(let i=1;i<n-1;i++)index.push(0,i,i+1,rows*n,rows*n+i+1,rows*n+i)
    add(p,shade,index,tint)
  }

  // The bag. It sags a little, and is narrower at the top.
  soft(GREEN,[[.018,.1,.05,.198],[.024,.128,.066,.199],[.04,.143,.078,.202],[.08,.15,.086,.208],[.15,.151,.088,.211],[.22,.148,.085,.21],
    [.29,.142,.079,.206],[.345,.133,.071,.201],[.385,.118,.061,.196],[.41,.097,.049,.192],[.426,.066,.033,.19],[.433,.03,.016,.189]])
  // A darker base that stands the ground.
  soft(BASE,[[.014,.102,.052,.198],[.02,.131,.069,.199],[.037,.147,.082,.202],[.07,.1535,.0895,.207],[.076,.1515,.0875,.207]],.62,.001)
  // The large pocket and the small one above it.
  soft(DEEP,[[.05,.078,.018,.285],[.057,.1,.031,.287],[.08,.112,.04,.289],[.13,.114,.043,.29],[.18,.109,.038,.288],[.207,.096,.027,.285],[.216,.076,.014,.283]])
  soft(DEEP,[[.25,.066,.012,.274],[.256,.08,.02,.273],[.285,.085,.024,.271],[.32,.079,.021,.265],[.336,.064,.013,.262]],.6,.0014)
  // Zips: over the top of the bag, and along both pockets.
  cord(DARK,.0042,[-.151,.13,.245],[-.147,.24,.243],[-.134,.33,.233],[-.105,.39,.219],[-.055,.424,.208],[0,.432,.205],[.055,.424,.208],[.105,.39,.219],[.134,.33,.233],[.147,.24,.243],[.151,.13,.245])
  cord(DARK,.0038,[-.103,.168,.313],[-.088,.193,.316],[-.04,.204,.314],[0,.206,.314],[.04,.204,.314],[.088,.193,.316],[.103,.168,.313])
  cord(DARK,.0034,[-.073,.311,.283],[-.03,.324,.283],[.03,.324,.283],[.073,.311,.283])
  for(const [x,y,z] of [[.1,.397,.225],[.082,.195,.322],[.066,.313,.288]] as const){
    cord(METAL,.0036,[x,y,z],[x+.002,y-.009,z+.005])
    cord(GREEN,.0042,[x+.002,y-.011,z+.006],[x+.004,y-.034,z+.009])
  }
  // A strip that shines in the lamps, and the handle.
  band(GLOW,.006,.0015,[0,.13,.2],[-.106,.118,.314],[-.06,.119,.331],[0,.119,.335],[.06,.119,.331],[.106,.118,.314])
  cord(PAD,.0085,[-.036,.418,.178],[-.03,.45,.184],[0,.46,.187],[.03,.45,.184],[.036,.418,.178])
  for(const s of [-1,1]){
    // An open pocket on each side.
    soft(BASE,[[.045,.012,.036,.205],[.054,.021,.05,.206],[.1,.024,.056,.208],[.145,.022,.057,.209],[.15,.018,.054,.209]],.7,.0015,s*.148)
    cord(DARK,.0035,[s*.151,.15,.153],[s*.17,.149,.18],[s*.172,.149,.21],[s*.17,.149,.238],[s*.151,.15,.265])
    // The strap: from the top of the bag over the shoulder, down the chest and back below the arm.
    band(PAD,.026,.0075,[s*.05,.33,0],[s*.078,.4,.15],[s*.098,.452,.124],[s*.114,.494,.066],[s*.122,.506,.006],[s*.123,.487,-.058],[s*.12,.44,-.103],[s*.119,.37,-.12],[s*.121,.3,-.118])
    band(DARK,.011,.003,[s*.03,.25,0],[s*.121,.305,-.12],[s*.131,.23,-.102],[s*.15,.16,-.05],[s*.163,.11,.03],[s*.158,.075,.11],[s*.135,.06,.15])
    cord(METAL,.0042,[s*.108,.297,-.128],[s*.121,.292,-.129],[s*.135,.297,-.122])
  }
  // The strap across the chest, with its buckle.
  band(DARK,.007,.0025,[0,.38,0],[-.112,.385,-.129],[-.06,.381,-.137],[0,.38,-.14],[.06,.381,-.137],[.112,.385,-.129])
  soft(DARK,[[.367,.012,.003,-.142],[.37,.016,.006,-.143],[.39,.016,.006,-.143],[.393,.012,.003,-.142]],.5,0)

  const geometry=mergeGeometries(parts),material=new MeshStandardMaterial({vertexColors:true,roughness:.82})
  for(const g of parts)g.dispose()
  const root=new Mesh(geometry,material)
  root.name='Courier backpack'
  root.castShadow=root.receiveShadow=true
  return {root,dispose(){root.removeFromParent();geometry.dispose();material.dispose()}}
}
