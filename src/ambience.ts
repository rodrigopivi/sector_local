// Original Web Audio synthesis. No recordings, network requests or scene RNG.
type Point={x:number,z:number}
type Ear=Point & {rightX:number,rightZ:number,inside:boolean,rain:number}
type Room={shelter:number,door:number,x:number,z:number}
type Pigeon=Point & {state:string}
// ENV_61. Set unless ?interiors=off: how closed in a place is, and its door.
let rooms:((p:Point)=>Room|undefined)|undefined
export function hearRooms(next?:typeof rooms){rooms=next}

export function spatial(ear:Ear,source:Point,radius:number){
  const x=source.x-ear.x,z=source.z-ear.z,d=Math.hypot(x,z)
  return {pan:.82*(x*ear.rightX+z*ear.rightZ)/Math.max(d,1),
    level:1/(1+(d/radius)**2)}
}

export function soundscape(ctx:BaseAudioContext,tower:Point){
  let seed=5127
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  function gain(to:AudioNode,value=1){
    const node=ctx.createGain()
    node.gain.value=value
    node.connect(to)
    return node
  }
  function pan(to:AudioNode,value=0){
    const node=ctx.createStereoPanner()
    node.pan.value=value
    node.connect(to)
    return node
  }
  const master=gain(ctx.destination,0)
  const air=ctx.createBiquadFilter()
  air.type='lowpass'
  air.frequency.value=15000
  air.Q.value=-4
  air.connect(master)
  const outside=gain(air)
  const waterPan=pan(outside),water=gain(waterPan,0)
  const bellPan=pan(outside),bells=gain(bellPan,0)
  const shower=gain(outside,0)

  // Decorrelated narrow and broad bands share a small local noise table.
  const noise=ctx.createBuffer(1,65536,24000)
  const samples=noise.getChannelData(0)
  for(let i=0;i<samples.length;i++)samples[i]=random()*2-1
  function band(to:AudioNode,hz:number,q:number,level:number,start=ctx.currentTime,duration?:number){
    const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter()
    source.buffer=noise
    source.loop=true
    filter.type='bandpass'
    filter.frequency.value=hz
    filter.Q.value=q
    const volume=gain(to,level)
    source.connect(filter).connect(volume)
    source.start(start,random()*2)
    if(duration)source.stop(start+duration)
    return volume.gain
  }
  function swell(param:AudioParam,hz:number,depth:number){
    const lfo=ctx.createOscillator(),amount=ctx.createGain()
    lfo.frequency.value=hz
    amount.gain.value=depth
    lfo.connect(amount).connect(param)
    lfo.start()
  }
  // Basin roar, spray, and two diffuse beds of distant street activity.
  swell(band(water,560,.52,.25),.37,.042)
  swell(band(water,3450,.83,.11),1.13,.018)
  for(const side of [-1,1]){
    const street=pan(outside,side*.58)
    swell(band(street,145,.8,.108),side<0?.049:.073,.062)
    swell(band(street,430,2,.058),side<0?.32:.41,.022)
    swell(band(street,1050,2.7,.016),side<0?.81:.59,.011)
    swell(band(pan(shower,side*.65),2450,.6,.11),side<0?.15:.24,.023)
  }
  // A short attack and independent decay per partial keep the bronze
  // strike distinct from its lower hum and gently beating upper modes.
  function tone(to:AudioNode,start:number,hz:number,peak:number,life:number,endHz=hz){
    const osc=ctx.createOscillator(),env=gain(to,0)
    osc.frequency.setValueAtTime(hz,start)
    if(endHz!==hz)osc.frequency.exponentialRampToValueAtTime(endHz,start+life)
    env.gain.setValueAtTime(0,start)
    env.gain.linearRampToValueAtTime(peak,start+Math.min(.009,life*.14))
    env.gain.exponentialRampToValueAtTime(.00001,start+life)
    osc.connect(env)
    osc.start(start)
    osc.stop(start+life)
  }
  function strike(t:number,base:number){
    for(const [ratio,level,life] of [[.5,.08,10],[1,.12,9],[1.004,.055,7],[1.19,.08,6],
      [1.5,.055,4],[2.01,.072,4],[2.74,.035,2.1],[3.76,.032,1.1],[5.12,.052,1.2],[6.85,.034,.82],[8.32,.029,.72]] as const)
      tone(bells,t,base*ratio,level,life)
    band(bells,1350,.7,.12,t,.16).setTargetAtTime(0,t,.024)
  }
  function flutter(t:number,position:number,level:number){
    const wings=pan(outside,position)
    for(let i=0;i<7;i++){
      const at=t+i*.122+random()*.018
      const env=band(wings,650+random()*700,.65,0,at,.14)
      env.setValueAtTime(0,at)
      env.linearRampToValueAtTime(level*(1-i*.11),at+.042)
      env.exponentialRampToValueAtTime(.0001,at+.135)
    }
  }
  // Short breath groups of overlapping vowel colours, with no words.
  // Each voice has an independent register and rests between phrases.
  const voices=Array.from({length:6},(_,i)=>{
    const pitch=108+i*20,source=ctx.createOscillator()
    source.type='sawtooth'
    source.frequency.value=pitch
    const env=gain(pan(outside,(i%2?1:-1)*(.2+random()*.55)),0)
    function formant(level:number){
      const f=ctx.createBiquadFilter()
      f.type='bandpass'
      f.Q.value=4
      source.connect(f).connect(gain(env,level))
      return f.frequency
    }
    const first=formant(1),second=formant(.48)
    source.start()
    return {source,pitch,env:env.gain,first,second,next:ctx.currentTime+random()*.7}
  })
  function phrase(v:typeof voices[number],t:number){
    const count=3+Math.floor(random()*6),base=v.pitch*(.93+.13*random())
    let at=t
    for(let i=0;i<count;i++){
      const length=.1+random()*.21
      const [a,b]=([[520,1150],[410,1820],[700,1370],[330,890],[440,2180]] as const)[Math.floor(random()*5)]!
      v.first.setTargetAtTime(a,at,.036)
      v.second.setTargetAtTime(b,at,.036)
      v.source.frequency.setTargetAtTime(base*(1.06+random()*.18-i*.032),at,.045)
      v.env.setTargetAtTime(.041+random()*.071,at,.032)
      v.env.setTargetAtTime(0,at+length*.54,.047)
      at+=length
    }
    v.next=at+.14+random()*1.12
  }
  // ENV_61. The cafe door: a latch and a dry creak on opening, a thud on
  // closing. It is heard past the walls, so it skips the outdoor filter.
  let doorPan:StereoPannerNode|undefined,doorOut:GainNode|undefined,wasOpen:number|undefined,wasAt:number|undefined
  function behindDoor(t:number,ear:Ear,room:Room){
    // ENV_62. With several doors, another one coming nearer makes no sound.
    const before=wasAt===room.x?wasOpen:undefined,now=wasOpen=room.door
    wasAt=room.x
    if(before===undefined || before===now || (before>0 && before<1 && now>0 && now<1))return
    doorPan??=pan(master);doorOut??=gain(doorPan,0)
    const mix=spatial(ear,room,4)
    doorPan.pan.setValueAtTime(mix.pan,t)
    doorOut.gain.setValueAtTime(mix.level*.9,t)
    const knock=(at:number,hz:number,level:number,life:number)=>band(doorOut!,hz,1.1,level,at,life*5).setTargetAtTime(0,at,life)
    if(now===0 || now===1){
      // Shut, both leaves meet the frame. Open, they only touch the wall.
      const force=now===0?1:.3
      tone(doorOut,t,96,.5*force,.22,62);knock(t,240,.75*force,.035)
      if(now===0){knock(t+.05,2300,.3,.009);knock(t+.085,1700,.22,.011)}
      return
    }
    if(before===0){knock(t,2600,.34,.008);knock(t+.06,1500,.3,.012)}
    // Dry wood on old hinges: a train of tiny ticks that slows as it goes.
    const from=t+.12,count=26
    for(let i=0;i<count;i++){
      const s=i/count,at=from+1.02*s**1.25+random()*.012
      knock(at,before===0?520+330*Math.sin(s*2.6)+random()*60:760-260*s+random()*60,(.11+.19*Math.sin(s*Math.PI))*(.6+.4*random()),.011)
    }
  }
  let nextRain=0
  let nextBell=ctx.currentTime+4,nextDrop=0,nextWings=0
  const airborne=new WeakSet<Pigeon>()
  function update(ear:Ear,birds:readonly Pigeon[],volume:number){
    const t=ctx.currentTime
    const smooth=(p:AudioParam,v:number)=>p.setTargetAtTime(v,t,.11)
    const pool=spatial(ear,{x:0,z:0},16),towerMix=spatial(ear,tower,85)
    const room=rooms?.(ear)
    if(room)behindDoor(t,ear,room)
    // ENV_61. Walls keep the high notes out, and an open door lets some in.
    const shut=room?room.shelter*(1-.72*room.door/(1+.05*((ear.x-room.x)**2+(ear.z-room.z)**2))):0
    smooth(outside.gain,ear.inside?.26:1-.66*shut)
    smooth(air.frequency,ear.inside?720:shut?15000*(620/15000)**shut:15000)
    smooth(water.gain,pool.level)
    smooth(waterPan.pan,pool.pan)
    smooth(bells.gain,towerMix.level)
    smooth(bellPan.pan,towerMix.pan)
    smooth(shower.gain,ear.rain)
    master.gain.setTargetAtTime(volume/100,t,.018)
    for(const v of voices)if(t>=v.next)phrase(v,t)
    if(t>=nextRain && ear.rain>.04){
      for(let i=0;i<8;i++){
        const at=t+random()*.33
        band(shower,920+random()*4800,2,.045+random()*.16,at,.085).setTargetAtTime(0,at,.013)
      }
      nextRain=t+.33
    }
    if(t>=nextBell){
      strike(t,293.66)
      strike(t+2.65,220)
      nextBell=t+85+random()*35
    }
    if(t>=nextDrop && pool.level>.04){
      for(let i=0;i<6;i++){
        const hz=580+random()*1350
        tone(water,t+random()*.28,hz,.015+random()*.049,.045+random()*.08,hz*1.42)
      }
      nextDrop=t+.28
    }
    for(const b of birds){
      if(b.state!=='flee'){airborne.delete(b);continue}
      if(airborne.has(b))continue
      airborne.add(b)
      const mix=spatial(ear,b,6)
      if(t>=nextWings && mix.level>.08){
        flutter(t,mix.pan,.42*mix.level)
        nextWings=t+.55
      }
    }
  }
  return {update,silence(){
    master.gain.cancelScheduledValues(ctx.currentTime)
    master.gain.setValueAtTime(0,ctx.currentTime)
  }}
}

