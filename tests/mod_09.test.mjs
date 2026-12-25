// MOD_09. Units, frames, lines, floors and sectors of world-builder, on an invented hill with a bridge.
import test from 'node:test'
import assert from 'node:assert/strict'
import {streams} from 'gen-core'
import {GRID,REACH,WORLD,areaOf,covers,facing,floorsAt,inward,leftOf,line,outward,ribbon,sectorAt,sectorId,sectorOrigin,snap,split,standAt,within,wrapYaw,yawOf} from 'world-builder'
const rng=streams('test/1').stream({generatorVersion:1,worldSeed:9,packId:'hill',recordId:'a',feature:'b'}),near=(a,b,e=1e-9)=>assert.ok(Math.abs(a-b)<=e,`${a} is not ${b}`)

test('directions: 0 looks north, left of north is west',()=>{
  assert.deepEqual(facing(0),[0,-1]);assert.deepEqual(leftOf([0,-1]),[-1,-0]);near(yawOf(-1,0),Math.PI/2);near(wrapYaw(-Math.PI),Math.PI)
  for(let i=0;i<200;i++){const yaw=rng.range(-3.1,3.1);near(yawOf(...facing(yaw)),yaw)}
})
test('a point goes into a frame and back, also through several',()=>{
  for(let i=0;i<500;i++){
    const f=()=>({x:rng.range(-4000,4000),y:rng.range(-50,50),z:rng.range(-4000,4000),yaw:rng.range(-9,9)}),a=f(),b=f(),p=[rng.range(-99,99),rng.range(-9,9),rng.range(-99,99)]
    inward(a,outward(a,p)).forEach((v,k)=>near(v,p[k],1e-9))
    outward(within(a,b),p).forEach((v,k)=>near(v,outward(a,outward(b,p))[k],1e-8))
  }
  assert.deepEqual(outward(WORLD,[1,2,3]),[1,2,3])
  // A door 2 m ahead of a house that looks west.
  outward({x:10,y:1,z:0,yaw:Math.PI/2},[0,0,-2]).forEach((v,k)=>near(v,[8,1,0][k]))
})
const street=line([[0,0,10],[0,-40,7.6],[30,-70,5]])
test('a falling street with a bend: height, sides and the nearest place',()=>{
  near(street.at(20).y,8.8);near(street.at(20).slope,-.06);assert.deepEqual(street.at(-5),street.at(0));near(street.at(1e9).y,5)
  for(let i=0;i<300;i++){
    const s=rng.range(0,street.length),out=rng.range(-4,4),p=street.at(s);if(Math.abs(s-40)<4)continue
    const n=street.nearest(p.x+p.left[0]*out,p.z+p.left[1]*out);near(n.s,s,1e-9);near(n.out,out,1e-9)
  }
  // In the bend each edge stays 3 m from both parts of the line.
  for(const out of [3,-3]){const [x,y,z]=street.corner(1,out);near(y,7.6);near(Math.abs(x),3);near(Math.abs((x*1+(z+40)*1)/Math.SQRT2),3)}
  assert.throws(()=>line([[0,0,0]]),e=>e.code==='line');assert.throws(()=>line([[0,0,0],[0,0,1]],'/line'),e=>e.at==='/line/1');assert.throws(()=>line([[0,0,0],[0,-9,0],[.1,0,0]]),/sharply/)
})
const strip=(feature,l,half)=>ribbon(l,-half,half).map(corners=>({feature,surface:'stone',corners}))
const bridge=line([[-20,-20,16],[20,-20,16]]),floors=[...strip('hill',street,4),...strip('bridge',bridge,3)]
test('a bridge above the street: two floors in one place, and nobody jumps between them',()=>{
  for(const f of floors)assert.ok(areaOf(f.corners)>0,f.feature)
  const both=floorsAt(floors,1,-20);assert.deepEqual(both.map(s=>s.floor.feature),['hill','bridge']);near(both[0].y,8.8,.1);near(both[1].y,16)
  assert.equal(standAt(floors,1,-20,8.9).floor.feature,'hill');assert.equal(standAt(floors,1,-20,16).floor.feature,'bridge');assert.equal(standAt(floors,1,-20,5),undefined)
  assert.equal(standAt(floors,15,-20,16).floor.feature,'bridge');assert.equal(standAt(floors,15,-24,16),undefined);assert.equal(standAt(floors,1,-10,16,.35,2),undefined)
})
test('drawn ground and walked ground are the same, also in a bend on a slope',()=>{
  for(const f of floors.filter(f=>f.feature==='hill'))for(const [x,y,z] of f.corners)near(floorsAt([f],x,z)[0].y,y,1e-9)
  // Along the line itself the height is right to 6 cm, although the street falls 6 cm in each metre and turns.
  for(let s=0;s<=street.length;s+=.5){const p=street.at(s);near(floorsAt(floors,p.x,p.z)[0].y,p.y,.06)}
})
test('sectors have stable names, and a border belongs to one of them',()=>{
  assert.equal(sectorId(sectorAt(-.1,-.1,64)),'s64.w1.n1');assert.equal(sectorId(sectorAt(0,64,64)),'s64.e0.s1');assert.deepEqual(sectorOrigin(sectorAt(70,0,64)),[96,0,32])
})
test('pieces cut at borders meet in the very same 32-bit points, whatever their origin',()=>{
  const edges=new Map();let cuts=0
  const shapes=[...floors.map(f=>f.corners)]
  // A strip of random triangles that share their edges, far from zero.
  let a=[3000.123,4.4,-3500.77],b=[3006.4,4.1,-3501.2]
  for(let i=0;i<150;i++){const d=[rng.range(-2,2),rng.range(-.3,.3),-rng.range(3,30)],c=[b[0]+d[0],b[1]+d[1],b[2]+d[2]],e=[a[0]+d[0],a[1]+d[1],a[2]+d[2]];shapes.push([a,b,c],[a,c,e]);a=e;b=c}
  for(const corners of shapes){
    const parts=split(corners,32);let area=0
    for(const {sector,corners:c} of parts){
      const o=sectorOrigin(sector),stored=new Float32Array(c.flatMap(p=>p.map((v,k)=>v-o[k])))
      const world=c.map((_,i)=>[0,1,2].map(k=>stored[i*3+k]+o[k]));assert.deepEqual(world,c.map(p=>[...p]))
      area+=areaOf(c);assert.ok(areaOf(c)>0)
      for(const [x,,z] of c){assert.ok(x>=sector.i*32&&x<=(sector.i+1)*32&&z>=sector.j*32&&z<=(sector.j+1)*32)}
      // Every border edge must be met by the neighbour, turned round.
      world.forEach((p,i)=>{const q=world[(i+1)%world.length];if((p[0]===q[0]&&p[0]%32===0)||(p[2]===q[2]&&p[2]%32===0)){cuts++;const k=p+'|'+q,r=q+'|'+p;if(edges.get(r))edges.set(r,edges.get(r)-1);else edges.set(k,(edges.get(k)??0)+1)}})
    }
    near(area,areaOf(corners.map(p=>p.map(snap))),.05)
  }
  assert.ok(cuts>200,String(cuts));
  // The hill begins exactly on a border. Only that outer edge has no neighbour.
  assert.deepEqual([...edges].filter(([,n])=>n).map(([k])=>k),['-4,10,0|0,10,0','0,10,0|4,10,0'])
  assert.equal(Math.fround(REACH-GRID),REACH-GRID);assert.ok(floors.slice(0,2).some(f=>covers(f.corners,0,-1)))
})
