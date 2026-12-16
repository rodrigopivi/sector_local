import {chromium} from 'playwright-core'
import {preview} from 'vite'
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
await mkdir('qa-output/ANIM_04',{recursive:true})
const site=await preview({preview:{host:'127.0.0.1',port:0}})
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
const page=await b.newPage({viewport:{width:1280,height:720}})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
await page.addInitScript(()=>{
 let seed=48;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);const raf=requestAnimationFrame.bind(window)
 window.requestAnimationFrame=f=>raf(t=>f(window.stamp??t))
})
await page.goto('http://127.0.0.1:'+site.httpServer.address().port+'/?play&walkAudit')
await page.waitForSelector('canvas[data-paving=high]')
assert.equal(await page.locator('.walk-toggle').getAttribute('aria-pressed'),'true')
await page.evaluate(()=>{window.stamp=performance.now()+500})
const step=async(n=1,ms=50)=>page.evaluate(async([n,ms])=>{
  while(n--){window.stamp+=ms;await new Promise(resolve=>requestAnimationFrame(resolve))}
},[n,ms])
const dir='qa-output/ANIM_04/'+(process.env.RUN||'after')
await mkdir(dir,{recursive:true})
await step(3)
const feet=async()=>JSON.parse(await page.locator('.walk-toggle').getAttribute('data-feet'))
for(const mode of ['stand','sprint']){
  if(mode==='sprint'){
    await page.keyboard.down('Shift')
    await page.keyboard.down('w')
    await step(27,1000/60)
  }
  const frames=[],path=[]
  await page.keyboard.down('Space')
  for(let i=0;i<24;i++){
    await step(3,1000/60)
    path.push(await feet())
    const frame=await page.screenshot({clip:{x:530,y:160,width:220,height:450}})
    frames.push(frame)
    if([1,7,13,17,23].includes(i))await writeFile(dir+'/'+mode+i+'.png',frame)
  }
  await page.keyboard.up('Space')
  assert.ok(path[0][1]>.2 && path[7][1]>.9)
  assert.ok(path.slice(16).every(p=>p[1]===.055))
  await writeFile(dir+'/'+mode+'.json',JSON.stringify(path))
  await writeFile(dir+'/'+mode+'.png',animation(frames))
}
assert.deepEqual(errors,[])
}finally{await b.close();await site.close()}
// Mux the original lossless browser frames into a 20 Hz APNG.
import {crc32} from 'node:zlib'
function animation(frames){
  const uint=n=>{const b=Buffer.alloc(4);b.writeUInt32BE(n);return b}
  const chunk=(type,...parts)=>{
    const data=Buffer.concat([Buffer.from(type),...parts])
    return Buffer.concat([uint(data.length-4),data,uint(crc32(data))])
  }
  const png=[frames[0].subarray(0,33),chunk('acTL',uint(frames.length),uint(0))]
  let seq=0
  for(const [i,frame] of frames.entries()){
    const size=frame.subarray(16,24)
    assert.ok(size.equals(frames[0].subarray(16,24)))
    png.push(chunk('fcTL',uint(seq++),size,uint(0),uint(0),Buffer.from([0,1,0,20,0,0])))
    for(let pos=8;pos<frame.length;){
      const end=pos+12+frame.readUInt32BE(pos)
      if(frame.toString('ascii',pos+4,pos+8)==='IDAT'){
        png.push(i?chunk('fdAT',uint(seq++),frame.subarray(pos+8,end-4)):frame.subarray(pos,end))
      }
      pos=end
    }
  }
  return Buffer.concat([...png,chunk('IEND')])
}
