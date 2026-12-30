"""Original trailer score, made from scratch: plucked rondalla strings, agung gong, drums, bass. 120 bpm, 24 bars = 48 s."""
import numpy as np, wave, os
from scipy.signal import lfilter, butter, sosfilt
from concurrent.futures import ThreadPoolExecutor
SR=48000; N=int(SR*49.5); rng=np.random.default_rng(5); buses={k:np.zeros((N,2)) for k in('pl','gong','dr','bass','pad','fx')}
f=lambda m:440*2**((m-69)/12)
def put(b,t,s,g=1,pan=0):
    i=int(t*SR); s=s[:max(0,N-i)]; buses[b][i:i+len(s)]+=s[:,None]*g*np.array([np.cos((pan+1)*np.pi/4),np.sin((pan+1)*np.pi/4)])
K={}
def pluck(m,d=1.4,br=.6):
    k=(m,d,br)
    if k not in K:
        n=int(SR*d); p=SR/f(m); L=int(p-.5); fr=p-.5-L; x=np.zeros(n); e=rng.uniform(-1,1,L); e=lfilter([br],[1,-(1-br)],e); e-=e.mean(); x[:L]=e; dec=.9965 if m<62 else .994
        a=np.zeros(L+3); a[0]=1; a[L]=-dec*.5*(1-fr); a[L+1]=-dec*.5; a[L+2]=-dec*.5*fr; y=lfilter([1],a,x); K[k]=y/np.abs(y).max()*np.minimum(1,(n-np.arange(n))/2000)
    return K[k]
def env(n,a,d): t=np.arange(n)/SR; return np.minimum(1,t/a)*np.exp(-t/d)
def gong(m,d=3.5):
    n=int(SR*d); t=np.arange(n)/SR; return sum(a*np.sin(2*np.pi*f(m)*r*t+a)*np.exp(-t/(d*q)) for r,a,q in((1,1,.4),(1.006,.6,.4),(2.03,.45,.22),(2.76,.3,.15),(4.1,.18,.07),(5.4,.1,.04)))*np.minimum(1,t/.004)
def boom(d=.7,f0=130,f1=46): n=int(SR*d); t=np.arange(n)/SR; return np.sin(2*np.pi*(f1*t+(f0-f1)*.045*(1-np.exp(-t/.045))))*np.exp(-t/(d*.28))
def noise(d,lo,hi,dc): n=int(SR*d); return sosfilt(butter(2,[lo,hi],'bandpass',fs=SR,output='sos'),rng.normal(size=n))*np.exp(-np.arange(n)/SR/dc)
kick,tom,hat,clap,sh=boom(),boom(.45,240,115),noise(.08,7000,14000,.018),noise(.25,900,3800,.05),noise(.12,4500,11000,.03)
# chords per bar (root, tones) in D major
C={'D':(38,(62,66,69)),'G':(43,(62,67,71)),'A':(45,(61,64,69)),'Bm':(47,(62,66,71)),'Em':(40,(64,67,71))}
bars=['D','D','G','A']+['D','A','Bm','G']+['D','G','Em','A']+['D','A','Bm','G']+['Bm','G','D','A']+['G','A','D','D']
# melody: (beat, midi, length) over 4 bars
mel=[(0,74,1),(1,78,.5),(1.5,81,1),(2.5,78,.5),(3,76,1),(4,76,1),(5,73,.5),(5.5,76,1),(6.5,81,.5),(7,79,1),(8,78,1),(9,74,.5),(9.5,78,1),(10.5,83,.5),(11,81,1),(12,79,1.5),(13.5,78,.5),(14,76,1),(15,73,1)]
def trem(t,m,l,g,pan):
    n=max(1,int(round(l*4)))
    for i in range(n): put('pl',t+i*.125+rng.uniform(-.004,.004),pluck(m,.9,.75),g*(1 if i==0 else .55+.1*(i%2)),pan)
