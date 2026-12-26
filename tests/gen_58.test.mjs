// GEN_58. What real streets asked of world-builder: changing widths, rows that reach their corners, reported gaps, and neighbours that differ.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readPack} from 'gen-core'
import {areaOf,buildStreets,buildWorld,floorsAt,overlap,standAt,worldKinds} from 'world-builder'
const near=(a,b,e=1e-9)=>assert.ok(Math.abs(a-b)<=e,`${a} is not ${b}`),id=p=>p.join()
const street=(id,line,road,walks,more)=>({kind:'street',id,line,road,walks,surface:'cobble',basis:'guess',...more})
const style=(id,walls)=>({kind:'style',id,floors:[1,2],storey:[3.6,4],bay:[2.4,3],door:{width:1.3,height:2.6},window:{width:1,height:1.6,sill:.9},walls})
const world=(streets,houses,seed=1)=>{
  const {pack,diagnostics}=readPack({format:'world-pack/2',id:'test',generator:1,revision:1,seed},{'streets.json':{records:streets},'houses.json':{records:houses}},worldKinds)
  assert.deepEqual(diagnostics,[]);return buildWorld(pack)
}
const built=(...a)=>{const r=world(...a);assert.deepEqual(r.diagnostics,[]);return r.world}

// Bends, falls, meets a lane, has steps, and narrows twice.
const main={id:'main',line:[[0,0,9],[40,0,8],[80,12,7],[130,12,7]],road:6,walks:[2,1.5],surface:'cobble',stairs:[{from:100,to:106}],widths:[{at:20,road:6,walks:[2,1.5]},{at:55,road:4.2,walks:[1,2.2]},{at:95,road:5,walks:[1.4,1.4]}]}
const lane={id:'lane',line:[[40,-50,8],[40,0,8]],road:3,walks:[0,0],surface:'cobble'}
const plan=buildStreets([main,lane])
/** Edges of triangles that no other triangle shares, in the opposite direction. */
const rim=floors=>{const all=new Set(floors.flatMap(f=>f.corners.map((p,i)=>id(p)+'|'+id(f.corners[(i+1)%3]))));return [...all].filter(k=>!all.has(k.split('|').reverse().join('|')))}

test('the widths change evenly between two places and hold outside of them',()=>{
  // Straight part from 0 to 40 m, away from the crossing: 6 m to 20, then 4.2 m at 55.
  const wide=x=>{let n=0;for(let z=-6;z<=6;z+=.01)if(floorsAt(plan.floors,x,z).length)n++;return n/100}
  near(wide(10),9.5,.03);near(wide(30),6-1.8*10/35+3.5-.3*10/35,.03)
  const end=plan.floors.filter(f=>f.feature==='main/road').flatMap(f=>f.corners).filter(p=>p[0]===130).map(p=>p[2]);near(Math.max(...end)-Math.min(...end),5,2e-3)
})
test('no gap and no fold: the pieces share their edges, also at the crossing',()=>{
  for(const f of plan.floors)assert.ok(areaOf(f.corners)>0,f.feature)
  // The road of the main street is open only along its two kerbs, at its ends, at the steps and at the crossing.
  const same={...main,widths:undefined},open=l=>rim(l.floors.filter(f=>f.feature==='main/road'||f.feature==='main+lane/road'||f.feature==='lane+main/road')).length
  const breaks=2*2 // Two new cross sections, and a new edge of the kerb on both sides for each.
  assert.ok(open(plan)-open(buildStreets([same,lane]))<=breaks+2)
  for(let x=.5;x<129.5;x+=.5){const l=x<40?0:x<80?(x-40)*.3:12;for(const o of [-2,-1,0,1,2])assert.ok(floorsAt(plan.floors,x,l+o).length,`hole at ${x}, ${l+o}`)}
})
test('a street drawn from its other end is the same ground',()=>{
  const m={...main,stairs:undefined},L=buildStreets([m]).paths.length,length=40+Math.hypot(40,12)+50;assert.ok(L)
  const back={...m,line:[...m.line].reverse(),road:5,walks:[1.4,1.4],widths:[{at:length-95,road:5,walks:[1.4,1.4]},{at:length-55,road:4.2,walks:[2.2,1]},{at:length-20,road:6,walks:[1.5,2]}]}
  const a=buildStreets([m]).floors,b=buildStreets([back]).floors
  for(let x=1;x<129;x+=1.3)for(let z=-5;z<18;z+=.7){const p=floorsAt(a,x,z),q=floorsAt(b,x,z);if(p.length!==q.length){const e=floorsAt(a,x+.02,z).length+floorsAt(a,x-.02,z).length+floorsAt(a,x,z+.02).length+floorsAt(a,x,z-.02).length;assert.ok(e>0&&e<4,`${x}, ${z}`)}else if(p.length)near(p[0].y,q[0].y,.05)}
})
test('wrong widths are refused with their place',()=>{
  const wrong=(change,at,code='street')=>assert.throws(()=>buildStreets([{...main,...change}]),e=>{assert.deepEqual([e.code,e.at],[code,at],e.message);return true}),w=(at,walks=[1,1],road=4)=>({at,road,walks})
  wrong({widths:[w(0)]},'/0/widths/0');wrong({widths:[w(30),w(20)]},'/0/widths/1');wrong({widths:[w(500)]},'/0/widths/0');wrong({widths:[w(20,[0,1])]},'/0/widths/0');wrong({widths:[w(20,[1,1],0)]},'/0/widths/0')
  wrong({widths:[w(103)]},'/0/stairs/0','stairs')
  const r=world([street('a',[[0,0,0],[50,0,0]],6,[2,2],{widths:[{at:70,road:5,walks:[2,2]}]})],[]);assert.equal(r.world,undefined);assert.deepEqual(r.diagnostics.map(d=>[d.file,d.at]),[['streets.json','/records/0/widths/0']])
})

