// Authoring tools only. The game ships the local derivatives in Git.
import {execFileSync} from 'node:child_process'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
if(process.argv.includes('--arcades')){
  await bakeArcades()
}else bakePaving()

function bakePaving(){
  const out='assets/runtime/scenery'
  mkdirSync(out,{recursive:true})
  for(const key of ['diff','nor_gl','arm']){
    const original='assets/textures/square_cobblestone/square_cobblestone_'+key+'_2k.jpg'
    const pixels=execFileSync('djpeg',['-scale','1/4',original],{maxBuffer:2**20})
    const jpeg=execFileSync('cjpeg',['-quality','94','-sample','1x1','-optimize'],{input:pixels})
    writeFileSync(out+'/'+key+'.jpg',jpeg)
    const mode=key==='diff'?['-mip_srgb']:key==='nor_gl'?['-normal_map','-mip_renorm']:['-linear','-mip_linear']
    execFileSync(process.env.BASISU || 'basisu',[
      '-ktx2','-uastc','-uastc_level','2','-y_flip','-mipmap','-resample','1024','1024',
      ...mode,'-file',original,'-output_file',out+'/'+key+'.ktx2',
    ],{stdio:'inherit'})
  }
}

// Compare an offline, lossless meshopt bake with the procedural runtime.
// Keep material batches separate and preserve LOD ranges and triangle order.
async function bakeArcades(){
  const {createServer}=await import('vite')
  const {createHash}=await import('node:crypto')
  const {gzipSync}=await import('node:zlib')
  const {default:{MeshoptEncoder:encoder,MeshoptDecoder:decoder}}=await import('meshoptimizer')
  const {MeshStandardMaterial,Texture,PerspectiveCamera}=await import('three/webgpu')
  const {fronts}=JSON.parse(readFileSync('tasks/evidence/REF_01/plan.json','utf8'))
  const out=process.env.SCENERY_DIR||'qa-output/ART_03/mesh'
  mkdirSync(out,{recursive:true})
  const hash=data=>createHash('sha256').update(data).digest('hex')
  await Promise.all([encoder.ready,decoder.ready])
  const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
  try{
    const {portales}=await server.ssrLoadModule('/src/portales.ts')
    const stone=new MeshStandardMaterial({map:new Texture(),normalMap:new Texture(),roughnessMap:new Texture()})
    const eye=new PerspectiveCamera(56,1,.25,500)
    eye.position.set(0,1.65,100)
    const batches=[],chunks=[]
    let bytes=0,vertices=0,offset=0
    function pack(attr,index=false){
      const input=new Uint8Array(attr.array.buffer,attr.array.byteOffset,attr.array.byteLength)
      const stride=input.length/attr.count
      const mode=index?'INDICES':'ATTRIBUTES'
      const encoded=encoder.encodeGltfBuffer(input,attr.count,stride,mode)
      const decoded=new Uint8Array(input.length)
      decoder.decodeGltfBuffer(decoded,attr.count,stride,encoded,mode)
      if(!Buffer.from(decoded).equals(input))throw Error('Meshopt round trip failed')
      const stream={offset,length:encoded.length,count:attr.count,stride,mode}
      chunks.push(encoded)
      offset+=encoded.length
      bytes+=input.length
      return stream
    }
    for(const [name,[[x,z],[u,v]]] of Object.entries(fronts)){
      if(name==='Cathedral')continue
      const run=portales(name,Math.hypot(x-u,z-v),15,6.8,stone)
      run.updateFloorDetail(eye)
      for(const {geometry:g,count} of run.children){
        const streams={}
        const expanded=g.index?g.toNonIndexed():g
        const digest=createHash('sha256')
        for(const key of ['position','normal','uv','color']){
          digest.update(expanded.getAttribute(key).array)
          streams[key]=pack(g.getAttribute(key))
        }
        if(g.index)streams.index=pack(g.index,true)
        vertices+=g.getAttribute('position').count
        batches.push({name,instances:count,expandedHash:digest.digest('hex'),
          farCount:Math.min(g.drawRange.count,expanded.getAttribute('position').count),streams})
      }
    }
    const file=Buffer.concat(chunks)
    const totals={vertices,bytes,encoded:file.length,gzip:gzipSync(file).length,sha256:hash(file)}
    writeFileSync(out+'/arcades.meshopt',file)
    writeFileSync(out+'/arcades.json',JSON.stringify({totals,batches},null,2)+'\n')
    console.log(totals)
  }finally{await server.close()}
}
