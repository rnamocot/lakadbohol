"""Builds John and Mary from Blender Studio's CC0 Human Base Meshes: python people.py boy|girl
   tools/raw/ch/<who>.npz (exported by people_export.py in Blender) -> ../public/data/<hero|girl>.bin .json .webp"""
import sys,json,gzip
import numpy as np
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter,map_coordinates
from skimage.measure import marching_cubes
from PIL import Image
N=np.array;W='girl' if 'girl' in sys.argv else 'boy';G=W=='girl';FK='folk' in sys.argv;SW='swim' in sys.argv;OUT=('folkw' if G else 'folkm')+('s' if SW else '') if FK else 'girl' if G else 'hero';GS=1.75 if FK else 1.;R=np.random.RandomState(7);OY=-.0385 if G else 0.
unit=lambda a:a/(np.linalg.norm(a,axis=-1,keepdims=True)+1e-9)
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def cap(p,a,b,r0,r1):
    a,b=N(a,float),N(b,float);d=b-a;t=np.clip(((p-a)@d)/(d@d),0,1);return np.linalg.norm(p-a-t[...,None]*d,axis=-1)-(r0+(r1-r0)*t)
def ell(p,c,r): q=(p-N(c))/N(r);k=np.linalg.norm(q,axis=-1);return (k-1)*min(r)*np.where(k<1,1,1)
def su(k,*a):
    d=a[0]
    for b in a[1:]: h=np.clip(.5+.5*(b-d)/k,0,1);d=b+(d-b)*h-k*h*(1-h)
    return d
def noise(p,f,seed=0):
    r=np.random.RandomState(seed);g=r.rand(32,32,32);return map_coordinates(g,(np.asarray(p).reshape(-1,3)*f+7.3).T,order=1,mode='grid-wrap').reshape(np.shape(p)[:-1])
# ---- skeletons: J is the game's, S is where the same joints sit in the base mesh
J={'hips':(0,.95,0),'spine':(0,1.06,0),'chest':(0,1.22,-.005),'neck':(0,1.44,-.012),'head':(0,1.515,0)};PAR={'hips':None,'spine':'hips','chest':'spine','neck':'chest','head':'neck'}
if G: S={'hips':(0,.93,0),'spine':(0,1.03,0),'chest':(0,1.18,-.005),'neck':(0,1.375,-.002),'head':(0,1.452,.012)};A=[(.165,1.335,-.01),(.234,1.078,-.029),(.328,.887,.018)];K=[(.088,.875,0),(.104,.47,-.004),(.123,.085,-.027)]
else: S={'hips':(0,.945,0),'spine':(0,1.05,0),'chest':(0,1.21,-.005),'neck':(0,1.415,-.004),'head':(0,1.49,.012)};A=[(.172,1.372,-.012),(.270,1.122,-.007),(.362,.915,.050)];K=[(.092,.90,.008),(.131,.48,-.006),(.174,.085,-.048)]
for q,sd in((1,'L'),(-1,'R')):
    for n,p,j,s in(('arm','chest',(.172,1.385,-.01),A[0]),('fore','arm'+sd,(.36645,1.19055,-.01),A[1]),('hand','fore'+sd,(.53969,1.01731,-.01),A[2])): J[n+sd]=(j[0]*q,)+j[1:];S[n+sd]=(s[0]*q,)+s[1:];PAR[n+sd]=p
    for n,p,j,s in(('thigh','hips',(.092,.90,0),K[0]),('shin','thigh'+sd,(.10,.495,.008),K[1]),('foot','shin'+sd,(.103,.09,-.015),K[2])): J[n+sd]=(j[0]*q,)+j[1:];S[n+sd]=(s[0]*q,)+s[1:];PAR[n+sd]=p
names=['hips','spine','chest','neck','head','armL','foreL','handL','thighL','shinL','footL','armR','foreR','handR','thighR','shinR','footR']
NM17=list(names);J={k:N(v,float) for k,v in J.items()};S={k:N(v,float) for k,v in S.items()}
def ends(X):
    e={'hips':X['hips']-N([0,.05,0]),'spine':X['chest'],'chest':X['neck']-N([0,.03,0]),'neck':X['head'],'head':X['head']+N([0,.17,.0])}
    for s in'LR': e['arm'+s]=X['fore'+s];e['fore'+s]=X['hand'+s];e['hand'+s]=X['hand'+s]+unit(X['hand'+s]-X['fore'+s])*.15;e['thigh'+s]=X['shin'+s];e['shin'+s]=X['foot'+s];e['foot'+s]=X['foot'+s]+N([0,-.05,.12])
    return e
SE,JE=ends(S),ends(J)
def weights(V,X,E):
    names=NM17;D=np.stack([np.maximum(cap(V,X[b],E[b],0,0),.004) for b in names],1);x,y=V[:,0],V[:,1]
    for i,b in enumerate(names):
        if b[-1] in'LR':
            q=1 if b[-1]=='L' else -1;D[:,i]+=np.clip(-x*q,0,1)*4
            if b[:3] in('arm','for','han'): D[:,i]+=np.clip(X['armL'][0]-.035-x*q,0,1)*1.6
            if b[:2]=='th': D[:,i]+=np.clip(y-X['thighL'][1]-.03,0,1)*1.2
        elif b in('spine','chest','hips'): D[:,i]=np.maximum(D[:,i]-.05,.01)+np.where(np.abs(x)>.24,1,0)*(y>.7)
    w=1/D**4.5;hd=ss(X['neck'][1]+.02,X['head'][1]+.03,y+.25*np.clip(.02-V[:,2],-.1,.05));up=(y>X['neck'][1]+.0)&(np.abs(x)<.13);t=ss(X['neck'][1]-.03,X['neck'][1]+.03,y)
    w/=w.sum(1,keepdims=True);h=np.zeros_like(w);h[:,names.index('head')]=hd;h[:,names.index('neck')]=1-hd;k=np.where(np.abs(x)<.13,t,0)[:,None];return w*(1-k)+h*k
HS=1.055 # a slightly larger head reads younger
def bone(b):
    a,e,a2,e2=S[b],SE[b],J[b],JE[b];d,d2=e-a,e2-a2;l,l2=np.linalg.norm(d),np.linalg.norm(d2);u,u2=d/l,d2/l2
    if b in('hips','spine','chest','neck','head') : M=np.eye(3)*(HS if b=='head' else 1.);M[1,1]=HS if b=='head' else l2/l if b!='hips' else 1.
    elif b[:4] in('hand','foot'): M=None
    else:
        c=np.cross(u,u2);k=u@u2;X=N([[0,-c[2],c[1]],[c[2],0,-c[0]],[-c[1],c[0],0]]);Q=np.eye(3)+X+X@X/(1+k);M=Q@(np.eye(3)+(l2/l-1)*np.outer(u,u))
    return M
MB={b:bone(b) for b in names}
for s in'LR':
    for h,f in(('hand','fore'),): 
        u=unit(SE[f+s]-S[f+s]);u2=unit(JE[f+s]-J[f+s]);c=np.cross(u,u2);k=u@u2;X=N([[0,-c[2],c[1]],[c[2],0,-c[0]],[-c[1],c[0],0]]);MB[h+s]=np.eye(3)+X+X@X/(1+k)
    MB['foot'+s]=np.eye(3)
