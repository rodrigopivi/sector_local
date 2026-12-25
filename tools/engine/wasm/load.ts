// Fetches, checks and starts a WASM module. No game code, no Three.js, no library.
//
// Compile once with `compile`, then `start` it here or send the module to a worker and start it there:
// a compiled module can be posted, and no worker fetches or compiles it again.

/** unsupported: no WebAssembly here. missing: not on the server, or a web page came instead. malformed: damaged or cut short.
 * mismatch: it wants or gives something else than expected. start: its own first code failed, or no memory. */
export type Fault='unsupported'|'missing'|'malformed'|'mismatch'|'start'
export class WasmError extends Error {
  override readonly name='WasmError'
  readonly fault:Fault
  constructor(fault:Fault,message:string,cause?:unknown) { super(message,{cause});this.fault=fault }
}
const words=(e:unknown)=>e instanceof Error?e.message:String(e)
const supported=()=>{ if (typeof WebAssembly!=='object') throw new WasmError('unsupported','This browser has no WebAssembly') }

/** A module from one of our own files. Aborting refuses with the reason of the signal. */
export async function compile(url:string|URL,{signal}:{readonly signal?:AbortSignal}={}):Promise<WebAssembly.Module> {
  supported()
  const refuse=(fault:Fault,message:string,cause?:unknown)=>{ signal?.throwIfAborted();return new WasmError(fault,`${url}: ${message}`,cause) }
  let answer:Response
  try { answer=await fetch(url,signal?{signal}:{}) } catch (e) { throw refuse('missing',words(e),e) }
  if (!answer.ok) throw refuse('missing','the server answered '+answer.status)
  // Only this type may be compiled while it arrives. With any other one the whole file is read first.
  if (answer.headers.get('content-type')==='application/wasm' && WebAssembly.compileStreaming) {
    try { return await WebAssembly.compileStreaming(answer) }
    catch (e) { throw refuse(e instanceof WebAssembly.CompileError?'malformed':'missing',words(e),e) }
  }
  let bytes:ArrayBuffer
  try { bytes=await answer.arrayBuffer() } catch (e) { throw refuse('missing',words(e),e) }
  signal?.throwIfAborted()
  // Many servers answer a wrong address with their start page and "200 OK".
  if (new Uint8Array(bytes)[0]===0x3c) throw refuse('missing','a web page came instead of a module')
  try { return await WebAssembly.compile(bytes) } catch (e) { throw refuse('malformed',words(e),e) }
}
/** A running copy with its own memory. `needs` names the exports that must be there. */
export async function start<E extends object>(module:WebAssembly.Module,needs:readonly (keyof E&string)[],imports:WebAssembly.Imports={}):Promise<E> {
  supported()
  const has=new Set(WebAssembly.Module.exports(module).map(e=>e.name)),lost=needs.filter(n=>!has.has(n))
  if (lost.length) throw new WasmError('mismatch','The module has no '+lost.join(', '))
  try { return (await WebAssembly.instantiate(module,imports)).exports as E }
  catch (e) { throw new WasmError(e instanceof WebAssembly.LinkError||e instanceof TypeError?'mismatch':'start',words(e),e) }
}
