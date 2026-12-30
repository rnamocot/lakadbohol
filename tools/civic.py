"""Town halls, schools, churches, police and more from OpenStreetMap (raw/ref/civic.json) -> ../src/civic.json"""
import json,math,os
H=os.path.dirname(os.path.abspath(__file__));LA0,LO0=9.85,124.17;KX=111320*math.cos(math.radians(LA0))*1.0011;KZ=110610
E=json.load(open(H+'/raw/ref/civic.json',encoding='utf8'))['elements'];P=lambda a,o:((o-LO0)*KX,-(a-LA0)*KZ)
def geo(e):
    g=e.get('geometry') or [p for m in e.get('members',[]) for p in (m.get('geometry') or []) if p] or ([e] if 'lat' in e else [])
    return [P(p['lat'],p['lon']) for p in g if p]
def mid(g):
    xs=[p[0] for p in g];zs=[p[1] for p in g];return (min(xs)+max(xs))/2,(min(zs)+max(zs))/2
def inside(x,z,g):
    c=False
    for i in range(len(g)):
        (a,b),(d,e)=g[i],g[i-1]
        if (b>z)!=(e>z) and x<(d-a)*(z-b)/(e-b)+a:c=not c
    return c
K={'townhall':1,'school':2,'college':2,'university':2,'kindergarten':2,'place_of_worship':3,'police':4,'fire_station':5,'hospital':6,'doctors':6,'clinic':6,'health_post':6,'marketplace':7}
school=[mid(geo(e)) for e in E if e['tags'].get('building')=='school' and geo(e)];out=[];seen=set()
for e in E:
    t=e['tags'];g=geo(e);n=t.get('name','').strip();a=t.get('amenity')
    if not g:continue
    k=K.get(a) or (3 if t.get('building') in('church','chapel','cathedral') else 0)
    if not k or (t.get('religion') and t['religion']!='christian'):continue
    x,z=mid(g)
    if k==1:
        low=n.lower()
        if not n:continue
        if any(q in low for q in('municipal','munisipyo','city hall','munisip')) and 'barangay' not in low:k=0
        else:n=n.replace('Bahay Pamahalaan ng Barangay','Barangay').replace('Bahay Pamahalaan ng','')
    if k==2:
        if not n:continue
        if len(g)>3: # the name goes on the classroom nearest the middle of the grounds
            q=[s for s in school if inside(*s,g)]
            if q:x,z=min(q,key=lambda s:math.hypot(s[0]-x,s[1]-z))
    q=(k,round(x/25),round(z/25))
    if q in seen:continue
    seen.add(q);out.append([round(x,1),round(z,1),n,k])
json.dump(out,open(H+'/../src/civic.json','w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
import collections;print(len(out),collections.Counter(o[3] for o in out),os.path.getsize(H+'/../src/civic.json'))
