// The worker of the bench: the same work as on the page, asked for through the queue of ENG_02.
import {serve} from '../../../src/engine/jobs/serve.ts'
import {compile} from './load.ts'
import {compiled,plain,type Cells,type Kernel,type Lines,type Way} from './nearest.ts'
const kernels:Record<string,Kernel>={}
serve({post:(m,t)=>postMessage(m,{transfer:[...t]}),listen:f=>{addEventListener('message',e=>f(e.data))}},{
  nothing:()=>0,
  async prepare({module,lines,cells}:{module:WebAssembly.Module,lines:Lines,cells:Cells}) { kernels.js=plain(lines,cells);kernels.wasm=await compiled(module,lines,cells);return 0 },
  ask({kind,way,points}:{kind:string,way:Way,points:Float64Array},{transfer}) { const a=kernels[kind]!.ask(way,points);transfer(a.far.buffer as ArrayBuffer,a.which.buffer as ArrayBuffer);return a },
  /** Milliseconds to fetch and compile here, or nothing to do when the module was posted. */
  async compile({url}:{url:string}) { const t=performance.now();await compile(url);return performance.now()-t },
  got:({module}:{module:WebAssembly.Module})=>WebAssembly.Module.exports(module).length,
})
