/* Local metric frame. Origin 120.86E 32N; the horizontal plane is X east and Z south. */
window.createLandscape=async function(data,files,canvas){
 const T=THREE, V=T.Vector3, round=Math.round,clamp=T.MathUtils.clamp, rng=(v)=>{let n=Math.sin(v*8.5391+574.247)*49587.213;return n-Math.floor(n)};
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false,preserveDrawingBuffer:false});
 const scene=new T.Scene(), camera=new T.PerspectiveCamera(43,1,1,52000), reflCam=new T.PerspectiveCamera();
 const waterRT=new T.WebGLRenderTarget(640,360,{depthBuffer:true});
 const sky=new T.Mesh(new T.SphereGeometry(44500,36,24),null);
 const group=new T.Group(),land=new T.Group(),props=new T.Group();
 scene.add(group,land,props,sky);
 const sun=new T.DirectionalLight(0xffecd0,2.25),hemi=new T.HemisphereLight(0xc5e0ff,0xb4a080,2);
 sun.position.set(-.83,1,.57);scene.add(sun,hemi);
 const U={uDay:{value:0},uDusk:{value:0},uNight:{value:0},uTime:{value:0},uFog:{value:.00029},uAir:{value:new T.Color()},uReflect:{value:waterRT.texture},uProject:{value:new T.Matrix4()},uMirror:{value:0}};
 const shadeTarget=new T.WebGLRenderTarget(1536,1536,{depthBuffer:true});
 const lightView=new T.OrthographicCamera(-360,360,360,-360,1,2300);
 const shadowInk=new T.MeshBasicMaterial({color:0x000000,side:T.DoubleSide});
 U.uShadow={value:shadeTarget.texture};U.uShadeMatrix={value:new T.Matrix4()};U.uFocus={value:new V(0,-8000,0)};
 const shared=`
 uniform float uDusk,uNight,uTime,uFog,uMirror;
 uniform vec3 uAir;
 varying vec3 wp;
 float rand(vec2 p){
   vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);
 }
 float noise(vec2 p){
   vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
   return mix(mix(rand(i),rand(i+vec2(1,0)),f.x),mix(rand(i+vec2(0,1)),rand(i+1.),f.x),f.y);
 }
 vec3 haze(vec3 col){
   float f=distance(wp,cameraPosition)*uFog;
   return mix(col,uAir,1.-exp(-f*( .14+.4*f+.086*f*f)));
 }
 vec3 colorTime(vec3 color){
   color *= mix(vec3(1.),vec3(1.04,.79,.66),uDusk);
   return color*mix(vec3(1.),vec3(.21,.30,.46),uNight);
 }
 vec3 skycolor(vec3 dir){
   float h=max(.0,dir.y);
   vec3 blue=mix(vec3(.17,.481,.763),vec3(.39,.38,.61),uDusk);
   blue=mix(blue,vec3(.018,.037,.097),uNight);
   vec3 c=mix(uAir,blue,1.-exp(-h*4.2));
   vec3 s=normalize(vec3(-.83,.50-.40*uDusk,.57));
   float shine=max(0.,dot(dir,s));
   c+=vec3(1.,.81,.52)*(1.-uNight)*(.2*pow(shine,9.)+.4*pow(shine,150.)+1.3*pow(shine,3800.));
   return c;
 }
 `;
 function shader(v,f,config={}){
  return new T.ShaderMaterial({vertexShader:`varying vec3 wp; varying vec2 st;
  `+v,fragmentShader:shared+'\nvarying vec2 st;\n'+f,uniforms:U,...config});
 }
 const base=`void main(){wp=(modelMatrix*vec4(position,1.)).xyz;st=uv;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`;
 sky.material=shader(base,`
 void main(){
   vec3 dir=normalize(wp-cameraPosition);
   vec3 c=skycolor(dir); vec2 v=dir.xz/(max(.0,dir.y)+.065);
   float cloud=noise(v*vec2(2.,3.))*.57+noise(v*vec2(7.,11.))*.29+noise(v*18.)*.14;
   c=mix(c,vec3(1.,.978,.919),smoothstep(.46,.82,cloud)*.52*(1.-uNight)*smoothstep(.0,.24,dir.y));
   c+=vec3(.7)*uNight*float(rand(floor(dir.xy*670.+dir.z))>.999)*smoothstep(.02,.35,dir.y);
   gl_FragColor=vec4(c,1.);
 }`,{side:T.BackSide,depthWrite:false});
 sky.renderOrder=20;sky.frustumCulled=false;
 const texLoader=new T.TextureLoader();
 const image=async key=>texLoader.loadAsync(files[key]||'data/'+key+(key=='dem'?'.png':'.webp'));
 const dem=(await image('dem')).image;
 const cc=document.createElement('canvas');cc.width=dem.width;cc.height=dem.height;
 const ctx=cc.getContext('2d');ctx.drawImage(dem,0,0);const pixels=ctx.getImageData(0,0,cc.width,cc.height).data;
 const hg=(x,z)=>.5*pixels[4*(x+z*481)];
 function ground(x,z){
  if(x<=0||x>=4800||z<=3840||z>=7680)return 0;
  let a=x*.1,b=(z-3840)*.1,i=Math.floor(a),j=Math.floor(b),u=a-i,v=b-j;
  return (1-v)*((1-u)*hg(i,j)+u*hg(i+1,j))+v*((1-u)*hg(i,j+1)+u*hg(i+1,j+1));
 }
 const terrainV=`varying vec3 norm;
 void main(){wp=(modelMatrix*vec4(position,1.)).xyz;norm=normal;st=uv;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`;
 const terrainF=`
 uniform sampler2D baseMap,uReflect,uShadow;
 uniform mat4 uShadeMatrix;
 uniform vec3 uFocus;
 uniform mat4 uProject;
 varying vec3 norm;
 void main(){
   vec4 s=texture2D(baseMap,st);
   vec3 c=s.rgb;
   vec3 dir=normalize(cameraPosition-wp);
   float d=distance(cameraPosition,wp);
   vec2 p=wp.xz;
   float a=noise(p*.12);
   float grit=noise(p*1.6);
   float sh=dot(normalize(norm),normalize(vec3(-.83,1.,.57)));
   c*=.63+.51*max(.0,sh)+.11*(a-.5)+.105*(grit-.5);
   c=colorTime(c);
   float distS=distance(wp,uFocus);
   if(distS<345.){
      vec4 sc=uShadeMatrix*vec4(wp,1.);
      vec2 cs=sc.xy/sc.w*.5+.5;
      float occl=0.;
      for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
        occl+=1.-texture2D(uShadow,cs+vec2(float(i),float(j))*.00098).r;
      }
      c*=1.-occl/9.*vec3(.48,.42,.315)*(1.-smoothstep(295.,345.,distS))*(1.-uNight);
   }
   if(s.a<.79){
     vec2 m=vec2(p.x+.47*p.y,p.y-.47*p.x);
     float rip=noise(m*vec2(.15,.73)+vec2(uTime*.38,-uTime*.41))-.5;
     float detail=noise(m*vec2(.36,1.9)+uTime*.64)-.5;
     float chop=noise(m*vec2(.046,.16)+vec2(.19,-.24)*uTime)-.5;
     float r=rip*.5+detail*.25+chop*.25;
     vec3 n=normalize(vec3(r*.31,1.,(chop+detail)*.142));
     vec3 R=reflect(-dir,n);
     vec3 light=normalize(vec3(-.83,.54-.41*uDusk,.57));
     float shine=max(0.,dot(R,light));
     float fr=pow(1.-max(.0,dir.y),3.);
     vec4 ref=uProject*vec4(wp.x,0.,wp.z,1.);
     vec2 q=ref.xy/ref.w*.5+.5;
     vec3 refCol=texture2D(uReflect,clamp(q+vec2(r*.023,(chop+detail)*.018),.002,.998)).rgb;
     vec3 blue=mix(vec3(.097,.421,.491),s.rgb,.49);
     blue=mix(blue,vec3(.24,.54,.59),.26+.16*noise(p*.006));
     vec3 w=mix(colorTime(blue),refCol,clamp(.22+fr*.55+uNight*.13,.0,.84));
     w+=vec3(.12,.14,.13)*(r+chop*.38)*(1.-uNight*.69);
     w+=vec3(1.,.87,.59)*(.3*pow(shine,22.)+1.6*pow(shine,580.))*(1.-uNight);
     c=mix(c,w,1.-smoothstep(.16,.81,s.a));
   }else{
      float light=smoothstep(.0,.13,1.-s.a);
      float flicker=.72+.28*noise(p*.2);
      c+=vec3(1.,.614,.225)*(uNight+.092*uDusk)*light*flicker;
   }
   gl_FragColor=vec4(haze(c),1.);
 }`;
 const regions=[];
 await Promise.all(data.regions.map(async ([key,x,z,w,d],i)=>{
   const isHills=key==='hills', tex=await image(key);
   tex.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),6);
   const geo=new T.PlaneGeometry(w,d,isHills?320:1,isHills?310:1);geo.rotateX(-Math.PI/2);
   const p=geo.attributes.position;
   if(isHills){
    for(let j=0;j<p.count;j++)p.setY(j,ground(x+w/2+p.getX(j),z+d/2+p.getZ(j)));
    geo.computeVertexNormals();
   }
   const mesh=new T.Mesh(geo,shader(terrainV,terrainF,{uniforms:{...U,baseMap:{value:tex}},polygonOffset:true,polygonOffsetFactor:i<2?4-i*2:0,polygonOffsetUnits:i<2?5-i*2:0}));
   mesh.position.set(x+w/2,i<2?-.16*(2-i):0,z+d/2);mesh.renderOrder=i<2?3-i:1;
   mesh.name=key;land.add(mesh);regions[i]=mesh;
 }));
 const wall=shader(`attribute vec4 info; varying vec4 props; varying vec3 surface;
 void main(){wp=position;st=uv;props=info;surface=normal;
 gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,`
 varying vec4 props;
 varying vec3 surface;
 void main(){
    vec3 n=normalize(surface);
    float style=props.x;float k=props.y;float h=props.z;
    vec3 col=mix(vec3(.82,.796,.702),vec3(.939,.915,.868),k);
    if(style>1.5&&style<2.5)col=mix(vec3(.46,.60,.66),vec3(.82,.88,.88),k);
    if(style>2.5&&style<3.5)col=vec3(.72,.756,.77);
    if(style>3.5)col=vec3(.89,.852,.767);
    if(style<1.5)col=mix(vec3(.867,.733,.567),vec3(.974,.966,.941),k);
    if(k>.8&&style<1.5)col=vec3(.837,.858,.852);
    vec3 l=normalize(vec3(-.83,1.-uDusk*.72,.57));
    float diff=max(0.,dot(l,n)),face=1.-abs(n.y);
    vec3 ambient=mix(vec3(.522,.609,.692),vec3(.43,.495,.62),uDusk);
    vec3 direct=mix(vec3(.599,.535,.4),vec3(.76,.40,.18),uDusk);
    vec3 light=ambient+direct*diff;
    float windows=.0;
    if(n.y>.6){
      col=mix(vec3(.81,.79,.738),vec3(.95,.93,.88),k);
      if(style>2.5&&style<3.5)col=mix(vec3(.316,.484,.619),vec3(.818,.844,.834),k);
      if(style>3.5)col=style<4.5?vec3(.64,.342,.22):vec3(.342,.384,.41);
      if(style<2.&&h<26.)col=mix(vec3(.502,.54,.542),vec3(.737,.62,.526),k);
      if(style>1.5&&style<2.5)col=vec3(.664,.735,.748);
      vec2 p=wp.xz;
      vec2 q=fract(p*.105+k);
      float detail=step(.18,q.x)*step(.13,q.y)*step(q.x,.54)*step(q.y,.57)*step(.5,rand(floor(p*.105+k)));
      col*=1.-.198*detail-.063*float(q.x<.06||q.y<.05);
      if(style>3.5)col*=.88+.16*step(.42,fract(wp.z*.93));
      if(style>2.5&&style<3.5)col*=.89+.11*step(.48,fract(wp.x*.52));
      col*=.95+.09*noise(wp.xz*.28);
    }else{
      float glass=float(style>1.5&&style<2.5);
      vec2 grid=st/vec2(mix(3.45,1.88,glass),mix(3.1,3.84,glass));
      vec2 cell=fract(grid),m=abs(cell-.5);
      float seed=rand(floor(grid)+k);
      float pane=step(m.x,.298+glass*.148)*step(m.y,.287+glass*.107);
      float fade=1.-smoothstep(.22,.86,length(fwidth(grid)));
      vec3 window=vec3(.182,.267,.32)+vec3(.16,.174,.18)*seed;
      vec3 eye=normalize(cameraPosition-wp);
      if(glass>.5){
        window=mix(vec3(.17,.276,.35),vec3(.523,.68,.76),st.y/h)+seed*.063;
        window+=.2*pow(max(.0,dot(reflect(-eye,n),l)),9.);
      }
      col=mix(col,window,mix(.327+.47*glass,pane,fade));
      col*=1.-.18*float(cell.y<.123)*fade;
      col*=1.-.13*float(cell.x<.09)*fade;
      if(glass<.5&&k>.34){
       col*=1.-.22*float(cell.x<.65&&cell.x>.07&&cell.y>.157&&cell.y<.232)*fade;
       col*=1.-.15*float(mod(floor(grid.x),4.)<.5);
      }
      col*=1.-.21*step(h-.68,st.y);
      col*=.69+.31*min(st.y/13.,1.);
      if(seed>.68-.1*glass)windows=pane*(.38+.55*seed);
      windows=mix((.17+.195*glass)*(.44+.56*noise(floor(grid*.39)+k)),windows,fade);
      windows+=.31*float(glass>.5&&st.y>h-1.4);
    }
    col*=light;
    col*=mix(vec3(1.),vec3(.205,.28,.448),uNight);
    col+=mix(vec3(1.,.697,.313),vec3(.56,.83,1.),float(k<.24))*windows*(uNight*1.16+uDusk*.068);
    gl_FragColor=vec4(haze(col),1.);
 }`,{side:T.DoubleSide});
 const chunks=new Map(),side=760;
 function bucket(x,z){
   let i=Math.floor(x/side),j=Math.floor(z/side),key=i*1000+j;
   if(!chunks.has(key))chunks.set(key,{x:(i+.5)*side,z:(j+.5)*side,b:[],t:[]});
   return chunks.get(key)
 }
 for(let b of data.b){
   if(Math.hypot(b[2]*.5+396,b[3]*.5+1943)<58&&b[0]<29)continue;
   bucket(b[2]*.5,b[3]*.5).b.push(b)
 }
 for(let j=0,t=data.trees;j<t.length;j+=3)bucket(t[j],t[j+1]).t.push(t[j],t[j+1],t[j+2]);
 function cityMesh(tile){
   let pos=[],norm=[],uv=[],att=[],idx=[],N=0;
   function vertex(x,y,z,nx,ny,nz,u,v,style,k,h){
     pos.push(x,y,z);norm.push(nx,ny,nz);uv.push(u,v);att.push(style,k,h,0);return N++;
   }
   for(let arr of tile.b){
     const H=arr[0],type=arr[1],s=rng(arr[2]+arr[3]*.42),ring=[];
     let x=0,z=0;
     for(let j=2;j<arr.length;j+=2){ring.push(new T.Vector2(arr[j]*.5,arr[j+1]*.5));x+=arr[j]*.5;z+=arr[j+1]*.5}
     x/=ring.length;z/=ring.length;
     const base=ground(x,z), top=base+H,sign=T.ShapeUtils.isClockWise(ring)?-1:1;
     let anchor=N;
     for(let p of ring)vertex(p.x,top,p.y,0,1,0,0,0,type,s,H);
     for(let f of T.ShapeUtils.triangulateShape(ring,[]))idx.push(anchor+f[2],anchor+f[1],anchor+f[0]);
     function faces(ring,y0,y1,t,k,sign){
       for(let j=0;j<ring.length;j++){
         let a=ring[j],b=ring[(j+1)%ring.length],w=a.distanceTo(b);if(w<.1)continue;
         let nx=(b.y-a.y)/w*sign,nz=(a.x-b.x)/w*sign,i=N,h=y1-y0;
         vertex(a.x,y0,a.y,nx,0,nz,0,0,t,k,h);vertex(b.x,y0,b.y,nx,0,nz,w,0,t,k,h);
         vertex(b.x,y1,b.y,nx,0,nz,w,h,t,k,h);vertex(a.x,y1,a.y,nx,0,nz,0,h,t,k,h);
         idx.push(i,i+1,i+2,i,i+2,i+3);
       }
     }
     faces(ring,base-(base>0?10:1),top,type,s,sign);
     if(H>=23&&type<3&&Math.abs(T.ShapeUtils.area(ring))>340){
       let w=type===2&&H>46?4.5:2.5;
       const roof=[[-w,-2],[w,-2],[w,2],[-w,2]].map(([a,b])=>new T.Vector2(x+a,z+b));
       let p=N;for(let q of roof)vertex(q.x,top+3,q.y,0,1,0,0,0,0,.65,3);
       idx.push(p,p+2,p+1,p,p+3,p+2);faces(roof,top,top+3,0,.8,1);
     }
   }
   let g=new T.BufferGeometry();
   for(let [a,v,n]of [['position',pos,3],['uv',uv,2],['normal',norm,3],['info',att,4]])g.setAttribute(a,new T.Float32BufferAttribute(v,n));
   g.setIndex(idx);g.computeBoundingSphere();
   const m=new T.Mesh(g,wall);group.add(m);return m
 }
 // Dense groves use lit, scalloped crowns. Nearby trees also have solid trunks and clustered branches.
 const treeMat=shader(`attribute vec4 offset; varying float seed; varying vec3 right;
 void main(){
   seed=fract(sin(dot(offset.xz,vec2(.34,3.13)))*3299.512);
   st=uv;float r=offset.w*1.12;vec3 c=offset.xyz+vec3(0.,r*(1.28+.35*seed),0.);
   right=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);
   vec3 up=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
   wp=c+(position.x*right+position.y*up*1.16)*r;
   gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
 }`,`varying float seed;varying vec3 right;
 void main(){
   vec2 p=st*2.-1.;
   float a=noise(p*4.+seed*12.);
   float b=noise(p*14.+seed);
   float c=rand(floor(p*65.+seed));
   float d=dot(p,p);
   if(d>.59+.54*a+.18*b+.12*(c-.5))discard;
   float side=dot(right,vec3(-.83,0.,.57));
   float sun=clamp(.39+(p.x*side+.65*p.y)*.53+(a-.5)*.6+(b-.5)*.44+(c-.5)*.31,.0,1.);
   vec3 green=mix(vec3(.111,.307,.197),vec3(.392,.535,.227),seed);
   vec3 col=mix(vec3(.057,.189,.151),green*1.25,sun);
   col+=max(0.,a*b*c-.28)*vec3(.21,.24,.11);col*=.83+.19*noise(wp.xz*.031);
   gl_FragColor=vec4(haze(colorTime(col)),1.);
 }`,{side:T.DoubleSide});
 function grove(t){
   let a=t.t,geo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,2)),v=[];
   for(let j=0;j<a.length;j+=3){
     let x=a[j],z=a[j+1],r=a[j+2]*.1;
     if(Math.abs(x-2154)<70&&Math.abs(z-5243)<70)r*=clamp((Math.hypot(x-2154,z-5243)-30)*.033,.29,1);
     v.push(x,ground(x,z)-.25,z,r);
   }
   geo.setAttribute('offset',new T.InstancedBufferAttribute(new Float32Array(v),4));
   geo.instanceCount=v.length/4;geo.boundingSphere=new T.Sphere(new V(t.x,49,t.z),590);
   let m=new T.Mesh(geo,treeMat);group.add(m);return m
 }
 function trunks(t){
   const trunk=new T.InstancedMesh(new T.CylinderGeometry(.15,.285,1,5),new T.MeshLambertMaterial({color:0x594637}),t.t.length/3);
   const mat=new T.Matrix4();
   for(let i=0;i<t.t.length;i+=3){let x=t.t[i],z=t.t[i+1],r=t.t[i+2]*.1;
    if(Math.abs(x-2154)<70&&Math.abs(z-5243)<70)r*=clamp((Math.hypot(x-2154,z-5243)-30)*.033,.29,1);
    trunk.setMatrixAt(i/3,mat.makeScale(1,r*1.24,1).setPosition(x,ground(x,z)+r*.55,z))}
   group.add(trunk);return trunk;
 }
 let frame=0;
 function visible(alt,detail){
   frame++;
   const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
   const sphere=new T.Sphere(new V(),605);
   const maxD=clamp(2.02/U.uFog.value,4200,12500);
   for(let t of chunks.values()){
    let dx=t.x-camera.position.x,dz=t.z-camera.position.z,d=Math.sqrt(dx*dx+dz*dz);
    let on=d<maxD&&frustum.intersectsSphere((sphere.center.set(t.x,53,t.z),sphere));
    if(on&&t.b.length&&!t.mesh)t.mesh=cityMesh(t);
    if(t.mesh)t.mesh.visible=on;
    let leafy=on&&d<Math.min(4900,maxD*.81)&&alt<5900;
    if(leafy&&t.t.length&&!t.tree)t.tree=grove(t);
    if(t.tree)t.tree.visible=leafy;
    let bark=leafy&&d<1060&&alt<510;
    if(bark&&t.t.length&&!t.trunk)t.trunk=trunks(t);
    if(t.trunk)t.trunk.visible=bark;
    if(on)t.seen=frame;
    if(!on&&frame-(t.seen||0)>300&&t.mesh){group.remove(t.mesh);t.mesh.geometry.dispose();t.mesh=null}
   }
 }
 // Bridge decks, parapets, stripe, and piers are built in one pass.
 function bridges(){
  let p=[],c=[],inds=[];
  const colors=[0xb4b1a4,0x858886,0xf4e6ba,0xe3daca,0x808888].map(h=>new T.Color(h));
  function quad(a,b,d,e,i){let j=p.length/3;p.push(...a,...b,...d,...e);for(let n=0;n<4;n++)c.push(...colors[i].toArray());inds.push(j,j+1,j+2,j,j+2,j+3)}
  for(let [w,pts] of data.bridges){
   for(let j=2;j<pts.length;j+=2){
    let x=pts[j-2],z=pts[j-1],u=pts[j],v=pts[j+1],d=Math.hypot(x-u,z-v);
    if(!d)continue;
    let nx=(v-z)/d,nz=(x-u)/d;
    let h=(w>9?3.2:1.65)+ground(x,z),r=w*.51;
    let at=(b,k,a)=>[(b?u:x)+nx*k,h+a,(b?v:z)+nz*k];
    quad(at(0,-r,0),at(0,r,0),at(1,r,0),at(1,-r,0),1);
    for(let sign of [-1,1]){
     let k=r*sign;
     quad(at(0,k,-.88),at(1,k,-.88),at(1,k,.65),at(0,k,.65),0);
     quad(at(0,k,.65),at(1,k,.65),at(1,k-sign*.42,.65),at(0,k-sign*.42,.65),3)
    }
    if(w>=7)quad(at(0,-.135,.08),at(0,.135,.08),at(1,.135,.08),at(1,-.135,.08),2)
    for(let a=10;a<d;a+=26){
      let xx=x+(u-x)*a/d,zz=z+(v-z)*a/d;
      let f=(s,k)=>[xx+s*nx*r*.68,k,zz+s*nz*r*.68];
      quad(f(-1,-1),f(1,-1),f(1,h),f(-1,h),4)
    }
   }
  }
  let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(inds);g.computeVertexNormals();
  const m=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));props.add(m)
 }
 bridges();
 const sites={langshan:[2154,5243],wenfeng:[1012,-1441],guangxiao:[-117,-2571],bell:[48,-2259],tv:[-396,-1943],theatre:[7256,3462],stadium:[2888,3478],mills:[-5128,-7237]};
 const models=[];
 for(let [id,[x,z]] of Object.entries(sites)){
  let o=id==='mills'?buildTangzha():['theatre','tv','stadium'].includes(id)?buildModern(id):buildHeritage(id);
  o.position.set(x,ground(x,z),z);o.name=id;props.add(o);models.push(o);
 }
 // Soft pools of light around the architectural models.
 scene.fog=new T.FogExp2(0xc6dce3,.00032);
 function resize(){
   const w=canvas.clientWidth,h=canvas.clientHeight;
   renderer.setPixelRatio(Math.min(devicePixelRatio,1.65,Math.sqrt(3600000/(w*h))));
   renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=w<h?55:42;camera.updateProjectionMatrix();
   waterRT.setSize(Math.min(960,Math.ceil(w*.56)),Math.min(650,Math.ceil(h*.56)));
 }
 const updateBoats=createBoats(scene),lanterns=buildStreets(scene,U,props,data.lights);
 for(const object of models){
   const item=object.children[0],mat=item.material;
   mat.customProgramCacheKey=()=>object.name;
   mat.onBeforeCompile=s=>{
    s.uniforms.evening=U.uDusk;s.uniforms.nightGlow=U.uNight;
    s.vertexShader='varying vec3 localV;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocalV=position;');
    const mode=['theatre','stadium'].includes(object.name)?1:object.name==='tv'?2:0;
    s.fragmentShader='varying vec3 localV;uniform float evening,nightGlow;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 lit=diffuseColor.rgb;
    float y=localV.y;
    float key=nightGlow+.21*evening;
    float glow=.5+.45*sin(y*1.42)*sin(y*.63);
    if(${mode}==0){
       outgoingLight+=key*step(.4,y)*vec3(1.,.43,.10)*(lit.r*.81+.19)*(.19+glow*.85)*(.42+.58*abs(normal.y));
    }else if(${mode}==1){
       outgoingLight+=key*step(3.,y)*(vec3(.073,.173,.33)*lit+vec3(.63,.32,.09)*(.43+.57*sin(localV.x*1.84+localV.z*1.3))*float(lit.b<.43));
    }else{
       outgoingLight+=key*mix(vec3(.7,.26,.04),vec3(.06,.31,.62),smoothstep(39.,126.,y))*lit;
       outgoingLight+=key*vec3(1.,.36,.07)*float(y>117.&&y<125.);
    }
    #include <opaque_fragment>
    `);
   };
 }
 let lastShadow='';
 const day=new T.Color(),tmp=new V(),mirrorLook=new V(),mProj=new T.Matrix4();
 function draw(p,now,quality=true){
   const s=p.dist*Math.cos(p.pitch),sx=Math.sin(p.yaw),sz=Math.cos(p.yaw);
   camera.position.set(p.x+s*sx,p.y+p.dist*Math.sin(p.pitch),p.z+s*sz);
   camera.position.y=Math.max(camera.position.y,ground(camera.position.x,camera.position.z)+14);
   camera.near=clamp(p.dist*.007,.55,90);camera.far=51000;camera.updateProjectionMatrix();
   camera.lookAt(p.x,p.y,p.z);camera.updateMatrixWorld();
   let scale=clamp(1260+p.dist*1.44,1780,35000);
   const dk=p.dusk,nt=p.night;
   U.uTime.value=now;U.uFog.value=1/scale;U.uDusk.value=dk;U.uNight.value=nt;
   day.setRGB(.756,.862,.919).lerp(new T.Color().setRGB(.997,.758,.617),dk).lerp(new T.Color().setRGB(.127,.208,.321),nt);
   U.uAir.value.copy(day);scene.fog.color.copy(day).convertSRGBToLinear();scene.fog.density=.78/scale;
   sun.intensity=2.52-dk*.28-nt*2.07;sun.position.y=1-dk*.73;sun.color.setHex(0xffedd0).lerp(new T.Color(0xff9c49),dk).lerp(new T.Color(0xa9cbff),nt);
   hemi.intensity=2.0-nt*1.59-dk*.72;
   for(let o of models){
     o.visible=o.position.distanceTo(camera.position)<Math.min(6900,scale*2.3);
     o.children[0].material.emissive.setRGB(.047*nt+.015*dk,.021*nt+.006*dk,.007*nt);
   }
   lanterns.visible=nt+dk>.003;updateBoats(now,nt);visible(camera.position.y,quality);
   const close=models.find(o=>Math.hypot(o.position.x-p.x,o.position.z-p.z)<300);
   let shId=close?close.name+':'+Math.round(dk*9):'none';
   if(lastShadow!==shId){
     lastShadow=shId;
     if(close){
       U.uFocus.value.copy(close.position);
       lightView.position.copy(sun.position).normalize().multiplyScalar(1100).add(close.position);
       lightView.lookAt(close.position);lightView.updateMatrixWorld();
       U.uShadeMatrix.value.multiplyMatrices(lightView.projectionMatrix,lightView.matrixWorldInverse);
       renderer.setRenderTarget(shadeTarget);renderer.setClearColor(0xffffff);
       scene.overrideMaterial=shadowInk;
       sky.visible=group.visible=land.visible=false;
       const fog=scene.fog;scene.fog=null;renderer.render(scene,lightView);scene.fog=fog;
       sky.visible=group.visible=land.visible=true;
       scene.overrideMaterial=null;renderer.setRenderTarget(null);renderer.setClearColor(0x000000);
     }else U.uFocus.value.set(0,-8000,0);
   }
   if(quality||frame%3===1){
     reflCam.copy(camera);reflCam.position.y*=-1;
     reflCam.up.set(0,-1,0);reflCam.lookAt(mirrorLook.set(p.x,-p.y,p.z));reflCam.updateMatrixWorld();
     mProj.multiplyMatrices(reflCam.projectionMatrix,reflCam.matrixWorldInverse);
     U.uProject.value.copy(mProj);
     sky.position.copy(reflCam.position);
     land.visible=false;renderer.setRenderTarget(waterRT);renderer.render(scene,reflCam);renderer.setRenderTarget(null);land.visible=true;
   }
   sky.position.copy(camera.position);renderer.render(scene,camera);
 }
 resize();return {draw,camera,scene,ground,sites,renderer,resize,models}
};