export function ambience(tower:Point){
  let ctx:AudioContext|undefined,mix:ReturnType<typeof soundscape>|undefined
  // Device discovery can block the first keypress for over 100 ms.
  // Prepare only the silent context during loading. Even browsers that
  // allow autoplay must wait for a trusted gesture before building a mix.
  let paused=false,activated=false
  if(window.AudioContext && !document.hidden){
    try{
      ctx=new AudioContext()
      if(ctx.state==='running')void ctx.suspend().catch(()=>{})
    }catch{/* Gesture-only devices get another chance in unlock. */}
  }
  function sync(){
    if(!ctx || !activated)return
    const work=paused || document.hidden?ctx.suspend():ctx.resume()
    void work.catch(()=>{/* A later gesture can resume an interrupted device. */})
  }
  function unlock(event:Event){
    if(!event.isTrusted || !window.AudioContext || document.hidden)return
    if(activated && ctx?.state==='running')return
    try{
      ctx??=new AudioContext()
      activated=true
      sync()
    }catch{/* Silent play remains available without an audio device. */}
  }
  window.addEventListener('pointerup',unlock,true)
  window.addEventListener('keydown',unlock,true)
  document.addEventListener('visibilitychange',sync)
  return {
    pause(value:boolean){
      paused=value
      if(value)mix?.silence()
      sync()
    },
    update(ear:Ear,birds:readonly Pigeon[],volume:number){
      if(!activated || !ctx || ctx.state!=='running' || paused || document.hidden)return
      mix??=soundscape(ctx,tower)
      mix.update(ear,birds,volume)
    }
  }
}