def warp(V,w): return sum(w[:,i:i+1]*((V-S[b])@MB[b].T+J[b]) for i,b in enumerate(NM17))
def headwarp(V): return (V-S['head'])*HS+J['head']
# ---- fingers: two joints per hand, found from the shape of the hand itself
# ---- base mesh and a younger, softer face
d=np.load(f'raw/ch/{W}.npz');V0=d['v'].astype(float);T0=d['t'];UV0=d['tuv'].astype(float);EC=d['eyeL'].mean(0).astype(float);ER=.012;ES=1.12 if G else 1.09
LIP=(1.466,.0255,.0095,.0105) if G else (1.502,.0305,.0085,.0110) # mouth line, half width, height above and below
CH=1.428 if G else 1.465
def morph(V):
    V=V.copy();x,y,z=V.T;f=ss(.02,.07,z)*(y>CH-.04)
    for q in(1,-1): c=EC*N([q,1,1]);r=np.linalg.norm(V-c,axis=1);k=(1-ss(.012,.036,r))[:,None]*(ES-1);V+=(V-c)*N([1,1,.75])*k
    ax=np.abs(x);jaw=1-ss(CH+.012,CH+.085,y);V[:,0]*=1-(.055 if G else .050)*jaw*f;V[:,1]+=.0045*f*(1-ss(CH,CH+.03,y))
    ny=1.498+0 if G else 1.536;V[:,2]-=.0032*np.exp(-((y-ny-.028)/.014)**2-(x/.013)**2)*f;V[:,2]-=.0022*np.exp(-((y-ny)/.012)**2-(x/.014)**2)*f;V[:,1]+=.0018*np.exp(-((y-ny)/.011)**2-(x/.016)**2)*f
    c=np.exp(-((ax-LIP[1])/.010)**2-((y-LIP[0])/.012)**2)*f;V[:,1]+=.0030*c;V[:,0]+=np.sign(x)*.0008*c
    if not G: V[:,2]-=.0028*np.exp(-((y-1.594)/.010)**2)*ss(.06,.11,z)
    if 1: V[:,1]+=(.0030 if G else .0012)*np.exp(-((ax)/(LIP[1]*.85))**4)*ss(LIP[0]+.0008,LIP[0]-.0008,y)*ss(LIP[0]-.030,LIP[0]-.006,y)*ss(.10,.13,z)
    lp=np.exp(-((y-LIP[0])/.012)**2-(ax/.022)**2)*f;V[:,1]+=(y-LIP[0])*lp*(.10 if G else .06)
    V[:,2]+=.0016*np.exp(-((ax-.043)/.016)**2-((y-(1.505 if G else 1.541))/.016)**2)*f
    return V
def normals(V,T): n=np.zeros_like(V);c=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]);[np.add.at(n,T[:,i],c) for i in range(3)];return unit(n)
N0=normals(V0,T0);W0=weights(V0,S,SE);VM=morph(V0);VW=warp(VM,W0);NW=normals(VW,T0)
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
FIST={};NPZ=d
def rotv(a,b): # smallest rotation from a to b
    a,b=unit(a),unit(b);c=np.cross(a,b);d=a@b;K=N([[0,-c[2],c[1]],[c[2],0,-c[0]],[-c[1],c[0],0]]);return np.eye(3)+K+K@K/(1+d)
def rota(ax,t): ax=unit(ax);K=N([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]]);return np.eye(3)+np.sin(t)*K+(1-np.cos(t))*K@K
def quat(R): w=np.sqrt(max(0,1+np.trace(R)))/2;return [(R[2,1]-R[1,2])/4/w,(R[0,2]-R[2,0])/4/w,(R[1,0]-R[0,1])/4/w,w]
for s,sd in(('L',1),('R',-1)):
    hi=names.index('hand'+s);u=unit(J['hand'+s]-J['fore'+s]);on=(W0[:,hi]>.3)&(VW[:,0]*sd>.35);ix=np.where(on)[0];mp=-np.ones(len(VW),int);mp[ix]=np.arange(len(ix));P_=VW[ix]
    # weld the seams, then measure the way along the skin from the wrist: every fingertip is a far end
    _,wl=np.unique(np.round(P_,5),axis=0,return_inverse=True);wl=wl.ravel();nw=wl.max()+1;Pw=np.zeros((nw,3));Pw[wl]=P_;tt=mp[T0];tt=wl[tt[(tt>=0).all(1)]];e=np.concatenate([tt[:,[0,1]],tt[:,[1,2]],tt[:,[2,0]]]);e=np.concatenate([e,e[:,::-1]]);e=np.unique(e[e[:,0]!=e[:,1]],axis=0);gr=coo_matrix((np.linalg.norm(Pw[e[:,0]]-Pw[e[:,1]],axis=1),(e[:,0],e[:,1])),(nw,nw)).tocsr()
    t=(Pw-J['hand'+s])@u;gd=dijkstra(gr,indices=np.where(np.abs(t-t.min())<.012)[0]).min(0);gd[~np.isfinite(gd)]=0
    par=-np.ones(nw,int);top={};size={};done=[]
    def fd(a):
        while par[a]!=a: par[a]=par[par[a]];a=par[a]
        return a
    mem={};nb=[[] for _ in range(nw)]
    for a,b in e: nb[a].append(b)
    for a in np.argsort(-gd):
        par[a]=a;top[a]=a;mem[a]=[a]
        for b in nb[a]:
            if par[b]<0: continue
            ra,rb=fd(a),fd(b)
            if ra==rb: continue
            if gd[top[ra]]<gd[top[rb]]: ra,rb=rb,ra
            if gd[top[rb]]-gd[a]>.022: done.append((top[rb],gd[a],list(mem[rb])))
            par[rb]=ra;mem[ra]+=mem.pop(rb)
    F_=sorted(done,key=lambda q:-(gd[q[0]]-q[1]))[:4];used={q[0] for q in F_};r=fd(int(np.argmax(gd)));tp=int(np.argmax(gd));lv=max(q[1] for q in F_ if np.linalg.norm(Pw[q[0]]-Pw[tp])<.05);co=[k for k in mem[r] if gd[k]>lv];g2=gr[co][:,co];from scipy.sparse.csgraph import connected_components as cc_
    lab=cc_(g2)[1];co=[k for k,l in zip(co,lab) if l==lab[co.index(tp)]];F_.append((tp,lv,co));assert len(F_)==5,len(F_)
    G_=[]
    for tip,web,m in F_: m=N(m);L_=gd[tip]-web;base=Pw[m[(gd[m]<web+.25*L_)]].mean(0);en=Pw[m[gd[m]>gd[tip]-.2*L_]].mean(0);G_.append(dict(tip=Pw[tip],L=L_,base=base,d=unit(en-base),m=m,g=gd[tip]))
    th=min(range(5),key=lambda k:G_[k]['g']);TH=G_.pop(th);md=unit(sum(g['d'] for g in G_));_,_,vt=np.linalg.svd(N([g['base'] for g in G_])-np.mean([g['base'] for g in G_],0));l0=vt[0]-(vt[0]@md)*md;l0=unit(l0);
    if l0@(TH['base']-np.mean([g['base'] for g in G_],0))<0: l0=-l0
    pn=unit(np.cross(md,l0));ref=N([0,0,-1.]) if s=='L' else N([0,0,1.])
    if np.cross(md,pn)@ref<0: pn=-pn # the way the palm looks
    # curling turns md towards pn
    G_.sort(key=lambda g:-(g['base']@l0));fg=[('t',TH)]+list(zip('imrp',G_));mm=np.zeros((len(ix),5));JJ=[]
    for k,(nm,g) in enumerate(fg):
        L_=g['L'];d=g['d'];fr=(-.30,.32,.68) if k else (-.62,.10,.55);pt=[g['base']+d*(L_*(f-.1)) for f in fr]
        if not k: pt[0]=.55*pt[0]+.45*(J['hand'+s]+u*.022+l0*.012)
        JJ.append(pt);cap_=cap(P_,pt[0],g['tip'],0,0);mm[:,k]=np.exp(-(cap_/(.0075 if k else .0085))**2);own=np.isin(wl,g['m']);mm[own]=0;mm[own,k]=1
    for k,(nm,g) in enumerate(fg): own=np.isin(wl,g['m']);mm[own]=0;mm[own,k]=1
    mm/=np.maximum(mm.sum(1,keepdims=True),1e-9);hw=W0[ix,hi].copy();W0=np.concatenate([W0,np.zeros((len(W0),15))],1);left=np.ones(len(ix))
    for k,(nm,g) in enumerate(fg):
        pt=JJ[k];dd=[unit(pt[1]-pt[0]),unit(pt[2]-pt[1]),unit(g['tip']-pt[2])];c_=len(names)
        a=[mm[:,k]*ss(-w_,w_,(P_-p_)@d_) for p_,d_,w_ in zip(pt,[dd[0],unit(dd[0]+dd[1]),unit(dd[1]+dd[2])],(.012,.006,.005))];a[1]=np.minimum(a[1],a[0]);a[2]=np.minimum(a[2],a[1])
        for q_ in range(3): W0[ix,c_+q_]=hw*(a[q_]-(a[q_+1] if q_<2 else 0));b_=f'{nm}{q_}{s}';names.append(b_);J[b_]=pt[q_];PAR[b_]='hand'+s if q_==0 else f'{nm}{q_-1}{s}'
        left-=a[0]
        if k: ax=np.cross(md,pn);ds=rotv(g['d'],unit(md*.985+pn*(g['d']@pn)+l0*(1.5-(k-1))*-.0));R_=[rota(ax,1.38+.05*k)@ds,rota(ax,1.72),rota(ax,1.02)]
        else:
            tg=[unit(.72*md+.52*pn+.42*l0),unit(.62*md+.62*pn-.30*l0),unit(.10*md+.42*pn-.90*l0)];ac=np.eye(3);R_=[]
            for d_,g_ in zip(dd,tg): r_=rotv(ac@d_,g_)@ac;R_.append(ac.T@r_);ac=r_
        for q_ in range(3): FIST[f'{nm}{q_}{s}']=quat(R_[q_])
    W0[ix,hi]=hw*np.clip(left,0,1)
    print(W,s,'fingers',[round(float(g['L'])*1000) for _,g in fg])
