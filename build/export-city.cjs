// GLB 2.0 in local metres, with textured terrain, tiled building volumes and detailed landmarks.
const fs=require('node:fs'),T=require('../vendor/three.min.js'),assert=require('node:assert/strict');
process.chdir(__dirname+'/..');
const data=JSON.parse(fs.readFileSync('data/city.json')),dem=fs.readFileSync('build/dem.bin');
const m={asset:{version:'2.0',generator:'云游崇川 | Nantong local 3D model',copyright:'© OpenStreetMap contributors, Overture Maps Foundation (ODbL 1.0), Qian Shi et al. (2023), CC BY 4.0, doi:10.5281/zenodo.8174931 | Terrain by Mapzen, SRTM & GMTED2010 courtesy USGS',
extras:{originWGS84:[120.86,32],axes:'X east, Y up, Z south, metres. Heights are inferred. Conceptual scene only.',data:'https://www.openstreetmap.org/copyright'}},
scene:0,scenes:[{name:'南通 · 崇川',nodes:[]}],materials:[],textures:[],images:[],bufferViews:[],nodes:[],meshes:[],accessors:[],buffers:[]};
let size=0,total=0;
const parts=[];
function pad(v,c=0){return Buffer.concat([v,Buffer.alloc((4-v.length%4)%4,c)])}
function put(v,target){
 const ix=m.bufferViews.length;
 m.bufferViews.push({buffer:0,byteLength:v.length,byteOffset:size,target});
 let b=pad(v);parts.push(b);size+=b.length;return ix
}
function acc(arr,num,type,attr){
 const a={bufferView:put(Buffer.from(arr.buffer,arr.byteOffset,arr.byteLength),attr==='IDX'?34963:34962),componentType:type,count:arr.length/num,type:['','SCALAR','VEC2','VEC3','VEC4'][num]};
 if(type===5121)a.normalized=true;
 assert.ok(Number.isInteger(a.count)&&a.count>0);
 if(attr==='POSITION'){
   a.min=[Infinity,Infinity,Infinity];a.max=[-Infinity,-Infinity,-Infinity];
   for(let j=0;j<arr.length;j++){a.min[j%3]=Math.min(a.min[j%3],arr[j]);a.max[j%3]=Math.max(a.max[j%3],arr[j])}
   assert.ok(a.min.every(Number.isFinite)&&a.max.every(Number.isFinite));
 }
 return m.accessors.push(a)-1;
}
function node(name,parent){
 const n={name,children:[]};let i=m.nodes.push(n)-1;
 if(parent)parent.children.push(i);else m.scenes[0].nodes.push(i);
 return n;
}
const terrain=node('地表与水系'),neighborhood=node('街区建筑'),places=node('重点地标');
function material(name,tex){
 return m.materials.push({name,doubleSided:true,pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:.91,...(tex!=null?{baseColorTexture:{index:tex}}:{})}})-1;
}
const solid=material('城市建筑 · 顶点色');
function mesh(parent,name,translation,p,idx,attrs,mat=solid){
 let nv=p.length/3;assert.equal(idx.length%3,0);
 const attributes={POSITION:acc(new Float32Array(p),3,5126,'POSITION')};
 for(const [attr,buf,n=3]of attrs){
   assert.equal(buf.length,n*nv);
   attributes[attr]=acc(buf,n,buf instanceof Uint8Array?5121:5126,attr)
 }
 const sm=nv<65535;
 for(let j of idx)assert(j>=0&&j<nv);
 total+=idx.length/3;
 let ix=acc(sm?new Uint16Array(idx):new Uint32Array(idx),1,sm?5123:5125,'IDX');
 const obj={name,primitives:[{attributes,indices:ix,mode:4,material:mat}]};
 parent.children.push(m.nodes.push({name,translation,mesh:m.meshes.push(obj)-1})-1)
}
function height(x,z){return (x>=0&&x<=4800&&z>=3840&&z<=7680)?dem[Math.round(x/10)+Math.round((z-3840)/10)*481]*.5:0}
for(const [key,x,z,w,d]of data.regions){
 const id=m.images.push({mimeType:'image/jpeg',bufferView:put(fs.readFileSync('build/'+key+'.jpg'))})-1;
 const tex=m.textures.push({source:id})-1;
 let g=key==='hills',a=g?240:1,b=g?232:1;
 const p=[],uv=[],f=[];
 for(let j=0;j<=b;j++)for(let i=0;i<=a;i++){
  let X=w*i/a,Z=d*j/b;
  p.push(X,g?height(x+X,z+Z):0,Z);uv.push(i/a,j/b);
  let k=j*(a+1)+i;if(i<a&&j<b)f.push(k,k+a+1,k+1,k+1,k+a+1,k+a+2)
 }
 mesh(terrain,key,[x,key==='basin'?-1.8:key==='city'?-.82:0,z],p,f,[['TEXCOORD_0',new Float32Array(uv),2]],material(key,tex));
}
const km=1450,areas=new Map();
for(const b of data.b){
 if(Math.hypot(b[2]*.5+396,b[3]*.5+1943)<58&&b[0]<29)continue;
 let u=Math.floor(b[2]/(km*2)),v=Math.floor(b[3]/(km*2)),k=u+','+v;
 if(!areas.has(k))areas.set(k,{a:u*km,b:v*km,rows:[]});
 areas.get(k).rows.push(b)
}
let count=0;
const colors=[0xd4c9b2,0xe2d9c5,0x85a6b7,0xa3b5bf,0xb87852,0x727d7b].map(c=>new T.Color(c).toArray().map(k=>Math.round(k*255)));
for(const [k,{a,b,rows}]of areas){
 let pos=[],idx=[],rgb=[];
 for(let [h,s,...q]of rows){
  let ring=[];for(let j=0;j<q.length;j+=2)ring.push(new T.Vector2(q[j]*.5-a,q[j+1]*.5-b));
  if(T.ShapeUtils.isClockWise(ring))ring.reverse();
  const f=T.ShapeUtils.triangulateShape(ring,[]),n=ring.length,r=pos.length/3;
  if(!f.length)continue;
  let y=height(ring.reduce((v,u)=>v+u.x/n,a),ring.reduce((v,u)=>v+u.y/n,b));
  for(let p of ring){
    pos.push(p.x,-1,p.y,p.x,y+h,p.y);
    let col=colors[s];rgb.push(...col.map(u=>Math.round(u*.69)),255,...col,255);
  }
  for(let j=0;j<n;j++){
    let v=r+2*j,w=r+2*((j+1)%n);idx.push(v,v+1,w,w,v+1,w+1)
  }
  for(let [u,v,w] of f)idx.push(r+2*u+1,r+2*w+1,r+2*v+1,r+2*u,r+2*v,r+2*w);
  count++;
 }
 if(idx.length)mesh(neighborhood,'街区 '+k,[a,0,b],pos,idx,[['COLOR_0',new Uint8Array(rgb),4]]);
}
{
 const p=[],idx=[],col=[];
 for(let [w,r]of data.bridges)for(let k=2;k<r.length;k+=2){
  let a=r[k-2],b=r[k-1],x=r[k],z=r[k+1],d=Math.hypot(x-a,z-b);
  if(d<.01)continue;
  let nx=(z-b)/d*w*.5,nz=(a-x)/d*w*.5,n=p.length/3,y=height(a,b)+(w>9?3.2:1.65);
  for(let [u,v]of [[a,b],[x,z]])for(let s of [-1,1]){p.push(u+nx*s,y,v+nz*s);col.push(78,81,84,255)}
  idx.push(n,n+2,n+1,n+1,n+2,n+3)
 }
 mesh(terrain,'桥面',[0,0,0],p,idx,[['COLOR_0',new Uint8Array(col),4]]);
}
const coords=[[2154,5243],[1012,-1441],[-117,-2571],[48,-2259],[-396,-1943],[7256,3462],[2888,3478],[-5128,-7237]];
for(const file of fs.readdirSync('models').filter(f=>f.endsWith('.glb')).sort()){
 const [x,z]=coords[parseInt(file)-1];
 const buf=fs.readFileSync('models/'+file),n=buf.readUInt32LE(12),doc=JSON.parse(buf.subarray(20,20+n));
 function read(j){
  let a=doc.accessors[j],v=doc.bufferViews[a.bufferView],Type=({5126:Float32Array,5123:Uint16Array,5125:Uint32Array})[a.componentType];
  return new Type(buf.buffer,buf.byteOffset+28+n+v.byteOffset,v.byteLength/Type.BYTES_PER_ELEMENT)
 }
 const offset=doc.asset.extras.originalLocalOffset.slice();offset[0]+=x;offset[1]+=height(x,z);offset[2]+=z;
 mesh(places,file.slice(3,-4),offset,read(0),read(3),[['NORMAL',read(1)],['COLOR_0',read(2)]]);
}
m.buffers=[{byteLength:size}];const head=pad(Buffer.from(JSON.stringify(m)),32);
const u=(...n)=>Buffer.from(new Uint32Array(n).buffer);
fs.writeFileSync('Chongchuan.glb',Buffer.concat([u(0x46546c67,2,28+head.length+size,head.length,0x4e4f534a),head,u(size,0x004e4942),...parts]));
console.log({count,meshes:m.meshes.length,total,size});

