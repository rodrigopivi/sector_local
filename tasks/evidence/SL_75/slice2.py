# As slice.py, and no silence inside a line is longer than .5 s. Usage: slice2.py OUT_FOLDER WAV name:from:to:loudness ...
import sys;from pathlib import Path;import numpy as np,soundfile as sf,subprocess
to=Path(sys.argv[1]);src=Path(sys.argv[2]);a,sr=sf.read(src,dtype='float32')
def short(b,most=.5):
    w=480;loud=[np.abs(b[i:i+w]).max()>=.03 for i in range(0,len(b),w)];out=[];run=0;keep=int(most*sr/w)
    # Take the frames out of the middle of each silence.
    i=0
    while i<len(loud):
        j=i
        while j<len(loud) and loud[j]==loud[i]:j+=1
        if loud[i] or j-i<=keep:out.append(b[i*w:j*w])
        else:
            h=keep//2;x=b[i*w:(i+h)*w].copy();y=b[(j-h)*w:j*w].copy();n=240;x[-n:]*=np.linspace(1,0,n);y[:n]*=np.linspace(0,1,n);out+=[x,y]
        i=j
    return np.concatenate(out)
for q in sys.argv[3:]:
    name,s,e,level=q.split(':');b=a[int(float(s)*sr):int(float(e)*sr)].copy();on=np.flatnonzero(np.abs(b)>.02);b=short(b[max(0,on[0]-int(.05*sr)):on[-1]+int(.18*sr)])
    b*=min(float(level)/np.sqrt((b[np.abs(b)>.02]**2).mean()),.92/np.abs(b).max());n=int(.02*sr);b[:n]*=np.linspace(0,1,n);b[-n*3:]*=np.linspace(1,0,n*3)
    w=src.parent/(name+'.wav');sf.write(w,b,sr);subprocess.run(['afconvert','-f','m4af','-d','aac','-b','56000',str(w),str(to/(name+'.m4a'))],check=True);print(name,round(len(b)/sr,2),'s')