d=NPZ;NB=len(names);pad=lambda w:np.concatenate([w,np.zeros((len(w),NB-w.shape[1]))],1) if w.shape[1]<NB else w;names17=names[:17]
til=np.floor(UV0.mean(1)).astype(int)
# ---- palette and atlas
sr=lambda c:np.where(N(c)<=.0031308,N(c)*12.92,1.055*np.maximum(N(c),1e-6)**(1/2.4)-.055)
STY=2;SKIN=N([.80,.585,.455]) if G else N([.735,.52,.39]);HAIR=N([.150,.105,.085]) if G else N([.105,.085,.078])
TOP=N([.90,.47,.38]) if G else N([.10,.47,.48]);BOT=N([.20,.29,.41]) if G else N([.235,.235,.26]);CREAM=N([.95,.90,.78]);GOLD=N([.86,.64,.24])
AT=2048;tex=np.ones((AT,AT,3));O=[];KEEP=[];REP=[]
TAG='x'
def add(V,T,uv,w,n,c=(1,1,1)): O.append((V,T,uv,pad(w),n,np.tile(N(c,float),(len(V),1)) if np.ndim(c)==1 else c));KEEP.append(TAG)
def raster(P2,T,A,w,h):
    """Fills a w x h image with the attribute A interpolated over triangles whose corners sit at P2 (pixels)."""
    im=np.full((h,w,A.shape[1]),np.nan)
    for a,b,c in T:
        p=P2[[a,b,c]];x0,y0=np.maximum(np.floor(p.min(0)-1),0).astype(int);x1,y1=np.minimum(np.ceil(p.max(0)+1),[w-1,h-1]).astype(int)
        if x1<x0 or y1<y0: continue
        X,Y=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1));e=p[1]-p[0];f=p[2]-p[0];D=e[0]*f[1]-e[1]*f[0]
        if abs(D)<1e-9: continue
        gx,gy=X-p[0,0],Y-p[0,1];u=(gx*f[1]-gy*f[0])/D;v=(gy*e[0]-gx*e[1])/D;m=(u>-.35)&(v>-.35)&(u+v<1.35) if x1-x0<8 else (u>-.05)&(v>-.05)&(u+v<1.05)
        im[Y[m],X[m]]=A[a]*(1-u-v)[m][:,None]+A[b]*u[m][:,None]+A[c]*v[m][:,None]
    return im
def fill(im):
    from scipy.ndimage import distance_transform_edt
    b=np.isnan(im[...,0]);i=distance_transform_edt(b,return_distances=False,return_indices=True);return im[tuple(i)]
def corner(T,uv): # one vertex per distinct (vertex, uv)
    k=np.concatenate([T.reshape(-1,1),np.round(uv.reshape(-1,2)*65535)],1);u,i,inv=np.unique(k,axis=0,return_index=True,return_inverse=True);return u[:,0].astype(int),uv.reshape(-1,2)[i],inv.reshape(-1,3)
HZ=[-.07,-.02,.004,.010,.020,.044,.049,.058,.070,.084,.100,.125,.140,.16];HY=[1.478,1.488,1.515,1.556,1.586,1.584,1.542,1.548,1.578,1.601,1.624,1.638,1.642,1.65] if G else [1.478,1.488,1.515,1.556,1.586,1.584,1.548,1.556,1.588,1.612,1.636,1.649,1.653,1.66]
def scalp(p): return p[...,1]-np.interp(p[...,2],HZ,HY)-OY-(.004*np.cos(p[...,0]*90) if not G else 0)
def face(p):
    ax,y,z=np.abs(p[...,0]),p[...,1],p[...,2];q=np.stack([ax,y,z],-1);c=np.tile(SKIN,ax.shape+(1,)).astype(float);g=lambda cx,cy,sx,sy:np.exp(-((ax-cx)/sx)**2-((y-cy)/sy)**2)*ss(.03,.07,z)
    def mix(m,col): c[...]=c*(1-m[...,None])+N(col)*m[...,None]
    n=noise(q,60,1)*.5+noise(q,150,2)*.3+noise(q,420,3)*.2;c*=(1+(n-.5)*.075)[...,None];ny=1.498 if G else 1.536
    red=SKIN*N([1.05,.78,.74]);mix(.20*g(.047,ny-.002,.018,.014)+(.06 if G else 0)*g(.05,ny+.004,.02,.012),red);mix(.16*g(0,ny,.013,.010),red);mix(.45*((ax>.077)&(z<.07)&(y>1.47+OY)),red)
    mix(.20*g(EC[0],EC[1]-.0125,.013,.0045),SKIN*N([.80,.66,.66]));mix(.28*g(EC[0],EC[1]+.0085,.015,.005),SKIN*N([.80,.65,.60])) # under-eye, lid
    mix(.22*ss(CH+.02,CH-.03,y)*ss(.0,.08,z)*(ax<.07),SKIN*.72);mix(.55*np.exp(-((ax-.0095)/.0045)**2-((y-(ny-.0095))/.0032)**2)*(z>.12),SKIN*.42)
    # lips
    L,wd,up,lo=LIP;t=np.clip(ax/wd,0,1);top=L+up*(1-t**1.7)*(1-.22*np.exp(-(ax/.0035)**2))+.0004;bot=L-lo*np.sqrt(np.clip(1-t**2.2,0,1));m=ss(-.0012,.0012,np.minimum(top-y,y-bot))*(ax<wd)*(z>.10);col=N([.76,.40,.37]) if G else N([.68,.43,.37]);col=col*(1+(noise(q*N([5,1,1]),260,5)[...,None]-.5)*.12);c[...]=c*(1-.82*m[...,None])+col*.82*m[...,None]
    mix(.75*np.exp(-((y-L-.0003)/.0011)**2)*(ax<wd+.001)*(z>.10),N([.30,.13,.12]))
    # lash line along the lids, and the wet inner corner
    r=np.linalg.norm(q-EC,axis=-1);lid=(1-ss(ER+.0004,ER+(.0024 if G else .0017),r))*(z>EC[2]);mix(.95*lid*ss(-.0025,.0015,y-EC[1])*ss(EC[0]-.0165,EC[0]-.010,ax),N([.10,.065,.055]));mix(.35*lid*(1-ss(-.0025,.0015,y-EC[1])),N([.42,.24,.20]));cr=np.exp(-((np.hypot((ax-EC[0])*.78,y-EC[1]+.002)-.0128)/.0009)**2)*(y>EC[1]+.004)*(z>.09);mix(.45*cr,SKIN*.52)
    # brows: short painted hairs following an arch
    x0,x1=.0125,.0545;s=np.clip((ax-x0)/(x1-x0),0,1);by=(1.5535 if G else 1.5895)+.0062*np.sin(np.clip(s*1.25,0,1)*np.pi*.55)-.0055*ss(.62,1,s);th=(.0027 if G else .0047)*(1-.72*ss(.45,1,s))*ss(-.03,.16,s);dy=(y-by)/np.maximum(th,1e-4);st=np.sin((ax*1.0-(y-by)*(.55+1.2*s))*3600+noise(q,300,9)*9)*.5+.5;b=ss(1.25,.25,np.abs(dy))*(ax>x0-.001)*(ax<x1+.001)*(z>.06);mix(b*(.62+.38*st),HAIR*.9)
    # stubble-soft hairline under the hair
    h=scalp(q);mix(.97*ss(-.0045,.006,h+(noise(q*N([1,.3,1]),700,11)-.5)*.009),HAIR*.75)
    return np.clip(c,0,1)
