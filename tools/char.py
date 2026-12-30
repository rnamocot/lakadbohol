"""Models John or Mary as a signed distance field and writes a skinned mesh: python char.py boy|girl -> ../public/data/<hero|girl>.bin (+.json)"""
import sys
import numpy as np,json,gzip
from skimage.measure import marching_cubes
N=np.array
GIRL='girl' in sys.argv;T=.86 if GIRL else .95 # limb thickness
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
OUT='girl' if GIRL else 'hero'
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
SK=(.53,.305,.185) if GIRL else (.46,.255,.148);HAIR=(.062,.034,.022) if GIRL else (.03,.022,.02)
TOP,BOT,BAND,GOLD,WHITE=((.80,.25,.17),(.06,.10,.13),(.93,.83,.62),(.85,.6,.16),(.82,.82,.80)) if GIRL else ((.05,.30,.31),(.075,.07,.085),(.90,.80,.58),(.85,.6,.16),(.82,.82,.80))
def body(p):
    o={}
    skin=[cap(p,(0,1.36,-.012),(0,1.478,-.004),.047*T,.044*T),cap(p,(-.10,1.392,-.018),(0,1.452,-.018),.026,.034),cap(p,(.10,1.392,-.018),(0,1.452,-.018),.026,.034)]
    shirt=[ell(p,(0,1.27,.0),(.160,.19,.106) if GIRL else (.176,.19,.112)),ell(p,(0,1.08,.002),(.132,.19,.094) if GIRL else (.142,.19,.098)),cap(p,(-.125,1.372,-.012),(.125,1.372,-.012),.046 if GIRL else .053,.046 if GIRL else .053)]
    shorts=[ell(p,(0,.945,-.005),(.162,.105,.115))]
    shoe=[];sole=[];lace=[];side=[];sock=[];cuff=[];band=[]
    for s,q in(('L',1),('R',-1)):
        a,e,w=J['arm'+s],J['fore'+s],J['hand'+s];d=N([q*S2,-S2,0]);f=N([0,0,1.])
        arm=su(.03,cap(p,a,e,.047*T,.038*T),ell(p,a+(e-a)*.45+f*.008,(.045*T,)*3),cap(p,e,e+(w-e)*.4,.041*T,.040*T),cap(p,e+(w-e)*.4,w,.040*T,.026*T))
        hand=ell(p,w+d*.045,(.036,.036,.022));palm=[cap(p,w,w+d*.06,.026,.026),hand]
        sd=N([S2*1.,q*S2,0])*q # across the palm
        for i,(o_,l) in enumerate(((-.026,.062),(-.009,.074),(.009,.07),(.025,.056))):
            b=w+d*.075+N([0,0,1.])*o_*-1; m=b+d*l*.5;palm.append(np.minimum(cap(p,b,m,.0105,.0098),cap(p,m,m+d*l*.5-sd*q*.012,.0098,.0085)))
        t0=w+d*.025+f*.022;palm.append(cap(p,t0,t0+d*.045+f*.026,.013,.0105))
        skin.append(su(.014,arm,*palm))
        shirt.append(su(.03,cap(p,a,a+(e-a)*(.42 if GIRL else .55),.056*T,.059*T),ell(p,a+(e-a)*.08,(.052*T,)*3)))
        th,k,an=J['thigh'+s],J['shin'+s],J['foot'+s]
        skin.append(cap(p,k+(an-k)*.7,an,.036*T,.033*T) if GIRL else su(.035,cap(p,th,k,.080*T,.053*T),ell(p,k+N([0,-.0,.018]),(.043*T,.055,.041*T)),cap(p,k,an,.049*T,.034*T),ell(p,k+(an-k)*.3+N([0,0,-.022]),(.049*T,.105,.049*T)),ell(p,an+N([0,.01,0]),(.04,.04,.045))))
        # trousers and sneakers
        if GIRL: shorts.append(su(.03,cap(p,th+N([q*.004,.02,0]),k,.092,.064),cap(p,k,an+N([0,.035,0]),.064,.047)));cuff.append(np.maximum(cap(p,k,an+N([0,.035,0]),.066,.05),np.abs(p[...,1]-.128)-.014))
        else: shorts.append(su(.03,cap(p,th+N([q*.004,.02,0]),th+(k-th)*.84+N([q*.004,0,0]),.096,.082)));sock.append(np.maximum(cap(p,k,an,.053,.040),np.abs(p[...,1]-.145)-.03))
        c=an+N([q*.006,-.045,.045]);ang=q*.09;pp=p-c;ca,sa=np.cos(ang),np.sin(ang);pp=np.stack([pp[...,0]*ca-pp[...,2]*sa,pp[...,1],pp[...,0]*sa+pp[...,2]*ca],-1)
        up=su(.03,ell(pp,(0,.0,-.045),(.041,.05,.062)),ell(pp,(0,-.012,.055),(.046,.038,.075)),cap(pp,(0,.0,-.035),(0,.05,-.045),.041,.043));up=np.maximum(up,.028-p[...,1]);up=np.maximum(up,p[...,1]-.108)
        shoe.append(up);z=np.clip(pp[...,2],-.055,.075);so=np.hypot(pp[...,0],pp[...,2]-z)-(.045+.006*np.clip(pp[...,2]*10,-.5,1));sole.append(np.maximum(so,np.abs(p[...,1]-.018)-.017))
        for i in range(4): lace.append(cap(pp,(-.02,.036-.0085*i,.012+.017*i),(.02,.036-.0085*i,.012+.017*i),.0042,.0042))
        side.append(np.maximum(up-.0035,np.maximum(np.abs(pp[...,2]*.7+pp[...,1]-.0)-.009,.02-np.abs(pp[...,0]))))
        band.append(np.maximum(np.abs(cap(p,e,w,.041*T,.029*T)-.004)-.005,np.abs((p-(e+(w-e)*.86))@d)-.018))
    # clothes are a little looser than the body, with folds
    fold=.0013*np.sin(p[...,1]*62+p[...,0]*38+np.sin(p[...,2]*40)*1.3)
    o['skin']=(su(.012,*skin),SK)
    sh=su(.045,*shirt);neck=np.linalg.norm((p-N([0,1.475,.012]))*N([1,.95,1]),axis=-1)-.070
    o['shirt']=(np.maximum(-su(.006,-(sh-.004+fold*.5),neck),.965-p[...,1]),TOP)
    sr=su(.03,*shorts)-.002+fold;gap=np.maximum(np.abs(p[...,0])-.004,p[...,1]-.8)
    core=sh;an_=np.arctan2(p[...,0],p[...,2]+.02);zz=np.abs(((an_*9)%2)-1)*.034;off=np.abs(p[...,0])-.2
    o['wband']=(np.maximum(np.maximum(core-.0075,np.abs(p[...,1]-1.225)-.04),off),BAND)
    o['wzig']=(np.maximum(np.maximum(core-.0105,(np.abs(p[...,1]-1.208-zz)-.007)*.6),off),(.45,.10,.12) if not GIRL else (.05,.32,.33))
    o['wtrim']=(np.maximum(np.maximum(core-.0125,np.abs(np.abs(p[...,1]-1.225)-.045)-.006),off),GOLD)
    o['shorts']=(sr if GIRL else np.maximum(sr,-gap),BOT)
    o['belt']=(np.maximum(su(.03,shorts[0],shirt[1])-.017,np.abs(p[...,1]-.985)-.018),BAND)
    o['shoe']=(np.minimum.reduce(shoe),WHITE);o['sole']=(np.minimum.reduce(sole),(.62,.60,.55));o['lace']=(np.minimum.reduce(lace),TOP);o['side']=(np.minimum.reduce(side),TOP);o['band']=(np.minimum.reduce(band),GOLD)
    if cuff: o['cuff']=(np.minimum.reduce(cuff),TOP)
    if sock: o['sock']=(np.minimum.reduce(sock),(.78,.78,.75))
    # ribbed collar, following the neckline
    o['collar']=(-su(.004,-(np.abs(sh-.004)-.0055),-(np.abs(neck-.004)-.0085)),BAND)
    return o
