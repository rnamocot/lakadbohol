"""Models Dodong as a signed distance field, meshes it, and writes a skinned mesh -> ../public/data/hero.bin (+hero.json)"""
import numpy as np,json,gzip
from skimage.measure import marching_cubes
N=np.array
S2=2**.5/2
J={'hips':(0,.95,0),'spine':(0,1.06,0),'chest':(0,1.22,-.005),'neck':(0,1.44,-.012),'head':(0,1.515,0)}
PAR={'hips':None,'spine':'hips','chest':'spine','neck':'chest','head':'neck'};END={'hips':(0,.88,0),'spine':(0,1.2,0),'chest':(0,1.4,0),'neck':(0,1.5,0),'head':(0,1.72,0)}
for s,q in(('L',1),('R',-1)):
    a=N([q*.172,1.385,-.01]);d=N([q*S2,-S2,0]);e=a+d*.275;w=e+d*.245
    J['arm'+s]=a;J['fore'+s]=e;J['hand'+s]=w;END['arm'+s]=e;END['fore'+s]=w;END['hand'+s]=w+d*.15
    J['thigh'+s]=N([q*.092,.90,0]);J['shin'+s]=N([q*.1,.495,.008]);J['foot'+s]=N([q*.103,.09,-.015])
    END['thigh'+s]=J['shin'+s];END['shin'+s]=J['foot'+s];END['foot'+s]=N([q*.115,.04,.12])
    PAR.update({'arm'+s:'chest','fore'+s:'arm'+s,'hand'+s:'fore'+s,'thigh'+s:'hips','shin'+s:'thigh'+s,'foot'+s:'shin'+s})
names=list(J)
def cap(p,a,b,r0,r1):
    a,b=N(a,'f4'),N(b,'f4');ab=b-a;t=np.clip(((p-a)@ab)/(ab@ab),0,1);return np.linalg.norm(p-a-t[...,None]*ab,axis=-1)-(r0+(r1-r0)*t)
def ell(p,c,r):
    q=p-N(c,'f4');r=N(r,'f4');k=np.linalg.norm(q/r,axis=-1);return k*(k-1)/np.maximum(np.linalg.norm(q/r**2,axis=-1),1e-6)
def su(k,*d):
    a=d[0]
    for b in d[1:]:
        h=np.clip(.5+.5*(b-a)/k,0,1);a=b*(1-h)+a*h-k*h*(1-h)
    return a
def ring(p,c,n,R,r):
    q=p-N(c,'f4');n=N(n,'f4');n/=np.linalg.norm(n);h=q@n;f=np.linalg.norm(q-h[...,None]*n,axis=-1);return np.hypot(f-R,h)-r
def disc(p,c,n,R,t):
    q=p-N(c,'f4');n=N(n,'f4');n/=np.linalg.norm(n);h=np.abs(q@n);f=np.linalg.norm(q-(q@n)[...,None]*n,axis=-1);return np.maximum(f-R,h-t)
