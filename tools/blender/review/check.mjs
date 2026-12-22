import {isDeepStrictEqual as equal} from 'node:util'
import {readFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {hash} from '../export/glb.mjs'
import {backends,roles,schedule,starts,samples,visits} from './plan.mjs'

const digest=s=>typeof s==='string' && /^[0-9a-f]{64}$/.test(s)
const valid=n=>Number.isFinite(n)&&n>=0
const quantile=(values,q=.5)=>[...values].sort((a,b)=>a-b)[Math.ceil(q*values.length)-1]
const vector=a=>Array.isArray(a)&&a.length===16&&a.every(Number.isFinite)

export function review(report,read,plan=schedule()){
  const issues=[],summary=[],holds=[],differences=[]
  function require(ok,reason){if(!ok)issues.push(reason)}
  try{
    const {inputs,runs,decoder,bundle}=report
    require(/^[0-9a-f]{40}$/.test(report.revision)&&digest(report.renderer),'revision')
    require(['headless','physical'].includes(report.deviceClass),'device class')
    for(const item of [inputs.control,inputs.candidate,decoder,bundle])
      require(digest(item.hash)&&valid(item.bytes)&&valid(item.gzip)&&item.bytes>0&&item.gzip>0,'input')
    require(runs.length===starts*roles.length*backends.length,'start count')
    for(const backend of backends){
      const byRole={}
      let device
      for(const role of roles){
        const selected=runs.filter(r=>r.role===role&&r.backend===backend).sort((a,b)=>a.start-b.start)
        require(selected.length===starts,'missing start')
        const tails=[],worst=[]
        for(const [index,run] of selected.entries()){
          const {activation:a,views,teardown}=run
          const key=[backend,role,index].join('/')
          device??=[a.device,a.adapter]
          require(report.deviceClass!=='physical'||!a.device.includes('HeadlessChrome'),key+' headless device')
          require(a.backend===backend&&index===run.start&&!!a.device&&!!a.adapter&&
            equal(device,[a.device,a.adapter]),key+' device')
          require([a.decoderMs,a.parseMs,a.firstSubmitMs,a.nextFrameMs,a.cpuBytes,a.geometryBytes,
            a.baseline.geometries,a.baseline.textures].every(valid),key+' activation')
          require(teardown.length===visits,key+' visits')
          if(teardown.some(count=>!equal(count,a.baseline)))holds.push(key+' teardown drift')
          require(views.length===plan.length,key+' view count')
          for(const [i,row] of plan.entries()){
            const v=views[i],name=key+'/'+row.id
            require(equal(v.row,row)&&vector(v.matrix)&&vector(v.projection)&&
              equal(v.buffer,row.viewport.map(n=>Math.floor(n*row.scale))),name+' pose')
            const ref=runs.find(r=>r.role==='control'&&r.backend===backend&&r.start===0).views[i]
            require(equal(ref.matrix,v.matrix)&&equal(ref.projection,v.projection),name+' camera')
            require(v.gaps.length===samples&&v.gaps.every(t=>valid(t)&&t>0),name+' timings')
            require([v.drawCalls,v.triangles,v.textures,v.geometries].every(valid)&&
              v.drawCalls>0&&v.triangles>0,name+' render')
            if(!index && role==='candidate' && ref.image!==v.image)
              differences.push(backend+'/'+row.id)
            if(!index){
              const file=role+'/'+backend+'/'+row.id+'.png'
              const png=read(file)
              require(digest(v.image)&&hash(png)===v.image&&png.readUInt32BE(0)===0x89504e47&&
                equal([png.readUInt32BE(16),png.readUInt32BE(20)],row.viewport),name+' image')
            }
          }
          const gaps=views.flatMap(v=>v.gaps)
          tails.push(quantile(gaps,.95))
          worst.push(Math.max(...gaps))
        }
        const metrics=selected.map(r=>r.activation)
        const median=field=>quantile(metrics.map(m=>m[field]))
        const views=selected.flatMap(r=>r.views)
        const peak=field=>Math.max(...views.map(v=>v[field]))
        summary.push({backend,role,gzip:inputs[role].gzip+(role==='candidate'?decoder.gzip:0),
          decoderMs:median('decoderMs'),parseMs:median('parseMs'),firstSubmitMs:median('firstSubmitMs'),
          nextFrameMs:median('nextFrameMs'),cpuBytes:median('cpuBytes'),geometryBytes:median('geometryBytes'),
          draws:peak('drawCalls'),triangles:peak('triangles'),textures:peak('textures'),
          p95Ms:quantile(tails),worstMs:Math.max(...worst)})
        byRole[role]={tails,worst,selected}
      }
      const {control,candidate}=byRole
      if(quantile(candidate.tails.map((v,i)=>v/control.tails[i]))>1.1)holds.push(backend+' p95 regression')
      if(candidate.worst.filter((v,i)=>v>100&&control.worst[i]<=100).length>=2)holds.push(backend+' repeated gap')
      for(const [i,row] of plan.entries()){
        const ratio=quantile(candidate.selected.map((r,k)=>
          quantile(r.views[i].gaps,.95)/quantile(control.selected[k].views[i].gaps,.95)))
        if(ratio>1.1)holds.push(backend+'/'+row.id+' p95 regression')
      }
    }
    if(!report.manualCritique?.trim())holds.push('manual critique pending')
    if(report.deviceClass==='headless')holds.push('physical testing pending')
  }catch(error){issues.push('missing or invalid evidence: '+error.message)}
  return {status:issues.length?'incomplete':'recorded',issues,holds,summary,differences}
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const read=file=>readFileSync(join(process.argv[2],file))
  const result=review(JSON.parse(read('report.json')),read)
  console.table(result.summary)
  console.log('Different PNGs:',result.differences.length)
  console.log(result.status,result.holds,result.issues.slice(0,6))
  if(result.issues.length)process.exitCode=1
}
