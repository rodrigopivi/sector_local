// ENG_12. Edits to placements: the patch, its checks, undo, and the editor in the running game.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {chromium} from '../tools/chrome.mjs'
import {defined,read} from '../tools/generative/editor/preview.mjs'

const options={server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},cacheDir:'qa-output/ENG_12/cache-'+process.pid,logLevel:'error'}
const server=await createServer(options)
const {set,check,writePatch,readPatch,history,edited}=await server.ssrLoadModule('/src/debug/edits.ts')
const {parkedBicycles}=await server.ssrLoadModule('/src/vehicles/parking.ts')
await server.close()
const north=parkedBicycles.find(b=>b.id==='plaza-north-a')
const refuse=(edits,code,at)=>assert.throws(()=>check(edits),e=>e.code===code&&(!at||e.at===at)||assert.fail(e.code+' '+e.at+' '+e.message))

test('a patch holds only what changed, and comes back the same',()=>{
  let edits=set({},'plaza-north-a',{x:-27.60004,z:north.z,yaw:north.yaw+2*Math.PI})
  assert.deepEqual(edits,{'plaza-north-a':{x:-27.6}},'rounded to the millimetre, without what stayed')
  edits=set(edits,'plaza-east',{paint:0x123456,basket:'wire'})
  const text=writePatch(edits)
  assert.deepEqual(JSON.parse(text),{format:1,kind:'parked-bicycles',changes:{
    'plaza-east':{from:{basket:null,paint:0x1d2c4f},to:{basket:'wire',paint:0x123456}},'plaza-north-a':{from:{x:-27.5},to:{x:-27.6}}}})
  assert.deepEqual(readPatch(text),edits)
  assert.equal(writePatch(set(set({},'plaza-east',{basket:'wire',paint:0x123456}),'plaza-north-a',{x:-27.6})),text,'the order of the work does not show')
  assert.deepEqual(set(set(edits,'plaza-north-a',{x:-27.5}),'plaza-east',{paint:0x1d2c4f,basket:null}),{},'back as defined is no edit')
  for(const yaw of [-Math.PI,3*Math.PI,3.14159])assert.deepEqual(set({},'plaza-west',{yaw}),{},'half a turn has one name')
  assert.equal(edited('plaza-east',edits).id,'plaza-east')
  assert.equal(north.x,-27.5,'the definition is not touched')
})

test('every definition may stay as it is, and wrong places and values are refused',()=>{
  // A millimetre is an edit, so the rules see each bicycle where the plaza has it.
  for(const b of parkedBicycles)if(b.stand!=='lamp')check(set({},b.id,{x:b.x+.001}))
  const lamp={x:-16.4,z:-38.9}
  refuse(set({},'plaza-north-lamp',{x:20}),'lamp','/changes/plaza-north-lamp')
  check(set({},'plaza-north-lamp',{paint:0}))
  refuse(set({},'plaza-north-a',{x:-60}),'outside')
  refuse(set({},'sf-aisle-west',{z:-300}),'outside')
  refuse(set({},'plaza-north-a',{z:-44}),'paving')
  refuse(set({},'plaza-north-a',{x:lamp.x,z:lamp.z}),'obstacle')
  refuse(set({},'plaza-north-a',{x:-25.6}),'bicycle')
  refuse({'plaza-north-a':{steer:3}},'schema','/changes/plaza-north-a/steer')
  refuse({'plaza-north-a':{paint:'red'}},'schema','/changes/plaza-north-a/paint')
})

test('a patch from elsewhere is read whole or not at all',()=>{
  const patch=()=>JSON.parse(writePatch(set({},'plaza-north-a',{x:-27.6})))
  const wrong=(edit,code)=>{const p=patch();edit(p);assert.throws(()=>readPatch(JSON.stringify(p)),e=>e.code===code||assert.fail(e.code+' '+e.message))}
  wrong(p=>{p.format=2},'schema')
  wrong(p=>{p.more=1},'schema')
  wrong(p=>{p.changes['plaza-nowhere']=p.changes['plaza-north-a']},'schema')
  wrong(p=>{p.changes['plaza-north-a'].to.id='other'},'schema')
  wrong(p=>{p.changes['plaza-north-a'].to.yaw=1},'patch')
  wrong(p=>{p.changes['plaza-north-a'].from.x=-27},'stale')
  wrong(p=>{p.changes['plaza-north-a'].to.x=-60},'outside')
  assert.throws(()=>readPatch('{"format":1,"format":1}'),e=>e.code==='duplicate')
  assert.throws(()=>readPatch('no'),e=>e.code==='json')
})