SK,SKD,HAIR=(.50,.29,.17),(.38,.2,.12),(.035,.025,.022)
def body(p):
    o={}
    skin=[cap(p,(0,1.36,-.012),(0,1.53,.0),.058,.052)]
    shirt=[ell(p,(0,1.27,.0),(.178,.19,.112)),ell(p,(0,1.08,.002),(.15,.19,.102)),cap(p,(-.13,1.385,-.012),(.13,1.385,-.012),.066,.066)]
    shorts=[ell(p,(0,.945,-.005),(.162,.105,.115))]
    sandal=[];strap=[];band=[]
    for s,q in(('L',1),('R',-1)):
        a,e,w=J['arm'+s],J['fore'+s],J['hand'+s];d=N([q*S2,-S2,0]);f=N([0,0,1.])
        arm=su(.03,cap(p,a,e,.054,.04),ell(p,a+(e-a)*.45+f*.008,(.05,.05,.05)),cap(p,e,e+(w-e)*.4,.043,.041),cap(p,e+(w-e)*.4,w,.041,.027))
        hand=ell(p,w+d*.045,(.036,.036,.022));palm=[cap(p,w,w+d*.06,.026,.026),hand]
        sd=N([S2*1.,q*S2,0])*q # across the palm
        for i,(o_,l) in enumerate(((-.026,.062),(-.009,.074),(.009,.07),(.025,.056))):
            b=w+d*.075+N([0,0,1.])*o_*-1; m=b+d*l*.5;palm.append(np.minimum(cap(p,b,m,.0105,.0098),cap(p,m,m+d*l*.5-sd*q*.012,.0098,.0085)))
        t0=w+d*.025+f*.022;palm.append(cap(p,t0,t0+d*.045+f*.026,.013,.0105))
        skin.append(su(.014,arm,*palm))
        shirt.append(su(.03,cap(p,a,a+(e-a)*.55,.0635,.0615),ell(p,a,(.064,.064,.062))))
        th,k,an=J['thigh'+s],J['shin'+s],J['foot'+s]
        skin.append(su(.035,cap(p,th,k,.082,.054),ell(p,k+N([0,-.0,.02]),(.045,.055,.043)),cap(p,k,an,.05,.035),ell(p,k+(an-k)*.3+N([0,0,-.022]),(.05,.105,.05)),ell(p,an+N([0,.01,0]),(.04,.04,.045))))
        h=an+N([0,-.045,-.02]);toe=an+N([q*.012,-.055,.12]);ft=su(.03,cap(p,h,toe,.036,.03),ell(p,toe+N([0,.0,-.02]),(.045,.022,.05)),cap(p,an,an+N([0,-.03,.05]),.036,.03))
        skin.append(np.maximum(ft,.022-p[...,1]))
        for i in range(5): skin.append(ell(p,toe+N([q*(-.03+.0155*i),-.006,.045-.006*i*(i*.35)]),(.0095,.0105,.017)))
        shorts.append(su(.03,cap(p,th+N([q*.004,.02,0]),th+(k-th)*.78+N([q*.004,0,0]),.098,.087)))
        c=(h+toe)/2;pp=p.copy();pp[...,1]=(pp[...,1]-.014)*4
        sandal.append(np.maximum(cap(pp,(h[0],0,h[2]-.004),(toe[0]+q*.002,0,toe[2]+.018),.044,.052)*.6,np.abs(p[...,1]-.013)-.012))
        strap+= [cap(p,toe+N([q*-.02,.022,.0]),toe+N([q*.045,-.02,-.05]),.0085,.0085),cap(p,toe+N([q*-.02,.022,.0]),toe+N([q*-.046,-.02,-.06]),.0085,.0085)]
        band.append(np.maximum(np.abs(cap(p,e,w,.041,.029)-.004)-.005,np.abs((p-(e+(w-e)*.86))@d)-.018))
    # clothes are a little looser than the body, with folds
    fold=.0035*np.sin(p[...,1]*62+p[...,0]*38+np.sin(p[...,2]*40)*1.3)
    o['skin']=(su(.012,*skin),SK)
    sh=su(.045,*shirt);neck=np.linalg.norm((p-N([0,1.475,.03]))*N([1,.9,1]),axis=-1)-.076
    o['shirt']=(np.maximum(np.maximum(sh-.004+fold*.5,-neck),.965-p[...,1]),(.74,.66,.52))
    sr=su(.03,*shorts)-.002+fold;gap=np.maximum(np.abs(p[...,0])-.004,p[...,1]-.8)
    core=sh;an_=np.arctan2(p[...,0],p[...,2]+.02);zz=np.abs(((an_*9)%2)-1)*.034;off=np.abs(p[...,0])-.2
    o['wband']=(np.maximum(np.maximum(core-.0075,np.abs(p[...,1]-1.225)-.04),off),(.36,.15,.5))
    o['wzig']=(np.maximum(np.maximum(core-.0105,(np.abs(p[...,1]-1.208-zz)-.007)*.6),off),(.88,.63,.17))
    o['wtrim']=(np.maximum(np.maximum(core-.0125,np.abs(np.abs(p[...,1]-1.225)-.045)-.006),off),(.25,.135,.085))
    o['shorts']=(np.maximum(sr,-gap),(.25,.135,.085))
    o['belt']=(np.maximum(su(.03,shorts[0],shirt[1])-.013,np.abs(p[...,1]-.985)-.026),(.36,.15,.5))
    o['knot']=(su(.02,ell(p,(.1,.985,.1),(.032,.028,.024)),cap(p,(.105,.97,.105),(.135,.82,.115),.016,.024),cap(p,(.1,.97,.108),(.085,.84,.125),.014,.021)),(.36,.15,.5))
    o['sandal']=(np.minimum.reduce(sandal),(.13,.08,.06));o['strap']=(np.minimum.reduce(strap),(.85,.6,.16));o['band']=(np.minimum.reduce(band),(.85,.6,.16))
    # cord that holds the cape
    o['cord']=(np.maximum(np.abs(ring(p,(0,1.425,-.005),(0,.93,.36),.105,.013)),0)-.0075,(.85,.6,.16))
    return o