def head(p):
    o={};c=N([0,1.592,.0]);g=GIRL
    pe=lambda x,y,z:N([x,y,z])+c
    m=np.stack([np.abs(p[...,0]),p[...,1],p[...,2]],-1)
    f=su(.035,ell(p,pe(0,.036,-.012),(.079,.087,.096)),ell(p,pe(0,-.026,.02),(.057,.072,.069) if g else (.061,.074,.071)),ell(p,pe(0,-.079 if g else -.082,.052),(.020,.018,.022) if g else (.027,.021,.026)))
    f=su(.02,f,ell(m,pe(.043,-.016,.058),(.023,.021,.02)))                        # cheeks
    if not g: f=su(.02,f,cap(m,pe(.052,-.055,.012),pe(.024,-.082,.045),.013,.012)) # jaw
    f=su(.02,f,cap(m,pe(.012,.03,.084),pe(.048,.029,.067),.0105,.009))             # brow ridge
    f=-su(.013,-f,ell(m,pe(.0335,.006,.098),(.021,.0135,.0135)))                   # sockets
    f=su(.010,f,cap(p,pe(0,.016,.086),pe(0,-.016,.1015 if g else .104),.0065,.0095),ell(p,pe(0,-.019,.1025 if g else .105),(.0095,.008,.0095)),ell(m,pe(.0095,-.0215,.095),(.0082,.0068,.009)))
    f=-su(.004,-f,ell(p,pe(0,-.036,.1),(.0042,.0095,.006)))                        # groove above the lip
    w=.0205 if g else .0225
    lip=su(.004,ell(m,pe(.0065,-.0462,.0862),(w-.006,.0046 if g else .0037,.0098)),ell(p,pe(0,-.0552,.0852),(w*.84,.0062 if g else .0050,.0108)))
    ear=su(.008,ell(m,pe(.079,.0,-.008),(.011,.029,.019)));ear=-su(.006,-ear,ell(m,pe(.09,.003,-.002),(.008,.019,.011)))
    neck=cap(p,(0,1.435,-.008),(0,1.55,-.006),.0475*T,.0465*T)
    o['skin']=(su(.012,su(.03,f,neck),ear),SK);o['lip']=(lip,(.55,.20,.17) if g else (.46,.235,.18))
    o['smile']=(cap(m,pe(0,-.0505,.0978),pe(w,-.0475,.0885),.0013,.0011),(.20,.07,.06))
    ex,ey=.0335,.0055;o['white']=(ell(m,pe(ex,ey,.0808),(.0172,OP:=(.0098 if g else .0080),.0138)),(.90,.89,.87))
    cut=np.abs(p[...,1]-(c[1]+ey))-OP*.86;o['iris']=(np.maximum(ell(m,pe(ex-.0004,ey+.0006,.0908),(.0084,.0088,.0046)),cut),(.13,.055,.024));o['pupil']=(np.maximum(ell(m,pe(ex-.0004,ey+.0006,.0926),(.0044,.0046,.0036)),cut),(.012,.008,.006))
    o['glint']=(ell(p-N([.0025,0,0]),pe(ex,ey+.0030,.0955),(.0019,.0019,.0014)),(1,1,1));o['glint2']=(ell(p-N([.0025,0,0]),pe(-ex,ey+.0030,.0955),(.0019,.0019,.0014)),(1,1,1))
    t=.0026 if g else .0017;o['lid']=(np.minimum(np.minimum(cap(m,pe(.0172,.0078,.0912),pe(.0335,.0142 if g else .0126,.0945),t*.7,t),cap(m,pe(.0335,.0142 if g else .0126,.0945),pe(.0505,.0108,.0835),t,t)),cap(m,pe(.0505,.0108,.0835),pe(.0565,.0145,.0775),t,.0008) if g else 1.),(.035,.02,.016))
    o['crease']=(np.minimum(cap(m,pe(.018,.0155,.0925),pe(.034,.0222,.0925),.0011,.0013),cap(m,pe(.034,.0222,.0925),pe(.052,.0165,.081),.0013,.0009)),(.36,.20,.13))
    bw=.0030 if g else .0046;o['brow']=(np.minimum(cap(m,pe(.0155,.0305,.0985),pe(.040,.0365,.0915),bw*.9,bw),cap(m,pe(.040,.0365,.0915),pe(.0585,.0305,.0755),bw,bw*.35)),(.05,.03,.022))
    q=p-c;an=np.arctan2(q[...,0],q[...,2]);y=q[...,1];r3=np.random.RandomState(4)
    if g:
        # pulled up into a high ponytail, with loose locks at the temples
        rad=np.hypot(q[...,0],y-.09);sw=np.arctan2(q[...,0],y-.115);cl=.0016*np.sin(sw*46)+.0011*np.sin(sw*83+1)
        hc=ell(p,pe(0,.043,-.02),(.0895,.096,.105))-cl;line=.066-.012*np.abs(np.sin(an*.5))-np.clip(-q[...,2]*1.3+.012,0,.125)-.028*np.clip((np.abs(an)-.75)/.45,0,1)
        P=[(0,.112,-.088),(0,.128,-.130),(0,.095,-.172),(0,.02,-.190),(.004,-.07,-.186),(.0,-.15,-.170),(-.004,-.215,-.160)];W_=[.026,.036,.043,.045,.040,.030,.008]
        tail=[cap(p,pe(*P[i]),pe(*P[i+1]),W_[i],W_[i+1]) for i in range(6)];st=[]
        for j in range(9):
            t0=j/9*6.283;d=lambda i:N([np.cos(t0+i*.12)*W_[i]*.72,0,np.sin(t0+i*.12)*W_[i]*.72])
            for i in range(1,6): st.append(cap(p,pe(*P[i])+d(i),pe(*P[i+1])+d(i+1),.0125,.0125 if i<5 else .003))
        lock=[cap(m,pe(.060,.088,.058),pe(.081,.035,.050),.010,.0095),cap(m,pe(.081,.035,.050),pe(.083,-.022,.046),.0095,.007),cap(m,pe(.083,-.022,.046),pe(.076,-.068,.048),.007,.002)]
        fr=[cap(p,pe(.018+.004*i,.108,.052),pe(-.02-.018*i,.083-.006*i,.090-.010*i),.0125,.0095) for i in range(4)]+[cap(p,pe(.022,.108,.052),pe(.055,.074,.074),.0125,.009)]
        o['hair']=(su(.007,np.maximum(hc,line-y),*tail,*st,*lock,*fr),HAIR);o['tie']=(ring(p,pe(0,.118,-.106),(0,.35,-1),.029,.0075),GOLD)
        fc=pe(.074,.088,-.030);nn=N([.80,.42,.25]);nn/=np.linalg.norm(nn);u=np.cross(nn,(0,1,0));u/=np.linalg.norm(u);vv=np.cross(nn,u)
        o['petal']=(su(.004,*[ell(p,fc+nn*.010+(u*np.cos(a)+vv*np.sin(a))*.022,(.0165,.0165,.0165)) for a in np.arange(5)*1.2566]),(.86,.10,.16));o['stamen']=(cap(p,fc+nn*.014,fc+nn*.040,.004,.0055),(.95,.72,.2))
    else:
        # short sides, long textured top swept across the forehead
        cl=.0014*np.sin(an*38+y*25)+.001*np.sin(an*71-y*40);hc=ell(p,pe(0,.044,-.02),(.0868,.094,.1035))-cl
        line=.066-np.clip(-q[...,2]*1.6+.02,0,.112)-.036*np.exp(-((np.abs(an)-1.30)/.20)**2)
        st=[]
        for i in range(30):
            u=r3.rand();v=i/29;x0=-.052+.03*r3.rand()-.0*v;z0=.062-.135*v;y0=.103-.9*max(0,abs(z0+.02)-.02)**1.25;ln=.075+.03*r3.rand();x1=x0+ln;z1=z0+.030*(1-v)+.012*(r3.rand()-.5);rise=.010*(1-v)+.007*u
            A=pe(x0,y0,z0);M=pe((x0+x1)/2,y0+rise+.012,(z0+z1)/2+.01*(1-v));E=pe(x1,y0-.012-.018*(1-v)*u-.25*max(0,x1-.03),z1);st+= [cap(p,A,M,.017,.017),cap(p,M,E,.017,.0035)]
        for i,x in enumerate((-.050,-.030,-.008,.014)): st+= [cap(p,pe(x,.108,.058),pe(x+.024,.103,.092-abs(x)*.25),.0145,.0125),cap(p,pe(x+.024,.103,.092-abs(x)*.25),pe(x+.050,.066+.007*(i%2),.094-abs(x+.04)*.38),.0125,.003)]
        o['hair']=(su(.006,np.maximum(hc,line-y),*st),HAIR)
    return o
