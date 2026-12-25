// ENG_08. The ground of La Marina, cut in a worker or by the page.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'

const vite=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true},logLevel:'error'})
const {cutAvenue}=await vite.ssrLoadModule('/src/chili/avenue.ts'),{avenuePaint,marina}=await vite.ssrLoadModule('/src/chili/build.ts'),{avenueHeight,avenueStreet}=await vite.ssrLoadModule('/src/chili/layout.ts')
const {cutBeside}=await vite.ssrLoadModule('/src/bolivar/cutting.ts')
await vite.close()
const plain=Object.fromEntries(Object.entries(avenuePaint).map(([k,{r,g,b}])=>[k,{r,g,b}])),cut=cutAvenue(plain)

test('the page makes the same shape from the numbers of a worker as from its own',()=>{
  const sent=structuredClone({pos:Float32Array.from(cut.pos),color:Float32Array.from(cut.color),index:Uint32Array.from(cut.index)})
  const a=marina().geometry,b=marina(sent).geometry
  for(const name of ['position','color','normal'])assert.deepEqual(a.getAttribute(name).array,b.getAttribute(name).array,name)
  assert.deepEqual(a.index.array,b.index.array)
})
test('every triangle names points that exist, and the ground is where people walk',()=>{
  const n=cut.pos.length/3
  assert.equal(cut.color.length,cut.pos.length);assert.equal(cut.index.length%3,0)
  let worst=0
  for(const i of cut.index)assert.ok(i>=0&&i<n)
  // Kerb faces reach down to the street, lines lie 18 mm above it.
  for(let i=0;i<n;i++){const [x,y,z]=cut.pos.slice(3*i,3*i+3),low=Math.min(avenueStreet(x,z),avenueHeight(x,z)),high=Math.max(avenueStreet(x,z),avenueHeight(x,z));worst=Math.max(worst,low-y,y-high)}
  assert.ok(worst<.0201,'off by '+worst)
})
test('without a worker nothing is refused, and the page cuts the ground itself',async t=>{
  const old=[globalThis.Worker,globalThis.location,console.warn];t.after(()=>{[globalThis.Worker,globalThis.location,console.warn]=old})
  let said=0;console.warn=()=>said++;globalThis.location={search:'?marina=0'};globalThis.Worker=class{constructor(){throw new Error('no workers here')}}
  const both=cutBeside(avenuePaint,true);assert.deepEqual(await Promise.all([both.avenue,both.ground]),[undefined,undefined]);assert.equal(said,2)
  const none=cutBeside(undefined,false);assert.deepEqual([none.avenue,none.ground],[undefined,undefined])
})
test('the avenue is asked for first, in one worker that knows the switches of the page',async t=>{
  const old=[globalThis.Worker,globalThis.location];t.after(()=>{[globalThis.Worker,globalThis.location]=old})
  const made=[],names=[];let closed=0;globalThis.location={search:'?marina=0&play'}
  globalThis.Worker=class extends EventTarget{
    constructor(url){super();made.push(url);setTimeout(()=>this.say({ready:true}))}
    say(data){const e=new Event('message');e.data=data;this.dispatchEvent(e);this.onmessage?.(e)}
    postMessage(m){if(m.name){names.push(m.name);setTimeout(()=>this.say({job:m.job,value:m.name}))}}
    terminate(){closed++}
  }
  const both=cutBeside(avenuePaint,true);assert.deepEqual(await Promise.all([both.avenue,both.ground]),['avenue','ground'])
  await new Promise(r=>setTimeout(r));assert.deepEqual(names,['avenue','ground']);assert.equal(made.length,1);assert.equal(made[0].searchParams.get('marina'),'0');assert.equal(closed,1)
})
