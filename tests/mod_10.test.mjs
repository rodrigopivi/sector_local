// MOD_10. Terrain and map readers of world-builder: an invented valley, and the control samples of GEO_02 and GEO_04.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {streams} from 'gen-core'
import {checkGrid,facing,fillGaps,plane,readAsciiGrid,readGeoJson,terrain} from 'world-builder'
import {toGround,toLatLon} from '../tools/geo/coordinates/frame.mjs'
import {surface} from '../tools/geo/terrain/surface.mjs'
const rng=streams('test/1').stream({generatorVersion:1,worldSeed:3,packId:'v',recordId:'a',feature:'b'}),near=(a,b,e=1e-9)=>assert.ok(Math.abs(a-b)<=e,`${a} is not ${b}`)
const source={name:'Invented valley',licence:'own work',basis:'guess'},wrong=(f,code,at)=>assert.throws(f,e=>{assert.deepEqual([e.code,e.at],[code,at],e.message);return true})
const valley={source,error:.5,x:[0,10,30],z:[-20,0,5],heights:[[0,1,3],[2,3,5],[2.5,3.5,5.5]]}

test('a plain slope comes back exactly, with its slope and its error',()=>{
  const at=terrain(valley)
  for(let i=0;i<300;i++){const x=rng.range(0,30),z=rng.range(-20,5),g=at(x,z);near(g.y,2+x*.1+z*.1);near(g.slope[0],.1);near(g.slope[1],.1);assert.equal(g.error,.5);assert.equal(g.filled,false)}
  near(at(30,5).y,5.5);assert.equal(at(30.01,0),undefined);assert.equal(at(NaN,0),undefined)
})
test('a missing height stays missing, a known edge beside it does not',()=>{
  const g=structuredClone(valley);g.heights[0][2]=null;const at=terrain(g)
  assert.equal(at(20,-10),undefined);near(at(10,-10).y,2);near(at(10,-10).slope[0],.1);near(at(20,0).y,4);near(at(5,-10).y,1.5)
})
test('gaps are filled only when asked, only within reach, and the result says so',()=>{
  const g=structuredClone(valley);g.heights[0][2]=null;const before=JSON.stringify(g)
  assert.equal(terrain(fillGaps(g,19))(20,-10),undefined)
  const full=fillGaps(g,20),at=terrain(full);assert.deepEqual(full.filled,[[0,2]]);assert.equal(at(20,-10).filled,true);assert.equal(at(5,-10).filled,false);assert.equal(at(20,2).filled,false)
  assert.ok(full.heights[0][2]>=0&&full.heights[0][2]<=5.5);assert.equal(JSON.stringify(g),before)
})
test('a broken grid is refused with its place',()=>{
  const bad=(change,at)=>{const g=structuredClone(valley);change(g);wrong(()=>checkGrid(g,'/ground'),'terrain','/ground'+at)}
  bad(g=>{g.x[2]=10},'/x/2');bad(g=>{g.z=[1]},'/z');bad(g=>{g.heights.pop()},'/heights');bad(g=>{g.heights[1].pop()},'/heights/1');bad(g=>{g.heights[1][2]=NaN},'/heights/1/2');bad(g=>{g.error=-1},'/error')
})
test('a flat map: there and back, north where it should be, metres as published',()=>{
  const p=plane({longitude:12.5,latitude:41.9,north:.4});assert.deepEqual(p.toWorld(12.5,41.9).map(v=>v+0),[0,0])
  for(let i=0;i<200;i++){const o=rng.range(12.45,12.55),a=rng.range(41.85,41.95),[x,z]=p.toWorld(o,a),[u,v]=p.toMap(x,z);near(u,o,1e-12);near(v,a,1e-12)}
  const [x,z]=p.toWorld(12.5,41.91),l=Math.hypot(x,z);near(x/l,facing(.4)[0]);near(z/l,facing(.4)[1])
  // Known lengths of one degree: 110.574 and 111.320 km at the equator, 111.132 and 78.847 km at 45°.
  for(const [latitude,lon,lat] of [[0,111320,110574],[45,78847,111132]]){const q=plane({longitude:0,latitude});near(q.toWorld(1,latitude)[0],lon,1);near(-q.toWorld(0,latitude+1)[1],lat,1)}
})
test('lines of a map keep their tags and source, and mistakes have a place',()=>{
  const p=plane({longitude:0,latitude:0}),f=(type,coordinates,id)=>({type:'Feature',id,properties:{name:'Mill Lane'},geometry:{type,coordinates}})
  const read=(...features)=>readGeoJson(JSON.stringify({type:'FeatureCollection',features}),p,source)
  const all=read(f('LineString',[[0,0],[0,.001]],'way/1'),f('Polygon',[[[0,0],[.001,0],[.001,.001],[0,0]],[[0,0],[1,1],[0,0]]]),f('Point',[0,0]),f('MultiLineString',[[[0,0],[1,0]],[[0,0],[0,1]]],'m'),{type:'Feature',geometry:null})
  assert.deepEqual(all.map(l=>[l.id,l.points.length,l.closed]),[['way/1',2,false],['1',3,true],['m/0',2,false],['m/1',2,false]]);assert.equal(all[0].tags.name,'Mill Lane');assert.equal(all[0].source,source);near(all[0].points[1][1],-110.574,.001)
  wrong(()=>read(f('LineString',[[0,0],[0,'x']])),'map','/features/0/geometry/coordinates/1');wrong(()=>read(f('LineString',[[0,0]])),'map','/features/0/geometry/coordinates');wrong(()=>readGeoJson('[]',p,source),'map','')
})
test('a grid file: north is up in the file, missing cells stay missing',()=>{
  const text='ncols 3\nnrows 2\nxllcorner 1000\nyllcorner 500\ncellsize 10\nNODATA_value -9999\n105 106 -9999\n101 102 103\n'
  const g=readAsciiGrid(text,{origin:[1005,505],datum:100,source}),at=terrain(g);assert.deepEqual([g.x,g.z,g.heights],[[0,10,20],[-10,0],[[5,6,null],[1,2,3]]]);near(at(5,0).y,1.5);near(at(0,-10).y,5);assert.equal(at(15,-5),undefined)
  wrong(()=>readAsciiGrid(text.replace('103',''),{origin:[0,0],source}),'map','');wrong(()=>readAsciiGrid('hello',{origin:[0,0],source}),'map','')
})
test('it agrees with the map frame of GEO_02 and the ground of GEO_04',()=>{
  const p=plane({longitude:-71.536964,latitude:-16.398827,north:20*Math.PI/180,metres:{longitude:106830,latitude:110660}}),own=plane({longitude:-71.536964,latitude:-16.398827,north:20*Math.PI/180})
  for(let i=0;i<200;i++){const x=rng.range(-900,900),z=rng.range(-900,900),[lat,lon]=toLatLon([x,z]),[u,v]=p.toWorld(lon,lat),g=toGround([lat,lon],'WGS84');near(u,g[0],1e-6);near(v,g[1],1e-6)
    // The worked-out length of a degree differs from the rounded one of GEO_02 by less than 0.02 %.
    const [a,b]=own.toWorld(lon,lat);near(Math.hypot(a-x,b-z),0,.25)}
  const {grid}=JSON.parse(readFileSync('tasks/evidence/GEO_04/profiles.json','utf8')),old=surface(grid),at=terrain({source:{name:'GEO_04',licence:'own work',basis:'guess'},error:grid.verticalErrorMetres,x:grid.x,z:grid.z,heights:grid.rows})
  for(let i=0;i<2000;i++){const x=rng.range(-77.6,80),z=rng.range(-501,-127);near(at(x,z).y,old(x,z),1e-9)}
  assert.equal(at(0,-300).error,null)
})
