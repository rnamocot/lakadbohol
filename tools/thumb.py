"""Folds each thumb across the first two fingers of the closed fist. Run after people.py and folk_lod.py."""
import json,sys,numpy as np
from scipy.optimize import minimize
from scipy.spatial.transform import Rotation as R
D='../public/data/'
for f in sys.argv[1:] or ['hero','girl','folkm','folkw']:
    m=json.load(open(D+f+'.json')); B={b[0]:(m['bones'][b[1]][0] if b[1]>=0 else None,np.array(b[2:5])) for b in m['bones']}; Q=m['fist']
    for s in 'LR':
        def fk(c,rot):
            p=np.zeros(3);r=R.identity();P=[]
            for i in range(3): p=p+r.apply(B[f'{c}{i}{s}'][1]);r=r*rot[i];P.append(p)
            P.append(p+r.apply(B[f'{c}2{s}'][1])*1.05);return P
        q=lambda c:[R.from_quat(Q[f'{c}{i}{s}']) for i in range(3)]
        I,M=fk('i',q('i')),fk('m',q('m')); open_=fk('i',[R.identity()]*3)
        d=open_[3]-open_[0];d/=np.linalg.norm(d); w=M[0]-I[0];w-=d*(w@d);w/=np.linalg.norm(w); n=np.cross(d,w);n*=np.sign(n@(I[2]-open_[2])) # n: side the fingers close towards
        a=(I[1]+I[2])/2+n*.021; b=(M[1]+M[2])/2+n*.019
        def cost(v):
            v=v.reshape(3,3);P=fk('t',[R.from_rotvec(x) for x in v]);return 900*((P[2]-a)**2).sum()+900*((P[3]-b)**2).sum()+.012*(v[0]@v[0])+.016*(v[1]@v[1])+.03*(v[2]@v[2])
        best=min((minimize(cost,x0) for x0 in [np.zeros(9)]+[np.random.RandomState(k).normal(0,.5,9) for k in range(5)]),key=lambda r:r.fun);v=best.x.reshape(3,3);P=fk('t',[R.from_rotvec(x) for x in v])
        print(f,s,'off mm',(np.linalg.norm(P[2]-a)*1e3).round(1),(np.linalg.norm(P[3]-b)*1e3).round(1),'deg',np.degrees(np.linalg.norm(v,axis=1)).round())
        for i in range(3): Q[f't{i}{s}']=[round(float(x),5) for x in R.from_rotvec(v[i]).as_quat()]
    json.dump(m,open(D+f+'.json','w'))
