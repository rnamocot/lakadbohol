"""ESA WorldCover 2021 10 m (CC BY 4.0), just the Bohol window -> raw/cover.npy"""
import rasterio,numpy as np
from rasterio.windows import from_bounds
with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',GDAL_NUM_THREADS='4'):
    d=rasterio.open('/vsicurl/https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_N09E123_Map.tif')
    b=(123.6,9.4,124.75,10.3);w=from_bounds(*b,d.transform)
    a=d.read(1,window=w,out_shape=(int(w.height/2),int(w.width/2)))
np.save('raw/cover.npy',a);print(a.shape,dict(zip(*np.unique(a,return_counts=True))))