# head and neck, one painted half used on both sides
hd=(til[:,0]==0)&((til[:,1]==0)|(til[:,1]==2));hl=hd&(til[:,1]==2);uvh=UV0-np.floor(UV0.mean(1))[:,None,:];i,uv,t=corner(T0[hl],uvh[hl]);im=raster(uv*1023,t,V0[i],1024,1024);fim=im;hp=lambda:tex.__setitem__((slice(0,1024),slice(0,1024)),fill(np.where(np.isnan(fim[...,:1]),np.nan,face(np.nan_to_num(fim)))));REP.append(hp);hp();uvh=uvh*1023.5/2048
# plain skin for the rest
q=np.stack(np.meshgrid(np.arange(512)/512.,np.arange(512)/512.,[.3],indexing='ij'),-1)[:,:,0];n=noise(q,20,1)*.4+noise(q,60,2)*.35+noise(q,150,3)*.25;sk=lambda n=n:tex.__setitem__((slice(0,512),slice(1536,2048)),SKIN*(1+(n-.5)[...,None]*.07));REP.append(sk);sk()
ps=lambda p:np.stack([.76+np.clip(np.abs(p[...,0]),0,1)*.22,.01+np.clip(p[...,1]/1.8,0,1)*.22],-1)
arm=unit(A[1] - N(A[0])) if 0 else unit(N(A[1])-N(A[0]));a2=unit(J['foreL']-J['armL'])
def sleeve(p): q=np.stack([np.abs(p[...,0]),p[...,1],p[...,2]],-1)-J['armL'];h=q@a2;return np.where(np.linalg.norm(q-h[...,None]*a2,axis=-1)<.098,h,-.2)
NK=N([0,1.470,.030]) if not G else N([0,1.468,.034]);neckd=lambda p:np.linalg.norm((p-NK)*N([1.,.80,.92]),axis=-1)-(.082 if G else .076)
SL=.125 if G else .155;HEM=.925 if G else .90;LEG=.115 if G else .52
if SW: SL,HEM,LEG=(.0,1.10,.775) if G else (.155,.90,.56) # a sporty two-piece, or board shorts
WAIST=(.945 if SW else HEM+.028) if G else HEM+.028
body=(~hd)&(til[:,0]!=1)|((til[:,0]==1)&(til[:,1]%2==1));vis=np.zeros(len(VW),bool);vis|=neckd(VW)<.022;vis|=(sleeve(VW)>SL-.03)&(np.abs(VW[:,0])>.2)&(VW[:,1]>.7)
if not G: vis|=(VW[:,1]<LEG+.04)&(VW[:,1]>.125)
if SW:
    ax0,y0_=np.abs(VW[:,0]),VW[:,1];vis[:]=True;vis&=~((y0_>LEG+.05)&(y0_<WAIST-.03)&(ax0<.19)&(W0[:,[5,6,7,11,12,13]].sum(1)<.2))
    if G: vis&=~((y0_>HEM+.03)&(y0_<1.27)&(sleeve(VW)<-.02))
keep=body&(til[:,0]!=4)&vis[T0].all(1)
def skinpart(m,uv):
    i,u,t=corner(T0[m],uv);x=VW[i];c=np.ones((len(i),3));hand=W0[i][:,[7,13]+list(range(17,NB))].sum(1)
    if uv is not uvh[hd]: tip=ss(.09,.17,np.linalg.norm(np.stack([np.abs(x[:,0]),x[:,1],x[:,2]],-1)-J['handL'],axis=1))*hand;c*=1-tip[:,None]*N([0,.10,.10])
    add(x,t,u,W0[i],NW[i],c)
skinpart(hd,uvh[hd]);mb=(til[:,0]==1)&(til[:,1]%2==0);bi=np.unique(T0[mb]);bm=np.full(len(V0),-1);bm[bi]=np.arange(len(bi));add(VW[bi],bm[T0[mb]],np.tile(N([[1500/2048,800/2048]]),(len(bi),1)),W0[bi],NW[bi],(.10,.025,.022));skinpart(keep,ps(VW[T0[keep]]))
# eyes
yy,xx=np.mgrid[0:256,0:256];ex,ey=(xx-127.5)/127.5,(127.5-yy)/127.5;r=np.hypot(ex,ey);an=np.arctan2(ey,ex);e=np.ones((256,256,3))*N([.93,.915,.90]);e*=(1-.30*ss(.45,.95,r))[...,None]*(1-N([0,.05,.05])*ss(.5,.9,np.abs(ex))[...,None]);fib=.5+.5*np.sin(an*41+np.sin(an*17)*2);IR=.53
ir=N([.33,.185,.095])*(.62+.55*fib*ss(.18,.42,r)+.35*ss(-.1,-.5,ey))[...,None];k=ss(IR+.03,IR-.03,r)[...,None];ir=ir*(1-.75*ss(IR-.13,IR,r))[...,None];e=e*(1-k)+ir*k;k=ss(.235,.205,r)[...,None];e=e*(1-k)+N([.02,.015,.015])*k;e*=(1-.38*ss(.15,.55,ey))[...,None]
for cx,cy,rr,o in((.17,.20,.095,1.),(-.20,-.22,.05,.45)): k=ss(rr+.03,rr-.03,np.hypot(ex-cx,ey-cy))[...,None]*o;e=e*(1-k)+k
tex[512:768,1280:1536]=np.clip(e,0,1)
for s,q in(('L',1),('R',-1)):
    v=d['eye'+s].astype(float);c=v.mean(0);u=np.clip((v-c)[:,:2]/ER,-1,1);uv=np.stack([(1280+128+u[:,0]*126)/2048,(512+128-u[:,1]*126)/2048],1);v=c+(v-c)*ES*N([1,1,.985]);t=d['eyet'];f=(v[t].mean(1)-c)[:,2]>-.002;w=np.zeros((len(v),17));w[:,4]=1;v=headwarp(v);add(v,t[f],uv,w,normals(v,t))
# upper lashes
if not FK:
    for q in(1,-1):
        for k in range(26 if G else 18):
            s=k/(25 if G else 17);x=(-.0098+.0215*s)*ES;yy_=(.0052*np.sqrt(max(0,1-((x-.0006)/.0128)**2))+.0004)*ES;zz=np.sqrt(max(1e-9,(ER*ES)**2-x*x-yy_*yy_))+.0006;b=EC+N([x,yy_,zz]);ln=(.0050 if G else .0030)*(.55+.6*s);dr=unit(N([.55*(s-.30),.62,.75]));a=b+dr*ln+N([0,ln*.25,0]);wd=N([.00042,0,0]);v=N([b-wd,b+wd,a]);v[:,0]*=q;v=headwarp(v);t=N([[0,1,2],[0,2,1]]);w=np.zeros((3,17));w[:,4]=1;add(v,t,np.tile(N([[1500/2048,800/2048]]),(3,1)),w,np.tile(unit(N([[0,.5,1.]])),(3,1)),(.012,.008,.007))
