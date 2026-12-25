import test from 'node:test'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {createServer} from 'vite'
import {Node,NodeBuilder} from 'three/webgpu'
import {add,attribute,float,mat3,mix,texture,vec3} from 'three/tsl'
import {chromium} from '../tools/chrome.mjs'
import {expose} from '../tools/engine/profile/build.mjs'

// Three's own functions, before the game replaces them.
const types=['getTypeLength','isMatrix','isVector','getComponentType'],own=Object.fromEntries(types.map(n=>[n,NodeBuilder.prototype[n]])),children=Node.prototype.getChildren
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true},logLevel:'error'})
await server.ssrLoadModule('/src/shaderText.ts')
await server.close()

test('the quicker bookkeeping gives the answers of Three',()=>{
  const builder=Object.create(NodeBuilder.prototype)
  for(const name of types){
    assert.notEqual(NodeBuilder.prototype[name],own[name])
    for(const type of ['float','int','uint','bool','color','vec2','vec3','vec4','ivec2','uvec4','bvec3','mat2','mat3','mat4','texture','cubeTexture','void','OutputStruct',null,undefined])
      for(let again=0;again<2;again++)assert.equal(builder[name](type),own[name].call(builder,type),name+' '+type)
  }
  const odd=new Node();Object.assign(odd,{_hidden:float(1),list:[float(2),null,3,vec3(1)],named:{a:float(4),_b:float(5),c:'text'},map:new Map(),call(){},plain:vec3(2)})
  for(const node of [odd,add(float(1),vec3(2)),mix(vec3(1),vec3(2),float(.5)),attribute('uv','vec2'),mat3(vec3(1),vec3(2),vec3(3)),texture()]){
    const expected=[...children.call(node)]
    assert.deepEqual([...node.getChildren()].map(n=>n.uuid),expected.map(n=>n.uuid))
  }
  assert.equal(odd.getChildren().length,4)
  const list={nodes:[],sequentialNodes:[],hashes:[],setHashNode(node,hash){this.hashes.push(hash)}},nodes=['a','b','c'].map(id=>({getHash:()=>id}))
  for(const i of [0,1,0,2,2,1]){NodeBuilder.prototype.addNode.call(list,nodes[i]);NodeBuilder.prototype.addSequentialNode.call(list,nodes[2-i])}
  assert.deepEqual([list.nodes,list.hashes,list.sequentialNodes],[nodes,['a','b','c'],nodes.toReversed()])
})

for(const webgl of [false,true])test('instanced objects of one material share one text, and attributes are listed once, '+(webgl?'WebGL 2':'WebGPU'),{timeout:180000},async()=>{
  const site=await createServer({plugins:[expose()],cacheDir:resolve('qa-output/CORE_48/vite-'+process.pid),server:{host:'127.0.0.1',port:0,watch:null,hmr:false},logLevel:'error'})
  await site.listen()
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']}),errors=[]
  try{
    const page=await browser.newPage({viewport:{width:960,height:540}})
    page.on('pageerror',e=>errors.push(e.message))
    if(webgl)await page.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
    await page.goto(site.resolvedUrls.local[0]+'?play&quality=low')
    await page.waitForFunction(()=>window.__game?.residents.ready,null,{timeout:120000})
    const seen=await page.evaluate(async()=>{
      const {renderer,scene}=__game,items=new Map(),get=renderer._objects.get
      renderer._objects.get=function(...a){const item=get.apply(this,a);(items.get(item)??items.set(item,[]).get(item)).push(item.getAttributes());return item}
      for(let i=0;i<4;i++)await new Promise(requestAnimationFrame)
      renderer._objects.get=get
      // A change of the sky reaches every object, not only the first of each text.
      const nodes=renderer._nodes,needs=nodes.needsRefresh,asked=[[],[]];let turn=0
      nodes.needsRefresh=function(item){const yes=needs.call(this,item);if(item.object.isInstancedMesh&&item.geometry.hasAttribute('instanceX')&&item.context.camera!==null)asked[turn].push(yes);return yes}
      await new Promise(requestAnimationFrame);const sky=scene.environmentIntensity;turn=1;scene.environmentIntensity=sky*.5;__game.camera.updateMatrixWorld();await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame)
      nodes.needsRefresh=needs;scene.environmentIntensity=sky
      const half=asked[1].slice(0,asked[1].length>>1)
      const still=[];scene.traverse(o=>{if(o.isInstancedMesh&&o.geometry.hasAttribute('instanceX'))still.push(o)})
      // Every mesh of the barriers, drawn or not, has one material and one text.
      const texts=new Map();for(const item of items.keys())if(item.object.geometry.hasAttribute('instanceX')){const k=item.material.uuid+item.object.receiveShadow+item.context.id+Object.keys(item.geometry.attributes);(texts.get(k)??texts.set(k,new Set()).get(k)).add(item.getNodeBuilderState())}
      return {sky:[asked[0].filter(Boolean).length,asked[0].length,half.filter(Boolean).length,half.length],backend:renderer.domElement.dataset.backend,still:still.length,texts:[...texts.values()].map(s=>s.size),drawn:[...items.values()].filter(l=>l.length>1).length,anew:[...items].filter(([,l])=>new Set(l).size>1).map(([i])=>i.object.name+' '+Object.keys(i.geometry.attributes))}
    })
    console.log('# '+JSON.stringify({...seen,texts:seen.texts.length}))
    if(webgl)assert.equal(seen.backend,'WebGL 2')
    assert.ok(seen.still>30&&seen.drawn>50)
    assert.ok(seen.texts.length>3&&seen.texts.every(n=>n===1),JSON.stringify(seen.texts))
    assert.deepEqual(seen.anew,[])
    assert.ok(seen.sky[2]>=.9*seen.sky[3]&&seen.sky[0]<seen.sky[1],JSON.stringify(seen.sky))
    assert.deepEqual(errors,[])
  }finally{await browser.close();await site.close()}
})
