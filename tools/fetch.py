"""Downloads the open data the map is made of into tools/raw (skips what is there)."""
import requests, os, time, json
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'raw')
UA={'User-Agent':'game-map-builder/1.0'}
A='area["ISO3166-2"="PH-BOH"]->.a;'
BB='(9.40,123.60,10.35,124.75)'
Q={
'admin':A+'relation["boundary"="administrative"]["admin_level"~"^(4|5|6|7|8)$"](area.a);out tags center;',
'towns':A+'relation["boundary"="administrative"]["admin_level"="6"](area.a);out geom;',
'coast':'way["natural"="coastline"]'+BB+';out geom;',
'roads':A+'way["highway"~"^(trunk|primary|secondary|tertiary|unclassified|residential|service|track|living_street|pedestrian|trunk_link|primary_link)$"](area.a);out geom;',
'water':A+'(way["natural"="water"](area.a);relation["natural"="water"](area.a);way["waterway"~"^(river|riverbank)$"](area.a););out geom;',
'places':A+'node["place"](area.a);out;',
'poi':A+'(nwr["tourism"](area.a);nwr["historic"](area.a);nwr["amenity"="place_of_worship"]["name"](area.a);nwr["natural"~"^(peak|beach|cave_entrance|spring)$"]["name"](area.a);nwr["waterway"="waterfall"](area.a);nwr["aeroway"](area.a);nwr["man_made"~"^(lighthouse|tower|pier)$"](area.a);nwr["leisure"~"^(park|nature_reserve|stadium)$"]["name"](area.a);nwr["amenity"~"^(ferry_terminal|townhall|marketplace)$"](area.a);nwr["bridge"]["name"](area.a););out geom;',
}
for i,(a,b) in enumerate([(9.40,9.62),(9.62,9.70),(9.70,9.80),(9.80,9.92),(9.92,10.02),(10.02,10.35)]):
    Q[f'bld{i}']=f'[bbox]'.replace('[bbox]','')+A+f'way["building"](area.a)({a},123.6,{b},124.75);out geom;'
for k,q in Q.items():
    p=f'{R}/{k}.json'
    if os.path.exists(p): continue
    for t in range(6):
        try:
            r=requests.post('https://overpass-api.de/api/interpreter',data={'data':'[out:json][timeout:300];'+q},headers=UA,timeout=400)
            if r.ok and 'remark' not in r.text[-600:]:
                open(p,'wb').write(r.content); print(k,len(r.content)//1024,'KB',len(r.json()['elements']),flush=True); break
            print(k,r.status_code,r.text[-200:],flush=True)
        except Exception as e: print(k,e,flush=True)
        time.sleep(15)