def clip(V,T,g,*A):
    """Cuts the mesh where g crosses 0, keeping g<0, with new points exactly on the edge."""
    V=list(V);A=[list(a) for a in A];g=list(g);E={};o=[]
    def mid(a,b):
        k=(min(a,b),max(a,b))
        if k not in E:
            t=g[a]/(g[a]-g[b]);E[k]=len(V);V.append(V[a]+(V[b]-V[a])*t);g.append(0.);[x.append(x[a]+(x[b]-x[a])*t) for x in A]
        return E[k]
    for a,b,c in T:
        s=[g[a]<0,g[b]<0,g[c]<0];k=sum(s)
        if k==3: o.append((a,b,c))
        elif k:
            while not(s[0] and (k==1 or not s[2])): a,b,c=b,c,a;s=s[1:]+s[:1]
            if k==1: o.append((a,mid(a,b),mid(a,c)))
            else: x,y=mid(b,c),mid(a,c);o+=[(a,b,x),(a,x,y)]
    return N(V),N(o),[N(a) for a in A]
TAG='hair'
# ---- hair: many tapered locks laid along the head
sc=hd&(scalp(V0)[T0].min(1)>-.002)&~((np.abs(V0[T0].mean(1)[:,0])>.074)&(V0[T0].mean(1)[:,1]<1.582+OY));tree=cKDTree(V0[hdv:=np.unique(T0[hd])]);sv,sn=V0[hdv],N0[hdv]
def surf(p,h):
    dd,i=tree.query(p,k=6);w=1/(dd+1e-4);w/=w.sum(-1,keepdims=True);n=unit((sn[i]*w[...,None]).sum(-2));c=(sv[i]*w[...,None]).sum(-2);return p-n*(((p-c)*n).sum(-1,keepdims=True)-h),n
tc=T0[hd];g_=-(scalp(V0)-(.0045 if G else .003));g_=np.where((np.abs(V0[:,0])>.074)&(V0[:,1]<1.582+OY)&(V0[:,2]>.012),.01,g_)
i=np.unique(tc);m=np.full(len(V0),-1);m[i]=np.arange(len(i));cv,ct,(cn,ch)=clip(V0[i],m[tc],g_[i],N0[i],scalp(V0[i])[:,None]);cn=unit(cn);cv=cv+cn*(.0006+.0050*ss(.002,.022,ch[:,0]))[:,None];w=np.zeros((len(cv),17));w[:,4]=1;add(headwarp(cv),ct,np.tile(N([[1100/2048,700/2048]]),(len(cv),1)),w,cn,(.75,.75,.75))
u_=np.linspace(0,1,256)[None,:];v_=np.linspace(0,1,512)[:,None];st=sum(a*np.sin(u_*f*6.283+ph+np.sin(v_*3+ph)*.8) for a,f,ph in((.35,9,0),(.30,17,2),(.25,31,4),(.2,53,1)));tex[512:1024,1024:1280]=np.clip(HAIR*(1+.42*st+.55*np.exp(-((v_-.33)/.13)**2)+.35*v_)[...,None]*1.12,0,1)
def lock(P,Nn,wd,th,tip=.12):
    if FK: j=np.unique(np.round(np.linspace(0,len(P)-1,5)).astype(int));P=P[j];Nn=Nn[j];wd=wd*1.75;th=th*1.3
    return lock_(P,Nn,wd,th,tip)
def lock_(P,Nn,wd,th,tip):
    """A lens-shaped strand of hair through the points P, facing Nn."""
    k=len(P);tg=unit(np.gradient(P,axis=0));sd=unit(np.cross(tg,Nn));nn=unit(np.cross(sd,tg));s=np.linspace(0,1,k);pr=(np.minimum(1,.45+s*3)*(1-ss(.45,1,s)*(1-tip)))[:,None];a=P-sd*wd*pr;b=P+nn*th*pr;c=P+sd*wd*pr;e=P-nn*th*.5*pr;v=np.stack([a,b,c,e],1).reshape(-1,3);n=np.stack([unit(-sd+nn*.55),nn,unit(sd+nn*.55),-nn],1).reshape(-1,3);t=[]
    for j in range(k-1):
        for q in range(4): x0,x1=j*4+q,j*4+(q+1)%4;t+=[[x0,x1,x0+4],[x1,x1+4,x0+4]]
    u0=R.rand()*.6;uu=np.tile(N([0,.2,.4,.2])+u0,k);uv=np.stack([(1026+np.clip(uu,0,1)*252)/2048,(514+np.repeat(s,4)*506)/2048],1);t=N(t);f=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]]);
    if (f*n[t[:,0]]).sum()<0: t=t[:,[0,2,1]]
    w=np.zeros((len(v),17));w[:,4]=1;sh=.72+.5*R.rand();add(headwarp(v),t,uv,w,n,np.clip(N([.8,.8,.8])*sh,0,1))
def roots(sp):
    sp=sp*(1.85 if FK else 1)
    c=V0[T0[sc]];ar=np.linalg.norm(np.cross(c[:,1]-c[:,0],c[:,2]-c[:,0]),axis=1);k=R.choice(len(c),9000,p=ar/ar.sum());a,b=R.rand(2,9000);fl=a+b>1;a[fl],b[fl]=1-a[fl],1-b[fl];p=c[k,0]*(1-a-b)[:,None]+c[k,1]*a[:,None]+c[k,2]*b[:,None];o=[]
    for x in p:
        if not o or np.min(np.linalg.norm(N(o)-x,axis=1))>sp: o.append(x)
    return N(o)
TOPY=V0[:,1].max()
if not G:
    P0=roots(.0098);cr=N([.012,TOPY-.012,-.012])
    for p in P0:
        hi=ss(TOPY-.085,TOPY-.035,p[1]);fr=ss(.02,.09,p[2]);ln=.022+hi*(.036+.026*fr)+.010*R.rand();side=1 if p[0]>-.028 else -1;out=unit((p-cr)*N([1,.0,1])+1e-6);dr=unit(out*(1-hi*.75)+N([.50*side,-.15,.95])*hi+N([0,-1.2,.25])*(1-hi)+R.randn(3)*.17);q=p.copy();Q=[];NN=[];lf=(.010+.013*fr)*hi+.0032+R.rand()*.004
        for j in range(7):
            s=j/6;x,n=surf(q,(.0015+lf*np.sin(min(1,s*1.15)*np.pi*.78)));Q.append(x);NN.append(n);dr=unit(dr-n*(dr@n)+N([.10*side*hi,-.32*s,0]));q=x+dr*ln/6
        lock(N(Q),N(NN),.0060+.0022*hi,.0030+.0012*hi)
