import sys,json
from pathlib import Path
import numpy as np, soundfile as sf, mlx_whisper
here=Path(__file__).parent
def f0(a,sr):
    v=[]
    for i in range(0,len(a)-2048,1200):
        w=a[i:i+2048]
        if np.sqrt((w**2).mean())<.02: continue
        w=w-w.mean();c=np.correlate(w,w,'full')[2047:];lo,hi=sr//400,sr//70;k=lo+int(c[lo:hi].argmax())
        if c[k]>.5*c[0]: v.append(sr/k)
    return float(np.median(v)) if v else 0
for p in sys.argv[1:]:
    a,sr=sf.read(p,dtype='float32');n=int(len(a)*16000/sr);b=np.interp(np.arange(n)*sr/16000,np.arange(len(a)),a).astype(np.float32)
    r=mlx_whisper.transcribe(b,path_or_hf_repo=str(here/'ears'),language='es',word_timestamps=True)
    w=[x for s in r['segments'] for x in s['words']]
    q=len(a)//3
    print(Path(p).name,'pitch',[round(f0(a[i*q:(i+1)*q],sr)) for i in range(3)]);print('  ',r['text'])
    for i,x in enumerate(w[:-1]):
        if any(k in x['word'].lower() for k in ('plaza','recompensa')): print('    cut?',x['word'],round(x['end'],2),'->',w[i+1]['word'],round(w[i+1]['start'],2))
    # quiet stretches
    e=np.array([np.abs(a[i:i+480]).max() for i in range(0,len(a),480)])<.03;s=None;out=[]
    for i,z in enumerate(list(e)+[False]):
        if z and s is None:s=i
        if not z and s is not None:
            if i-s>=12:out.append((round(s*480/sr,2),round(i*480/sr,2)))
            s=None
    print('    quiet',out)
