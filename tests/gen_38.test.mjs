import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {mkdirSync,mkdtempSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {dirname,join} from 'node:path'
import {STUDY,crowdPoser,runtime,shape} from '../tools/generative/bodies/control.mjs'

const TOOLS='tools/generative/bodies/',EVIDENCE='tasks/evidence/GEN_38/'
const json=p=>JSON.parse(readFileSync(p,'utf8'))
const python=process.env.GEN_38_PYTHON??'python3'

test('the Anny study is pinned and free of restricted packages',()=>{
  assert.match(STUDY.anny.revision,/^[0-9a-f]{40}$/)
  for(const [file,sum] of Object.entries(STUDY.anny.sha256))assert.match(sum,/^[0-9a-f]{64}$/,file)
  const lock=readFileSync(TOOLS+'requirements.txt','utf8')
  const packages=lock.match(/^[a-z0-9_.-]+==\S+/gim)
  assert.ok(packages.length>5)
  assert.ok(lock.split(/\n(?=[a-z0-9_.-]+==)/i).slice(1).every(p=>p.includes('--hash=sha256:')),'every package is hashed')
  assert.ok(!packages.some(p=>/smpl|chumpy|warp|soma/i.test(p)))
  assert.ok(!/^\s*(import|from)\s+(smplx?|chumpy)\b|noncommercial\.zip/m.test(readFileSync(TOOLS+'extract.py','utf8')))
})

test('no Anny code or data reaches the game',()=>{
  const files=readdirSync('src',{recursive:true,withFileTypes:true}).filter(f=>f.isFile()&&/\.(ts|json|css|html)$/.test(f.name))
  assert.ok(files.length>20)
  for(const f of files)assert.ok(!/\banny\b|generative\/bodies/i.test(readFileSync(join(f.parentPath,f.name),'utf8')),f.name)
  const pack=json('package.json')
  assert.ok(!Object.keys({...pack.dependencies,...pack.devDependencies}).some(n=>/anny|smpl/i.test(n)))
})

test('changed Anny inputs are refused before Anny loads',t=>{
  if(spawnSync(python,['--version']).status!==0)return t.skip('python3 is not installed')
  const dir=mkdtempSync(join(tmpdir(),'gen38-'))
  try{
    const run=()=>spawnSync(python,[TOOLS+'extract.py',dir,dir,join(dir,'out')],{encoding:'utf8'})
    assert.match(run().stderr,/missing Anny input/)
    for(const file of Object.keys(STUDY.anny.sha256)){
      mkdirSync(dirname(join(dir,file)),{recursive:true});writeFileSync(join(dir,file),'changed')
    }
    const refused=run()
    assert.notEqual(refused.status,0)
    assert.match(refused.stderr,/wrong checksum/)
  }finally{rmSync(dir,{recursive:true,force:true})}
})

test('study rigs are posed exactly as the shipped crowd poses its residents',async()=>{
  const rt=await runtime(),{M,P,data}=rt,poser=crowdPoser(rt),{crowd,walker,sitter}=poser
  try{
    const local=rig=>{rig.root.updateMatrixWorld(true);const i=rig.root.matrixWorld.clone().invert()
      return rig.bones.map(b=>i.clone().multiply(b.matrixWorld).toArray())}
    for(const i of [walker,sitter]){
      const {look}=crowd.people[i],{rig}=P.residentMesh(data,look)
      const [posed]=poser.put(i,[{rig,stature:look.height,weight:look.shape.weight}])
      assert.notEqual(crowd.rigs[i],rig,'the crowd gets its own rig back')
      assert.equal(crowd.people[i].look,look)
      crowd.update(1e-9,{x:1e4,y:0,z:1e4})
      local(crowd.rigs[i]).flat().forEach((v,j)=>assert.ok(Math.abs(v-posed.flat()[j])<1e-5,'bone value '+j))
    }
    const body=M.bodyPositions(data,shape(1.65,STUDY.builds.average)),rig=P.rigFor(body)
    rig.root.updateMatrixWorld(true)
    const thigh=M.BONES.indexOf('thighL'),down=m=>m[thigh][5]/Math.hypot(...m[thigh].slice(4,7))
    const rest=rig.bones.map(b=>b.matrixWorld.toArray())
    const [sit]=poser.put(sitter,[{rig,stature:1.65,weight:.5}])
    assert.ok(down(rest)>.9&&down(sit)<.2,'a seated thigh is near horizontal')
    const cycle=poser.cycle()
    assert.ok(cycle>35&&cycle<90,'gait cycle '+cycle)
  }finally{crowd.dispose()}
})

test('the recorded comparison is complete and supports keeping the control',()=>{
  const r=json(EVIDENCE+'results.json'),builds=json(EVIDENCE+'builds.json')
  const cases=Object.keys(STUDY.statures).flatMap(s=>Object.keys(STUDY.builds).map(b=>s+'-'+b))
  assert.deepEqual(Object.keys(r.cases),cases)
  assert.ok(r.nativeSkinningErrorMm<.001,'native skinning matches Anny')
  const mean=(arm,f)=>cases.reduce((s,c)=>s+f(r.cases[c][arm]),0)/cases.length
  for(const c of cases)for(const arm of ['control','makehuman','anny','anny-native']){
    const {poses}=r.cases[c][arm]
    assert.deepEqual(Object.keys(poses),['rest',...Array.from({length:8},(_,i)=>'walk'+i),'sit'])
    // A study that never left the rest pose would report volume 1 everywhere.
    assert.ok(poses.sit.knee.volume<.97&&poses.sit.hip.stretchP99>1.2,c+' '+arm+' is seated')
  }
  const inside=a=>mean(a,x=>x.poses.sit.outfit.insidePct),poke=a=>mean(a,x=>x.poses.sit.pokePixels)
  const stretch=a=>mean(a,x=>x.poses.sit.knee.stretchP99)
  assert.ok(Math.abs(inside('anny')-inside('control'))<1,'clothing fit is equivalent')
  assert.ok(poke('anny')>poke('control')&&poke('anny-native')>poke('control'))
  assert.ok(stretch('anny')>stretch('control')&&stretch('anny-native')>stretch('control'))
  assert.equal(builds.repeat.identicalOutputs,true)
  for(const f of ['standing-front','walk-seated-side','knee-seated','shoulder-walk'])
    assert.equal(readFileSync(EVIDENCE+f+'.jpg').readUInt16BE(0),0xffd8)
})

// ANNY_INPUT is the pinned clone, MAKEHUMAN_INPUT the ART_14 source folder, and
// GEN_38_PYTHON the interpreter of the locked environment.
const model=process.env.ANNY_INPUT&&process.env.MAKEHUMAN_INPUT
test('the local Anny build reproduces the recorded bodies',{skip:model?false:'set ANNY_INPUT and MAKEHUMAN_INPUT',timeout:180000},()=>{
  const out=mkdtempSync(join(tmpdir(),'gen38-build-'))
  try{
    const r=spawnSync(python,['-W','ignore',TOOLS+'extract.py',process.env.ANNY_INPUT,process.env.MAKEHUMAN_INPUT,out],{encoding:'utf8'})
    assert.equal(r.status,0,r.stderr)
    assert.deepEqual(json(join(out,'extract.json')).sha256,json(EVIDENCE+'builds.json').arrays)
  }finally{rmSync(out,{recursive:true,force:true})}
})
