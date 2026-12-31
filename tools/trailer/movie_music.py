"""Original score and sound effects for the film trailer, made from scratch. 120 bpm, cuts on the beat, 62 s -> raw/movie.wav"""
import numpy as np, wave, os
from scipy.signal import lfilter, butter, sosfilt
SR=48000; D=62; N=SR*(D+4); rng=np.random.default_rng(11); B={k:np.zeros((N,2)) for k in('mus','low','drum','fx','amb')}
f=lambda m:440*2**((m-69)/12); T=lambda d:np.arange(int(SR*d))/SR
bp=lambda x,lo,hi,o=2:sosfilt(butter(o,[lo,hi],'bandpass',fs=SR,output='sos'),x); lp=lambda x,c,o=2:sosfilt(butter(o,c,fs=SR,output='sos'),x); hp=lambda x,c,o=2:sosfilt(butter(o,c,'highpass',fs=SR,output='sos'),x); nz=lambda d:rng.normal(size=int(SR*d))
def put(b,t,s,g=1,p=0):
    i=int(t*SR); s=s[:max(0,N-i)]; pan=np.asarray(p,float); B[b][i:i+len(s)]+=np.stack([s*np.cos((pan+1)*np.pi/4),s*np.sin((pan+1)*np.pi/4)],1)*g
fade=lambda x,a,r:x*np.minimum(1,np.arange(len(x))/(SR*a+1))*np.minimum(1,np.arange(len(x))[::-1]/(SR*r+1))
C={}
def pluck(m,d=1.6,br=.5):
    if (m,d,br) not in C:
        n=int(SR*d); p=SR/f(m); L=int(p-.5); fr=p-.5-L; x=np.zeros(n); e=lfilter([br],[1,-(1-br)],rng.uniform(-1,1,L)); x[:L]=e-e.mean(); dc=.9972 if m<62 else .9955; a=np.zeros(L+3); a[0]=1; a[L]=-dc*.5*(1-fr); a[L+1]=-dc*.5; a[L+2]=-dc*.5*fr; y=lfilter([1],a,x); C[(m,d,br)]=fade(y/np.abs(y).max(),0,.05)
    return C[(m,d,br)]
def gong(m,d=4): t=T(d); return sum(a*np.sin(2*np.pi*f(m)*r*t+a)*np.exp(-t/(d*q)) for r,a,q in((1,1,.4),(1.006,.6,.4),(2.03,.45,.22),(2.76,.3,.15),(4.1,.18,.07),(5.4,.1,.04)))*np.minimum(1,t/.004)
def pad(m,d,a=.8,r=.8,br=900): t=T(d); return fade(lp(sum(((f(m)*(1+k)*t+rng.random())%1)*2-1 for k in(-.004,0,.0045)),br),a,r)
def drum(f0=95,f1=42,d=1.1,sn=.25): t=T(d); return np.sin(2*np.pi*(f1*t+(f0-f1)*.05*(1-np.exp(-t/.05))))*np.exp(-t/(d*.25))+sn*lp(nz(d),1800)*np.exp(-t/.03)
def braam(m,d=3.2):
    t=T(d); s=sum((((f(m)*h*(1+k)*t)%1)*2-1)*g for h,g in((1,1),(2,.6),(3,.25)) for k in(-.005,.004)); e=np.minimum(1,t/.03)*np.exp(-t/(d*.35)); return np.tanh(lp(s,1400)*.6*(.3+e))*e+.8*np.sin(2*np.pi*f(m-12)*t)*e
def boom(d=2.6,k=1): t=T(d); return np.tanh((lp(nz(d),380)*3.2*np.exp(-t/.5)+1.4*np.sin(2*np.pi*(31*t+3*(1-np.exp(-t/.08))))*np.exp(-t/.55)+bp(nz(d),700,5000)*.5*np.exp(-t/.09))*k)
def riser(d,hi=7000): n=int(SR*d); u=np.arange(n)/n; return (bp(nz(d),700,hi)*u**2.6+.35*np.sin(2*np.pi*np.cumsum(120*2**(u*3))/SR)*u**2)
def whoosh(d=.7): n=int(SR*d); u=np.arange(n)/n; return bp(nz(d),300,3500)*np.sin(np.pi*u)**3
def engine(d,rpm,g=2.2,two=1):  # rpm: function of time -> firing rate in Hz
    t=T(d); r=rpm(t); ph=np.cumsum(r)/SR; s=np.exp(-((ph%1)*5))-.2+.45*np.exp(-(((ph*.5)%1)*9)); return np.tanh(bp(s+.12*nz(d)*(.4+(ph%1<.3)),70,3200)*g)
