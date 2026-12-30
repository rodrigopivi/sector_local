import sys;from pathlib import Path;import numpy as np,soundfile as sf,subprocess
here=Path(__file__).parent;to=Path(sys.argv[1]);a,sr=sf.read(here/'admin/take16.wav',dtype='float32')
for name,s,e in (('m01-offer',0,7.62),('m01-thanks',8.88,13.8),('m01-next',13.96,len(a)/sr)):
    b=a[int(s*sr):int(e*sr)].copy();on=np.flatnonzero(np.abs(b)>.02);b=b[max(0,on[0]-int(.05*sr)):on[-1]+int(.18*sr)]
    loud=np.sqrt((b[np.abs(b)>.02]**2).mean());b*=min(.12/loud,.92/np.abs(b).max());n=int(.02*sr);b[:n]*=np.linspace(0,1,n);b[-n*3:]*=np.linspace(1,0,n*3)
    w=here/'admin'/(name+'.wav');sf.write(w,b,sr);subprocess.run(['afconvert','-f','m4af','-d','aac','-b','56000',str(w),str(to/(name+'.m4a'))],check=True);print(name,round(len(b)/sr,2),'s')
