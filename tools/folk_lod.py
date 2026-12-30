"""Blender: slims the townspeople built by people.py folk. blender -b --python folk_lod.py -- folkm|folkw"""
import bpy,sys,json,gzip,numpy as np
w=sys.argv[-1];R='tools/raw/ch/';d=np.load(R+w+'.npz');V,T,UV,W,C,H,J=[d[k] for k in('v','t','uv','w','c','hair','J')]
if C.ndim<2: C=np.ones((len(V),3))
S=bpy.context.scene
def part(tris):
    P,ix,inv=np.unique(np.round(V,5),axis=0,return_index=True,return_inverse=True);inv=inv.ravel();f=inv[tris];ok=(f[:,0]!=f[:,1])&(f[:,1]!=f[:,2])&(f[:,0]!=f[:,2]);tris=tris[ok];f=f[ok];us,f2=np.unique(f,return_inverse=True);f2=f2.reshape(-1,3);m=bpy.data.meshes.new('m');m.from_pydata(P[us].tolist(),[],f2.tolist())
    keep=np.array([tuple(p.vertices) for p in m.polygons]);l=tris.reshape(-1);u=m.uv_layers.new(name='uv');u.data.foreach_set('uv',UV[l].ravel().astype('f4'));c=m.color_attributes.new('c','FLOAT_COLOR','CORNER');c.data.foreach_set('color',np.c_[C[l],np.ones(len(l))].ravel().astype('f4'))
    o=bpy.data.objects.new('o',m);S.collection.objects.link(o);ww=W[ix[us]]
    for b in range(W.shape[1]):
        g=o.vertex_groups.new(name=str(b))
        for i in np.where(ww[:,b]>.004)[0]: g.add([int(i)],float(ww[i,b]),'REPLACE')
    g=o.vertex_groups.new(name='keep');h=ww[:,[3,4]].sum(1)+.6*ww[:,[7,13]+list(range(17,W.shape[1]))].sum(1)
    for i in range(len(us)): g.add([i],float(np.clip(1-h[i]*.85,.0,1)),'REPLACE')
    return o
def slim(o,n,face):
    m=o.modifiers.new('d','DECIMATE');m.ratio=min(1,n/len(o.data.polygons))
    if face: m.vertex_group='keep';m.vertex_group_factor=3.
    bpy.context.view_layer.update();dg=bpy.context.evaluated_depsgraph_get();e=o.evaluated_get(dg);me=e.to_mesh();me.calc_loop_triangles();nl=len(me.loops)
    P=np.empty(len(me.vertices)*3,'f4');me.vertices.foreach_get('co',P);P=P.reshape(-1,3);N=np.empty(len(P)*3,'f4');me.vertices.foreach_get('normal',N);N=N.reshape(-1,3);u=np.empty(nl*2,'f4');me.uv_layers[0].data.foreach_get('uv',u);c=np.empty(nl*4,'f4');me.color_attributes['c'].data.foreach_get('color',c);lv=np.empty(nl,'i4');me.loops.foreach_get('vertex_index',lv);t=np.empty(len(me.loop_triangles)*3,'i4');me.loop_triangles.foreach_get('loops',t)
    WW=np.zeros((len(P),W.shape[1]))
    for i,v in enumerate(me.vertices):
        for g in v.groups:
            if g.group<W.shape[1]: WW[i,g.group]=g.weight
    u=u.reshape(-1,2);k=np.c_[lv,np.round(u*4096)];_,ix,inv=np.unique(k,axis=0,return_index=True,return_inverse=True);inv=inv.ravel();e.to_mesh_clear();o.modifiers.remove(m);return P[lv[ix]],inv[t].reshape(-1,3),u[ix],WW[lv[ix]],N[lv[ix]],c.reshape(-1,4)[ix,:3]
def shell(tris):
    """Long hair is many thin locks: far away it becomes one smooth skin, so nothing collapses into spikes."""
    from mathutils.kdtree import KDTree
    us,f=np.unique(tris,return_inverse=True);m=bpy.data.meshes.new('s');m.from_pydata(V[us].tolist(),[],f.reshape(-1,3).tolist());o=bpy.data.objects.new('s',m);S.collection.objects.link(o)
    r=o.modifiers.new('r','REMESH');r.mode='VOXEL';r.voxel_size=.0085;q=o.modifiers.new('q','SMOOTH');q.factor=.5;q.iterations=3
    bpy.context.view_layer.update();e=o.evaluated_get(bpy.context.evaluated_depsgraph_get());me=e.to_mesh();me.calc_loop_triangles();P=np.empty(len(me.vertices)*3,'f4');me.vertices.foreach_get('co',P);P=P.reshape(-1,3);t=np.empty(len(me.loop_triangles)*3,'i4');me.loop_triangles.foreach_get('vertices',t);t=t.reshape(-1,3).copy();e.to_mesh_clear()
    k=KDTree(len(us))
    for i,v in enumerate(V[us]): k.insert(v,i)
    k.balance();ix=us[[k.find(p)[1] for p in P]];m=bpy.data.meshes.new('h');m.from_pydata(P.tolist(),[],t.tolist());l=ix[t.reshape(-1)];u=m.uv_layers.new(name='uv');mid=np.median(UV[us],axis=0);u.data.foreach_set('uv',np.tile(UV[us][np.argmin(((UV[us]-mid)**2).sum(1))],(len(l),1)).ravel().astype('f4'));c=m.color_attributes.new('c','FLOAT_COLOR','CORNER');c.data.foreach_set('color',np.c_[C[l],np.ones(len(l))].ravel().astype('f4'));o=bpy.data.objects.new('h',m);S.collection.objects.link(o)
    for b in range(W.shape[1]):
        g=o.vertex_groups.new(name=str(b))
        for i in np.where(W[ix,b]>.004)[0]: g.add([int(i)],float(W[ix[i],b]),'REPLACE')
    return o
hf=H[T].all(1);A,B=part(T[~hf]),part(T[hf])
for nm,a,b in(('',7600,2600),('lo',2300,800)):
    if nm: B=shell(T[hf])
    X,Y=slim(A,a,1),slim(B,b,0);v,t,uv,ww,n,c=[np.concatenate([p,q+len(X[0]) if i==1 else q]) for i,(p,q) in enumerate(zip(X,Y))];o=np.argsort(-ww,1)[:,:4];q=np.take_along_axis(ww,o,1);q/=np.maximum(q.sum(1,keepdims=True),1e-6);wq=np.round(q*255).astype(int);wq[:,0]+=255-wq.sum(1)
    raw=[v.astype('<f4'),t.astype('<u4'),np.round(n*127).astype('i1'),np.round(np.clip(c,0,1)*255).astype('u1'),o.astype('u1'),wq.astype('u1'),np.round(np.clip(uv,0,1)*65535).astype('<u2')]
    z=gzip.compress(b''.join(x.tobytes() for x in raw),9,mtime=0);open(f'public/data/{w}{nm}.bin','wb').write(z);j=json.load(open('public/data/%s.json'%('girl' if 'w' in w else 'hero')));j['v'],j['t']=len(v),len(t);json.dump(j,open(f'public/data/{w}{nm}.json','w'));print('OUT',w+nm,len(v),len(t),len(z)//1024,'KB')
