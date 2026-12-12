"""Bake real vector geography into a compact multi-resolution, offline Three.js scene."""
import os, sys, pickle, json, math, time, re
from pathlib import Path
os.chdir(Path(__file__).resolve().parent)
sys.path.insert(0,'libs')
import cv2 as cv, numpy as np, shapely as sh
from scipy.ndimage import map_coordinates, gaussian_filter
from math import hypot,sin,cos,pi
from PIL import Image
cv.setNumThreads(3)
start=time.time()
def log(*a):print(round(time.time()-start,2),*a,flush=True)
rng=np.random.default_rng(486)
ds=pickle.load(open('features.pkl','rb'))
out=Path('../data')
district=next(g for k,t,g in ds if k=='area' and t.get('name')=='崇川区')
public=district.buffer(550)
sh.prepare(public)
# Local DEM, denoised outside the riverside hills. Adapt the ground under the temple.
e=np.load('elevation.npz')
z,x=np.mgrid[3840:7681:10,0:4801:10]
i=((x/94492+120.86+180)/360*8192-e['x'])*256-.5
j=((1-np.arcsinh(np.tan(np.radians(32-z/110891)))/pi)*4096-e['y'])*256-.5
h=map_coordinates(e['grid'],[j,i],mode='nearest',order=3)
h=np.maximum(h-6,0)*1.1
h*=np.clip((60+np.maximum.reduce([r-np.hypot((x-a)*sx,(z-b)*sy) for a,b,r,sx,sy in [(867,5025,115,1,1),(1302,5170,216,.91,1.3),(2154,5243,338,1,1.2),(2881,5641,225,1,.8),(3514,6349,340,1,.8)]]))/100,0,1)
h=gaussian_filter(h,1.25)
h=np.maximum(h,23*np.exp(-(((x-867)/82)**2+((z-5025)/66)**2)))
h=np.maximum(h,105-np.maximum(np.hypot(x-2154,z-5243)-44,0)*.65)
h=np.maximum(0,h)
h=np.round(h*2).astype('uint8')
Image.fromarray(h).save(out/'dem.png')
def ground(a,b):
    if not (0<a<4800 and 3840<b<7680):return 0
    return float(h[round((b-3840)/10),round(a/10)])/2
# Compile polygon and centreline arrays in metre units, independent of raster resolution.
water=[]; streams=[]; zones=[]; roads=[]; bridges=[]; rails=[]; info=[]
def parts(g):
    if g.geom_type=='Polygon':yield g
    elif hasattr(g,'geoms'):
        for q in g.geoms:yield from parts(q)
def addpolys(dest,g,v):
    for p in parts(g):
        if p.area<8:continue
        dest.append((np.asarray(p.bounds),v,[np.asarray(r.coords,dtype=np.float32) for r in [p.exterior,*p.interiors]]))
