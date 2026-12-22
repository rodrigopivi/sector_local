import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'

export const root=resolve('qa-output/DCC_04')
export const materials=['sillar','timber','iron']
export const maps=['color','normal','orm']
export const digest=b=>createHash('sha256').update(b).digest('hex')
const clamp=v=>Math.min(1,Math.max(0,v))
const srgb=v=>v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055

// Row zero is UV bottom for both formats. No atlas islands or cross-material bleed.
export function sample(data,n,size,kind){
  const out=Buffer.alloc(size*size*4,255),step=n/size
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const v=[0,0,0]
    for(let j=0;j<step;j++)for(let i=0;i<step;i++){
      const off=((y*step+j)*n+x*step+i)*3
      for(let k=0;k<3;k++)v[k]+=data[off+k]/(step*step)
    }
    const len=Math.hypot(...v)
    if(!Number.isFinite(len)||kind==='normal'&&v[2]<=0)throw Error('Invalid source texel')
    for(let k=0;k<3;k++){
      const value=kind==='normal'?.5+.5*v[k]/len:kind==='color'?srgb(v[k]):v[k]
      out[(y*size+x)*4+k]=Math.round(255*clamp(value))
    }
  }
  return out
}

async function encode(){
  const modules=join(root,'node_modules')
  const {PNG}=await import(join(modules,'pngjs/lib/png.js'))
  const {encodeToKTX2}=await import(join(modules,'ktx2-encoder/dist/node/index.js'))
  const results={}
  for(const name of materials){
    const meta=JSON.parse(readFileSync(join(root,name+'.json')))
    results[name]=meta
    for(const kind of maps){
      const bytes=readFileSync(join(root,name+'-'+kind+'.f32'))
      const data=new Float32Array(bytes.buffer,bytes.byteOffset,bytes.length/4)
      for(const size of [256,512]){
        const id=size+'-'+name+'-'+kind
        const rgba=sample(data,meta.n,size,kind)
        const png=PNG.sync.write({width:size,height:size,data:rgba},{colorType:2})
        const compressed=await encodeToKTX2(png,{
          imageDecoder:async()=>({width:size,height:size,data:new Uint8Array(rgba)}),
          isInputSRGB:kind==='color',isSetKTX2SRGBTransferFunc:kind==='color',
          isUASTC:true,generateMipmap:true,needSupercompression:true
        })
        const ktx=Buffer.from(compressed)
        const levels=ktx.readUInt32LE(40)
        const transfer=ktx[ktx.readUInt32LE(48)+14]
        if(levels!==Math.log2(size)+1||transfer!==(kind==='color'?2:1))throw Error(id+' mip/transfer '+levels+'/'+transfer)
        writeFileSync(join(root,id+'.png'),png)
        writeFileSync(join(root,id+'.ktx2'),ktx)
        results[id]={levels,transfer,png:png.length,ktx:ktx.length,pngHash:digest(png),ktxHash:digest(ktx)}
      }
    }
  }
  writeFileSync(join(root,'maps.json'),JSON.stringify(results,null,2)+'\n')
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await encode()
