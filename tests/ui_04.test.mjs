import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {inflateSync} from 'node:zlib'
import {createServer} from 'vite'
import {TONES,city} from '../tools/minimap.mjs'

const at=new URL('../src/cities/arequipa/',import.meta.url),place=JSON.parse(readFileSync(new URL('minimap.json',at)))
function decode(png){
  const width=png.readUInt32BE(16),height=png.readUInt32BE(20),data=[]
  for(let i=8;i<png.length;i+=12+png.readUInt32BE(i))if(png.toString('latin1',i+4,i+8)==='IDAT')data.push(png.subarray(i+8,i+8+png.readUInt32BE(i)))
  const raw=inflateSync(Buffer.concat(data))
  return {width,height,at:(x,y)=>raw[y*(width*2+1)+2+x*2]}
}
const map=decode(readFileSync(new URL('minimap.png',at)))
const seen=(x,z)=>{const c=map.at(Math.floor(x-place.x),Math.floor(z-place.z));return Object.keys(TONES).find(k=>Math.abs(TONES[k]-c)<=2)}

test('the picture has a metre to each point and agrees with well-known places',()=>{
  assert.deepEqual([map.width,map.height],[place.width,place.depth])
  for(const [x,z,kind] of [[0,35,'street'],[0,0,'water'],[-26,-37.9,'street'],[-262,-68.8,'street'],[-480,54.6,'street'],
    [24,-440,'street'],[-530.6,20,'water'],[100,30,'building'],[-120,0,'building']])assert.equal(seen(x,z),kind,x+','+z)
})
test('the picture is up to date with the streets and the walls',async()=>{
  // Run node tools/minimap.mjs after a change of the streets.
  const {ground,blocks,radius}=await city()
  const free=p=>!blocks.some(b=>{const dx=p.x-b.x,dz=p.z-b.z;return Math.abs(dx*b.c-dz*b.s)<b.w+radius&&Math.abs(dx*b.s+dz*b.c)<b.d+radius})
  // No tall and long wall crosses a street, and streets have a floor.
  let wrong=0,streets=0
  for(let z=place.z+3.5;z<place.z+place.depth-3;z+=7)for(let x=place.x+3.5;x<place.x+place.width-3;x+=7){
    if(seen(x,z)!=='street')continue
    streets++
    if(ground({x,z})===undefined||!free({x,z})&&!free({x:x+1.5,z})&&!free({x:x-1.5,z})&&!free({x,z:z+1.5})&&!free({x,z:z-1.5}))wrong++
  }
  assert.ok(streets>800,'streets '+streets)
  assert.ok(wrong<=streets*.01,wrong+' of '+streets)
})
test('a mission is a dot in its place, or on the rim in its direction',async()=>{
  const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
  try{
    const {onMap,RANGE}=await server.ssrLoadModule('/src/cities/arequipa/minimap.ts')
    const feet={x:10,z:-20}
    assert.deepEqual(onMap(feet,feet),{x:0,y:0,off:false})
    // North is −z, and up.
    assert.deepEqual(onMap(feet,{x:10,z:-20-RANGE/2}),{x:0,y:-.5,off:false})
    const far=onMap(feet,{x:10+300,z:-20+400})
    assert.ok(far.off&&Math.abs(Math.hypot(far.x,far.y)-1)<1e-9&&Math.abs(far.y/far.x-4/3)<1e-9)
    // It gets there without a jump, and a dot inside is never moved.
    const near=onMap(feet,{x:10+RANGE*.99,z:-20}),over=onMap(feet,{x:10+RANGE*1.01,z:-20})
    assert.deepEqual([near.off,over.off],[false,true]);assert.ok(over.x-near.x<.011)
  }finally{await server.close()}
})