test('undo and redo walk through states, and a new step drops what was undone',()=>{
  const h=history(),a={a:{x:1}},b={a:{x:2}},c={a:{x:3}}
  h.undo();h.redo()
  assert.deepEqual([h.now,h.canUndo,h.canRedo],[{},false,false])
  h.push(a);h.push(b);h.push(b)
  h.undo();assert.equal(h.now,a)
  h.undo();assert.deepEqual([h.now,h.canUndo,h.canRedo],[{},false,true])
  h.redo();h.push(c)
  assert.deepEqual([h.now,h.canRedo],[c,false])
  h.undo();assert.equal(h.now,a,'the repeated state was no step')
})

test('one edited bicycle has the shape it will have in its plaza',async()=>{
  const ssr=await createServer(options)
  const {parkedBicyclesMesh}=await ssr.ssrLoadModule('/src/vehicles/bicycleModel.ts'),{Matrix4}=await ssr.ssrLoadModule('three/webgpu')
  await ssr.close()
  const b=edited('plaza-north-a',{'plaza-north-a':{x:-27.6,yaw:1.4,frame:'diamond',steer:.2}})
  const alone=parkedBicyclesMesh([{...b,x:0,z:0,yaw:0}],()=>0).geometry.applyMatrix4(new Matrix4().makeRotationY(b.yaw).setPosition(b.x,.055,b.z)).getAttribute('position')
  const all=parkedBicyclesMesh([parkedBicycles[1],b],()=>.055),[from,n]=all.userData.ranges.get(b.id),there=all.geometry.getAttribute('position')
  assert.equal(alone.count,n)
  let worst=0;for(let i=0;i<n*3;i++)worst=Math.max(worst,Math.abs(alone.array[i]-there.array[from*3+i]))
  assert.ok(worst<1e-5,worst+' m')
})

// ---------- In the game ----------

async function play(t,{webgl=false,edits}={}){
  const site=await createServer({plugins:edits?[defined(edits)]:[],cacheDir:'qa-output/ENG_12/vite',server:{host:'127.0.0.1',port:0,watch:null,hmr:false},logLevel:'error'})
  await site.listen()
  t.after(()=>site.close())
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  t.after(()=>browser.close())
  const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  if(webgl)await page.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
  await page.goto(site.resolvedUrls.local[0]+'?play')
  await page.waitForFunction(()=>window.__aqpDebug?.state().walking&&window.__residents?.ready&&document.querySelector('canvas').dataset.paving!=='streaming',null,{timeout:180000})
  await page.evaluate(()=>window.__aqpDebug.go('bici'))
  await page.waitForTimeout(1500)
  return {page,errors}
}
/** Where a place in the world is in the window. */
const spot=(page,at)=>page.evaluate(([x,y,z])=>{
  const c=window.__camera,v=c.position.clone().set(x,y,z).project(c)
  return {x:(v.x+1)/2*innerWidth,y:(1-v.y)/2*innerHeight}
},at)
/** The boxes near the two bicycles of the north walk, of the walk that is going on. */
const boxes=page=>page.evaluate(async()=>(await import('/src/debug/hooks.ts')).walkHook().player.blocks
  .filter(b=>Math.hypot(b.x+26,b.z+38.9)<3).map(b=>[b.x,b.z,b.c,b.s,b.w,b.d].map(v=>Math.round(v*1e6)/1e6)).sort((a,b)=>a[0]-b[0]))
const edit=(page,name,...args)=>page.evaluate(([name,args])=>window.__aqpDebug.edit[name](...args),[name,args])
const patch=page=>page.evaluate(()=>window.__aqpDebug.edit.patch)
const said=page=>page.locator('.aqp-debug output').innerText()
/** The right half of the picture without the menu and the texts of the game, where the edited bicycle is. */
async function picture(page){
  await page.evaluate(()=>document.body.append(Object.assign(document.createElement('style'),{id:'bare',textContent:'body>*:not(canvas),body *:not(canvas):not(:has(canvas)){visibility:hidden!important}'})))
  await page.waitForTimeout(500)
  const shot=await page.screenshot({clip:{x:700,y:320,width:400,height:220}})
  await page.evaluate(()=>document.querySelector('#bare').remove())
  return shot.toString('base64')
}
/** Share of the points that differ clearly between two pictures. */
const differ=(page,a,b)=>page.evaluate(async list=>{
  const [p,q]=await Promise.all(list.map(async s=>{
    const i=await createImageBitmap(await (await fetch('data:image/png;base64,'+s)).blob()),c=new OffscreenCanvas(i.width,i.height).getContext('2d')
    c.drawImage(i,0,0);return c.getImageData(0,0,i.width,i.height).data
  }))
  let n=0;for(let i=0;i<p.length;i+=4)if(Math.abs(p[i]-q[i])+Math.abs(p[i+1]-q[i+1])+Math.abs(p[i+2]-q[i+2])>60)n++
  return n/(p.length/4)
},[a,b])
async function drag(page,from,to){
  await page.mouse.move(from.x,from.y);await page.waitForTimeout(100);await page.mouse.down()
  for(let i=1;i<=6;i++)await page.mouse.move(from.x+(to.x-from.x)*i/6,from.y+(to.y-from.y)*i/6)
}

