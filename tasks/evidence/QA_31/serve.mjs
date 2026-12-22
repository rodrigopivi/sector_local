// Serves one build and keeps the reports it posts.
//   node tasks/evidence/QA_31/serve.mjs DIST REPORTS [PORT] [CERT KEY]
// With a certificate it serves HTTPS on the local network, which a phone needs:
// browsers allow WebGPU and the clip digest only in a secure context.
import {createServer} from 'node:http'
import {createServer as secure} from 'node:https'
import {readFileSync,writeFileSync,mkdirSync,existsSync,statSync} from 'node:fs'
import {join,normalize,extname,resolve,sep} from 'node:path'
import {pathToFileURL} from 'node:url'
const TYPES={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.wasm':'application/wasm','.webp':'image/webp','.woff2':'font/woff2','.mp3':'audio/mpeg','.ogg':'audio/ogg'}
export function serve(dist,reports,{port=0,cert,key,host='127.0.0.1'}={}){
  const root=resolve(dist);mkdirSync(reports,{recursive:true});let n=0
  const handler=(q,s)=>{
    if(q.method==='POST'&&q.url==='/qa31-report'){let t='';q.on('data',d=>{t+=d;if(t.length>2e6)q.destroy()});q.on('end',()=>{const f=join(reports,`report-${Date.now()}-${n++}.json`);writeFileSync(f,t);console.log('report',f);s.end('ok')});return}
    const path=normalize(decodeURIComponent(new URL(q.url,'http://x').pathname)),file=join(root,path.endsWith('/')?path+'index.html':path)
    if(!file.startsWith(root+sep)||!existsSync(file)||!statSync(file).isFile()){s.writeHead(404);s.end();return}
    s.writeHead(200,{'content-type':TYPES[extname(file)]??'application/octet-stream','cache-control':'no-store'});s.end(readFileSync(file))
  }
  const server=cert?secure({cert:readFileSync(cert),key:readFileSync(key)},handler):createServer(handler)
  return new Promise(done=>server.listen(port,host,()=>done({port:server.address().port,close:()=>new Promise(r=>{server.closeAllConnections?.();server.close(r)})})))
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [dist,reports,port,cert,key]=process.argv.slice(2);const s=await serve(dist,reports,{port:+port||8443,cert,key,host:cert?'0.0.0.0':'127.0.0.1'});console.log((cert?'https':'http')+' port',s.port)
}
