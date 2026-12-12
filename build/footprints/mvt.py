"""Decode a subset of Protobuf/Mapbox vector tile fields for Overture building footprints."""
from tiles import *
def fields(raw):
    buf=io.BytesIO(raw)
    while buf.tell()<len(raw):
        idx,key=divmod(varint(buf),8)
        if key==0:value=varint(buf)
        elif key==1:value=struct.unpack('<d',buf.read(8))[0]
        elif key==2:value=buf.read(varint(buf))
        elif key==5:value=struct.unpack('<f',buf.read(4))[0]
        else:raise ValueError((key,idx))
        yield idx,value
def zig(v):
    return (v>>1)^-(v&1)
def val(raw):
    i,v=next(fields(raw))
    if i==1:return v.decode('utf8')
    if i==6:return zig(v)
    return v
def packed(raw):
    b=io.BytesIO(raw)
    while b.tell()<len(raw):yield varint(b)
def paths(raw):
    nums=packed(raw)
    x=y=0;path=[]
    for cmd in nums:
        count,op=divmod(cmd,8)
        if op==7:continue
        if op not in (1,2):raise ValueError(op)
        for _ in range(count):
            if op==1 and path:
                yield path
                path=[]
            x+=zig(next(nums));y+=zig(next(nums))
            path.append((x,y))
    if path:yield path
def decode(raw):
    for k,layer in fields(gzip.decompress(raw)):
        if k!=3:continue
        parts=defaultdict(list)
        for i,v in fields(layer):parts[i].append(v)
        name=parts[1][0].decode('utf8')
        extent=parts[5][0]
        keys=[v.decode('utf8') for v in parts[3]]
        values=[val(v) for v in parts[4]]
        for feature in parts[2]:
            feat=dict(fields(feature));tags=packed(feat.get(2,b''))
            props={keys[k]:values[v] for k,v in zip(tags,tags)}
            yield name,extent,props,list(paths(feat[4]))
if __name__=='__main__':
    for coord,raw in read_tiles('buildings'):
        print(coord,next(decode(raw)))
        break
