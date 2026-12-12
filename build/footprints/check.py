from extract import *
sys.path.insert(0,str(base.parent/'libs'))
import shapely
boundary=next(g for k,tags,g in pickle.loads((base.parent/'features.pkl').read_bytes()) if k=='area' and tags.get('name')=='崇川区')
shapely.prepare(boundary)
for filename in ['footprints','extension']:
    rows=json.loads((base.parent.parent/'data'/f'{filename}.json').read_text())
    n=0; zonal=Counter();tilewidth=0.01;bad=0
    for h,p in rows:
        lon=sum(pt[0] for pt in p)/len(p)
        lat=sum(pt[1] for pt in p)/len(p)
        xy=[((pt[0]-120.86)*94492,(32-pt[1])*110891) for pt in p]
        if filename=='extension':assert not(west<=lon<=east and south<=lat<=north)
        if not shapely.contains_xy(boundary,(lon-120.86)*94492,(32-lat)*110891): continue
        if not shapely.Polygon(xy).is_valid:bad+=1
        n+=1
        zonal[round(lat,2)]+=1
    print(filename,n,bad,sorted(zonal.items()))
