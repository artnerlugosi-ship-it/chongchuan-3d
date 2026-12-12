"""Read an 8km terrain patch of the riverside hills from the public AWS terrain tiles."""
from pathlib import Path
from math import *
from io import BytesIO
from PIL import Image
import numpy as np
import requests
import os
os.chdir(Path(__file__).resolve().parent)
def xy(lon,lat):
    return (lon+180)/360*8192, (1-asinh(tan(radians(lat)))/pi)*4096
x,y=xy(120.84,31.971)
s,t=xy(120.925,31.922)
raw=np.zeros(((int(t)-int(y)+1)*256,(int(s)-int(x)+1)*256),float)
for i in range(int(x),int(s)+1):
    for j in range(int(y),int(t)+1):
        url=f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/13/{i}/{j}.png'
        path=Path(f'dem-{i}-{j}.png')
        if not path.exists():
            r=requests.get(url,timeout=25);r.raise_for_status()
            path.write_bytes(r.content)
        d=np.asarray(Image.open(path),dtype=float)
        a,b=(i-int(x))*256,(j-int(y))*256
        h=d[:,:,0]*256+d[:,:,1]+d[:,:,2]/256-32768
        print(i,j,h.min(),h.max(),flush=True)
        raw[b:b+256,a:a+256]=h
np.savez('elevation.npz',grid=raw,x=int(x),y=int(y))