else:
    TI=N([0,TOPY-.046,-.058]);P0=roots(.0100);ed=V0[np.unique(T0[hd])];ed=ed[np.abs(scalp(ed)-.0015)<.0022];ed=ed[R.permutation(len(ed))];kp=[]
    for x in ed:
        if (abs(x[0])<.074 or x[2]<.01) and (not kp or np.min(np.linalg.norm(N(kp)-x,axis=1))>.0052): kp.append(x)
    P0=np.concatenate([P0,N(kp)])
    for p in P0:
        dist=np.linalg.norm(TI-p);Q=[];NN=[];b=R.randn(3)*.002
        for j in range(9):
            s=j/8;q=p*(1-s)+TI*s+N([0,.018*np.sin(s*np.pi)*(p[2]>0),0]);x,n=surf(q,.0025+.0075*np.sin(min(1,s*1.0)*np.pi*.6)+.002*R.rand()*0)
            if s>.8: x=x*(1-(s-.8)*4)+(TI+n*.012)*(s-.8)*4
            Q.append(x+b*np.sin(s*np.pi));NN.append(n)
        lock(N(Q),N(NN),.0078,.0032,.55)
    # ponytail
    for k in range(0,120,3 if FK else 1):
        a=k*2.39996;rr=np.sqrt((k+.5)/120);e=N([np.cos(a),np.sin(a),0])*rr;L_=.30+.07*R.rand();Q=[];ph=R.rand()*.7
        for j in range(12):
            s=j/11;c=TI+N([.004*np.sin(s*5),.012+.022*np.sin(min(1,s*3.2)*np.pi)-L_*s**1.35,-.014-.060*np.sin(min(1,s*1.7)*np.pi*.5)+.030*s**2]);wd=.011+.024*np.sin(min(1,s*2.0+.05)*np.pi*.5)*(1-.45*ss(.55,1,s));Q.append(c+N([e[0]*wd*1.15,e[1]*wd*.35*(1-s),e[1]*wd*.85])+N([.004*np.sin(s*7+ph),0,.003*np.cos(s*6+ph)])*s)
        lock(N(Q),np.tile(unit(N([e[0],.15,e[1]-.2])),(12,1)),.0078,.0036,.10)
    # curtain fringe: parted off-centre, sweeping past the brows to the cheekbones
    for sd,nk in((1,26),(-1,34)) if not FK else((1,13),(-1,16)):
        for k in range(nk):
            a=k/(nk-1);r=R.rand(3);p0=N([-.012*-1+sd*(.001+.012*a),TOPY-.010-.012*(1-a)+.002*r[0],.060+.030*(1-a)]);p0=N([.010+sd*(.001+.008*a),TOPY-.012-.010*(1-a),.052+.040*(1-a)])
            C=[p0,N([.010*(1-a)+sd*(.022+.016*a),1.606+.004*a+.004*r[1],.128-.020*a]),N([sd*(.050+.014*a),1.573+.010*a-.008*r[1],.112-.022*a]),N([sd*(.0720+.005*a),1.541+.004*a-.004*r[2],.086-.018*a]),N([sd*(.0735+.004*r[0]),1.512-.026*r[1]-.012*a,.066-.012*a])]
            t=np.linspace(0,1,11);x=t*4;Q=[];NN=[]
            for u in x:
                b=min(int(u),3);f=u-b;q0,q1,q2,q3=C[max(b-1,0)],C[b],C[b+1],C[min(b+2,4)];q=.5*((2*q1)+(q2-q0)*f+(2*q0-5*q1+4*q2-q3)*f*f+(3*q1-q0-3*q2+q3)*f**3);z,n=surf(q,.0055+.0075*np.sin(min(1,u/4*1.3)*np.pi*.62)+.0035*r[2]);Q.append(z);NN.append(n)
            lock(N(Q),N(NN),.0072,.0030,.10)
def sdfmesh(fn,lo,hi,s,col,w=None,uv=(1500/2048,800/2048)):
    s=s*(2.1 if FK else 1)
    ax=[np.arange(a,b,s) for a,b in zip(lo,hi)];P=np.stack(np.meshgrid(*ax,indexing='ij'),-1);v,t,_,_=marching_cubes(fn(P).astype('f4'),0,spacing=(s,)*3);v=v+N(lo);n=unit(np.stack([fn(v+e)-fn(v-e) for e in np.eye(3)*s*.6],-1))
    if (np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]])*n[t[:,0]]).sum()<0: t=t[:,[0,2,1]]
    add(v,t,np.tile(N([uv]),(len(v),1)),weights(v,J,JE) if w is None else np.tile(np.eye(NB)[names.index(w)],(len(v),1)),n,col)
lin=lambda c:np.where(N(c)<=.04045,N(c)/12.92,((N(c)+.055)/1.055)**2.4)
if G and not FK: # hair tie and gumamela
    HW=headwarp(TI[None])[0]+N([0,.013,-.010]);q=lambda p:np.sqrt((np.linalg.norm((p-HW)*N([1,.9,.45]),axis=-1)-.0175)**2+(((p-HW)@unit(N([0,.45,-1])))*1.)**2)-.0062;sdfmesh(q,HW-.04,HW+.04,.0022,lin(GOLD),'head')
    fc=headwarp(surf(N([[.070,TOPY-.052,.034]]),.019)[0])[0];nn=unit(N([.80,.34,.46]));a=unit(np.cross(nn,(0,1,0)));b=np.cross(nn,a)
    def fl(p):
        o=None
        for k in range(5): h=k*1.2566+.3;dv=a*np.cos(h)+b*np.sin(h);c=fc+dv*.0125+nn*.0035;q=p-c;x=q@dv;y=q@np.cross(nn,dv);z=q@nn-6*x*x*np.sign(x)-.05*x;e=(np.sqrt((x/.0125)**2+(y/.0095)**2+(z/.0026)**2)-1)*.0026;o=e if o is None else np.minimum(o,e)
        return o
    sdfmesh(fl,fc-.034,fc+.034,.0016,lin([.90,.20,.28]),'head');sdfmesh(lambda p:np.minimum(cap(p,fc,fc+nn*.020,.0014,.0010),ell(p,fc+nn*.021,(.0026,.0026,.0026))),fc-.03,fc+.03,.0013,lin([.98,.80,.30]),'head')
TAG='x'
# ---- clothes: the body's own shape, smoothed, loosened and left to hang
bt=body&(til[:,0]!=4);bv=np.unique(T0[bt|(hd&(VW[T0].mean(1)[:,1]<1.45))])
def field(sel,lo,hi,s,sig):
    q=bv[sel(bv)];tr=cKDTree(VW[q]);ax=[np.arange(a,b,s) for a,b in zip(lo,hi)];P=np.stack(np.meshgrid(*ax,indexing='ij'),-1);dd,i=tr.query(P,k=4,workers=2);w=1/(dd+.002);w/=w.sum(-1,keepdims=True);n=(NW[q][i]*w[...,None]).sum(-2);c=(VW[q][i]*w[...,None]).sum(-2);sd=((P-c)*unit(n)).sum(-1);sd=np.where(np.abs(sd)<dd[...,0]*.7,np.sign(sd)*dd[...,0],sd);return P,gaussian_filter(sd,sig/s)
def garment(P,f,s,cuts,paint,box,off=0):
    v,t,_,_=marching_cubes(f.astype('f4'),0,spacing=(s,)*3);lo=P[0,0,0];n=np.stack(np.gradient(gaussian_filter(f,.7)),-1);n=unit(np.stack([map_coordinates(n[...,k],(v/s).T,order=1) for k in range(3)],-1));v=v+lo
    if (np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]])*n[t[:,0]]).sum()<0: t=t[:,[0,2,1]]
    for c in cuts: v,t,(n,)=clip(v,t,c(v),n)
    u,t=np.unique(t,return_inverse=True);t=t.reshape(-1,3);v,n=v[u],unit(n[u])
    # turn the open edges inwards so the cloth has thickness
    e=np.concatenate([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]);h=set(map(tuple,e.tolist()));bd=N([x for x in h if (x[1],x[0]) not in h]);bi=np.unique(bd);m={a:len(v)+k for k,a in enumerate(bi)};v2=v[bi]-n[bi]*.007;v=np.concatenate([v,v2]);n=np.concatenate([n,-n[bi]*.3+N([0,-.7,0])]);t=np.concatenate([t,[(b,a,m[a]) for a,b in bd],[(b,m[a],m[b]) for a,b in bd]])
    bx,by,bw,bh,x0,x1,y0,y1,two=box;cz=n[t].mean(1)[:,2]<0 if two else np.zeros(len(t),bool);px=v[t];uv=np.stack([(px[...,0]-x0)/(x1-x0)*(bw-9)+4+bx,(y1-px[...,1])/(y1-y0)*(bh-9)+4+by],-1);uv[cz,:,0]+=bw;i,uu,tt=corner(t,uv/2048)
    im=raster(uu*2048-N([bx,by]),tt,np.concatenate([v[i],n[i]],1),bw*(2 if two else 1),bh);ok=np.isnan(im[...,:1]);dr=lambda:tex.__setitem__((slice(by,by+bh),slice(bx,bx+bw*(2 if two else 1))),fill(np.where(ok,np.nan,np.clip(paint(np.nan_to_num(im[...,:3]),np.nan_to_num(im[...,3:])),0,1))));REP.append(dr);dr()
    ww=weights(v,J,JE)
    for _ in range(12): a=np.zeros_like(ww);k=np.zeros(len(ww));[(np.add.at(a,t[:,x],ww[t[:,y]]),np.add.at(k,t[:,x],1)) for x,y in((0,1),(1,2),(2,0),(1,0),(2,1),(0,2))];ww=ww*.4+a/np.maximum(k,1)[:,None]*.6
    add(v[i],tt,uu,ww[i],unit(n)[i])