wmap=dict(motorway=22,trunk=21,primary=19,secondary=16,tertiary=12,residential=7,pedestrian=6,service=5,unclassified=7,footway=2.8,path=2.5,cycleway=3,steps=3,track=4,living_street=5)
for l,t,g in ds:
    if l=='pt':continue
    if l=='line':
        if t.get('tunnel') in ('yes','culvert') or t.get('layer','').startswith('-'):continue
        if 'waterway' in t and not g.is_closed:
            width={'river':19,'canal':12,'stream':6,'ditch':4,'drain':3}.get(t['waterway'],0)
            if t.get('name','') in ('通扬运河','通吕运河','通启运河','九圩港'):width=48
            if t.get('name')=='宝塔河':width=8
            if width:streams.append((np.asarray(g.bounds),width,np.array(g.coords,dtype=np.float32)))
        if 'highway' in t:
            key=t['highway'];w=wmap.get(key,8 if key.endswith('_link') else 0)
            if not w:continue
            if t.get('oneway')=='yes' and w>11:w*=.66
            arr=np.array(g.coords,dtype=np.float32)
            raised=t.get('bridge','no')!='no' or t.get('layer') in ['1','2','3']
            roads.append((np.asarray(g.bounds),w,arr,raised))
            if raised and public.intersects(g):
                bridges.append([round(w,1),list(np.round(arr.flatten()).astype(int).tolist())])
        if t.get('railway') in ('rail','light_rail'):
            rails.append((np.asarray(g.bounds),5,np.array(g.coords,dtype=np.float32)))
    if l!='area':continue
    if t.get('natural')=='water' or t.get('waterway')=='riverbank':
        addpolys(water,g,1)
    code=0
    if t.get('landuse') in ['residential','industrial','retail','commercial','construction','railway'] or t.get('amenity') in ['university','hospital','school','parking','college']:code=2
    if t.get('landuse') in ('industrial','railway'):code=3
    if t.get('leisure') in ('park','garden','nature_reserve') or t.get('landuse') in ('grass','greenfield','flowerbed','meadow','recreation_ground'):code=4
    if t.get('natural') in ('wood','scrub','wetland','grassland') or t.get('landuse')=='forest':code=5
    if t.get('leisure') in ('pitch','track'):code=6
    if t.get('tourism')=='attraction' and t.get('name') in ('狼山风景区','军山风景区'):code=4
    if code:addpolys(zones,g,code)
    if 'building' in t and not (t.get('building') in ('roof','construction') or t.get('location')=='underground'):
        info.append((g.centroid.x,g.centroid.y,t.get('building','yes'),t.get('name','')))
zones.sort(key=lambda p:p[1]);roads.sort(key=lambda p:p[1])
log('map',len(water),len(roads),len(bridges))
def filterbox(rows):
    b=np.array([r[0] for r in rows]);return lambda x,z,w,d:[rows[n] for n in np.flatnonzero((b[:,2]>=x)&(b[:,0]<x+w)&(b[:,3]>=z)&(b[:,1]<z+d))]
fw,fz,fr,fs,ft=map(filterbox,(water,zones,roads,streams,rails))
def layout(x,z,w,d,scale):
    size=round(d*scale),round(w*scale)
    corner=np.array([x,z],dtype=np.float32)
    def pts(a):return np.rint((a-corner)*scale).astype(np.int32)
    area=np.ones(size,'uint8')
    for b,v,rings in fz(x,z,w,d):
        cv.fillPoly(area,[pts(r) for r in rings],v)
    # Greening in the riverside scenic area and the eastern shore of the lake
    for poly in [[(230,4030),(1700,4170),(2380,4400),(2440,5170),(2870,5230),(3540,4400),(4550,4600),(4420,5650),(3600,5890),(4070,7500),(1500,6200)],[(7060,2990),(7500,3050),(7580,4500),(7500,4930),(7040,4920)]]:
        v=pts(np.array(poly))
        amask=np.zeros(size,'uint8');cv.fillPoly(amask,[v],1);area[(area==1)&(amask>0)]=4
    wet=np.zeros(size,'uint8')
    for b,v,rings in fw(x,z,w,d):cv.fillPoly(wet,[pts(r) for r in rings],255)
    for b,v,r in fs(x,z,w,d):cv.polylines(wet,[pts(r)],False,255,max(1,round(scale*v)))
    streets=np.zeros(size,'uint8')
    for b,v,r,up in fr(x,z,w,d):
        cv.polylines(streets,[pts(r)],False,3 if v>10 else 2 if v>4 else 1,max(1,round(scale*v)))
    return area,wet,streets,pts
def mask(x,z,w,d,scale):
    a,b,c,p=layout(x,z,w,d,scale)
    a[b>0]=0;a[c>0]=7
    return a
zone=mask(-14000,-17000,36000,42000,.25)
def zoneAt(a,b):
    return int(zone[round((b+17000)*.25),round((a+14000)*.25)]) if -13998<a<21990 and -16998<b<24990 else -1
