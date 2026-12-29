import test from 'node:test'
import assert from 'node:assert/strict'
import {Mesh,Raycaster,Vector3,DoubleSide,MeshBasicMaterial} from 'three/webgpu'
import {createServer} from 'vite'
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
const load=p=>server.ssrLoadModule('/src/'+p+'.ts')
const {district,precinct,gardenLevel}=await load('sanFrancisco/contracts')
const {routeWalks,walkingSurface}=await load('sanFrancisco/route')
const {parkPaving}=await load('terraces')
const {height}=await load('jerusalen/layout')
await server.close()
const {south,east}=precinct,zela=district.crossings[2],kerb=zela.road.z0,end=zela.closures[1].at

test('the north sidewalk of Zela has one width and height from the square to Jerusalén',()=>{
  const road=district.section(south).street
  for(let x=10;x<end;x+=.5){
    assert.ok(Math.abs(walkingSurface(x,kerb-.6)-road-district.profile.curbHeight)<.02,'sidewalk at '+x)
    // The kerb is the edge. Nothing stands out into the road.
    for(let z=kerb+.02;z<zela.z;z+=.2)assert.ok(Math.abs(walkingSurface(x,z)-district.section(z).street)<.005,'road at '+[x,z])
  }
  // Beside the chapel it is level up to the wall, and Jerusalén's part goes on without a step.
  for(let x=east+.01;x<end;x+=.5)assert.ok(walkingSurface(x,south+.02)-gardenLevel>.08)
  for(let z=south+.1;z<kerb-.1;z+=.1)assert.ok(Math.abs(walkingSurface(end-.01,z)-height(end+.01,z))<.012,'joint at '+z)
})
test('what is drawn before the church is what the player walks on',()=>{
  const paint=new MeshBasicMaterial({side:DoubleSide}),drawn=[new Mesh(routeWalks(),paint),new Mesh(parkPaving(),paint)]
  const ray=new Raycaster(),down=new Vector3(0,-1,0)
  for(let x=60.03;x<end-.05;x+=.37)for(let z=south+.03;z<kerb-.03;z+=.11){
    ray.set(new Vector3(x,9,z),down)
    const [hit]=ray.intersectObjects(drawn)
    assert.ok(hit,'hole at '+[x,z])
    assert.ok(Math.abs(hit.point.y-walkingSurface(x,z))<.012,[x,z,hit.point.y,walkingSurface(x,z)].join())
  }
})
