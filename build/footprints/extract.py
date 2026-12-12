"""Regenerate the WGS84 building layer. Python >= 3.10 and requests required."""
from mvt import *
from collections import Counter
import sys,pickle,itertools

west,south,east,north=bounds
def area2(path):
    return sum(a[0]*b[1]-a[1]*b[0] for a,b in zip(path,path[1:]+path[:1]))

def unproject(path,z,x,y,extent):
    return [[round((x+u/extent)*360/(1<<z)-180,6),round(math.degrees(math.atan(math.sinh(math.pi*(1-2*(y+v/extent)/(1<<z))))),6)] for u,v in path]
def extract(extension=False):
    rows={}
    ext=(120.725,31.784,121.085,32.15)
    records=read_tiles('buildings')
    if extension:
        sys.path.insert(0,str(base.parent/'libs'))
        import shapely
        boundary=next(g for k,tags,g in pickle.loads((base.parent/'features.pkl').read_bytes()) if k=='area' and tags.get('name')=='崇川区')
        shapely.prepare(boundary)
        records=itertools.chain(records,read_tiles('buildings',region=ext,skip=tile_bounds(14)))
    for (z,x,y),raw in records:
        for name,extent,props,paths in decode(raw):
            if name!='building' or props.get('is_underground'): continue
            if not paths:continue
            # Keep the more complete copy of polygons crossing a tile edge.
            ring=max(paths,key=area2)
            if ring[0]==ring[-1]:ring=ring[:-1]
            if len(ring)<3:continue
            size=area2(ring)
            key=props['id']
            if size<=rows.get(key,(0,))[0]:continue
            poly=unproject(ring,z,x,y,extent)
            lon=sum(p[0] for p in poly)/len(poly);lat=sum(p[1] for p in poly)/len(poly)
            central=west<=lon<=east and south<=lat<=north
            if not central:
                if not extension or not(ext[0]<=lon<=ext[2] and ext[1]<=lat<=ext[3]):continue
                if not shapely.contains_xy(boundary,(lon-120.86)*94492,(32-lat)*110891):continue
            height=props.get('height') or (props.get('num_floors') or 0)*3.2
            height=round(height,1) if 0<height<=460 else 0
            rows[key]=(size,height,poly,props.get('@geometry_source',''),central)
    rows={k:r[:4] for k,r in rows.items() if r[4]!=extension}
    target=base.parent.parent/'data'/('extension.json' if extension else 'footprints.json')
    output=[[h,poly] for size,h,poly,source in rows.values()]
    target.write_text(json.dumps(output,separators=(',',':')),encoding='utf8')
    print(len(rows),'buildings',sum(1 for e in output if e[0]),'heights', sum(len(e[1]) for e in output),'vertices',target.stat().st_size,'bytes.')
    print('Breakdown',Counter(e[3] for e in rows.values()))
    print('Complexity',Counter(len(e[1]) for e in output).most_common(15))
    print('Height max',max(e[0] for e in output))
if __name__=='__main__':extract('--extension' in sys.argv)