def chop(d,hz=11): t=T(d); p=(t*hz)%1; return lp(nz(d),700)*np.exp(-p*5)*1.6+.5*np.sin(2*np.pi*55*t)*np.exp(-p*7)
def siren(d): t=T(d); w=700+420*(.5-.5*np.cos(2*np.pi*t/1.1)); return np.tanh(2*np.sin(2*np.pi*np.cumsum(w)/SR))
def shot(): t=T(1.4); return np.tanh(2.6*nz(1.4)*np.exp(-t/.012)+3*lp(nz(1.4),900)*np.exp(-t/.16)+1.2*np.sin(2*np.pi*60*t)*np.exp(-t/.08))
def smack(h=1): t=T(.3); return bp(nz(.3),300,2600)*np.exp(-t/.022)*1.6+h*np.sin(2*np.pi*(80*t+2*(1-np.exp(-t/.02))))*np.exp(-t/.06)
sea=lambda d:lp(nz(d),900)*(.55+.45*np.sin(2*np.pi*T(d)*.33-1))
# ---- act one: the island. D minor turned bright, plucked strings and gongs
def trem(t,m,l,g=.24,p=.2):
    for i in range(max(1,round(l*8))): put('mus',t+i*.125+rng.uniform(-.004,.004),pluck(m,1,.7),g*(1 if i==0 else .5),p)
put('amb',0,fade(bp(nz(8),200,900),2,1),.05); put('amb',7.6,fade(sea(2.6),.4,.4),.3)
for i in range(9): t0=1.2+rng.random()*6; q=T(.12); put('amb',t0,np.sin(2*np.pi*(3200+900*np.sin(2*np.pi*14*q))*q)*np.sin(np.pi*q/.12),.035,rng.uniform(-.8,.8))
put('mus',.4,gong(50,6),.22); put('mus',4.95,gong(45,5),.18); put('mus',7.95,gong(47,4),.16)
for t,d,ch in((0,5.2,(50,57,62,66)),(5,3.2,(43,55,59,62)),(8,2.2,(47,54,62,66)),(10,3.1,(45,57,61,64))):
    for k,m in enumerate(ch): put('mus',t,pad(m,d,1.4 if t==0 else .3,.5),.07,(-.6,.6,-.2,.3)[k])
