# Cuts one recording into lines. Usage: slice.py OUT_FOLDER WAV name:from:to:loudness ...
import sys;from pathlib import Path;import numpy as np,soundfile as sf,subprocess
to=Path(sys.argv[1]);src=Path(sys.argv[2]);a,sr=sf.read(src,dtype='float32')
for q in sys.argv[3:]:
    name,s,e,level=q.split(':');b=a[int(float(s)*sr):int(float(e)*sr)].copy();on=np.flatnonzero(np.abs(b)>.02);b=b[max(0,on[0]-int(.05*sr)):on[-1]+int(.18*sr)]
    b*=min(float(level)/np.sqrt((b[np.abs(b)>.02]**2).mean()),.92/np.abs(b).max());n=int(.02*sr);b[:n]*=np.linspace(0,1,n);b[-n*3:]*=np.linspace(1,0,n*3)
    w=src.parent/(name+'.wav');sf.write(w,b,sr);subprocess.run(['afconvert','-f','m4af','-d','aac','-b','56000',str(w),str(to/(name+'.m4a'))],check=True);print(name,round(len(b)/sr,2),'s')
