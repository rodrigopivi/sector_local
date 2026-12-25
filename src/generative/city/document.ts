import {maxPackBytes,PackError} from '../validate.ts'

export function decodeDocument(bytes:Uint8Array,limit=maxPackBytes){
  if(bytes.byteLength>limit)throw new PackError('limit','','Document exceeds byte budget')
  try{return new TextDecoder('utf-8',{fatal:true}).decode(bytes)}
  catch{throw new PackError('json','','Invalid UTF-8 document')}
}