def mesh(fn,lo,hi,s):
    """Each material is meshed on its own, so its edges stay clean; faces buried inside another part are dropped."""
    ax=[np.arange(a,b,s,dtype='f4') for a,b in zip(lo,hi)];P=np.stack(np.meshgrid(*ax,indexing='ij'),-1);A=fn(P);O=[];base=0;e=s*.6
    for name,(f,color) in A.items():
        if f.min()>=0: continue
        v,t,_,_=marching_cubes(f.astype('f4'),0,spacing=(s,)*3);v=(v+N(lo)).astype('f4');F=lambda q:fn(q)[name][0]
        n=np.stack([F(v+N(d)*e)-F(v-N(d)*e) for d in np.eye(3)],-1);n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9
        r=fn(v);oth=np.minimum.reduce([x[0] for k,x in r.items() if k!=name]);t=t[(oth[t]>-.028).any(1)]
        u,t=np.unique(t,return_inverse=True);t=t.reshape(-1,3);v,n=v[u],n[u];O.append((v,n,np.tile(N(color),(len(v),1)),np.full(len(v),name),t+base));base+=len(v)
    return [np.concatenate(q) for q in zip(*O)]
v,n,c,k,t=mesh(body,(-.62,-.01,-.2),(.62,1.485,.22),.0074)
v2,n2,c2,k2,t2=mesh(head,(-.125,1.35 if GIRL else 1.43,-.25 if GIRL else -.15),(.125,1.80,.14),.0036)
y=v[:,1]
sh=k=='shorts'
if not GIRL: c[sh&(y<.575)&(y>.555)]=GOLD
h0=k2=='hair';ss=np.sin(np.arctan2(v2[:,0],v2[:,2]+.02)*31+v2[:,1]*70);c2[h0]*=(1+.32*ss[h0])[:,None]
def tint(v,c,k):
    m=k=='skin';f=1+.10*np.sin(v[:,1]*9+1)*0;c[m]*=f if np.isscalar(f) else f[m,None]
