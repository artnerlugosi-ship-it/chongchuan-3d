"""Filter Geofabrik's Jiangsu OSM extract, convert to a local metric coordinate system."""
import sys,json,os
from pathlib import Path
os.chdir(Path(__file__).resolve().parent)
sys.path.insert(0,'libs')
import osmium as osm
import shapely as sh
from shapely.geometry import box, mapping
from shapely.affinity import affine_transform
from collections import Counter
import pickle
from math import *
writer = osm.geom.WKBFactory()
extent=box(120.64,31.695,121.295,32.21)
sh.prepare(extent)
def local(x,y):return (round((x-120.86)*94492,1),round((32-y)*110891,1))
def metric(shape):return affine_transform(shape,[94492,0,0,-110891,-120.86*94492,32*110891])
ds=[]
def save(k,t,g):
    ds.append((k,dict(t),g))
def pointtags(t):
    return any(a in t for a in ('tourism','building','historic','amenity','natural','place','man_made','leisure','railway','landuse','water','waterway','boundary'))
def inarea(n):
    return n.location.valid() and 120.64<n.lon<121.295 and 31.695<n.lat<32.21
class Process(osm.SimpleHandler):
    def node(self,n):
        if 'name' in n.tags and inarea(n) and pointtags(n.tags):save('pt',n.tags,sh.Point(local(n.lon,n.lat)))
    def way(self,w):
        t=w.tags
        if len(w.nodes)<2 or not any(a in t for a in ('highway','waterway','railway','natural','barrier')):return
        if not inarea(w.nodes[0]) and not inarea(w.nodes[-1]) and not inarea(w.nodes[len(w.nodes)//2]):return
        try:g=sh.from_wkb(writer.create_linestring(w))
        except Exception:return
        if g.intersects(extent):save('line',t,metric(g))
    def area(self,a):
        t=a.tags
        if not pointtags(t):return
        try:
            p=next(iter(next(iter(a.outer_rings()))))
            if not inarea(p) and not any(k in t for k in ('water','waterway','boundary','natural')):return
            g=sh.from_wkb(writer.create_multipolygon(a))
            if not sh.intersects(extent,g):return
            g=metric(sh.make_valid(g).intersection(extent))
        except Exception:return
        if not g.is_empty: save('area',t,g)
if __name__=='__main__':
    Process().apply_file('jiangsu.osm.pbf',locations=True,idx='flex_mem')
    pickle.dump(ds,open('features.pkl','wb'))
    print(len(ds),Counter(x[0] for x in ds))
    print(Counter(k for kind,t,g in ds if kind=='area' for k in t).most_common(40))
    with open('named.tsv','w',encoding='utf-8') as f:
        for kind,t,g in ds:
            if 'name' in t:print(t['name'],kind,round(g.centroid.x),round(g.centroid.y),round(g.area),round(g.length),t.get('building',''),t.get('natural',''),t.get('water',''),t.get('landuse',''),file=f,sep='\t')


