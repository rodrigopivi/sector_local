import {maxPackBytes,PackError} from '../validate.ts'

export function decodeDocument(bytes:Uint8Array,limit=maxPackBytes){
  if(bytes.byteLength>limit)throw new PackError('limit','','Document exceeds byte budget')
  try{return new TextDecoder('utf-8',{fatal:true}).decode(bytes)}
  catch{throw new PackError('json','','Invalid UTF-8 document')}
}

/** Limit the decompressed body. Content-Length may describe compressed bytes or be absent. */
export async function readPack(response:Response,signal:AbortSignal){
  const reader=response.body?.getReader()
  if(!reader)throw new PackError('json','','Missing pack body')
  let size=0
  let bytes=new Uint8Array(0)
  const cancel=()=>{void reader.cancel().catch(()=>{})}
  signal.addEventListener('abort',cancel,{once:true})
  try{
    for(;;){
      signal.throwIfAborted()
      const {value,done}=await reader.read()
      signal.throwIfAborted()
      if(done)break
      const end=size+value.byteLength
      if(end>maxPackBytes)throw new PackError('limit','','Pack exceeds 1 MiB')
      if(end>bytes.length){
        const next=new Uint8Array(Math.min(maxPackBytes,Math.max(4096,bytes.length*2,end)))
        next.set(bytes)
        bytes=next
      }
      bytes.set(value,size)
      size=end
    }
    return decodeDocument(bytes.subarray(0,size))
  }catch(error){
    cancel()
    throw error
  }finally{
    signal.removeEventListener('abort',cancel)
    reader.releaseLock()
  }
}