for b,c in enumerate(bars):
    t=b*2.; r,T=C[c]; lvl=0 if b<2 else 1 if b<5 else 3 if 5<=b<16 else 2 if b<19 else 3 if b<22 else 1
    for i in range(16 if lvl>1 else 8): put('pl',t+i*(2/(16 if lvl>1 else 8)),pluck((T+(T[0]+12,))[[0,1,2,3,2,1,2,1][i%8]],1.2,.5),.2+(.08 if i%4==0 else 0),-.45 if i%2 else .1)
    if lvl:
        for q in((0,1.5,2,3.5) if lvl>1 else (0,2)): put('bass',t+q*.5,pluck(r if q!=3.5 else r+7,1.0,.18)+.6*np.sin(2*np.pi*f(r)*np.arange(SR)/SR)*env(SR,.005,.3),.42)
    if lvl==3:
        for q in(0,1.5,2,3.25): put('dr',t+q*.5,kick,.8)
        for q in(1,3): put('dr',t+q*.5,clap,.5,.1)
        for i in range(16): put('dr',t+i*.125,hat if i%2==0 else sh,.13+.1*(i%4==2),.35)
        for q in(2.5,2.75,3.5,3.75): put('dr',t+q*.5,tom,.32,-.3)
    if lvl==2:
        for q in(0,1.5,2.5): put('dr',t+q*.5,tom,.5,-.2)
        for i in range(8): put('dr',t+i*.25,sh,.13,.3)
    if b%2==0 or lvl==3: put('gong',t,gong(r+12),.2 if lvl<3 else .15,-.2)
    n=int(SR*2.3); tt=np.arange(n)/SR; e=np.minimum(1,tt/.3)*np.minimum(1,np.maximum(0,(2.3-tt)/.35))
    for k,m in enumerate(T): put('pad',t,sum(np.sin(2*np.pi*f(m-12)*h*(1+d)*tt)/h**1.7 for h in(1,2,3) for d in(-.0025,.0025))*e,.035 if lvl<3 else .028,(-.6,0,.6)[k])
for s in(6,10,14 ): # melody entries
    for q,m,l in mel:
        t=(s*2)+q*.5-2 if s!=6 else 10+q*.5
        if t<32: trem(t,m,l,.26,.3)
for q,m,l in[(0,71,1),(1,74,1),(2,78,1.5),(3.5,76,.5),(4,74,1),(5,71,1),(6,67,2),(8,69,1),(9,74,1),(10,78,2)]: trem(32+q*.5,m,l,.27,.3)
for q,m,l in[(0,79,1),(1,81,.5),(1.5,83,1.5),(3,86,1),(4,85,1),(5,81,1),(6,83,.5),(6.5,85,1.5),(8,86,3)]: trem(40+q*.5,m,l,.28,.3)
for k,m in enumerate((50,57,62,66,69,74,78,86)): put('pl',45.5+k*.045,pluck(m,3.5,.5),.34,-.5+k*.14)
put('gong',45.5,gong(38,4),.5); put('gong',44,gong(38,4),.4); put('dr',44,kick,1)
# risers and hits on the big cuts
for t,d in((10,2.),(32,1.2),(40,1.6)):
    n=int(SR*d); w=sosfilt(butter(2,[500,6000],'bandpass',fs=SR,output='sos'),rng.normal(size=n))*(np.arange(n)/n)**2.5; put('fx',t-d,w,.3); put('fx',t,noise(2.2,1500,12000,.6),.32); put('fx',t,boom(1.6,95,34),1.)
def rev(x,s,g,d=1.6):
    n=int(SR*d); r=np.random.default_rng(s); ir=r.normal(size=(n,2))*np.exp(-np.arange(n)/SR/(d/5))[:,None]; ir=sosfilt(butter(1,5200,fs=SR,output='sos'),ir,axis=0); L=N+n; return np.fft.irfft(np.fft.rfft(x,L,axis=0)*np.fft.rfft(ir,L,axis=0),L,axis=0)[:N]*g
wet={'pl':.02,'gong':.02,'dr':.007,'bass':0,'pad':.02,'fx':.012}
with ThreadPoolExecutor(6) as ex: W=list(ex.map(lambda k:buses[k]+(rev(buses[k],3,wet[k]) if wet[k] else 0),buses))
for k,w in zip(buses,W): print(k,round(float(np.sqrt((w**2).mean())),4))
x=sum(W); x=sosfilt(butter(2,32,'highpass',fs=SR,output='sos'),x,axis=0); x*=.9/np.percentile(np.abs(x),99.7); x=np.tanh(x*1.05)*.88; x[int(47.2*SR):int(48*SR)]*=np.linspace(1,0,int(48*SR)-int(47.2*SR))[:,None]; x=x[:48*SR]
print('peak',np.abs(x).max(),'rms/4s',[round(float(np.sqrt((x[i*SR:(i+4)*SR]**2).mean())),3) for i in range(0,48,4)])
os.makedirs("raw",exist_ok=True); w=wave.open('raw/music.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x*32767).astype('<i2').tobytes())