def head(p):
    o={};c=N([0,1.592,.0])
    pe=lambda x,y,z:N([x,y,z])+c
    m=np.stack([np.abs(p[...,0]),p[...,1],p[...,2]],-1)
    f=su(.035,ell(p,pe(0,.035,-.012),(.082,.088,.098)),ell(p,pe(0,-.028,.018),(.064,.075,.074)),ell(p,pe(0,-.078,.05),(.03,.024,.03)))
    f=su(.018,f,ell(m,pe(.044,-.018,.058),(.026,.022,.022)))                     # cheeks
    f=su(.02,f,cap(m,pe(.012,.028,.086),pe(.05,.026,.068),.012,.01))               # brow ridge
    f=-su(.014,-f,ell(m,pe(.034,.006,.099),(.021,.014,.014)))                       # sockets
    f=su(.012,f,cap(p,pe(0,.012,.088),pe(0,-.018,.103),.0085,.0125),ell(m,pe(.012,-.022,.095),(.0105,.0085,.011)))
    lip=su(.006,ell(p,pe(0,-.0465,.0865),(.024,.0058,.012)),ell(p,pe(0,-.0565,.085),(.02,.0066,.012)))
    ear=su(.008,ell(m,pe(.083,.0,-.008),(.012,.031,.02)))
    ear=-su(.006,-ear,ell(m,pe(.094,.003,-.002),(.008,.02,.012)))
    neck=cap(p,(0,1.44,-.012),(0,1.55,-.006),.056,.053)
    o['skin']=(su(.012,su(.03,f,neck),ear),SK);o['lip']=(lip,(.42,.19,.15))
    o['smile']=(cap(m,pe(0,-.0515,.0985),pe(.023,-.0478,.0895),.0021,.0018),(.16,.06,.05))
    o['white']=(ell(m,pe(.034,.005,.0815),(.0165,.0118,.0135)),(.93,.92,.9))
    o['iris']=(ell(m,pe(.0333,.005,.0918),(.0082,.0088,.0048)),(.10,.045,.02));o['glint']=(ell(p-N([.003,0,0]),pe(.0333,.0085,.0965),(.0022,.0022,.0016)),(1,1,1))
    o['glint2']=(ell(p-N([.003,0,0]),pe(-.0333,.0085,.0965),(.0022,.0022,.0016)),(1,1,1))
    o['lid']=(cap(m,pe(.0185,.0125,.0925),pe(.051,.0118,.0835),.0026,.003),(.05,.03,.025))
    o['brow']=(cap(m,pe(.016,.0265,.1),pe(.056,.030,.079),.0052,.0034),HAIR)
    # hair: a cap with a windswept fringe
    q=p-c;an=np.arctan2(q[...,0],q[...,2]);cl=.0055*np.sin(an*13+q[...,1]*60)+.004*np.sin(an*29-q[...,1]*85)
    hc=ell(p,pe(0,.046,-.02),(.0945,.097,.107))-cl
    line=.050+.012*np.sin(an*3+.6)-np.clip(-q[...,2]*1.5,0,.105)-.045*np.exp(-((np.abs(an)-1.35)/.18)**2)
    tufts=[cap(p,pe(x,.094+.01*(i%2),.045),pe(x+.026,.066-.012*(i%3),.099-abs(x)*.5),.02,.004) for i,x in enumerate((-.06,-.036,-.012,.014,.04))]
    top=[cap(p,pe(x,.115,z),pe(x+.012,.15+.008*((i*3)%4),z-.03),.028,.006) for i,(x,z) in enumerate(((-.045,.02),(0,.03),(.04,.015),(-.03,-.03),(.03,-.035),(0,-.06)))]
    o['hair']=(su(.012,np.maximum(hc,line-q[...,1]),*tufts,*top),HAIR)
    # tarsier-eye goggles pushed up on the forehead
    n=N([.18,.5,.85]);gx=m
    o['strapg']=(np.maximum(np.abs(ell(p,pe(0,.046,-.02),(.103,.105,.114)))-.004,np.abs((p-c)@N([0,.94,-.05])-.078)-.011),(.16,.09,.06))
    g=pe(.041,.092,.085);o['rim']=(np.minimum(np.maximum(ring(gx,g,n,.035,.0085),0-1),cap(m,pe(0,.094,.1),pe(.01,.094,.1),.006,.006)),(.80,.55,.16))
    o['lens']=(ell(gx,g+n*.002,(.034,.034,.02)),(.95,.42,.05));o['pup']=(ell(gx,g+n*.017,(.013,.013,.011)),(.07,.03,.02))
    return o
