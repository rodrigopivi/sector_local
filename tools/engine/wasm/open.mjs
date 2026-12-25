// Shared by the scripts of this folder: builds the bench page, serves it with files from elsewhere, and opens a browser.
import {createServer} from 'node:http';import {readFile} from 'node:fs/promises';import {extname,join,resolve,sep,basename} from 'node:path';import {fileURLToPath} from 'node:url'
import {chromium} from 'playwright-core'
const here=fileURLToPath(new URL('.',import.meta.url)),types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.wasm':'application/wasm'}
export async function make(dist){
  const {build}=await import('vite')
  // No file is put inside the script, so each one is really loaded.
  await build({configFile:false,root:here,base:'./',worker:{format:'es'},build:{outDir:resolve(dist),emptyOutDir:true,assetsInlineLimit:0,rollupOptions:{input:join(here,'bench.html')}},logLevel:'error'})
}
/** /extra/NAME gives a file of the list. ?type= sends another type, ?bytes= cuts it short, ?page sends a web page. */
export async function serve(dist,extra=[]){
  const root=resolve(dist),server=createServer(async(q,s)=>{
    const u=new URL(q.url,'http://x'),named=u.pathname.startsWith('/extra/')&&extra.find(f=>basename(f)===u.pathname.slice(7)),file=named||join(root,u.pathname),o=u.searchParams
    // These two let the page measure its memory and use fine clocks.
    const head={'cross-origin-opener-policy':'same-origin','cross-origin-embedder-policy':'require-corp','cross-origin-resource-policy':'same-origin','cache-control':'max-age=3600'}
    try{
      if(!named&&!file.startsWith(root+sep))throw 0
      let body=await readFile(file);if(o.has('bytes'))body=body.subarray(0,+o.get('bytes'))
      if(o.has('page'))s.writeHead(200,{...head,'content-type':types['.html']}).end('<!doctype html><title>Game</title>')
      else s.writeHead(200,{...head,'content-type':o.get('type')??types[extname(file)]??'application/octet-stream'}).end(body)
    }catch{s.writeHead(404,head).end()}
  })
  await new Promise(r=>server.listen(0,'127.0.0.1',r))
  return {url:'http://127.0.0.1:'+server.address().port+'/',close:()=>new Promise(r=>{server.close(r);server.closeAllConnections()})}
}
export const launch=(args=[])=>chromium.launch({channel:'chrome',args})
export async function open(context,url){const p=await context.newPage();p.on('pageerror',e=>console.log('PAGE',e.message));await p.goto(url+'bench.html');await p.waitForFunction(()=>window.__wasm);return p}
export function sum(list){const s=[...list].sort((a,b)=>a-b),at=q=>s[Math.min(s.length-1,Math.ceil(q*s.length)-1)],r=v=>+v.toPrecision(4);return {n:s.length,median:r(s.length%2?at(.5):(at(.5)+s[s.length/2])/2),p95:r(at(.95)),p99:r(at(.99)),worst:r(s.at(-1))}}
