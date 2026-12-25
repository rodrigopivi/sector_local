// Pure sums over measurements. No browser, no files. Tested by tests/eng_01.test.mjs.

/** Sample count, median, high percentiles (nearest rank) and worst value. */
export function spread(values,limits=[]){
  const v=values.filter(Number.isFinite).sort((a,b)=>a-b),at=f=>v.length?round(v[Math.max(0,Math.ceil(v.length*f)-1)]):null
  const out={n:v.length,median:at(.5),p95:at(.95),p99:at(.99),worst:at(1),mean:v.length?round(v.reduce((a,b)=>a+b,0)/v.length):null}
  for(const l of limits)out['over'+l]=v.filter(x=>x>l).length
  return out
}
export const round=(n,digits=2)=>Number.isFinite(n)?+n.toFixed(digits):null

/** 'src/pedestrians.ts', 'three/…' or 'browser' for anything the engine of the browser does itself. */
export function shorten(url){
  if(!url)return 'browser'
  const path=url.split('?')[0]
  const three=path.match(/node_modules\/three\/(.*)$/)
  if(three)return 'three/'+three[1]
  if(/\.vite\/deps\/three/.test(path))return 'three/'+path.split('/').at(-1)
  const game=path.match(/(?:^|\/)(src\/.*)$/)
  if(game)return game[1]
  return path.includes('node_modules/')?path.split('node_modules/').at(-1):path.split('/').at(-1)||'page'
}

// The subsystem of a file. The first rule that fits wins.
const rules=[
  ['drawing',/^three\/|^src\/(lighting|gradualDraws|shadowHold|bloom|renderer)/],
  ['people',/^src\/(pedestrians|residentLooks|gait|footPlant|secondaryMotion|life\/|residents\/|generative\/motion|cities\/arequipa\/(visitor|idle))/],
  ['pigeons',/^src\/(pigeons|flock)/],
  ['traffic',/^src\/sanFrancisco\/traffic/],
  ['player and collision',/^src\/(walk|traversal|follow|aimCamera|protagonist|riding|rideControl|input|turn|idle|vehicles\/|generative\/city\/clearance|passageLayout)/],
  ['street memory and detail',/^src\/(sectors|blocks|houseParts)/],
  ['water and rain',/^src\/(fountain|rain|water|chili\/water)/],
  ['sound',/^src\/ambience/],
  ['page and loop',/^src\/(main|framePacing|quality|loading|language|settings|orientation|cities\/)/],
  ['city building',/^src\//],
]
export const subsystem=file=>rules.find(([,r])=>r.test(file))?.[0]??'browser'
// What kind of work a stack does, by the names of the functions on it. The first rule that fits wins.
const kinds=[
  ['materials: write shader text',/^(getNodeBuilderState)$/],
  ['pictures to the card',/^(updateTexture|_copyImageToTexture|copyExternalImageToTexture|texSubImage2D|texImage2D|generateMipmaps?|createTexture)$/],
  ['shapes to the card',/^(createAttribute|updateAttribute|bufferData|createIndexAttribute)$/],
  ['materials: programs and pipelines',/^(createRenderPipeline|createProgram|createShader|shaderSource|compileShader|linkProgram|getProgramParameter|_completeCompile|_getShaderErrors|getForRender|_createObjectPipeline)$/],
  ['people: build bodies and clothes',/^(residentMesh|residentGeometry|refineGeometry|bodyPositions|castWardrobe|refineMaterials)$/],
]
// Files that only call the others. A sample belongs to the first file under them.
const callers=/^src\/(main|cities\/arequipa\/start|plaza|renderer|tour|generative\/city\/start)\.ts$|^page$|^browser$/

/**
 * Own and inclusive time of a CDP CPU profile, in milliseconds.
 * resolve(callFrame) gives {file,name}. from and to are microseconds on the profile's clock.
 * owner: each sample goes once to the first working file on its stack, counted from the outside,
 * so people keeps the ground queries it asks for.
 */
export function sumProfile(profile,resolve,{from=-Infinity,to=Infinity}={}){
  const node=new Map(profile.nodes.map(n=>[n.id,n])),parent=new Map(),seen=new Map()
  for(const n of profile.nodes)for(const c of n.children??[])parent.set(c,n.id)
  const place=id=>{
    let p=seen.get(id)
    if(p)return p
    const stack=[]
    for(let i=id;i!==undefined;i=parent.get(i)){const f=node.get(i).callFrame;if(!f.functionName.startsWith('('))stack.push(resolve(f))}
    const own=node.get(id).callFrame.functionName,names=[...new Set(stack.map(f=>f.name.split('@')[0]))]
    const special=own.startsWith('(')&&own!=='(anonymous)'?own:null
    const outer=[...stack].reverse(),first=outer.find(f=>!callers.test(f.file))??outer.at(-1)
    p={special,own:special?{file:special,name:special}:stack[0]??{file:'browser',name:own},files:new Set(stack.map(f=>f.file)),
      functions:new Set(stack.map(label)),owner:first?.file??special??'browser',
      kind:kinds.find(([,r])=>names.some(n=>r.test(n)))?.[0]}
    seen.set(id,p)
    return p
  }
  const total={busy:0,idle:0,collecting:0},own={},inclusive={},functions={},calls={},owners={},systems={},ownSystems={},work={}
  const add=(o,k,t)=>{o[k]=(o[k]??0)+t}
  let clock=profile.startTime
  profile.samples.forEach((id,i)=>{
    clock+=profile.timeDeltas[i]
    // A sample stands for the time until the next one.
    const end=i+1<profile.samples.length?clock+profile.timeDeltas[i+1]:profile.endTime??clock
    const t=(Math.min(end,to)-Math.max(clock,from))/1000
    if(!(t>0))return
    const p=place(id)
    if(p.special==='(idle)'){total.idle+=t;return}
    total.busy+=t
    if(p.special==='(garbage collector)')total.collecting+=t
    add(own,p.own.file,t);add(functions,label(p.own),t)
    for(const f of p.files)add(inclusive,f,t)
    for(const f of p.functions)add(calls,f,t)
    const home=p.special&&!p.files.size?p.special:p.owner
    add(owners,home,t)
    const system=home.startsWith('(')?home:subsystem(home)
    add(systems,system,t);add(work,p.kind??(system==='drawing'?'drawing: the rest':system),t)
    add(ownSystems,p.special??subsystem(p.own.file),t)
  })
  return {...total,own,inclusive,functions,calls,owners,systems,ownSystems,work}
}
export const label=f=>f.file+':'+f.name

/** The largest entries as [name, value, share]. */
export const largest=(o,n=12,whole)=>{
  const all=whole??Object.values(o).reduce((a,b)=>a+b,0)
  return Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,n).map(([k,v])=>[k,round(v),round(100*v/all,1)])
}

