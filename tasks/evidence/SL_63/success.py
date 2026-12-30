# The short tune of a mission won: an original phrase in A minor pentatonic that rises and ends on the C major chord.
# Plucked strings in pairs, like a charango, over a soft low string and a small bell. Usage: success.py OUT.wav
import sys,numpy as np,soundfile as sf
sr=44100;rng=np.random.default_rng(7);out=np.zeros((int(sr*2.7),2))
hz=lambda m:440*2**((m-69)/12)
def pluck(f,sec,bright=.5,damp=.996):
    n=int(sr*sec);p=sr/f-.5;k=int(p);x=rng.uniform(-1,1,k)
    for _ in range(int((1-bright)*6)):x=(x+np.roll(x,1))/2
    x-=x.mean();y=np.zeros(n);y[:k]=x;fr=p-k
    for i in range(k+1,n):y[i]+=damp*((1-fr)*.5*(y[i-k]+y[i-k-1])+fr*.5*(y[i-k-1]+y[max(0,i-k-2)]))
    return y/np.abs(y).max()
def bell(f,sec):
    t=np.arange(int(sr*sec))/sr
    return sum(a*np.sin(2*np.pi*f*r*t)*np.exp(-t*d) for r,a,d in((1,1,3.2),(2.0,.45,4.5),(3.01,.2,7),(4.2,.08,11)))
def add(y,at,gain,pan):
    i=int(at*sr);y=y[:len(out)-i]*gain;a=np.minimum(1,np.arange(len(y))/(.002*sr));y=y*a
    out[i:i+len(y),0]+=y*np.cos((pan+1)*np.pi/4);out[i:i+len(y),1]+=y*np.sin((pan+1)*np.pi/4)
def charango(m,at,gain,sec=1.2,pan=0):
    add(pluck(hz(m),sec,.55),at,gain,pan-.18);add(pluck(hz(m)*1.0035,sec,.6),at+.007,gain*.8,pan+.18)
# E G A C, a short step, then D E and the last chord.
for m,at,g in((76,0,.5),(79,.12,.52),(81,.24,.55),(84,.36,.62),(81,.56,.42),(84,.68,.5),(86,.80,.55)):charango(m,at,g,.9)
for i,m in enumerate((72,76,79,84,88)):charango(m,1.0+i*.022,.46,1.7,(-.4+.2*i))
add(pluck(hz(45),1.0,.15,.998),0,.5,0);add(pluck(hz(41),.9,.15,.998),.56,.45,0);add(pluck(hz(48),1.7,.15,.998),1.0,.6,0)
add(bell(hz(84),1.7),1.0,.13,.25);add(bell(hz(91),1.6),1.06,.09,-.25)
# A little room.
wet=np.zeros_like(out)
for d,g in((.031,.22),(.047,.18),(.071,.13),(.103,.09),(.149,.06)):
    k=int(d*sr);wet[k:]+=out[:-k,::-1]*g
out+=wet;end=int(.5*sr);out[-end:]*=np.linspace(1,0,end)[:,None]**1.5
out*=min(.13/np.sqrt((out[:int(1.8*sr)]**2).mean()),.89/np.abs(out).max())
sf.write(sys.argv[1],out,sr);print('s',len(out)/sr,'peak',np.abs(out).max().round(2),'rms',np.sqrt((out**2).mean()).round(3))
m=out.mean(1)
for at in(.02,.14,.26,.38,.58,.70,.82,1.2):
    w=m[int(at*sr):int((at+.1)*sr)]*np.hanning(int((at+.1)*sr)-int(at*sr));F=np.abs(np.fft.rfft(w,65536));f=np.fft.rfftfreq(65536,1/sr);F[f<400]=0;print(at,round(f[F.argmax()]),end=' | ')
print()