for(const webgl of [false,true])test('select, move, turn, change, undo and take out a patch that a clean session shows the same, '+(webgl?'WebGL 2':'WebGPU'),{timeout:600000},async t=>{
  const {page,errors}=await play(t,{webgl})
  assert.equal(await page.evaluate(()=>window.__aqpDebug.perf().backend),webgl?'WebGL 2':'WebGPU')
  const untouched=await picture(page),home=await boxes(page),geometries=()=>page.evaluate(()=>window.__aqpDebug.perf().geometries)
  await page.keyboard.press('Backquote')
  await page.click('[data-tool=edit]')
  await page.waitForSelector('.aqp-debug-stage')

  // The picture selects, and a click beside everything lets go.
  const middle=await spot(page,[-25.4,.5,-38.95])
  await page.mouse.click(middle.x,middle.y)
  assert.equal(await page.evaluate(()=>window.__aqpDebug.edit.selected),'plaza-north-b')
  await page.waitForTimeout(400)

  // Its handles move it along one axis, and the box it is walked into goes along.
  const at=await spot(page,[-25.4,.055,-38.95]),aside=await spot(page,[-24.4,.055,-38.95]),tip={x:at.x+(aside.x-at.x)*.55,y:at.y+(aside.y-at.y)*.55}
  const near=await page.evaluate(([x,z])=>Math.hypot(window.__camera.position.x-x,window.__camera.position.z-z),[-25.4,-38.95])
  t.diagnostic('camera '+near.toFixed(1)+' m away')
  await drag(page,tip,{x:tip.x+aside.x-at.x,y:tip.y+aside.y-at.y})
  assert.equal(JSON.parse(await patch(page)).changes['plaza-north-b'],undefined,'nothing is decided while the hand is down')
  await page.mouse.up()
  let to=JSON.parse(await patch(page)).changes['plaza-north-b'].to
  assert.deepEqual(Object.keys(to),['x'])
  assert.ok(Math.abs(to.x+24.4)<.1,'moved to '+to.x)
  assert.ok((await boxes(page)).some(b=>b[0]===to.x),'the box went along')

  // The ring turns it.
  await page.click('[data-mode=rotate]');await page.waitForTimeout(300)
  const ring=await page.evaluate(x=>{
    const c=window.__camera,p=c.position.clone().set(x,.055,-38.95),size=c.position.distanceTo(p)*Math.min(1.9*Math.tan(Math.PI*c.fov/360)/c.zoom,7)/4
    // The nearest point of the ring, seen from the camera.
    const d=c.position.clone().sub(p).setY(0).normalize().multiplyScalar(size*.5),v=p.add(d).project(c)
    return {x:(v.x+1)/2*innerWidth,y:(1-v.y)/2*innerHeight}
  },to.x)
  await drag(page,ring,{x:ring.x+25,y:ring.y});await page.mouse.up()
  to=JSON.parse(await patch(page)).changes['plaza-north-b'].to
  assert.deepEqual(Object.keys(to),['x','yaw'])
  assert.ok(Math.abs(to.yaw-Math.PI/2)>.05,'turned to '+to.yaw)

  // Properties. A wrong value is refused and says why.
  await page.locator('.editor [name=paint]').evaluate(e=>{e.value='#d01010';e.dispatchEvent(new Event('change',{bubbles:true}))})
  await page.selectOption('.editor [name=basket]','wicker')
  const good=await patch(page)
  await page.fill('.editor [name=x]','-26.6');await page.press('.editor [name=x]','Enter')
  assert.equal(await patch(page),good)
  assert.match(await said(page),/plaza-north-b: Toca /)
  assert.equal(await page.inputValue('.editor [name=x]'),String(to.x))

  // Back and forth, by button and by key.
  for(let i=0;i<4;i++)await page.click('[data-edit=undo]')
  assert.equal(await page.isDisabled('[data-edit=undo]'),true)
  assert.deepEqual(JSON.parse(await patch(page)).changes,{})
  assert.deepEqual(await boxes(page),home)
  await page.evaluate(()=>document.activeElement.blur())
  for(let i=0;i<4;i++)await page.keyboard.press('Control+Shift+KeyZ')
  assert.equal(await patch(page),good)
  await page.keyboard.press('Control+KeyZ');await page.keyboard.press('Control+Shift+KeyZ')
  assert.equal(await patch(page),good)

  // A new walk brings new boxes, and the edit is in them.
  const placed=await boxes(page)
  assert.notDeepEqual(placed,home)
  await page.evaluate(()=>window.__aqpDebug.go('plaza'));await page.evaluate(()=>window.__aqpDebug.go('bici'))
  await page.waitForTimeout(500)
  assert.deepEqual(await boxes(page),placed)

  const [download]=await Promise.all([page.waitForEvent('download'),page.click('[data-edit=save]')])
  assert.equal(await (await import('node:fs/promises')).readFile(await download.path(),'utf8'),good)

  // With the menu closed the game has the picture back, and the edit is still there.
  await page.keyboard.press('Backquote')
  assert.equal(await page.isVisible('.aqp-debug-stage'),false)
  await page.waitForTimeout(1000)
  const shown=await picture(page)

  // Off is the plaza as defined, and nothing of the editor stays.
  await edit(page,'set',false)
  await page.waitForTimeout(1000)
  assert.deepEqual(await boxes(page),home)
  assert.equal(await page.locator('.aqp-debug-stage').count(),0)
  const back=await differ(page,await picture(page),untouched),changed=await differ(page,shown,untouched)
  // Six rounds with handles and an edited bicycle in view. The last visitors of the plaza bring geometry of their own.
  await page.waitForFunction(()=>window.__visitors?.length===4,null,{timeout:60000})
  await page.keyboard.press('Backquote')
  const left=[]
  for(let i=0;i<6;i++){
    await edit(page,'set',true);await edit(page,'select','plaza-north-b');await page.waitForTimeout(250)
    const on=await geometries()
    await edit(page,'set',false);await page.waitForTimeout(250)
    left.push([on,await geometries()])
  }
  t.diagnostic('geometries with the editor on and after it: '+left.join(' | '))
  assert.ok(left.every(([on,off])=>off<on))
  assert.ok(left[5][1]-left[1][1]<4,'less than one for each round')
  assert.deepEqual(errors,[])
  await page.context().browser().close()

  // A clean session takes the text, and another one has it in the definitions, as after somebody accepted it.
  const clean=await play(t,{webgl})
  await clean.page.keyboard.press('Backquote');await clean.page.click('[data-tool=edit]');await clean.page.waitForSelector('.aqp-debug-stage')
  await clean.page.fill('.editor textarea',good.replace('"to"','"to2"'));await clean.page.click('[data-edit=load]')
  assert.deepEqual(await boxes(clean.page),home,'a wrong patch changes nothing')
  assert.match(await said(clean.page),/plaza-north-b/)
  await clean.page.fill('.editor textarea',good);await clean.page.click('[data-edit=load]')
  assert.equal(await patch(clean.page),good)
  assert.deepEqual(await boxes(clean.page),placed)
  await clean.page.keyboard.press('Backquote');await clean.page.waitForTimeout(1000)
  const loaded=await picture(clean.page)
  assert.deepEqual(clean.errors,[])
  await clean.page.context().browser().close()

  const {edits}=await read(good),accepted=await play(t,{webgl,edits})
  assert.deepEqual(await boxes(accepted.page),placed)
  const final=await picture(accepted.page),same=[await differ(accepted.page,shown,loaded),await differ(accepted.page,loaded,final)]
  t.diagnostic('points that differ: edited and as defined '+changed.toFixed(4)+', switched off and as defined '+back.toFixed(4)+', edited and loaded '+same[0].toFixed(4)+', loaded and in the definitions '+same[1].toFixed(4))
  assert.ok(changed>.05,'the edit shows')
  assert.equal(await accepted.page.evaluate(async x=>{const w=(await import('/src/debug/hooks.ts')).walkHook();w.place(x,-37.9,0);return w.ride.near},to.x),'plaza-north-b','it can be ridden from its new place')
  for(const v of [back,...same])assert.ok(v<changed/5,'the same picture')
  assert.deepEqual(accepted.errors,[])
})
