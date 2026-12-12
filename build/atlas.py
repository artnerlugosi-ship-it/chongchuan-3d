# Export the baked land-cover textures in the baseline glTF JPEG encoding.
from pathlib import Path
import os,json
from PIL import Image
os.chdir(Path(__file__).resolve().parent)
Image.open('../data/dem.png').convert('L').tobytes()
Path('dem.bin').write_bytes(Image.open('../data/dem.png').convert('L').tobytes())
for s,*_ in json.load(open('../data/city.json'))['regions']:
    im=Image.open('../data/'+s+'.webp').convert('RGB')
    im.save(s+'.jpg','JPEG',quality=90,subsampling=0)