// One street between two others. One of them crosses at 70 degrees.
const three=[street('west',[[0,40,0],[0,0,0],[0,-40,0]],5,[1.5,1.5]),street('mid',[[0,0,0],[70,0,0]],6,[2,2]),street('east',[[84.6,40,0],[70,0,0],[55.4,-40,0]],5,[1.5,1.5])]
const row=(side,more)=>({kind:'row',id:'row-'+side,along:{street:'mid',part:0,side},width:11,least:7,depths:[9,7],styles:['plain','rich','old'],...more})
const styles=[style('plain',['white','sand']),style('rich',['white','blue']),style('old',['grey'])]
const both=more=>[...styles,row('left',more),row('right',more)]

test('a row can reach the corners of its street. Its lots stay off every road',()=>{
  const short=built(three,both()),full=built(three,both({corners:true})),length=w=>w.lots.reduce((n,l)=>n+l.to-l.from,0)
  assert.ok(length(full)>length(short)+1)
  const at=full.plan.crossings.flatMap(c=>c.corners).map(c=>c.at)
  for(const side of ['left','right']){
    const mine=full.lots.filter(l=>l.side==='mid/0/'+side).sort((a,b)=>a.from-b.from)
    for(const p of [mine[0].front[0],mine.at(-1).front.at(-1)])assert.ok(at.some(c=>Math.hypot(c[0]-p[0],c[2]-p[2])<.01),`${side} ends at ${p}`)
    mine.slice(1).forEach((l,i)=>near(l.from,mine[i].to,1e-6))
  }
  for(const l of full.lots)for(const f of full.plan.floors){const ring=f.corners.map(p=>[p[0],p[2]]);assert.ok(Math.max(overlap(l,{ring}),overlap(l,{ring:[...ring].reverse()}))<.02,`${l.id} lies on ${f.feature}`)}
  for(const h of full.houses){const a=full.anchors[h.id+'/door'];assert.ok(standAt(full.plan.floors,a.approach[0],a.approach[2],a.approach[1],.17,.17),h.id)}
  // A row that ends in the open has no corner to reach.
  const open=[street('mid',[[0,0,0],[70,0,0]],6,[2,2])];assert.deepEqual(built(open,both({corners:true})).lots,built(open,both()).lots)
})
test('a gentle bend need not split a front, and the lots still touch',()=>{
  const bent=[street('mid',[[0,0,0],[35,0,0],[70,1.6,0]],6,[2,2])],w=flat=>built(bent,both(flat?{flat}:{})),split=w(0).lots.filter(l=>l.front.length>2)
  assert.ok(split.length>0);const one=w(.2);assert.equal(one.lots.length,w(0).lots.length);assert.ok(one.lots.every(l=>l.front.length===2&&l.ring.length===4));assert.equal(one.empty.length,0)
  one.lots.forEach((l,i)=>one.lots.slice(0,i).forEach(o=>assert.ok(overlap(l,o)<1e-3)))
  // A real corner stays a corner.
  assert.ok(built([street('mid',[[0,0,0],[35,0,0],[62,24,0]],6,[2,2])],both({flat:.2})).lots.some(l=>l.front.length>2))
})
test('one row can serve a whole street',()=>{
  const one=built(three,[...styles,{...row('left'),id:'all',along:{street:'mid'},corners:true}]),two=built(three,both({corners:true}))
  assert.deepEqual(one.lots.map(l=>l.id).sort(),two.lots.map(l=>l.id).sort())
})
test('a front without a lot is reported with its place and reason',()=>{
  const mill={kind:'site',id:'mill',use:'landmark',ring:[[25,-6],[25,-20],[45,-20],[45,-6]],basis:'guess',source:'Invented'}
  const w=built(three,[...both(),mill]),side=w.lots.filter(l=>l.side==='mid/0/left')
  assert.deepEqual(built(three,both()).gaps,[])
  // Lots and gaps together leave no part of the front unexplained, apart from the ground of the mill.
  const total=w.plan.edges.find(e=>e.id==='mid/0/left').points,length=Math.hypot(total.at(-1)[0]-total[0][0],total.at(-1)[2]-total[0][2]),sum=l=>l.reduce((n,x)=>n+x.to-x.from,0)
  near(sum(side)+sum(w.gaps.filter(g=>g.side==='mid/0/left')),length-20.2,.6)
  const tower={kind:'site',id:'tower',use:'building',ring:[[14,-5.5],[14,-8],[17,-8],[17,-5.5]],basis:'guess',source:'Invented'}
  const narrow=built(three,[...styles,row('left',{least:11,depths:[9]}),tower]).gaps;assert.equal(narrow.length,1);assert.equal(narrow[0].side,'mid/0/left');assert.match(narrow[0].why,/are left, and a front needs 11/)
  // A block with sharp corners and one depth: lots that do not fit used to vanish without a word.
  const wedge=[street('a',[[0,0,0],[60,0,0]],5,[1,1]),street('b',[[60,0,0],[30,-35,0]],5,[1,1]),street('c',[[30,-35,0],[0,0,0]],5,[1,1])]
  const w3=built(wedge,[...styles,{kind:'row',id:'all',width:9,least:7,depths:[13],styles:['plain','rich','old']}]);assert.ok(w3.gaps.some(g=>/Even a lot 13 m deep (takes ground of|leaves)/.test(g.why)),JSON.stringify(w3.gaps))
})
test('the last lot of a bent street ends where its front ends, whatever the length',()=>{
  for(let i=0;i<60;i++){
    const w=built([street('bent',[[0,0,0],[20,0,0],[38+i*.37,9+i*.11,-2]],5,[1,1])],[...styles,{kind:'row',id:'r',along:{street:'bent'},width:9,least:7,depths:[9,8],styles:['plain','rich','old']}])
    assert.deepEqual(w.gaps,[])
    for(const e of w.plan.edges){const last=w.lots.filter(l=>l.side===e.id).sort((a,b)=>a.from-b.from).at(-1).front.at(-1),end=e.points.at(e.side==='left'?-1:0);near(Math.hypot(last[0]-end[0],last[2]-end[2]),0,1e-6)}
  }
})
test('neighbours differ when asked, in style or else in wall, and a decision never reaches the next house',()=>{
  const pairs=w=>['left','right'].flatMap(s=>{const h=w.houses.filter(h=>h.id.startsWith('mid/0/'+s)).sort((a,b)=>+a.id.split('/')[3]-+b.id.split('/')[3]).map(h=>h.design);return h.slice(1).map((d,i)=>[h[i],d])})
  let equal=0
  for(let seed=1;seed<=30;seed++){
    equal+=pairs(built(three,both(),seed)).filter(([a,b])=>a.style===b.style).length
    for(const [a,b] of pairs(built(three,both({apart:true}),seed)))assert.notEqual(a.style,b.style)
    for(const [a,b] of pairs(built(three,both({apart:true,styles:['plain']}),seed)))assert.notEqual(a.wall,b.wall)
  }
  assert.ok(equal>20,'without the wish equal neighbours are common')
  // With one style and one wall there is nothing to choose, and all the same a house.
  assert.equal(built(three,both({apart:true,styles:['old']})).empty.length,0)
  const before=built(three,both({apart:true}))
  for(const h of before.houses){
    const after=built(three,[...both({apart:true}),{kind:'house',id:'own',of:h.id,style:'old',wall:'red',basis:'guess'}])
    for(const o of after.houses)if(o.id!==h.id)assert.deepEqual(o,before.houses.find(x=>x.id===o.id));else assert.deepEqual([o.design.style,o.design.wall],['old','red'])
  }
})
