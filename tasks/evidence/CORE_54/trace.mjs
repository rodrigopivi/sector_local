import {build} from 'vite'
await build({build:{outDir:'qa-output/CORE_54/trace'},plugins:[{name:'trace',transform(s,id){
if(s.includes('this.backend.createRenderPipeline( renderObject, promises );'))return s.replace('this.backend.createRenderPipeline( renderObject, promises );',`
{const names=[];for(let o=renderObject.object;o;o=o.parent)names.push(o.name||o.type+o.id)
const m=renderObject.material;window.__made?.push([performance.now(),'path', [m.name,m.type,m.id,m.map?.name,names.join('/'),!!promises],0])}
this.backend.createRenderPipeline( renderObject, promises );`)
}}]})