tint(v,c,k);h=k2=='skin';ck=np.exp(-(((np.abs(v2[:,0])-.048)/.02)**2+((v2[:,1]-1.572)/.018)**2))*(v2[:,2]>.04);c2[h]=c2[h]*(1-ck[h,None]*.3)+N([.72,.30,.22])*ck[h,None]*.3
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
hr=np.concatenate([np.zeros(len(v),bool),np.isin(k2,['hair','tie'])]);W[hr]=1e-9;W[hr,names.index('head')]=1
kn=np.concatenate([k,k2]);W[:, :]=W
o=np.argsort(-W,1)[:,:4];w=np.take_along_axis(W,o,1);w/=w.sum(1,keepdims=True)
wq=np.round(w*255).astype(int);wq[:,0]+=255-wq.sum(1) # weights must add up exactly, or points jump
out=[V.astype('<f4').tobytes(),TT.astype('<u4').tobytes(),np.round(NN*127).astype('i1').tobytes(),np.round(np.clip(CC,0,1)*255).astype('u1').tobytes(),o.astype('u1').tobytes(),wq.astype('u1').tobytes()]
meta={'v':len(V),'t':len(TT),'bones':[[b,names.index(PAR[b]) if PAR[b] else -1]+[float(q) for q in (N(J[b])-(N(J[PAR[b]]) if PAR[b] else 0))] for b in names]}
json.dump(meta,open(f'../public/data/{OUT}.json','w'));d=gzip.compress(b''.join(out),9,mtime=0);open(f'../public/data/{OUT}.bin','wb').write(d);print(len(d)//1024,'KB',len(TT))