for t,m,l in((2.5,74,1),(3.5,78,.5),(4,81,1),(5,79,1),(6,78,.5),(6.5,76,.5),(7,74,1),(8,78,1),(9,83,.5),(9.5,81,.5)): put('mus',t,pluck(m,2.4,.45),.42,.15); put('mus',t+.02,pluck(m-12,2.4,.4),.2,-.3)
for i,(m,l) in enumerate(((81,.5),(78,.25),(81,.25),(83,.5),(81,.5),(79,.25),(78,.25),(76,.25),(73,.25))): trem(10+sum(q for _,q in((81,.5),(78,.25),(81,.25),(83,.5),(81,.5),(79,.25),(78,.25),(76,.25),(73,.25))[:i]),m,l,.3)
for i in range(24): put('drum',10+i*.125,drum(210 if i%4 else 130,110 if i%4 else 65,.35,.5),.34 if i%4 in(0,3) else .14,(-.3,.3)[i%2])
# ---- the turn: darkness
put('low',13,braam(26,3),.75); put('fx',13,boom(2.5),.3)
for t in(13.7,14.1,15.2,15.6,16.6,17,18,18.4): put('drum',t,drum(60,36,.6,.05),.7)
put('low',14.5,braam(27,3.2),.85); put('fx',14.5,boom(2.5),.35)
for m,d in((38,10),(39,6)): put('mus',16,pad(m,d,2,.6,420),.17)
for i in range(8): t=T(.5); put('fx',16.1+i*.36,bp(nz(.09),180,1500)*np.exp(-T(.09)/.02),.55,(-.3,.3)[i%2])
n=int(SR*2.6); u=np.linspace(-1,1,n); put('fx',18.8,fade(siren(2.6),.5,.5)*(1/(1+(u*2.2)**2)),.16,u*.8); put('fx',19,fade(engine(2.2,lambda t:95-28*(t>1.1)*np.minimum(1,(t-1.1)*4)),.5,.5),.28,np.linspace(-.7,.8,int(SR*2.2)))
put('low',19,braam(29,2.4),.5); put('low',21,braam(26,2.4),.8); put('low',23,braam(27,2.4),.8)
put('amb',21,fade(hp(nz(4.1),1800),.1,.05),.055)
for t in(21,23): put('fx',t,fade(lp(nz(2.6),300)*np.exp(-T(2.6)/.9)*2.2,.01,.4),.42)
put('fx',21.8,riser(4.1),.55)
for i in range(16): put('drum',24+i*(.125),drum(150,70,.3,.4),.12+.03*i,(-.4,.4)[i%2])
CUT=[(25,26)]
# ---- act two: the montage. fast war drums, low strings, tremolo melody
prog=['D','D','Bb','A','D','F','Bb','A']; CH={'D':(38,(62,65,69)),'Bb':(34,(58,62,65)),'A':(33,(57,61,64)),'F':(41,(60,65,69))}
def montage(a,b,k0=0,big=1):
    n=int(round((b-a)/.125))
    for i in range(n):
        t=a+i*.125; c=CH[prog[(k0+int((t-a)//2))%8]]; q=i%16; put('mus',t,pluck(c[0]+(12 if q in(3,6,11,14) else 0),.4,.35),.5,-.15)
        if q in(0,3,6,8,11,14): put('drum',t,drum(105,44,.8,.35),.95 if q in(0,8) else .6,(-.25,.25)[i%2])
        if q in(4,12): put('drum',t,bp(nz(.35),700,6000)*np.exp(-T(.35)/.07),.42)
        put('drum',t,hp(nz(.06),6500)*np.exp(-T(.06)/.015),.13 if i%2 else .2,.4)
        if i%16==0:
            for j,m in enumerate(c[1]): put('mus',t,pad(m,2.05,.02,.1,1900),.085*big,(-.6,0,.6)[j])
            put('low',t,braam(c[0]-12,2),.38); put('mus',t,gong(c[0]+12,3),.16)
montage(26,42); mel=[(0,74,1),(1,77,.5),(1.5,76,.5),(2,74,.75),(2.75,72,.25),(3,69,1),(4,70,1),(5,74,.5),(5.5,77,.5),(6,76,1.25),(7.25,73,.75)]
for s,o in((26,0),(34,12)):
    for q,m,l in mel: trem(s+q,m+o,l,.3 if o else .36,.25)
put('fx',26,boom(2.6),.75); put('low',26,braam(26,3),.8)
put('fx',26,fade(engine(4.1,lambda t:150+70*np.minimum(1,(t%1.35)/1.2)),.03,.1),.3,np.linspace(-.3,.4,int(SR*4.1))); put('fx',26.4,fade(engine(3,lambda t:120+60*((t%1.1)/1.1)),.2,.3),.16,.6)
put('fx',29.8,whoosh(.8),.8); put('fx',30,fade(bp(nz(2),250,1600),.1,.2),.24)
put('fx',32,fade(siren(3),.05,.1),.12,.4); put('fx',32,fade(engine(3,lambda t:105+45*((t%1.5)/1.5)),.03,.1),.32,-.1); put('fx',32,fade(chop(3,12),.3,.2),.35,.2)
put('fx',35,fade(chop(2.05,10.5),.05,.1),.85,np.linspace(.4,-.4,int(SR*2.05)))
put('fx',37,smack(0),.12); put('fx',37+84/60,shot(),.95)
for t in(39.25,39.75,40.25,40.75,41.1): put('fx',t-.09,whoosh(.16),.35); put('fx',t,smack(),.8,rng.uniform(-.2,.2))
# ---- the walk away: slow motion, everything ducks under the blast
put('low',42,braam(26,2),.35)
for t in(42.12,42.6): put('fx',t,smack(.2),.2)
put('fx',42.75,boom(3.2,1.3),1.15); put('fx',43.7,boom(3,1.2),.95); put('fx',42.9,fade(lp(nz(3),1500)*(.5+.5*rng.random(int(SR*3))),.2,1),.12)
for j,m in enumerate((38,50,57,62,65)): put('mus',42.8,pad(m,3.1,.3,.6,1300),.13,(-.5,.5,-.2,.2,0)[j])
trem(43,81,1,.2); trem(44,82,.5,.2); trem(44.5,81,1.4,.2)
# ---- the tarsier: crickets, one pluck
for i in range(7): t=T(.3); put('amb',46.2+i*.38,np.sin(2*np.pi*4300*t)*(np.sin(2*np.pi*32*t)>0)*np.sin(np.pi*t/.3),.05,.5)
put('mus',47.1,pluck(62,1.6,.3),.42); put('mus',47.35,pluck(61,1.8,.3),.42)
put('fx',48.2,riser(.8),.5)
# ---- the last burst
montage(49,53,2,1.2)
for i,m in enumerate((74,77,81,82,81,77,86,86)): trem(49+i*.5,m,.5,.4,.2)
for i in range(7): put('fx',49+i*.5,whoosh(.3),.3); put('drum',49+i*.5,drum(120,40,1,.5),.8)
put('fx',49,fade(engine(.5,lambda t:62+0*t),.02,.05),.4); put('fx',50,fade(engine(.5,lambda t:170+60*t),.02,.05),.35); put('fx',50.6,whoosh(.25),.8); put('fx',50.72,smack(),.7); put('fx',51.05,fade(bp(nz(.45),500,5000),.02,.3),.3); put('fx',52.12,boom(1.5,1.3),1.1)
CUT.append((52.95,53.0))
# ---- the title
put('low',54,braam(26,5),1.0); put('fx',54,boom(3.2,1.1),.95); put('mus',54,gong(38,7),.6); put('fx',53,riser(1),.5)
for t,ch in((54,(50,57,62,66,69)),(56,(43,55,59,62,67)),(58,(50,57,62,66,74))):
    for j,m in enumerate(ch): put('mus',t,pad(m,2.2 if t<58 else 3.8,.15,.4 if t<58 else 2.4,1700),.1,(-.6,.6,-.2,.3,0)[j])
for t,m,l in((54,74,1),(55,78,.5),(55.5,81,.5),(56,83,1),(57,81,.5),(57.5,79,.5)): trem(t,m,l,.34,.2); trem(t,m-12,l,.2,-.3)
for k,m in enumerate((50,57,62,66,69,74,78,86)): put('mus',58+k*.055,pluck(m,3.6,.5),.42,-.5+k*.14)
put('mus',58,gong(38,5),.4); put('drum',58,drum(90,38,1.6,.2),1); 
for i in range(8): put('drum',56+i*.25,drum(105,46,.8,.3),.5+.03*i)
def rev(x,g,d,s): n=int(SR*d); r=np.random.default_rng(s); ir=lp(r.normal(size=(n,2)).T*np.exp(-np.arange(n)/SR/(d/5)),4800,1).T; L=N+n; return np.fft.irfft(np.fft.rfft(x,L,axis=0)*np.fft.rfft(ir,L,axis=0),L,axis=0)[:N]*g
x=sum(B[k]*g+rev(B[k],w,d,i) for i,(k,g,w,d) in enumerate((('mus',.62,.012,2.4),('low',.5,.006,2),('drum',.62,.009,1.6),('fx',.62,.006,2),('amb',1,.002,1))))
g=np.ones(N); r=int(.03*SR)
for a,b in CUT: i,j=int(a*SR),int(b*SR); g[i:j]*=.12 if b-a>.5 else .05
i,j=int(42.75*SR),int(43.6*SR)
k=np.ones(r)/r; g=np.convolve(np.pad(g,(r//2,r-r//2-1),'edge'),k,'valid'); x*=g[:,None]; x=hp(x.T,28).T; x*=.8/np.percentile(np.abs(x),99.6); x=np.tanh(x*1.1)*.9; x=x[:D*SR]; q=int(1.2*SR); x[-q:]*=np.linspace(1,0,q)[:,None]
print('peak',round(float(np.abs(x).max()),3),'rms/2s',[round(float(np.sqrt((x[i*SR:(i+2)*SR]**2).mean())),2) for i in range(0,D,2)]); os.makedirs('raw',exist_ok=True); w=wave.open('raw/movie.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x*32767).astype('<i2').tobytes())
