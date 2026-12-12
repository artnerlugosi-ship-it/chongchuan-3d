// Run with Node.js 22+ from any working directory, no external packages needed.
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const assert = require('node:assert/strict');
const root = path.join(__dirname,'..');
const target = path.join(root,'models');
fs.mkdirSync(target,{recursive:true});
global.window = global;
global.THREE = require('../vendor/three.min.js');
require('../src/heritage.js');
require('../src/modern.js');
require('../src/tangzha.js');

const list = [
  ['01-狼山广教寺与支云塔','langshan',buildHeritage],
  ['02-文峰塔','wenfeng',buildHeritage],
  ['03-天宁寺与光孝塔','guangxiao',buildHeritage],
  ['04-钟楼与谯楼','bell',buildHeritage],
  ['05-南通电视塔','tv',buildModern],
  ['06-南通大剧院','theatre',buildModern],
  ['07-南通体育会展中心体育场','stadium',buildModern],
  ['08-唐闸大生纱厂','tangzha',buildTangzha]
];
function words(...values) {
  const block=Buffer.alloc(4*values.length);
  values.forEach((n,i)=>block.writeUInt32LE(n,4*i));
  return block;
}
function padded(buf,pad=0) {
  return Buffer.concat([buf,Buffer.alloc((4-buf.length%4)%4,pad)]);
}
function encode(name,key,build) {
  const group = build(key), meshes=[];
  group.updateMatrixWorld(true);
  group.traverse(object=>{ if(object.isMesh) meshes.push(object); });
  assert.equal(meshes.length,1);
  const mesh = meshes[0], g=mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);
  g.computeBoundingBox();
  const pivot=g.boundingBox.getCenter(new THREE.Vector3());
  pivot.y=g.boundingBox.min.y;
  g.translate(-pivot.x,-pivot.y,-pivot.z);
  g.computeBoundingBox();
  // Keep crisp edges and vertex colours. Only weld fully identical attributes.
  const map = new Map(), pos=[], normal=[], rgb=[], indices=[];
  const {position:P, normal:N, color:C}=g.attributes;
  const ids=[];
  for(let i=0;i<P.count;i++) {
    const p=[P.getX(i),P.getY(i),P.getZ(i)];
    const n=[N.getX(i),N.getY(i),N.getZ(i)];
    const c=[C.getX(i),C.getY(i),C.getZ(i)];
    const hash=[...p,...n,...c].join(',');
    if(!map.has(hash)){
      map.set(hash,pos.length/3);
      pos.push(...p); normal.push(...n); rgb.push(...c);
    }
    ids.push(map.get(hash));
  }
  if(g.index) for(const i of g.index.array) indices.push(ids[i]);
  else for(const i of ids) indices.push(i);
  const json={
    asset:{version:'2.0',generator:'Chongchuan · 南通建筑模型',
      copyright:'Map reference © OpenStreetMap contributors (ODbL 1.0) · https://www.openstreetmap.org/copyright',
      extras:{id:key,units:'metres',up:'+Y',east:'+X',north:'-Z',
        description:'南通市崇川区地标建筑示意模型，细部与附属建筑为艺术化复原。',
        origin:'centre of footprint bounding box at lowest model elevation',
        originalLocalOffset:pivot.toArray()}},
    scene:0,scenes:[{name,nodes:[0]}],nodes:[{name,mesh:0}],
    meshes:[{name,primitives:[{attributes:{POSITION:0,NORMAL:1,COLOR_0:2},indices:3,material:0,mode:4}]}],
    materials:[{name:'原色 · '+name,doubleSided:true,pbrMetallicRoughness:{
      baseColorFactor:[1,1,1,1],metallicFactor:0,roughnessFactor:.82}}],
    buffers:[],bufferViews:[],accessors:[]
  };
  const blocks=[];
  let offset=0;
  for(const [index,values] of [pos,normal,rgb,indices].entries()){
    const data=index===3 ? (pos.length/3>=65535?new Uint32Array(values):new Uint16Array(values)) : new Float32Array(values);
    json.bufferViews.push({buffer:0,byteOffset:offset,byteLength:data.byteLength,target:index===3?34963:34962});
    const acc={bufferView:index,componentType:index===3?(data.BYTES_PER_ELEMENT===4?5125:5123):5126,
      count:index===3?data.length:data.length/3,type:index===3?'SCALAR':'VEC3'};
    if(!index) {
      acc.min=g.boundingBox.min.toArray(); acc.max=g.boundingBox.max.toArray();
    }
    json.accessors.push(acc);
    const block=padded(Buffer.from(data.buffer));
    blocks.push(block); offset+=block.length;
  }
  json.buffers.push({byteLength:offset});
  const header=padded(Buffer.from(JSON.stringify(json)),32);
  return Buffer.concat([words(0x46546c67,2,28+header.length+offset,header.length,0x4e4f534a),
    header,words(offset,0x004e4942),...blocks]);
}

