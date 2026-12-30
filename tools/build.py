"""raw/* -> ../public/data: height, land cover, water, towns, hills, map picture and streamed tiles of roads+buildings.
World: metres, x east, z south, origin 9.85N 124.17E."""
import json,math,gzip,os,re,time,numpy as np
from collections import defaultdict
from scipy import ndimage as nd
from shapely.geometry import Polygon,LineString,box,shape,MultiPolygon
from shapely.ops import linemerge,polygonize,unary_union
from shapely.strtree import STRtree
from shapely import affinity
from rasterio.features import rasterize
from affine import Affine
from PIL import Image
T0=time.time();log=lambda *a:print('%.0fs'%(time.time()-T0),*a,flush=True)
LA0,LO0=9.85,124.17;KX=111320*math.cos(math.radians(LA0))*1.0011;KZ=110610
P=lambda la,lo:((lo-LO0)*KX,-(la-LA0)*KZ)
C=32;X0,Z0=-56*1024,-46*1024;W,H=112*32+1,88*32+1
OUT='../public/data/'
L=lambda k:json.load(open(f'raw/{k}.json',encoding='utf8'))['elements']
G=lambda g:[P(p['lat'],p['lon']) for p in g]
def save(n,b):
    b=gzip.compress(bytes(b),9,mtime=0);open(OUT+n,'wb').write(b);log(n,len(b)//1024,'KB')
# ---- land
lines=[LineString(G(e['geometry'])) for e in L('coast') if len(e['geometry'])>1]
rings=[Polygon(p.exterior) for p in polygonize(unary_union(lines))]
bohol=shape(next(f for f in json.load(open('raw/adm3.json',encoding='utf8'))['features'] if 0) ) if 0 else None
adm=json.load(open('raw/adm3.json',encoding='utf8'))['features']
places=L('places');tn=[(e['tags']['name'],*P(e['lat'],e['lon'])) for e in places if e['tags']['place'] in('town','city')]
proj=lambda g:shape({'type':g['type'],'coordinates':[[[P(b,a) for a,b in r] for r in p] for p in (g['coordinates'] if g['type']=='MultiPolygon' else [g['coordinates']])]} if g['type']=='MultiPolygon' else {'type':'Polygon','coordinates':[[P(b,a) for a,b in r] for r in g['coordinates']]}).buffer(0)
cand=[]
for f in adm:
    g=f['geometry'];c=g['coordinates'];c=c[0][0][0] if g['type']=='MultiPolygon' else c[0][0]
    if 123.5<c[0]<124.8 and 9.4<c[1]<10.4: cand.append((f['properties']['shapeName'],proj(g)))
from shapely.geometry import Point
town_poly={}
for n,x,z in tn:
    best=min(cand,key=lambda c:c[1].distance(Point(x,z)))
    town_poly[n]=(best[0],best[1])
log('towns',len(tn),'polys',len(set(v[0] for v in town_poly.values())),[ (k,v[0]) for k,v in town_poly.items() if k[:4].lower()!=v[0][:4].lower()])
prov=unary_union([v[1] for v in town_poly.values()]).buffer(1500)
land=[r for r in rings if r.area>400 and r.intersection(prov).area>.5*r.area]
log('islands',len(land),'area km2',sum(r.area for r in land)/1e6)
F=16;aff=Affine(F,0,X0-F/2,0,F,Z0-F/2);SH=((H-1)*2+1,(W-1)*2+1)
m=rasterize([(r,1) for r in land],SH,transform=aff,dtype='u1')
sd=(nd.distance_transform_edt(m)-nd.distance_transform_edt(1-m)).astype('f4')*F
sd=nd.gaussian_filter(sd,.8)[::2,::2]
# ---- height
D=np.load('raw/dem.npy');tx0,ty0,z12=np.load('raw/dem_o.npy')
xs=X0+C*np.arange(W);zs=Z0+C*np.arange(H);lon=LO0+xs/KX;lat=LA0-zs/KZ;n=2**int(z12)
px=((lon+180)/360*n-tx0)*256-.5;py=((1-np.arcsinh(np.tan(np.radians(lat)))/math.pi)/2*n-ty0)*256-.5
gy,gx=np.meshgrid(py,px,indexing='ij')
h=nd.map_coordinates(nd.gaussian_filter(np.clip(D,0,None),.6),[gy,gx],order=1).astype('f4')
shore=np.clip(sd/30,-1,1)
inland=np.clip(sd/220,0,1)
hl=np.maximum(h*np.clip(sd/70,0,1),0.4+1.8*inland)           # dry land always above the sea
hs=-0.4-np.clip(-sd*.012,0,3.2)-np.clip((-sd-350)*.05,0,46)     # reef flat, then the drop-off
h=np.where(sd>=0,np.minimum(hl,sd*.09+.05+h*np.clip(sd/70,0,1)),np.maximum(hs,sd*.09))
# ---- cover
cv=np.load('raw/cover.npy');cy=(10.3-lat)/.9*cv.shape[0]-.5;cx=(lon-123.6)/1.15*cv.shape[1]-.5
cy,cx=np.meshgrid(np.clip(np.round(cy),0,cv.shape[0]-1).astype(int),np.clip(np.round(cx),0,cv.shape[1]-1).astype(int),indexing='ij')
cls=cv[cy,cx];code=np.zeros(cls.shape,'u1') # 0 grass 1 tree 2 crop 3 built 4 mangrove/wet 5 bare 6 water
for a,b in((10,1),(20,0),(30,0),(40,2),(50,3),(60,5),(80,6),(90,4),(95,4)): code[cls==a]=b
# ---- Chocolate Hills: find the real summits, then store each as a dome so they stay crisp at 32 m
cxh,czh=P(9.82,124.15)
gX,gZ=np.meshgrid(xs,zs);reg=np.hypot((gX-cxh),(gZ-czh))<17000
hmax=nd.maximum_filter(h,size=5);lo=nd.minimum_filter(h,size=9);lo=nd.gaussian_filter(lo,2)
grass=nd.uniform_filter((code==0).astype('f4'),5)
pk=np.argwhere((h==hmax)&reg&(h-lo>10)&(grass>.06))
hills=[];sl=h.copy()
opened=np.minimum(h,nd.gaussian_filter(nd.grey_opening(h,size=(11,11)),1.5)+2)
wt=np.zeros_like(h)
for j,i in pk:
    b=opened[j,i];top=h[j,i]-b
    if top<8: continue
    win=h[j-6:j+7,i-6:i+7]-b
    r=math.sqrt((win>top*.5).sum()*C*C/math.pi)*1.55
    r=min(max(r,62),150);t=min(max(top*1.18,24),70)
    if r/t>3.2: r=t*3.2
    if any((X0+i*C-a)**2+(Z0+j*C-c)**2<(.55*(r+q))**2 for a,c,q,_ in hills[-60:]): continue
    hills.append((X0+i*C,Z0+j*C,r,t));k=int(r/C)+2
    yy,xx=np.mgrid[-k:k+1,-k:k+1];w=np.clip(1.6-np.hypot(yy,xx)*C/r,0,1);s=np.s_[j-k:j+k+1,i-k:i+k+1];wt[s]=np.maximum(wt[s],w)
h=h*(1-wt)+opened*wt
log('hills',len(hills),'mean r,h',np.mean(hills,0)[2:])
code[(wt>.5)&(code!=2)]=0
# ---- fresh water
polys=[];rl=[]
for e in L('water'):
    if e['type']=='way':
        g=G(e['geometry'])
        if e['tags'].get('waterway')=='river' and len(g)>1: rl.append(LineString(g).buffer(11))
        elif len(g)>3: polys.append(Polygon(g).buffer(0))
    else:
        ls=[LineString(G(q['geometry'])) for q in e['members'] if q.get('geometry') and q['role']!='inner' and len(q['geometry'])>1]
        polys+=list(polygonize(unary_union(ls))) if ls else []
allw=[q for q in polys+rl if not q.is_empty]
A8=Affine(8,0,X0-16+0,0,8,Z0-16)
cov=np.zeros((H,W),'f4')
wm=rasterize([(q,1) for q in allw],(H*4,W*4),transform=A8,dtype='u1')
cov=wm.reshape(H,4,W,4).mean((1,3)).astype('f4');del wm
cov[sd<10]=0;mk=cov>.04
lv=nd.minimum_filter(h,size=3);a=nd.gaussian_filter(np.where(mk,lv,0),3);b=nd.gaussian_filter(mk.astype('f4'),3)
lv=a/np.maximum(b,1e-4);near=nd.binary_dilation(mk,iterations=2)
wl=np.where(near&(sd>0),np.maximum(lv-.4,.12),0)
carve=lv+1.2-np.clip(cov*2.6,0,1)*4.2
h=np.where(mk,np.minimum(h,carve),h);h=np.where(near&~mk&(sd>10),np.maximum(h,wl+.9),h)
code[(cov>.5)]=6;code[(code==6)&(cov<.2)&(sd>40)]=2 # flooded paddies read as water from space
# ---- flatten the airport
ax,az=P(9.5737,123.7710);poi=L('poi')
rw=[LineString(G(e['geometry'])) for e in poi if e['tags'].get('aeroway')=='runway' and e.get('geometry') and len(e['geometry'])>1]
rw=[r for r in rw if r.length>1500]
log('runways',[(r.length,r.centroid.coords[0]) for r in rw])
for r in rw:
    q=rasterize([(r.buffer(230),1)],(H,W),transform=Affine(C,0,X0-16,0,C,Z0-16),dtype='u1')>0
    if q.sum(): h[q&(sd>0)]=np.median(h[q&(sd>0)])
def delta(a):
    a=a.astype('u2');d=a.copy();d[:,1:]-=a[:,:-1];e=d.copy();e[1:]-=d[:-1]
    e=((e.astype('i4')+32768)%65536-32768);z=((e<<1)^(e>>31)).astype('u2')
    return z.astype('u1').tobytes()+(z>>8).astype('u1').tobytes()
save('height.bin',delta(np.round((np.clip(h,-59,900)+60)*4)))
save('water.bin',delta(np.round(wl*4)))
save('cover.bin',code.tobytes())
# ---- towns
names=sorted(town_poly);TW=(H-1)//4+1,(W-1)//4+1
tg=rasterize([(town_poly[n][1],i+1) for i,n in enumerate(names)],TW,transform=Affine(128,0,X0-64,0,128,Z0-64),dtype='u1')
ix=nd.distance_transform_edt(tg==0,return_distances=False,return_indices=True);save('towns.bin',tg[ix[0],ix[1]].tobytes())
B=lambda g:[[round(v) for p in q.exterior.simplify(90).coords for v in p[:2]] for q in (g.geoms if g.geom_type=='MultiPolygon' else [g]) if q.area>2e5]
meta={'runways':[[round(v) for p in (r.coords[0],r.coords[-1]) for v in p] for r in rw],'x0':X0,'z0':Z0,'w':W,'h':H,'cell':C,'towns':[{'n':n,'x':round(x),'z':round(z),'b':B(town_poly[n][1])} for n in names for m_,x,z in tn if m_==n],
 'hills':[round(v,1) for q in hills for v in q],
 'islets':[[e['tags']['name'],*map(round,P(e['lat'],e['lon']))] for e in places if e['tags']['place'] in('island','islet') and 'name' in e['tags']],
 'brgy':[[e['tags']['name'],*map(round,P(e['lat'],e['lon']))] for e in places if e['tags']['place'] in('village','quarter') and 'name' in e['tags']]}
# ---- tiles
TS=4096;tiles=defaultdict(lambda:[[],[]])
RC={'trunk':0,'primary':0,'trunk_link':0,'primary_link':0,'secondary':1,'tertiary':2,'unclassified':3,'residential':3,'living_street':3,'service':4,'pedestrian':4,'track':5}
mainroads=[]
for e in L('roads'):
    ln=LineString(G(e['geometry'])).simplify(.7);c=RC[e['tags']['highway']]
    if c<3: mainroads.append([c]+[round(v) for p in ln.simplify(25).coords for v in p])
    x0,z0,x1,z1=ln.bounds
    for tx in range(int((x0-X0)//TS),int((x1-X0)//TS)+1):
        for tz in range(int((z0-Z0)//TS),int((z1-Z0)//TS)+1):
            q=ln.intersection(box(X0+tx*TS,Z0+tz*TS,X0+(tx+1)*TS,Z0+(tz+1)*TS))
            for s in getattr(q,'geoms',[q]):
                if s.geom_type=='LineString' and s.length>1: tiles[tx,tz][0].append((c,[(p[0]-X0-tx*TS,p[1]-Z0-tz*TS) for p in s.coords]))
log('roads')
meta['roads']=mainroads
BT={'church':3,'chapel':3,'cathedral':3,'school':2,'university':2,'hospital':2,'civic':2,'public':2,'government':2,'commercial':1,'retail':1,'office':1,'hotel':1,'apartments':1,'warehouse':4,'industrial':4,'greenhouse':4,'hangar':4,'roof':5,'grandstand':5,'supermarket':1}
seen=set();nb=0
for i in range(6):
    for e in L(f'bld{i}'):
        if e['id'] in seen or len(e['geometry'])<4: continue
        seen.add(e['id']);g=np.array(G(e['geometry']));p=Polygon(g)
        if p.area<6: continue
        r=np.array(p.minimum_rotated_rectangle.exterior.coords)[:4];u=r[1]-r[0];v=r[2]-r[1];w,l=np.hypot(*u),np.hypot(*v)
        if w<l: u,w,l=v,l,w
        c=r.mean(0);t=e['tags'];k=BT.get(t['building'],0);f=max(.45,min(1,p.area/(w*l)))**.5
        w*=f;l*=f
        try: lev=int(float(t.get('building:levels',0)))
        except ValueError: lev=0
        if not lev: lev=(2 if hash((e['id']*7919)%100)<22 and p.area>70 else 1) if k==0 else (2 if p.area>200 else 1)
        if k==0 and p.area>900: k=4
        tx,tz=int((c[0]-X0)//TS),int((c[1]-Z0)//TS)
        tiles[tx,tz][1].append((c[0]-X0-tx*TS,c[1]-Z0-tz*TS,w,l,math.atan2(u[1],u[0])%math.pi,min(lev,20),k));nb+=1
log('buildings',nb)
tot=0;idx=[]
for (tx,tz),(r,b) in tiles.items():
    if not(0<=tx<28 and 0<=tz<22): continue
    o=[np.array([len(r),len(b)],'<u2').tobytes()]
    o.append(np.array([v for c,p in r for v in (c,len(p))],'<u2').tobytes())
    o.append(np.round(np.array([v for c,p in r for q in p for v in q])*8).clip(0,65535).astype('<u2').tobytes())
    b.sort(key=lambda q:(q[0]//512,q[1]//512));a=np.array(b).reshape(-1,7)
    for k,s in enumerate((8,8,10,10,10000,1,1)): o.append(np.round(a[:,k]*s).astype('<u2').tobytes())
    d=gzip.compress(b''.join(o),9,mtime=0);tot+=len(d);open(f'{OUT}t/{tx}_{tz}.bin','wb').write(d);idx.append(tx+tz*28)
meta['tiles']=sorted(idx);log('tiles',len(idx),tot//1024,'KB')
json.dump(meta,open(OUT+'meta.json','w',encoding='utf8'),ensure_ascii=False,separators=(',',':'),default=float);log('meta',os.path.getsize(OUT+'meta.json')//1024)
# ---- map picture
hh=h.copy()
for x,z,r,t in hills:
    i,j=(x-X0)/C,(z-Z0)/C;k=int(r/C)+1;s=np.s_[int(j)-k:int(j)+k+1,int(i)-k:int(i)+k+1];yy,xx=np.mgrid[-k:k+1,-k:k+1];hh[s]+=t*np.clip(1-(yy**2+xx**2)*C*C/r/r,0,1)
gz_,gx_=np.gradient(hh,C);sh=np.clip(1-(gx_*1.6+gz_*1.6),.45,1.5)[...,None]
pal=np.array([[178,190,112],[88,134,74],[205,204,128],[214,172,140],[92,128,92],[226,212,166],[70,140,160]],'f4')
im=nd.gaussian_filter(pal[code],(1,1,0))*sh
im=np.where((np.clip(wt,0,1)>.3)[...,None],im*.6+np.array([150,112,66])*sh*.4,im)
dp=np.clip(-h/46,0,1)[...,None]**.5;sea=np.array([96,190,186])*(1-dp)+np.array([20,86,104])*dp
a=np.clip(sd/40+.5,0,1)[...,None];im=im*a+sea*(1-a)
Image.fromarray(np.clip(im,0,255).astype('u1')).resize((2688,2112),Image.LANCZOS).save(OUT+'map.webp',quality=80);log('map',os.path.getsize(OUT+'map.webp')//1024)
