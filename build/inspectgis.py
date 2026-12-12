import pickle,sys,os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0,'libs')
from PIL import Image, ImageDraw
import shapely as s
ds=pickle.load(open('features.pkl','rb'))
def make(name,x,y,w,h,k):
    im=Image.new('RGB',(round(w*k),round(h*k)),'#e6e7d9')
    d=ImageDraw.Draw(im)
    bb=s.box(x,y,x+w,y+h)
    s.prepare(bb)
    def cv(r):return [((a-x)*k,(b-y)*k) for a,b in r.coords]
    def poly(g,c):
        if g.geom_type=='Polygon':
            d.polygon(cv(g.exterior),fill=c)
            for r in g.interiors:d.polygon(cv(r),fill='#ddd')
        elif hasattr(g,'geoms'):
            for p in g.geoms:poly(p,c)
    for l,t,g in ds:
        if l!='area' or not bb.intersects(g):continue
        if 'landuse' in t or 'leisure' in t or t.get('natural')=='wood':
            c={'industrial':'#999fa3','residential':'#e7c7b9','commercial':'#faad82','retail':'#ef964d'}.get(t.get('landuse'),'#66ba86')
            poly(g,c)
    for l,t,g in ds:
        if l=='area' and t.get('natural')=='water' and bb.intersects(g):poly(g,'#267ea8')
    for l,t,g in ds:
        if l=='line' and bb.intersects(g):
            if 'highway' in t:d.line(cv(g),fill='#999376',width=max(1,round(10*k)))
            if 'waterway' in t and not g.is_closed:d.line(cv(g),fill='#1a5578',width=max(1,round(12*k)))
        if l=='area' and 'building' in t and bb.intersects(g):poly(g,'#504946')
    for a in range(x,x+w,500 if k>.18 else 2000):
        for b in range(y,y+h,500 if k>.18 else 2000):
            u,v=(a-x)*k,(b-y)*k
            d.ellipse((u-2,v-2,u+2,v+2),fill='red')
            d.text((u+4,v),f'{a},{b}',fill='black',stroke_width=1,stroke_fill='white')
    im.save(name+'.png')
make('city',-6000,-8500,16000,18000,.074)
make('old',-1500,-3500,3500,3500,.32)
make('mount',0,4000,4500,3000,.30)
make('lake',5500,2500,3000,3000,.34)

