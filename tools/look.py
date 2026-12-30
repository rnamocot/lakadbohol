import json,collections
L=lambda k:json.load(open(f'raw/{k}.json',encoding='utf8'))['elements']
for e in L('admin'): print(e['tags'].get('admin_level'),e['tags'].get('name'),e['id'],end='; ')
print()
P=L('places');print(collections.Counter(e['tags']['place'] for e in P))
print([ (e['tags'].get('name'),e['tags']['place']) for e in P if e['tags']['place'] in('town','city','municipality')])
print(collections.Counter(e['tags']['highway'] for e in L('roads')))
b=L('bld1');print(collections.Counter(e['tags']['building'] for e in b).most_common(25))
import re
for e in L('poi'):
    t=e['tags'];n=t.get('name')
    if n and re.search(r'choc|tarsier|baclayon|blood|sandugo|watch|falls|cave|alona|hanging|church|cathedral|parish|man.?made|forest|adventure|rice terr|airport|bohol|lamanok|quinale|virgin|beach$|shrine|peak|plaza rizal|bridge|circle',n,re.I) and (t.get('tourism') not in('hotel','guest_house','hostel','apartment','motel')):
        c=e.get('lat') and (e['lat'],e['lon']) or ((e['bounds']['minlat']+e['bounds']['maxlat'])/2,(e['bounds']['minlon']+e['bounds']['maxlon'])/2)
        print(n,'|',t.get('tourism') or t.get('historic') or t.get('natural') or t.get('waterway') or t.get('amenity') or t.get('aeroway') or '-','%.4f,%.4f'%c,end=' ; ')
