// Builds the folder it runs in with a handle on the scene. node hook.mjs OUT
import {build} from 'vite'
const call="lighting.render(moved?'moving':false)"
await build({logLevel:'error',build:{outDir:process.argv[2],emptyOutDir:true},plugins:[{name:'hook',enforce:'pre',transform(c,id){if(!/arequipa\/start\.ts$/.test(id))return
  if(c.split(call).length!==2)throw Error('missing '+call)
  return c.replace(call,`;(window as any).__game??={walk,renderer,scene,camera,lighting,residents,get birds(){return session?.birds}};if((window as any).__frame){(window as any).__frame(camera);lighting.render(true)}else ${call}`)}}]})