/** Bytes by function from a CDP sampling heap profile, own allocations only. */
export function sumHeap(profile,resolve){
  const by={},systems={};let total=0
  const visit=(n,owner)=>{
    const f=n.callFrame.functionName.startsWith('(')?null:resolve(n.callFrame)
    if(f&&!owner&&!callers.test(f.file))owner=f.file
    if(n.selfSize){
      total+=n.selfSize
      const k=f?label(f):n.callFrame.functionName
      by[k]=(by[k]??0)+n.selfSize
      const s=owner?subsystem(owner):'browser'
      systems[s]=(systems[s]??0)+n.selfSize
    }
    for(const c of n.children)visit(c,owner)
  }
  visit(profile.head)
  return {total,by,systems}
}

/** Pauses for collecting garbage on one thread of a trace, in milliseconds. */
export function sumCollections(events,{pid,tid,from=-Infinity,to=Infinity}={}){
  const pick=name=>events.filter(e=>e.name===name&&e.ph==='X'&&(pid===undefined||e.pid===pid)&&(tid===undefined||e.tid===tid)&&e.ts>=from&&e.ts<=to).map(e=>e.dur/1000)
  const minor=pick('MinorGC'),major=pick('MajorGC')
  return {minor:{count:minor.length,total:round(minor.reduce((a,b)=>a+b,0)),...pickWorst(minor)},major:{count:major.length,total:round(major.reduce((a,b)=>a+b,0)),...pickWorst(major)}}
}
/** Milliseconds of each kind of long event of a trace inside a span, on every thread, without the wrappers around them. */
export function events(list,from,to,least=2){
  const by={}
  for(const e of list){
    if(e.ph!=='X'||!(e.dur>least*1000)||e.ts>=to||e.ts+e.dur<=from||/RunTask|FunctionCall|FireAnimationFrame|EvaluateScript|RunMicrotasks/.test(e.name))continue
    by[e.name]=(by[e.name]??0)+(Math.min(e.ts+e.dur,to)-Math.max(e.ts,from))/1000
  }
  return largest(by,8)
}
const pickWorst=v=>({worst:v.length?round(Math.max(...v)):0})

/** Lengths between named marks. marks: [[name,ms]…]; the first length starts at zero. */
export function phases(marks){
  const out={};let last=0
  for(const [name,at] of [...marks].filter(([,at])=>Number.isFinite(at)).sort((a,b)=>a[1]-b[1])){out[name]=round(at-last,0);last=at}
  return out
}

/** Time covered by overlapping spans [from,to]. */
export function covered(spans){
  let sum=0,end=-Infinity
  for(const [a,b] of [...spans].sort((x,y)=>x[0]-y[0])){if(b<=end)continue;sum+=b-Math.max(a,end);end=b}
  return sum
}

/** Paired difference of two versions: how often the second is larger, and the two-sided sign test. */
export function paired(before,after){
  const d=before.map((b,i)=>after[i]-b),up=d.filter(x=>x>0).length,down=d.filter(x=>x<0).length,n=up+down
  const choose=(n,k)=>{let r=1;for(let i=0;i<k;i++)r=r*(n-i)/(i+1);return r}
  let tail=0
  for(let k=0;k<=Math.min(up,down);k++)tail+=choose(n,k)
  return {pairs:d.length,up,down,same:d.length-n,median:spread(d).median,p:n?round(Math.min(1,2*tail/2**n),3):1}
}