s=.0075*GS;arms=lambda q:np.abs(VW[q][:,0])>.17
P,f=field(lambda q:(W0[q][:,[5,6,7,11,12,13]].sum(1)<.55)&(VW[q][:,1]>.80),(-.33,.86,-.22),(.33,1.52,.24),s,.014 if G else .012)
f-=.011 if G else .013;f+=np.maximum(0,np.abs(P[...,0])-.17)*1.1;k0=(.20 if G else .14)*s
for j in range(int((1.27-.86)/s),-1,-1): f[:,j]=np.minimum(f[:,j],f[:,j+1]+k0)
f-=.007*ss(1.02,.95,P[...,1]);f=gaussian_filter(f,1.3);x=np.stack([np.abs(P[...,0]),P[...,1],P[...,2]],-1)
sh=J['armL'];f=su(.045,f,cap(x,sh+N([-.035,-.004,0]),sh+a2*(SL+.05),.054 if G else .066,.052 if G else .071))
fold=noise(P*N([1,.55,1])+N([0,0,.3])*P[...,:1],17,21)*.6+noise(P,34,22)*.4-.5;amt=.010*(.35+ss(1.22,.95,P[...,1])+.8*np.exp(-((x[...,0]-.17)/.05)**2-((x[...,1]-1.28)/.06)**2));f+=gaussian_filter(fold,.8)*amt
def weave(p,f=900): return .5+.25*np.sin(p[...,0]*f*2.2)*np.sin(p[...,1]*f*2.2)
def rib(c,g,w,col):
    m=ss(w+.0008,w-.0008,g)[...,None];c=c*(1-m)+N(col)*(.90+.10*np.sin(g*2600))[...,None]*m;l=np.exp(-((g-w-.002)/.0009)**2)[...,None];return c*(1-.30*l)
def shirt(p,n):
    c=np.tile(TOP,p.shape[:2]+(1,))*(.93+.10*weave(p)+.07*(noise(p,120,31)-.5))[...,None];y=p[...,1];y0=1.205 if G else 1.215;h=.034;v=(y-y0)/h;u=p[...,0]/.0215 if 1 else 0;tor=np.abs(p[...,0])<.20
    if FK and STY!=2:
        if STY==1: c=np.where((np.abs((y/.052+100)%1-.5)<.16)[...,None],CREAM,c)
        if STY==3: m=((n[...,2]>0)&(np.abs(p[...,0])<.012)&(y>1.27))[...,None];c=np.where(m,TOP*.86,c);c=np.where(((n[...,2]>0)&(np.abs(p[...,0])<.0045)&(np.abs((y/.05+100)%1-.5)<.09)&(y>1.27))[...,None],CREAM,c)
        if STY==4: q=np.stack([p[...,0]/.062,y/.062],-1);w=np.floor(q);h=(np.sin(w[...,0]*12.9+w[...,1]*78.2+(n[...,2]>0))*43758.5)%1;f=q-w-.5;a=np.arctan2(f[...,1],f[...,0]);m=(np.hypot(f[...,0],f[...,1])<.20+.11*np.cos(5*a+h*6))&(h>.35);c=np.where(m[...,None],np.where((h>.7)[...,None],GOLD,CREAM),c)
        c=rib(c,neckd(p),.010,TOP*.80 if STY!=1 else CREAM);return c*(.80+.20*ss(-.9,.25,n[...,1]))[...,None]
    # banig band across the chest: woven diamonds
    a=np.abs((u+100)%2-1);dm=a+np.abs(v);col=np.where((dm<.42)[...,None],GOLD,np.where((dm<.72)[...,None],CREAM,np.where((dm<1.02)[...,None],(N([.46,.16,.42]) if G else N([.74,.22,.17])),N([.13,.30,.31]) if G else N([.14,.13,.20]))));col=np.where((np.abs(v)>.86)[...,None],CREAM,col)*(.88+.12*np.sign(np.sin(p[...,0]*1500)*np.sin(y*1500)))[...,None];m=((np.abs(v)<1.02)&tor)[...,None];c=np.where(m,col,c)
    c=rib(c,neckd(p)-.0,.013,CREAM);c=rib(c,SL-sleeve(p),.011,CREAM);g=y-HEM;c=c*(1-.28*np.exp(-((g-.018)/.0010)**2))[...,None]
    return c*(.80+.20*ss(-.9,.25,n[...,1]))[...,None]*(1-.22*ss(.05,-.02,sleeve(p)-.07)*np.exp(-((np.abs(p[...,0])-.17)/.03)**2)*ss(1.33,1.24,y))[...,None]
if G or not SW: garment(P,f,s,[lambda v:HEM+.004*np.sin(v[:,0]*9)-v[:,1],lambda v:np.maximum(sleeve(v)-SL,-1.),lambda v:np.where(v[:,1]>1.33,-neckd(v),-1.)],shirt,(0,1024,768,768,-.33,.33,.86,1.52,True))
s=.0078*GS;P,f=field(lambda q:(W0[q][:,[5,6,7,11,12,13]].sum(1)<.4)&(VW[q][:,1]<1.10),(-.27,.05,-.22),(.27,1.05,.22),s,.012);f-=.010 if G else .012;ax_=np.abs(P[...,0]);k0=(.115 if G else .02)*s;j0=int((.80-.05)/s);g=f+np.where(P[...,1]<.80,np.maximum(0,.030-ax_)*2.6,0)
for j in range(j0,-1,-1): g[:,j]=np.minimum(g[:,j],g[:,j+1]+k0)
f=gaussian_filter(g,.7);y=P[...,1];fold=noise(P*N([1,1.6,1]),20,41)*.6+noise(P,40,42)*.4-.5;f+=gaussian_filter(fold,.8)*.009*(.3+np.exp(-((y-.50)/.07)**2)+np.exp(-((y-.13)/.05)**2)+.6*np.exp(-((y-.84)/.05)**2))
def pants(p,n):
    ax,y,z=np.abs(p[...,0]),p[...,1],p[...,2];w=.5+.5*np.sin((p[...,0]+y)*2600);c=np.tile(BOT,p.shape[:2]+(1,))*(.90+.13*w+.16*(noise(p*N([3,1,3]),70,43)-.5))[...,None]
    if G: c=c*(1+.42*np.exp(-((ax-.10)/.045)**2)*(np.exp(-((y-.66)/.14)**2)+.6*np.exp(-((y-.36)/.10)**2)))[...,None]
    st=lambda g:np.exp(-(g/.0009)**2)*(np.sin((y+ax)*1400)>-.3);tan=N([.80,.60,.34]) if G else BOT*1.6
    for g in(y-LEG-.020,ax-.004-0*y if 0 else np.where(y>.84,ax-.004,9),np.where((y>.86)&(y<.96)&(z>0),ax+.75*(y-.86)-.165,9),y-.965): m=st(g)[...,None]*.75;c=c*(1-m)+tan*m
    if not G and not FK: g=y-LEG;m=((g<.030)&(g>.012))[...,None];v=(g-.021)/.009;dm=np.abs((ax/.010+z/.010+100)%2-1)+np.abs(v);c=np.where(m,np.where((dm<.55)[...,None],GOLD,np.where((dm<1.)[...,None],CREAM,N([.10,.40,.41]))),c)
    return c*(.78+.22*ss(-.9,.3,n[...,1]))[...,None]*(1-.35*ss(.03,.0,ax)*ss(.86,.78,y))[...,None]