def mesh(fn,lo,hi,s):
    """Each material is meshed on its own, so its edges stay clean; faces buried inside another part are dropped."""
    ax=[np.arange(a,b,s,dtype='f4') for a,b in zip(lo,hi)];P=np.stack(np.meshgrid(*ax,indexing='ij'),-1);A=fn(P);O=[];base=0;e=s*.6
    for name,(f,color) in A.items():
        if f.min()>=0: continue
        v,t,_,_=marching_cubes(f.astype('f4'),0,spacing=(s,)*3);v=(v+N(lo)).astype('f4');F=lambda q:fn(q)[name][0]
        n=np.stack([F(v+N(d)*e)-F(v-N(d)*e) for d in np.eye(3)],-1);n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9
        r=fn(v);oth=np.minimum.reduce([x[0] for k,x in r.items() if k!=name]);t=t[(oth[t]>-.016).any(1)]
        u,t=np.unique(t,return_inverse=True);t=t.reshape(-1,3);v,n=v[u],n[u];O.append((v,n,np.tile(N(color),(len(v),1)),np.full(len(v),name),t+base));base+=len(v)
    return [np.concatenate(q) for q in zip(*O)]
v,n,c,k,t=mesh(body,(-.62,-.01,-.2),(.62,1.505,.22),.0085)
v2,n2,c2,k2,t2=mesh(head,(-.13,1.43,-.15),(.13,1.80,.16),.0042)
y=v[:,1]
sh=k=='shorts';c[sh&(np.abs(np.abs(v[:,0])-.19)<.0)]=(.85,.6,.16);c[sh&(y<.6)&(y>.588)]=(.85,.6,.16)
def tint(v,c,k):
    m=k=='skin';f=1+.10*np.sin(v[:,1]*9+1)*0;c[m]*=f if np.isscalar(f) else f[m,None]
tint(v,c,k);h=k2=='skin';ck=np.exp(-(((np.abs(v2[:,0])-.048)/.02)**2+((v2[:,1]-1.572)/.018)**2))*(v2[:,2]>.04);c2[h]=c2[h]*(1-ck[h,None]*.35)+N([.60,.25,.17])*ck[h,None]*.35
print('verts',len(v),len(v2))
V=np.concatenate([v,v2]);NN=np.concatenate([n,n2]);CC=np.concatenate([c,c2]);TT=np.concatenate([t,t2+len(v)])[:,[0,2,1]]
fn_=np.cross(V[TT[:,1]]-V[TT[:,0]],V[TT[:,2]]-V[TT[:,0]])
if (fn_*NN[TT[:,0]]).sum()<0: TT=TT[:,[0,2,1]]
# weights: nearest bones by distance, kept to the right side of the body
D=np.stack([np.maximum(cap(V,J[b],END[b],0,0),.004) for b in names],1)
for i,b in enumerate(names):
    if b[-1] in'LR' and b!='chest':
        q=1 if b[-1]=='L' else -1;D[:,i]+=np.clip(-V[:,0]*q,0,1)*4
        if b.startswith(('arm','fore','hand')): D[:,i]+=np.clip(.135-V[:,0]*q,0,1)*1.6+np.clip(1.25-V[:,1]-(np.abs(V[:,0])-.17)*1.4,0,1)*0
        if b.startswith('thigh'): D[:,i]+=np.clip(V[:,1]-.93,0,1)*1.2
armv=np.abs(V[:,0])-.19>(1.25-V[:,1])*.0+0.0
for i,b in enumerate(names):
    if b in('spine','chest','hips'): D[:,i]=np.maximum(D[:,i]-.05,.01)+np.where(np.abs(V[:,0])>.24,1,0)*(V[:,1]>.7)
    if b=='head': D[:,i]+=np.clip(1.53-V[:,1],0,1)*2
D[len(v):,:]=1;hd=np.clip((v2[:,1]-1.485)/.05,0,1);D[len(v):,names.index('head')]=1-.96*hd;D[len(v):,names.index('neck')]=.04+.96*hd
W=1/D**4.5
kn=np.concatenate([k,k2]);W[:, :]=W
o=np.argsort(-W,1)[:,:4];w=np.take_along_axis(W,o,1);w/=w.sum(1,keepdims=True)
out=[V.astype('<f4').tobytes(),TT.astype('<u4').tobytes(),np.round(NN*127).astype('i1').tobytes(),np.round(np.clip(CC,0,1)*255).astype('u1').tobytes(),o.astype('u1').tobytes(),np.round(w*255).astype('u1').tobytes()]
meta={'v':len(V),'t':len(TT),'bones':[[b,names.index(PAR[b]) if PAR[b] else -1]+[float(q) for q in (N(J[b])-(N(J[PAR[b]]) if PAR[b] else 0))] for b in names]}
json.dump(meta,open('../public/data/hero.json','w'));d=gzip.compress(b''.join(out),9,mtime=0);open('../public/data/hero.bin','wb').write(d);print(len(d)//1024,'KB',len(TT))
