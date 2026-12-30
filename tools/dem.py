"""Elevation tiles (AWS Terrain Tiles, zoom 12) -> raw/dem.npy"""
import requests,io,math,numpy as np
from PIL import Image
from concurrent.futures import ThreadPoolExecutor as T
Z=12;n=2**Z
tx=lambda lo:(lo+180)/360*n
ty=lambda la:(1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*n
x0,x1,y0,y1=int(tx(123.6)),int(tx(124.75)),int(ty(10.3)),int(ty(9.4))
s=requests.Session()
def g(p):
    x,y=p;a=np.asarray(Image.open(io.BytesIO(s.get(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{x}/{y}.png',timeout=60).content)).convert('RGB')).astype('f4')
    return p,a[...,0]*256+a[...,1]+a[...,2]/256-32768
H=np.zeros(((y1-y0+1)*256,(x1-x0+1)*256),'f4')
for (x,y),a in T(8).map(g,[(x,y) for x in range(x0,x1+1) for y in range(y0,y1+1)]): H[(y-y0)*256:(y-y0+1)*256,(x-x0)*256:(x-x0+1)*256]=a
np.save('raw/dem.npy',H);np.save('raw/dem_o.npy',[x0,y0,Z]);print(H.shape,H.min(),H.max())