garment(P,f,s,[lambda v:LEG+.003*np.sin(v[:,2]*30)-v[:,1],lambda v:v[:,1]-WAIST],pants,(1536,1024,256,1024,-.27,.27,.05,1.05,True))
# shoes, socks and a woven bracelet
for q,sd in() if SW else((1,'L'),(-1,'R')):
    an=J['foot'+sd];c=an+N([q*.006,-.045,.045]);a=q*.09;ca,sa=np.cos(a),np.sin(a);lo,hi=an-N([.09,.095,.10]),an+N([.09,.10,.20]);loc=lambda p:(lambda r:np.stack([r[...,0]*ca-r[...,2]*sa,r[...,1],r[...,0]*sa+r[...,2]*ca],-1))(p-c)
    def up(p): r=loc(p);u=su(.035,ell(r,(0,.0,-.045),(.040,.048,.060)),ell(r,(0,-.012,.050),(.045,.036,.076)),cap(r,(0,.0,-.035),(0,.046,-.043),.040,.042),cap(r,(0,.022,-.005),(0,-.002,.055),.030,.026));return np.maximum(np.maximum(u,.026-p[...,1]),p[...,1]-.106+.10*np.clip(r[...,2]+.03,-.05,.03))
    def sole(p): r=loc(p);z=np.clip(r[...,2],-.055,.074);o=np.hypot(r[...,0],r[...,2]-z)-(.0445+.006*np.clip(r[...,2]*10,-.5,1));return su(.004,np.maximum(o,np.abs(p[...,1]-.017)-.016),np.maximum(o+.003,np.abs(p[...,1]-.030)-.004))
    s_=.0042;sdfmesh(up,lo,hi,s_,lin([.93,.92,.89]),'foot'+sd);sdfmesh(sole,lo,hi,s_,lin([.80,.77,.70]),'foot'+sd)
    if FK: continue
    sdfmesh(lambda p:np.minimum.reduce([cap(loc(p),(-.019,.040-.0095*i,.006+.016*i),(.019,.040-.0095*i,.006+.016*i),.0030,.0030) for i in range(4)]),lo,hi,.0028,lin(CREAM),'foot'+sd)
    sdfmesh(lambda p:np.maximum(up(p)-.0028,np.maximum(np.abs(loc(p)[...,2]*.75+loc(p)[...,1]+.004)-.0085,np.maximum(.020-np.abs(loc(p)[...,0]),.036-p[...,1]))),lo,hi,.0036,lin(TOP),'foot'+sd)
    if not G: sdfmesh(lambda p:np.maximum(cap(p,J['shin'+sd],an,.050,.0385)-.0015*np.sin(p[...,1]*900)*0,np.abs(p[...,1]-.142)-.042),an-N([.07,.05,.07]),an+N([.07,.12,.07]),.005,lin([.90,.89,.86]),'shin'+sd)
wr=J['handL']-a2*.022;q_=VW[(W0[:,6]>.4)|(W0[:,7]>.4)];h=(q_-wr)@a2;q_=q_[np.abs(h)<.012];cc=(q_.max(0)+q_.min(0))/2;r_=np.median(np.linalg.norm(q_-cc,axis=1));e1=unit(np.cross(a2,(0,0,1)));e2=np.cross(a2,e1);R1,R2=np.abs((q_-cc)@e1).max()+.002,np.abs((q_-cc)@e2).max()+.002
def br(p): r=p-cc;x,y,z=r@e1,r@e2,r@a2;k=np.hypot(x/R1,y/R2);return np.hypot((k-1)*min(R1,R2),z*.55)-.0034
if not FK: sdfmesh(br,cc-.055,cc+.055,.0028,lin(GOLD),'foreL')
# ---- write
base=0;q=[[] for _ in range(6)]
for v,t,uv,w,n,c in O: [q[k].append(x) for k,x in enumerate((v,t+base,uv,w,n,c))];base+=len(v)
V,T,UV,WW,NN,C=[np.concatenate(x) for x in q];o=np.argsort(-WW,1)[:,:4];w=np.take_along_axis(WW,o,1);w/=w.sum(1,keepdims=True);wq=np.round(w*255).astype(int);wq[:,0]+=255-wq.sum(1)
if FK:
    h=np.concatenate([np.full(len(o_[0]),t=='hair') for o_,t in zip(O,KEEP)]);np.savez(f'raw/ch/{OUT}.npz',v=V,t=T,uv=UV,w=WW,n=NN,c=C,hair=h,J=N([J[b] for b in names]))
    X=[[(.80,.24,.20),(.22,.27,.40),1,0],[(.93,.92,.88),(.30,.26,.22),0,.1],[(.24,.42,.66),(.20,.21,.25),3,-.05],[(.88,.66,.20),(.24,.32,.45),4,.04],[(.34,.55,.36),(.42,.36,.28),2,-.1],[(.52,.34,.60),(.20,.24,.36),4,.06],[(.12,.21,.40),(.07,.09,.17),0,0],[(.085,.085,.10),(.15,.15,.18),0,-.05]];S0,H0=SKIN,HAIR
    if SW: X=[[(.90,.20,.24),(.90,.20,.24),0,.08],[(.10,.42,.52),(.10,.42,.52),1,-.04],[(.95,.72,.16),(.12,.16,.34),4,-.12]] if G else [[(1,1,1),(.12,.36,.62),0,.05],[(1,1,1),(.86,.34,.16),0,-.08],[(1,1,1),(.10,.44,.36),0,-.16]]
    for i_,(a,b,st,dk) in enumerate(X):
        if 'new' in sys.argv and i_<6: continue
        TOP,BOT,STY=N(a),N(b),st;SKIN=np.clip(S0*(1+dk),0,1);HAIR=H0*(1+.4*(i_%3==1));[f_() for f_ in REP];tex[768:1024,1280:1536]=1;Image.fromarray(np.round(np.clip(tex,0,1)*255).astype('u1')).resize((768,768),Image.LANCZOS).save(f'../public/data/{OUT}{i_}.webp',quality=80,method=5)
    print(W,'folk',len(V),len(T),'hair',h.sum());sys.exit()
raw=[V.astype('<f4'),T.astype('<u4'),np.round(unit(NN)*127).astype('i1'),np.round(np.clip(C,0,1)*255).astype('u1'),o.astype('u1'),wq.astype('u1'),np.round(np.clip(UV,0,1)*65535).astype('<u2')]
z=gzip.compress(b''.join(x.tobytes() for x in raw),9,mtime=0);open(f'../public/data/{OUT}.bin','wb').write(z)
json.dump({'v':len(V),'t':len(T),'uv':1,'fist':{k:[round(float(x),5) for x in v] for k,v in FIST.items()},'bones':[[b,names.index(PAR[b]) if PAR[b] else -1]+[float(x) for x in (J[b]-(J[PAR[b]] if PAR[b] else 0))] for b in names]},open(f'../public/data/{OUT}.json','w'))
tex[768:1024,1280:1536]=1;Image.fromarray(np.round(np.clip(tex,0,1)*255).astype('u1')).save(f'../public/data/{OUT}.webp',quality=88,method=5);print(W,len(V),'verts',len(T),'tris',len(z)//1024,'KB nan',np.isnan(V).sum())
