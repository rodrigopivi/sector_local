// What a user of world-builder 0.0.0 may rely on. Prints one line of JSON.
import {createHash} from 'node:crypto'
import {buffersOf,plane,readGeoJson,standAt,terrain} from 'world-builder'
import {build,files} from './town.mjs'

// Finished points lie on a grid and are compared to the last bit. Other numbers are compared to a millionth of a millimetre.
const near=v=>typeof v==='number'&&!Number.isInteger(v)?Math.round(v*1e9)/1e9:v
const sum=value=>createHash('sha256').update(JSON.stringify(value,(k,v)=>near(v))).digest('hex')
const town=seed=>{
  const f=files();f.head.seed=seed
  const {world,diagnostics}=build(f)
  return {
    diagnostics,lots:world.lots.map(l=>l.id),land:sum(world.lots),floors:sum(world.plan.floors),paths:sum(world.plan.paths),
    houses:world.houses.map(h=>[h.id,h.design.style,h.design.floors,h.design.wall,h.design.entry,sum(h)]),empty:world.empty.map(e=>e.id),anchors:world.anchors,
    sectors:world.sectors.map(s=>[s.id,s.shapes.origin,s.shapes.meshes.map(m=>[m.material,m.index.length/3,m.parts.map(p=>p.feature).join().length]),createHash('sha256').update(Buffer.concat(buffersOf(s.shapes).map(b=>Buffer.from(b)))).digest('hex')]),
    stand:Object.values(world.anchors).map(a=>standAt(world.plan.floors,a.approach[0],a.approach[2],a.approach[1],.17,.17)?.floor.feature),
  }
}
const wrong=change=>{const f=files();change(f.files['houses.json'].records,f.files['streets.json'].records);return build(f).diagnostics.map(d=>[d.file,d.at,d.code])}
const source={name:'Invented',licence:'own work',basis:'guess'},on=plane({longitude:10,latitude:50,north:.3})
const [road]=readGeoJson(JSON.stringify({type:'FeatureCollection',features:[{type:'Feature',id:'lane',properties:{},geometry:{type:'LineString',coordinates:[[10,50],[10.001,50.002]]}}]}),on,source)
const ground=terrain({source,error:.5,x:[0,10,30],z:[-20,0,5],heights:[[0,1,null],[2,3,5],[2.5,3.5,5.5]]})
console.log(JSON.stringify({
  seven:town(7),eight:town(8),
  mistakes:[wrong((h,s)=>{s[0].road=900}),wrong(h=>{h[6].style='castle'}),wrong(h=>{h[5].from=2;h[5].depth=40}),wrong(h=>{h[1].id='cottage'})],
  road,ground:[ground(5,-10),ground(20,2),ground(20,-10)??null],
},(k,v)=>near(v)))
