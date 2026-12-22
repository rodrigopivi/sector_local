// The phone test. Nothing here ships.
//   node tasks/evidence/CORE_25/phone.mjs build DIST
//   node tasks/evidence/CORE_25/phone.mjs serve DIST REPORTS PORT [CERT KEY]   HTTPS on the local network with a certificate
import {readFileSync,existsSync,statSync,mkdirSync,appendFileSync} from 'node:fs';import {join,extname,resolve,sep,normalize,dirname} from 'node:path';import {fileURLToPath} from 'node:url'
const [command,dist,reports,port,cert,key]=process.argv.slice(2),here=dirname(fileURLToPath(import.meta.url))
if(command==='build'){
  const {build}=await import('vite'),swap=(c,a,b)=>{if(!c.includes(a))throw Error('missing '+a);return c.replace(a,b)}
  await build({plugins:[{name:'phone',enforce:'pre',transform(c,id){if(/arequipa\/start\.ts$/.test(id)){
    c=swap(c,'framePacer(touch.matches?30:60)',"framePacer(new URLSearchParams(location.search).get('cap')==='60'?60:touch.matches?30:60)")
    // Builds before CORE_27 pass a flag, later ones the word 'moving'.
    const late=c.includes("lighting.render(moved||framing?'moving':false)"),call=late?"lighting.render(moved||framing?'moving':false)":'lighting.render(moved||framing)'
    const mine=late?"own?(turned?'moving':false):moved||framing?'moving':false":'own?turned:moved||framing'
    return swap(c,call,';(window as any).__game??={renderer,scene,walk,residents,camera,lighting};(window as any).__drew=((window as any).__drew??0)+1;{const own=(window as any).__frame,turned=own?.(camera);if(turned)updateDetail(camera);lighting.render('+mine+');(window as any).__after?.()}')}}}],build:{outDir:dist,emptyOutDir:false},logLevel:'error'});process.exit()
}
const {createServer}=await import(cert?'node:https':'node:http'),root=resolve(dist),TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.wasm':'application/wasm','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.mp3':'audio/mpeg'}
mkdirSync(reports,{recursive:true})
const page=(title,body)=>`<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>${title}</title><body style="font:18px/1.45 system-ui;margin:0;padding:24px;background:#14232d;color:#fff"><h2 style="margin-top:0">${title}</h2>${body}`
const START=page('Phone test',`<p>1. Turn the phone <b>sideways</b>.<br>2. Tap the button. Four short tests run by themselves, about 1 minute each. Just watch.<br>3. Then it says <b>your turn: play!</b> Play for about 3 minutes, then tap <b>Finish test</b>.</p><a href="/?play&quality=low&t=1" style="display:inline-block;background:#ffd48a;color:#222;padding:16px 28px;border-radius:14px;font-weight:700;text-decoration:none">Start the test</a><p id=s style="opacity:.7"></p><script>fetch('/report',{method:'POST',body:JSON.stringify({kind:'hello'})}).then(r=>s.textContent=r.ok?'Connected to the computer.':'Not connected.',()=>s.textContent='Not connected. Tell Claude.')</script>`)
const send=(s,type,body,code=200)=>{s.writeHead(code,{'content-type':type,'cache-control':'no-store'});s.end(body)}
const handler=(q,s)=>{
  const path=normalize(decodeURIComponent(new URL(q.url,'http://x').pathname))
  if(q.method==='POST'&&path==='/report'){let t='';q.on('data',d=>{t+=d;if(t.length>1e5)q.destroy()});q.on('end',()=>{try{const r=JSON.parse(t);appendFileSync(join(reports,'phone.jsonl'),JSON.stringify({...r,clock:new Date().toISOString().slice(11,19)})+'\n');console.log(JSON.stringify(r).slice(0,420))}catch{}send(s,'text/plain','ok')});return}
  if(path==='/phone')return send(s,TYPES['.html'],START)
  if(path==='/thanks')return send(s,TYPES['.html'],page('All done, thank you!','<p>The results are on the computer. You can close this page.</p>'))
  if(path==='/probe.js')return send(s,TYPES['.js'],readFileSync(join(here,'probe.js')))
  if(path==='/')return send(s,TYPES['.html'],readFileSync(join(root,'index.html'),'utf8').replace('<head>','<head><script src="/probe.js"></script>'))
  const file=join(root,path);if(!file.startsWith(root+sep)||!existsSync(file)||!statSync(file).isFile())return send(s,'text/plain','',404)
  s.writeHead(200,{'content-type':TYPES[extname(file)]??'application/octet-stream','cache-control':path.startsWith('/assets/')?'max-age=3600':'no-store'});s.end(readFileSync(file))
}
const server=cert?createServer({cert:readFileSync(cert),key:readFileSync(key)},handler):createServer(handler);server.on('tlsClientError',e=>console.log('tls',e.code??e.message))
server.listen(+port,cert?'0.0.0.0':'127.0.0.1',()=>console.log(cert?'https':'http','port',server.address().port))
