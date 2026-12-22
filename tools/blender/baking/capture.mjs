import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import {resolve,join} from 'node:path'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {root} from './encode.mjs'
import {createRequire} from 'node:module'

const base=resolve(createRequire(import.meta.url).resolve('three'),'../../examples/jsm/libs/basis')
const out=join(root,'views')
mkdirSync(out)
const {PNG}=await import(join(root,'node_modules/pngjs/lib/png.js'))
const files=['basis_transcoder.js','basis_transcoder.wasm']
const report={decoder:files.map(file=>{
  const b=readFileSync(join(base,file))
  return {file,bytes:b.length,gzip:gzipSync(b).length}
}),runs:[]}
const server=await createServer({configFile:false,cacheDir:join(root,'vite'),publicDir:false,
  server:{host:'127.0.0.1',port:5294,watch:null,hmr:false,fs:{allow:[process.cwd(),resolve(base,'../../..')]}},
  plugins:[{name:'local-textures',configureServer(dev){
    dev.middlewares.use((req,res,next)=>{
      const f=req.url
      if(/^\/maps\/(256|512)-(sillar|timber|iron)-(color|normal|orm)\.(ktx2|png)$/.test(f))
        return res.end(readFileSync(join(root,f.slice(6))))
      if(files.some(name=>f==='/basis/'+name))return res.end(readFileSync(join(base,f.slice(7))))
      next()
    })
  }}]})
await server.listen()
const url=server.resolvedUrls.local[0]
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=metal']})
try{
  for(const api of ['gpu','gl'])for(const size of [256,512])for(const format of ['png','ktx2']){
    const page=await browser.newPage({viewport:{width:960,height:600}})
    const errors=[]
    page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
    page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text())}})
    await page.goto(url+'tools/blender/baking/view.html?'+new URLSearchParams({api,size,format}))
    await page.waitForFunction(()=>window.stats!==undefined,null,{timeout:20000})
    const stats=await page.evaluate(()=>window.stats)
    if(stats.api!==api)throw Error('Renderer fallback')
    for(const night of [false,true])for(const far of [false,true]){
      const name=(night?'night':'sunrise')+(far?'-far':'-near')
      stats[name]=await page.evaluate(([n,f])=>window.pose(n,f),[night,far])
      await page.screenshot({path:join(out,[api,size,format,name].join('-')+'.jpg'),quality:91})
    }
    // Isolate wetness from light changes at the same night camera.
    const wet=PNG.sync.read(await page.screenshot())
    const probes=await page.evaluate(()=>window.probes())
    await page.evaluate(()=>window.pose(true,true,false))
    const dry=PNG.sync.read(await page.screenshot())
    stats.wetDelta=probes.map(([x,y])=>{
      let delta=0
      for(let i=x-6;i<=x+6;i++)for(let j=y-6;j<=y+6;j++)for(let k=0;k<3;k++){
        const idx=4*(960*j+i)+k
        delta+=Math.abs(wet.data[idx]-dry.data[idx])
      }
      return delta/(13*13*3)
    })
    if(api==='gpu'&&format==='ktx2')stats.fallback=await page.evaluate(()=>window.checkMaps())
    if(errors.length)throw Error(errors.join('\n'))
    console.log(api,size,format,stats.bytes,stats.gpu,stats.decode,stats.maps[0].format)
    report.runs.push(stats)
    writeFileSync(join(out,'report.json'),JSON.stringify(report,null,2)+'\n')
    await page.close()
  }
}finally{await browser.close();await server.close()}
