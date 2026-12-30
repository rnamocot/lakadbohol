"""Bakes townspeople in three fixed poses (sit, ride, stand) with colours from their texture -> ../public/data/sit.bin/.json"""
import numpy as np,json,gzip
from PIL import Image
N=np.array
def rot(ax,a): ax=N(ax,float)/np.linalg.norm(ax);K=N([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]]);return np.eye(3)+np.sin(a)*K+(1-np.cos(a))*K@K
X,Y,Z=N([1,0,0]),N([0,1,0]),N([0,0,1]);out=[];J=[]
def pose(who,kind):
    m=json.load(open(f'../public/data/{who}lo.json'));b=gzip.decompress(open(f'../public/data/{who}lo.bin','rb').read());v,t=m['v'],m['t'];o=0
    def tk(d,n):
        nonlocal o;a=np.frombuffer(b,d,n,o);o+=a.nbytes;return a
    V=tk('<f4',v*3).reshape(-1,3);T=tk('<u4',t*3).reshape(-1,3);n=tk('i1',v*3).reshape(-1,3)/127.;c=tk('u1',v*3).reshape(-1,3)/255.;si=tk('u1',v*4).reshape(-1,4);sw=tk('u1',v*4).reshape(-1,4)/255.;uv=tk('<u2',v*2).reshape(-1,2)/65535.
    names=[x[0] for x in m['bones']];R={k:np.eye(3) for k in names}
    def arm(s,sw_,out_,bend,k=0): sg=1 if s=='L' else -1;h=rot(Z,-sg*np.pi/4);R['arm'+s]=rot(Z,out_*sg)@rot(Y,k*sg)@rot(X,sw_)@h;R['fore'+s]=h.T@rot(X,-bend)@h
    def leg(s,sw_,kn,out_=0,ft=0): sg=1 if s=='L' else -1;R['thigh'+s]=rot(Z,out_*sg)@rot(X,sw_);R['shin'+s]=rot(X,kn);R['foot'+s]=rot(X,ft)
    if kind=='sit': [leg(s,-1.42,1.35,.08) for s in 'LR'];arm('L',-.55,.05,.75,.3);arm('R',-.5,.05,.8,.3);R['neck']=rot(X,.08)
    elif kind=='ride': [leg(s,-1.12,1.32,.2,.1) for s in 'LR'];[arm(s,-.92,.2,.34) for s in 'LR'];R['spine']=rot(X,.3);R['neck']=rot(X,-.25)
    else: arm('L',.05,.1,.25);arm('R',-.62,.05,1.75,.35);R['head']=rot(Y,.25)
    for b_,q in m['fist'].items(): ax=N(q[:3]);l=np.linalg.norm(ax);R[b_]=rot(ax,2*np.arctan2(l,q[3])*({'stand':.2,'sit':.35,'ride':.85}[kind]))
    M=[];rest=[]
    for nme,p,x,y,z in m['bones']:
        q=N([x,y,z])
        if p<0: M.append((R[nme],q));rest.append(q)
        else: r,q0=M[p];M.append((r@R[nme],q0+r@q));rest.append(rest[p]+q)
    P=np.zeros((v,3));nn=np.zeros((v,3))
    for k in range(4):
        w=sw[:,k:k+1];RR=np.stack([M[i][0] for i in range(len(M))])[si[:,k]];tt=np.stack([M[i][1] for i in range(len(M))])[si[:,k]];r0=np.stack(rest)[si[:,k]];P+=w*(np.einsum('nij,nj->ni',RR,V-r0)+tt);nn+=w*np.einsum('nij,nj->ni',RR,n)
    im=np.asarray(Image.open(f'../public/data/{who}1.webp').convert('RGB'))/255.;h=im.shape[0];px=im[np.clip((uv[:,1]*h).astype(int),0,h-1),np.clip((uv[:,0]*h).astype(int),0,h-1)];lin=lambda s:np.where(s<=.04045,s/12.92,((s+.055)/1.055)**2.4);C=lin(px)*c
    a=N([uv[:,0]*2048,uv[:,1]*2048]);sh=((a[1]>1024)&(a[1]<1800)&(a[0]<1536)&~((a[0]>1536)));P-=N([0,M[0][1][1] if kind!='stand' else 0,0])
    out.extend([P.astype('<f4').tobytes(),T.astype('<u4').tobytes(),np.round(nn/np.maximum(np.linalg.norm(nn,axis=1,keepdims=True),1e-6)*127).astype('i1').tobytes(),np.round(np.sqrt(np.clip(C,0,1))*255).astype('u1').tobytes(),sh.astype('u1').tobytes()]);J.append([kind,who[-1],v,t]);print(kind,who,v,t,'shirt',sh.sum())
for k in('sit','ride','stand'):
    for w in('folkm','folkw'): pose(w,k)
z=gzip.compress(b''.join(out),9,mtime=0);open('../public/data/sit.bin','wb').write(z);json.dump(J,open('../public/data/sit.json','w'));print(len(z)//1024,'KB')
