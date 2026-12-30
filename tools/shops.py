"""Real shops, malls and eateries from the OpenStreetMap extracts in raw/ -> ../src/shops.json as [x, z, name, type]."""
import json,math
LA0,LO0=9.85,124.17;KX=111320*math.cos(math.radians(LA0))*1.0011;KZ=110610
AM={'restaurant','cafe','fast_food','bar','pharmacy','bank','marketplace','fuel','food_court','ice_cream'};out=[];seen=set()
for f in ['bld0','bld1','bld2','bld3','bld4','bld5','poi']:
    for e in json.load(open(f'raw/{f}.json',encoding='utf8'))['elements']:
        t=e.get('tags') or {};k=t.get('shop') or (t.get('amenity') if t.get('amenity') in AM else None) or ('retail' if t.get('building') in('retail','supermarket') else None);n=(t.get('name') or '').strip()
        if not k or not 2<len(n)<=38 or not n.isprintable() or any(ord(c)>0x24f for c in n): continue
        g=e.get('geometry')
        if g: la=[p['lat'] for p in g];lo=[p['lon'] for p in g];a,o=(min(la)+max(la))/2,(min(lo)+max(lo))/2
        elif 'lat' in e: a,o=e['lat'],e['lon']
        elif 'center' in e: a,o=e['center']['lat'],e['center']['lon']
        elif 'bounds' in e: b=e['bounds'];a,o=(b['minlat']+b['maxlat'])/2,(b['minlon']+b['maxlon'])/2
        else: continue
        r=[round((o-LO0)*KX,1),round(-(a-LA0)*KZ,1),n,k];q=(n,round(r[0]/20),round(r[1]/20))
        if q not in seen: seen.add(q);out.append(r)
json.dump(out,open('../src/shops.json','w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
print(len(out),[(r[2],r[:2]) for r in out if r[3] in('mall','supermarket','department_store')])
