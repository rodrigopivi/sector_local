import type {Mark} from '../../../game/ring'

/** Blows, bell and people, all made here. No recordings or downloads. Without a `crowd` nobody murmurs. */
export function sounds(volume:()=>number,crowd=true){
  let ctx:AudioContext
  try{ctx=new AudioContext()}catch{return}
  const out=ctx.createGain(),noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),data=noise.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
  const limit=ctx.createDynamicsCompressor()
  out.connect(limit).connect(ctx.destination)
  function burst(type:BiquadFilterType,from:number,to:number,q:number,level:number,seconds:number,delay=0){
    const at=ctx.currentTime+delay,s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain()
    s.buffer=noise;f.type=type;f.Q.value=q
    f.frequency.setValueAtTime(from,at);f.frequency.exponentialRampToValueAtTime(to,at+seconds)
    g.gain.setValueAtTime(level,at);g.gain.exponentialRampToValueAtTime(.0001,at+seconds)
    s.connect(f).connect(g).connect(out);s.start(at,Math.random());s.stop(at+seconds)
  }
  function tone(type:OscillatorType,from:number,to:number,level:number,seconds:number,delay=0){
    const at=ctx.currentTime+delay,o=ctx.createOscillator(),g=ctx.createGain()
    o.type=type;o.frequency.setValueAtTime(from,at);o.frequency.exponentialRampToValueAtTime(to,at+seconds)
    g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(level,at+.004);g.gain.exponentialRampToValueAtTime(.0001,at+seconds)
    o.connect(g).connect(out);o.start(at);o.stop(at+seconds)
  }
  // The murmur of the people, which rises after a good blow.
  const people=ctx.createBufferSource(),throat=ctx.createBiquadFilter(),murmur=ctx.createGain()
  people.buffer=noise;people.loop=true;throat.type='bandpass';throat.frequency.value=620;throat.Q.value=.8;murmur.gain.value=.02
  people.connect(throat).connect(murmur);if(crowd)murmur.connect(out);people.start()
  function cheer(level:number,seconds:number){
    const at=ctx.currentTime
    murmur.gain.cancelScheduledValues(at)
    murmur.gain.setTargetAtTime(level,at,.06);murmur.gain.setTargetAtTime(.02,at+seconds,.5)
    throat.frequency.cancelScheduledValues(at)
    throat.frequency.setTargetAtTime(980,at,.08);throat.frequency.setTargetAtTime(620,at+seconds,.5)
  }
  return {
    play(marks:readonly Mark[]){
      if(ctx.state!=='running')return
      out.gain.value=volume()/100*1.5
      for(const {kind,power} of marks)switch(kind){
        case 'swing':burst('bandpass',power>9?500:900,power>9?1500:2400,1.4,.09+power*.004,.12);break
        case 'hit':{
          const p=Math.min(1,power/16)
          burst('lowpass',3800-1600*p,260,.7,.42+.3*p,.09+.07*p)
          burst('highpass',2600,1900,.7,.16,.035)
          tone('sine',190-60*p,44,.5+.35*p,.13+.13*p)
          if(power>7)cheer(.05+.09*p,.35+.4*p)
          break
        }
        case 'block':burst('lowpass',1300,300,.8,.3,.07);tone('sine',150,70,.25,.08);break
        case 'parry':tone('triangle',760,1150,.2,.16);burst('highpass',3000,5200,.8,.14,.08);cheer(.08,.4);break
        case 'crush':burst('lowpass',2600,120,.7,.7,.3);tone('sine',120,34,.8,.34);cheer(.15,.9);break
        case 'fury':tone('sawtooth',90,300,.13,.34);burst('bandpass',300,2200,1.2,.2,.36);cheer(.13,1.2);break
        case 'fall':tone('sine',86,32,.8,.26);burst('lowpass',700,90,.7,.45,.2);break
        case 'ko':tone('sine',90,26,.9,.7);burst('lowpass',3000,90,.7,.6,.5);cheer(.26,2.2);bell(3,.55);break
        case 'bell':bell(1,0);break
      }
    },
    pause(on:boolean){void(on?ctx.suspend():ctx.resume())},
    close(){void ctx.close()},
  }
  function bell(n:number,after:number){
    for(let i=0;i<n;i++)for(const [f,l] of [[880,.17],[1320,.08],[2217,.05]] as const)tone('sine',f,f*.995,l,1.1,after+i*.22)
  }
}