log('mask')
from scipy.spatial import cKDTree
fp=json.load(open(out/'footprints.json'))
if (out/'extension.json').is_file():fp.extend(json.load(open(out/'extension.json')))
A=np.array([[(np.mean([p[0] for p in poly])-120.86)*94492,(32-np.mean([p[1] for p in poly]))*110891] for v,poly in fp])
dist,near=cKDTree([r[:2] for r in info]).query(A)
valid=sh.contains_xy(public,A[:,0],A[:,1])
real=sh.contains_xy(district,A[:,0],A[:,1])
# OSM model replacements. Coordinates are x east, z south, measured in metres.
sites=[(2154,5243,60),(1012,-1442,40),(-117,-2571,53),(48,-2259,33),(-396,-1943,25),(7256,3462,154),(2888,3478,142)]
def exclude(a,b,extra=0):
    return any((a-c)**2+(b-d)**2<(r+extra)**2 for c,d,r in sites) or -5223-extra<a<-5058+extra and -7267-extra<b<-7100+extra
bld=[];rows=[];realcount=0;tags=0
for n,((height,poly),(a,b)) in enumerate(zip(fp,A)):
    if not valid[n] or exclude(a,b) or zoneAt(a,b)==0:continue
    xy=np.array([[(lon-120.86)*94492,(32-lat)*110891]for lon,lat in poly],dtype=np.float32)
    x0,z0=xy.min(0);x1,z1=xy.max(0)
    if (x1-x0)*(z1-z0)<20 or max(x1-x0,z1-z0)>425:continue
    ar=cv.contourArea(xy)
    if ar<20:continue
    kind,name=info[near[n]][2:] if dist[n]<12 else ('','')
    if name=='个簃艺术馆' and ar>2500:continue
    if kind=='roof' or '站' in name and '地铁' in name or name in ['南通大剧院','体育公园','和平桥站']:continue
    cat=zoneAt(a,b)
    if cat==7 and ar<95:continue
    # 0 is concrete, 1 residential, 2 glass, 3 industrial, 4 clay, 5 grey tile.
    style=0
    downtown=hypot(a-100,b+1850)
    clustered=math.sin(math.floor(a/220)*179.8+math.floor(b/180)*187.12)*.5+.5
    if kind in ('warehouse','industrial') or cat==3:style=3
    elif (ar>4100 or kind in ('commercial','office','hotel','retail','train_station')):style=2
    elif ar<230 or -600<a<520 and -2840<b<-2300 or cat in (4,5) and ar<580:style=5 if clustered>.26 else 4
    elif kind in ('apartments','residential') or ar<2000:style=1
    if height>0:tags+=1
    else:
        if style==3:height=6+rng.integers(1,4)*3
        elif style==2:
            height=(16 if ar>3600 else 22)+round(clustered*16)
            if ar<3000 and rng.random()<.36:height+=int(rng.integers(8,22))*3
        elif style in (4,5):height=4+round(clustered*2)*2.2
        elif style==1:
            height=3*(5+round(clustered*2))
            if downtown>1500 and ar>440 and clustered>.61 and not (b<-6300 or b>6600):height=3*(11+round((clustered-.61)*31))
            if not kind and ar<460:height=6+round(clustered*3)*3
        else:height=13+round(clustered*4)*3
        if cat in (4,5) or ground(a,b)>1:height=min(height,10)
    if height>43 and style==0:style=2
    if 904<a<1100 and -1560<b<-1360:height=min(height,7);style=5
    if -5340<a<-4920 and -7280<b<-6900:height=min(height,12);style=3
    if 1480<a<2560 and 4820<b<5700:height=min(height,8);style=5
    if 6880<a<7510 and 3250<b<3790 and ar<1100:continue
    if height<3:height=3
    if height>200:height=135
    if ar<68 and height>10:height=7
    if real[n]:realcount+=1
    if len(xy)>5:xy=cv.approxPolyDP(xy,.75,True).reshape(-1,2)
    if len(xy)<3:continue
    cols=np.rint(xy*2).astype('int32')
    if cv.contourArea(cols)<55:continue
    rows.append([round(float(height)),style,*cols.flatten().tolist()])
    bld.append(([x0,z0,x1,z1],float(height),style,xy))
