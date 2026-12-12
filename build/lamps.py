"""Sample major roads for evening illumination."""
import sys,os,pickle,json,math
os.chdir(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0,'libs')
import shapely as sh
ds=pickle.load(open('features.pkl','rb'))
s=[]
for l,t,g in ds:
    if not l=='line' or t.get('highway') not in ('primary','secondary','tertiary','trunk','motorway') or t.get('tunnel')=='yes':continue
    warm=t['highway']!='tertiary'
    for k in range(10,int(g.length),34 if warm else 52):
        p=g.interpolate(k)
        if abs(p.x)>11000 or abs(p.y)>11500:continue
        q=g.interpolate(k-2)
        angle=math.atan2(p.y-q.y,p.x-q.x)
        r=7.4 if warm else 5
        s.extend([round(p.x+math.sin(angle)*r),round(p.y-math.cos(angle)*r),int(warm)])
print(len(s)//3,'lamps')
json.dump(s,open('../data/lights.json','w'),separators=(',',':'))

