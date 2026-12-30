import bpy,numpy as np
S=bpy.data.scenes.new('S')
for w,n in (('boy','GEO-body_male_realistic'),('girl','GEO-body_female_realistic')):
    o=bpy.data.objects[n]; S.collection.objects.link(o)
    for m in o.modifiers: m.levels=1; m.render_levels=1
    S.view_layers[0].update(); dg=S.view_layers[0].depsgraph; e=o.evaluated_get(dg); me=e.to_mesh(); M=np.array(o.matrix_world)
    def co(me,M):
        v=np.empty(len(me.vertices)*3,'f4'); me.vertices.foreach_get('co',v); v=v.reshape(-1,3)@M[:3,:3].T+M[:3,3]-np.array([M0[0],0,0]); return np.stack([v[:,0],v[:,2],-v[:,1]],1) # game axes: x left, y up, z front
    M0=M[:3,3].copy(); d={}
    v=co(me,M); me.calc_loop_triangles(); T=np.array([t.vertices[:] for t in me.loop_triangles]); L=np.array([t.loops[:] for t in me.loop_triangles]); uv=np.empty(len(me.loops)*2,'f4'); me.uv_layers[0].data.foreach_get('uv',uv); d.update(v=v,t=T,tuv=uv.reshape(-1,2)[L])
    for k in o.children_recursive:
        if '.eye.' in k.name or 'eye' in k.name.lower(): d['eye'+k.name[-1]]=co(k.data,np.array(k.matrix_world)); q=k.data; q.calc_loop_triangles(); d['eyet']=np.array([t.vertices[:] for t in q.loop_triangles])
    np.savez('D:/ZENDZ LEADS/LakadBohol/tools/raw/ch/%s.npz'%w,**d); print('OUT',w,{k:a.shape for k,a in d.items()})
