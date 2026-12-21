// Dev-only cast for camera review. Two existing shoppers double as keeper and player.
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
const fill=process.argv.includes('--fill')
const dir='qa-output/GEN_09'+(fill?'/fill':'')
mkdirSync(dir,{recursive:true})
const script=dir+'/views.mjs'
const plugin=`{
  name:'gen09-cast',enforce:'pre',transform(code,id){
    if(${fill} && id.endsWith('/src/plaza.ts'))return "import {PointLight as TrialLight} from 'three/webgpu';"+code.replace('const scene = new Scene()', 'const scene = new Scene();const trial=new TrialLight(0xffdfbc,2.4,2.6);trial.position.set(120.42,2.04,-69.89);scene.add(trial)')
    if(!id.endsWith('/src/mercaderes/life.ts'))return
    return code+"\\nshoppers[0]={x:120.95,z:-70.804,yaw:3.0856};shoppers[1]={x:120.877,z:-69.506,yaw:-.056}"
  }
}`
async function pose(){
  const load=async path=>(await import(path)).default
  const {validatePack}=await import('/src/generative/validate.ts')
  const {resolvePack}=await import('/src/generative/resolve.ts')
  const {marketFloor}=await import('/src/mercaderes/route.ts')
  const {conversation}=await import('/src/generative/camera/pilot.ts')
  const {collisionLayout}=await import('/src/traversal.ts')
  const {portalDimensions}=await import('/src/portalStairs.ts')
  const {blocks}=collisionLayout(portalDimensions.bays,portalDimensions.floor)
  const pack=await load('/content/fixtures/gen31/mercaderes.json')
  const shot=await load('/content/pilot/camera.json')
  const text=JSON.stringify({...pack,records:pack.records.map(r=>r.id===shot.id?shot:r)})
  const city=(await load('/content/fixtures/gen03/cities.json'))[0]
  const families=await load('/content/fixtures/gen04/families.json')
  const scene=resolvePack(validatePack(text,city),{families,ground:marketFloor})
  const c=window.__camera
  c.position.set(120.68,1.9,-66.05)
  c.lookAt(120.95,1.57,-70.804)
  const adapter=conversation(c,scene,blocks,{suspend:()=>()=>{},reducedMotion:false})
  for(let i=0;i<25;i++)if(!adapter.update(1/60,{x:120.877,y:-.01,z:-69.506},adapter.gaze))throw Error('shot failed')
  window.dispatchEvent(new Event('resize'))
  return [...c.position.toArray(),c.fov]
}
const source=readFileSync('tools/generative/baseline.mjs','utf8')
  .replaceAll('qa-output/GEN_02',dir)
  .replaceAll('tasks/evidence/GEN_02/views/',dir+'/')
  .replace('const dev=await serve(root,tag)','const dev=await serve(root,tag,['+plugin+'])')
  .replace('const list=await poses(root)',"const list={'pilot-ots':(await poses(root))['pilot-ots']}")
  .replace("[2,'dusk'],",'')
  .replace("[0,'dawn'],",fill?'':"[0,'dawn'],")
  .replace(/await p.evaluate\(v=>\{const c=window.__camera.*/, 'report[label+"Eye"]=await p.evaluate('+pose.toString()+')')
writeFileSync(script,source)
for(const backend of ['gpu','gl']){
  if(existsSync(dir+'/'+backend+'.json'))throw Error('Preserve prior run before recapturing')
  execFileSync(process.execPath,[script,'views',backend,backend],{stdio:'inherit'})
}
