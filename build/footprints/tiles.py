"""Read a bounded subregion from official Overture PMTiles, v3."""
import requests, concurrent.futures, io, gzip, struct, math, bisect, pathlib, json, time, threading
from collections import defaultdict
base = pathlib.Path(__file__).parent
release = '2026-11-18.0'
bounds = 120.72,31.90,120.99,32.14
local=threading.local()
def fetch(theme,offset,size):
    target=base / f'{theme}-{offset}-{size}.bin'
    if target.is_file() and target.stat().st_size==size:return target.read_bytes()
    if not hasattr(local,'session'):local.session=requests.Session()
    for attempt in range(3):
        try:
            with local.session.get(f'https://tiles.overturemaps.org/{release}/{theme}.pmtiles',headers={'Range':f'bytes={offset}-{offset+size-1}'},timeout=22,stream=True) as r:
                if r.status_code==429:time.sleep(3*(attempt+1));continue
                assert r.status_code==206 and r.headers['Content-Range'].startswith('bytes %s-'%offset),(r.status_code,r.headers)
                raw=r.content
                assert len(raw)==size,(len(raw),size)
                target.write_bytes(raw)
                print('Downloaded',size,'bytes',flush=True)
                return raw
        except Exception as ex:
            if attempt==2:raise
            print(repr(ex),flush=True); time.sleep(1)
    raise RuntimeError('rate limited')
def tileid(z,x,y):
    idx=(4**z-1)//3
    for k in reversed(range(z)):
        s=1<<k
        a,b=int(bool(x&s)),int(bool(y&s))
        idx+=((3*a)^b)*s*s
        if not b:
            if a:x,y=s-1-x,s-1-y
            x,y=y,x
    return idx
def varint(buf):
    v=0;j=0
    while True:
        a=buf.read(1)[0];v|=(a&127)<<j
        if a<128:return v
        j+=7
def directory(raw):
    buf=io.BytesIO(gzip.decompress(raw));n=varint(buf)
    keys=[];v=0
    for i in range(n):
        v+=varint(buf);keys.append(v)
    runs=[varint(buf) for i in range(n)]
    sizes=[varint(buf) for i in range(n)]
    offs=[]
    for i in range(n):
        q=varint(buf)
        offs.append(q-1 if q else offs[-1]+sizes[i-1])
    return keys,list(zip(offs,sizes,runs))
def tile_bounds(z,region=None):
    a,b,c,d=region or bounds
    def tx(lon):return int((lon+180)*2**z/360)
    def ty(lat):return int((1-math.asinh(math.tan(math.radians(lat)))/math.pi)*2**(z-1))
    return {tileid(z,x,y):(z,x,y) for x in range(tx(a),tx(c)+1) for y in range(ty(d),ty(b)+1)}
def read_tiles(theme,z=None,region=None,skip=None):
    header=fetch(theme,0,16384)
    root,rootsz,metadata,metasz,leaf,leafsz,tiles,tilesz,nt,nn,nc,cluster,comp,tcomp,fmt,mnz,mxz=struct.unpack_from('<11Q6B',header,8)
    assert comp==tcomp==2 and fmt==1
    z=z or mxz
    keys,values=directory(header[root:root+rootsz])
    groups=defaultdict(list)
    for idx,coord in tile_bounds(z,region).items():
        if skip and idx in skip:continue
        groups[values[bisect.bisect_right(keys,idx)-1]].append((idx,coord))
    print('zoom',z,'requested tiles',sum(map(len,groups.values())),'leaves',len(groups),flush=True)
    wanted=[]
    def leaf_task(item):
        (offset,sz,run),group=item
        kk,vv=directory(fetch(theme,leaf+offset,sz))
        for idx,coord in group:
            i=bisect.bisect_right(kk,idx)-1
            p,n,r=vv[i]
            if r>0 and kk[i]+r>idx:wanted.append((tiles+p,n,coord))
    with concurrent.futures.ThreadPoolExecutor(3) as pool:list(pool.map(leaf_task,groups.items()))
    chunks=[]
    for p,n,coord in sorted(wanted):
        if not chunks or p>chunks[-1][1]+40000 or p-chunks[-1][0]>4000000:chunks.append([p,p+n,[]])
        chunks[-1][1]=p+n
        chunks[-1][2].append((p,n,coord))
    total=sum(b-a for a,b,_ in chunks)
    print('tiles found',len(wanted),'chunks',len(chunks),'bytes',total,flush=True)
    if total>125000000:raise RuntimeError('data too large')
    def chunk_task(chunk):
        a,b,items=chunk
        raw=fetch(theme,a,b-a)
        return [(coord,raw[p-a:p-a+n]) for p,n,coord in items]
    with concurrent.futures.ThreadPoolExecutor(4) as pool:
        for results in pool.map(chunk_task,chunks):
            yield from results
if __name__=='__main__':
    for _,raw in read_tiles('buildings'):pass