log('buildings',len(rows),realcount,tags)
fb=filterbox(bld)
del fp,A,zone
trees=[]
def texture(key,x,z,w,d,W,detail):
    scale=W/w
    a,wet,c,pts=layout(x,z,w,d,scale);size=a.shape
    rgb=np.array([[33,100,105],[139,159,117],[177,174,154],[173,170,157],[96,143,84],[64,118,76],[103,161,116]],'uint8')[a]
    # Diffuse embankment, paved walkway, tree belts, road casings.
    coast=cv.dilate(wet,cv.getStructuringElement(cv.MORPH_ELLIPSE,(2*round(20*scale)+1,)*2))
    rgb[(coast>0)&(a!=3)]=[81,133,79]
    rgb[cv.dilate(wet,np.ones((max(2,round(6*scale))+1,)*2,'uint8'))>0]=[194,184,154]
    rgb[cv.dilate(c,np.ones((2*round(5*scale)+1,)*2,'uint8'))>1]=[109,147,86]
    rgb[cv.dilate(c,np.ones((2*round(2.5*scale)+1,)*2,'uint8'))>0]=[211,202,179]
    rgb[c==1]=[208,193,163];rgb[c==2]=[148,149,140];rgb[c==3]=[119,130,130]
    if key=='old':
        # The pedestrian bridge by the pagoda crosses a narrow canal.
        cv.polylines(wet,[pts(np.array([[1051,-1444],[1060,-1417],[1070,-1389]]))],False,0,5)
    for b,v,r,up in fr(x,z,w,d):
        if not up and v>=7:cv.polylines(wet,[pts(r)],False,0,max(2,round(scale*(v+2))))
    if detail:
        for b,v,r,up in fr(x,z,w,d):
            if v>10:cv.polylines(rgb,[pts(r)],False,(213,207,171),1,cv.LINE_AA)
    for b,v,r in ft(x,z,w,d):cv.polylines(rgb,[pts(r)],False,(133,110,89),max(1,round(6*scale)))
    buildings=fb(x,z,w,d)
    blocked=np.zeros(size,'uint8');shadow=np.zeros(size,'uint8')
    for b,height,style,r in buildings:
        p=pts(r);cv.fillPoly(blocked,[p],255)
        vec=np.int32([.64*height*scale,-.42*height*scale])
        cv.fillConvexPoly(shadow,cv.convexHull(np.concatenate([p,p+vec])),138 if height>18 else 109)
    shadow=cv.GaussianBlur(shadow,(0,0),max(.6,1.6*scale))
    shade=cv.GaussianBlur(blocked,(0,0),max(.7,5*scale))
    shadow=cv.addWeighted(shadow,1,shade,.3,0)
    if detail or key=='city':
        blocked=cv.dilate(blocked,np.ones((2*round(3*scale)+1,)*2,'uint8'))
        blocked[(wet>0)|(c>0)|(a==6)]=255
        dist=cv.distanceTransform((blocked==0).astype('uint8'),cv.DIST_L2,3)
        # Jittered placement at the correct ground height. Richer foliage at authored stops.
        step=5.9 if detail else 17
        gx,gz=np.meshgrid(np.arange(x+step*.5,x+w,step),np.arange(z+step*.5,z+d,step))
        gx=gx.ravel()+rng.uniform(-step*.45,step*.45,gx.size);gz=gz.ravel()+rng.uniform(-step*.45,step*.45,gz.size)
        u=np.clip(np.int32((gx-x)*scale),0,size[1]-1);v=np.clip(np.int32((gz-z)*scale),0,size[0]-1)
        cover=np.array([0,.21,.165,.065,.52,.92,0])[a[v,u]]
        cover[coast[v,u]>0]=.5
        cover[cv.dilate(c,np.ones((2*round(10*scale)+1,)*2,'uint8'))[v,u]>1]=.37
        if detail:cover[(a[v,u]==5)]=.97
        if key=='hills':
            cover[((gx-2154)**2+(gz-5243)**2)<136**2]=.99
        if key=='old':
            cover[((gx-1012)**2+(gz+1441)**2)<103**2]=.68
        if not detail:cover*=1.45
        keep=(dist[v,u]>.9*scale)&(rng.random(u.size)<cover)
        treeShadow=np.zeros(size,'uint8')
        for tx,tz,tu,tv in zip(gx[keep],gz[keep],u[keep],v[keep]):
            if not detail and any(bx<tx<bx+bw and bz<tz<bz+bd for _,bx,bz,bw,bd,_,de in regions if de):continue
            if exclude(tx,tz,-5) and not (tx>2065 and tx<2220 and 5180<tz<5310 and hypot(tx-2154,tz-5243)>30):continue
            r=float(rng.uniform(2.4,5.8))*(1 if detail else 1.45)
            if a[tv,tu]==5:r*=1.34
            r=min(r,dist[tv,tu]/scale+1.55)
            if r<1.8:continue
            trees.extend([round(tx),round(tz),round(r*10)])
            cv.circle(treeShadow,(int(tu+r*scale),int(tv-.59*r*scale)),max(1,round(r*1.36*scale)),99,-1)
        shadow=np.maximum(shadow,cv.GaussianBlur(treeShadow,(0,0),max(.6,scale*1.65)))
    # Embedded low-detail roof colors, also used for the far zoom.
    for b,height,style,r in buildings:
        p=pts(r);cv.fillPoly(rgb,[p],[(201,198,180),(183,176,156),(172,184,181),(163,178,182),(161,108,79),(107,122,117)][style])
    for length,strength in [(430,11),(74,10),(13,8),(3.5,6)]:
        noise=cv.resize(rng.normal(0,strength,(max(3,round(d/length)),max(3,round(w/length)))).astype('float32'),size[::-1],interpolation=cv.INTER_CUBIC)
        for k,s in enumerate((1,.9,.6)):rgb[:,:,k]=np.clip(rgb[:,:,k]+noise*s,0,255)
    for k,s in enumerate([1.08,.89,.63]):
        rgb[:,:,k]=(rgb[:,:,k]*(1.-shadow.astype('float32')*(s/255))).astype('uint8')
    # Alpha preserves water independently of surface colour. Include the near-bank depth ramp.
    waterdist=cv.distanceTransform(wet,cv.DIST_L2,3)/scale
    v=wet>0
    for k,(lo,hi) in enumerate(((71,29),(156,109),(142,131))):
        rgb[:,:,k][v]=hi+(lo-hi)*np.exp(-waterdist[v]/32)
    # The upper end of alpha holds illuminated road and quay masks for the night shader.
    lamp=np.zeros(size,'uint8')
    lamp[c==2]=14;lamp[c==3]=32
    if key in ('old','lake','mills'):
        quay=cv.dilate(wet,np.ones((max(2,round(6*scale)),)*2,'uint8'))
        lamp[(quay>0)&~v]=29
    bloom=cv.GaussianBlur(lamp,(0,0),max(.72,scale*9))
    lamp=cv.addWeighted(lamp,.67,bloom,.45,0)
    alpha=np.where(v,15,255-lamp).astype('uint8')
    if detail or key=='city':alpha=cv.GaussianBlur(alpha,(3,3),.55)
    img=Image.fromarray(np.dstack([rgb,alpha]))
    img.save(out/(key+'.webp'),quality=85 if detail else 82,method=4)
    log(key,size,len(buildings),len(trees)//3)
regions=[('basin',-19500,-19500,48000,48000,3072,0),('city',-10100,-11100,22000,22000,4096,0),
('old',-1750,-3650,3600,3600,2560,1),('hills',0,3030,4800,4640,3072,1),
('lake',5370,2550,3400,3400,2048,1),('mills',-6170,-8320,2260,2260,1536,1)]
for r in regions:texture(*r)
# district orientation inset
def rings(g):return [[round(v) for p in r.exterior.coords for v in p] for r in parts(g)]
outline=rings(district.simplify(40))
watermap=[]
for l,t,g in ds:
    if l=='area' and t.get('natural')=='water' and g.area>50000:
        for p in parts(g.simplify(23)):
            if p.area>50000:watermap.append([round(v) for xy in p.exterior.coords for v in xy])
obj={'realCount':realcount,'tags':tags,'regions':regions,'b':rows,'bridges':bridges,'trees':trees,'outline':outline,'inland':watermap}
json.dump(obj,open(out/'city.json','w'),separators=(',',':'))
log('done',len(rows),len(trees)//3)