// Read the finished file independently, checking chunk boundaries, accessors,
// actual extents, unit normals, colour range, triangle counts and references.
function validate(buffer) {
  const u=i=>buffer.readUInt32LE(i);
  assert.equal(buffer.subarray(0,4).toString(),'glTF');
  assert.equal(u(4),2); assert.equal(u(8),buffer.length); assert.equal(u(16),0x4e4f534a);
  const end=20+u(12), doc=JSON.parse(buffer.subarray(20,end));
  assert.equal(end%4,0); assert.equal(u(end+4),0x004e4942);
  assert.equal(u(end)+end+8,buffer.length); assert.equal(u(end),doc.buffers[0].byteLength);
  const m=doc.meshes[doc.nodes[doc.scenes[doc.scene].nodes[0]].mesh].primitives[0];
  assert.equal(m.mode,4); assert(doc.materials[m.material].doubleSided);
  function read(index) {
    const a=doc.accessors[index],view=doc.bufferViews[a.bufferView];
    const T=({5126:Float32Array,5123:Uint16Array,5125:Uint32Array})[a.componentType];
    const len=a.count*(a.type==='VEC3'?3:1);
    assert.equal(view.byteOffset%4,0); assert.equal(view.byteLength,len*T.BYTES_PER_ELEMENT);
    assert(view.byteOffset+view.byteLength<=u(end));
    return new T(buffer.buffer,buffer.byteOffset+end+8+view.byteOffset,len);
  }
  const p=read(m.attributes.POSITION),n=read(m.attributes.NORMAL),c=read(m.attributes.COLOR_0),idx=read(m.indices);
  assert.equal(p.length,n.length); assert.equal(c.length,n.length); assert.equal(idx.length%3,0);
  assert(idx.length>0 && idx.every(i=>i<p.length/3)); assert(c.every(x=>x>=0 && x<=1));
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(let i=0;i<p.length;i+=3) {
    assert(Math.abs(Math.hypot(n[i],n[i+1],n[i+2])-1)<1e-4);
    for(let j=0;j<3;j++) {
      assert(Number.isFinite(p[i+j]));
      lo[j]=Math.min(lo[j],p[i+j]); hi[j]=Math.max(hi[j],p[i+j]);
    }
  }
  assert.deepEqual(lo,doc.accessors[0].min); assert.deepEqual(hi,doc.accessors[0].max);
  assert(Math.abs(lo[0]+hi[0])<1e-4 && Math.abs(lo[2]+hi[2])<1e-4 && lo[1]===0);
  return {vertices:p.length/3,triangles:idx.length/3,bytes:buffer.length,
    metres:hi.map((x,i)=>(x-lo[i]).toFixed(2)).join(' × ')};
}

// UTF-8, DEFLATE, classic ZIP. The eight GLBs are self-contained.
function zip(entries) {
  const parts=[],directory=[];
  let offset=0;
  for(const [file,raw] of entries) {
    const name=Buffer.from(file,'utf8'), data=zlib.deflateRawSync(raw,{level:9});
    const header=Buffer.alloc(26);
    header.writeUInt16LE(20,0); header.writeUInt16LE(0x800,2); header.writeUInt16LE(8,4);
    header.writeUInt16LE(0x21,8);
    header.writeUInt32LE(zlib.crc32(raw),10);
    header.writeUInt32LE(data.length,14); header.writeUInt32LE(raw.length,18);
    header.writeUInt16LE(name.length,22);
    parts.push(words(0x04034b50),header,name,data);
    directory.push(words(0x02014b50),Buffer.from([20,0]),header,Buffer.alloc(10),words(offset),name);
    offset+=30+name.length+data.length;
  }
  const dir=Buffer.concat(directory), n=entries.length;
  return Buffer.concat([...parts,dir,words(0x06054b50,0,n+n*65536,dir.length,offset),Buffer.alloc(2)]);
}
const entries=[], summary={};
for(const [title,key,fn] of list) {
  const filename=title+'.glb', model=encode(title.slice(3),key,fn);
  const full=path.join(target,filename);
  fs.writeFileSync(full,model);
  summary[key]=validate(fs.readFileSync(full));
  entries.push([filename,model]);
}
const archive=zip(entries);
fs.writeFileSync(path.join(root,'Landmarks.zip'),archive);
console.table(summary);
console.log('Landmarks.zip',archive.length,'bytes');
