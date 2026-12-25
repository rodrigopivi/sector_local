import {createServer} from 'vite';import {gzipSync,brotliCompressSync} from 'node:zlib'
const v=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true},logLevel:'error'})
const {cutAvenue}=await v.ssrLoadModule('/src/chili/avenue.ts'),{avenuePaint}=await v.ssrLoadModule('/src/chili/build.ts'),{cutGround}=await v.ssrLoadModule('/src/bolivar/ground.ts');await v.close()
const sz=(n,parts)=>{const b=Buffer.concat(parts.map(a=>Buffer.from(a.buffer)));console.log(n,'raw',b.length,'gzip',gzipSync(b).length,'brotli',brotliCompressSync(b).length)}
const t=[];let c;for(let i=0;i<5;i++){const s=performance.now();c=cutAvenue(avenuePaint);t.push(Math.round(performance.now()-s))}
console.log('avenue points',c.pos.length/3,'indices',c.index.length,'cut ms',t.join(' '))
sz('avenue floats',[Float32Array.from(c.pos),Float32Array.from(c.color),Uint32Array.from(c.index)])
sz('avenue small (x,z,y in 16 bits, tint as 1 byte)',[Uint16Array.from(c.pos,(p,i)=>Math.round((p+[400,20,700][i%3])*[100,1000,100][i%3])),Uint8Array.from({length:c.pos.length/3},(_,i)=>Math.round(c.color[3*i]*255)),Uint32Array.from(c.index)])
const s=performance.now(),g=cutGround();console.log('streets',g.walks.pos.length/3+g.road.pos.length/3,'points, ms',Math.round(performance.now()-s))
sz('streets floats',[g.walks,g.road].flatMap(x=>[Float32Array.from(x.pos),Uint32Array.from(x.indices)]))
