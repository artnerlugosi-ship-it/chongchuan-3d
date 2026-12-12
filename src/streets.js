// Small-scale paving, plantings and lighting. Layouts are illustrative.
window.buildStreets=function(scene,U,siteGroup,roadNight){
 const T=THREE,pi=Math.PI;
 let p=[],c=[],i=[],colors=new Map();
 const color=x=>{if(!colors.has(x))colors.set(x,new T.Color(x).toArray());return colors.get(x)};
 function quad(A,B,C,D,t){
  let n=p.length/3;p.push(...A,...B,...C,...D);
  let k=color(t);c.push(...k,...k,...k,...k);i.push(n,n+1,n+2,n,n+2,n+3);
 }
 function box(x,y,z,w,h,d,rot,t){
   let a=Math.cos(rot),b=Math.sin(rot),q=(u,v,Y)=>[x+w*u*a+d*v*b,Y,z+d*v*a-w*u*b];
   for(let s of [-.5,.5]){
     quad(q(s,s,y),q(s,-s,y),q(s,-s,y+h),q(s,s,y+h),t);
     quad(q(s,s,y),q(-s,s,y),q(-s,s,y+h),q(s,s,y+h),t);
   }
   quad(q(-.5,.5,y+h),q(.5,.5,y+h),q(.5,-.5,y+h),q(-.5,-.5,y+h),t);
 }
 function cylinder(x,y,z,r,s,h,n,t){
   let q=(a,r,Y)=>[x+r*Math.sin(a),Y,z+r*Math.cos(a)];
   for(let j=0;j<n;j++){
     let a=j*2*pi/n,b=a+2*pi/n;
     quad(q(a,r,y),q(b,r,y),q(b,s,y+h),q(a,s,y+h),t);
     if(s>0)quad(q(a,s,y+h),q(b,s,y+h),[x,y+h,z],[x,y+h,z],t)
   }
 }
 function bed(x,z,rot,len){
   box(x,0,z,len,.53,1.85,rot,0xc2b99d);
   box(x,.45,z,len-.33,.78,1.5,rot,0x4a692f);
   let k=Math.floor(len/4.5);
   for(let j=0;j<k;j++){
     let u=4.5*(j-(k-1)*.5),a=x+u*Math.cos(rot),b=z-u*Math.sin(rot);
     cylinder(a,1.17,b,.66,1.04,1.86,8,0x254932);
     cylinder(a,3.03,b,1.04,.04,2.85,8,0x356338);
   }
 }
 function pave(x,z,a,w,d){
  let pt=(u,v,h)=>[x+u*Math.cos(a)+v*Math.sin(a),h,z+v*Math.cos(a)-u*Math.sin(a)];
  const n=Math.floor(w/3),m=Math.floor(d/3);
  for(let j=0;j<n;j++)for(let k=0;k<m;k++){
   let u=j*w/n-w*.5,v=k*d/m-d*.5;
   let c=j===1||k===1||j===n-2||k===m-2?0x968975:[0xd9d1c2,0xd8cdbc,0xe1d9c9,0xd3ccbe][(j*457+k*3233+j*k*5)%4];
   quad(pt(u,v,.065),pt(u,v+d/m,.065),pt(u+w/n,v+d/m,.065),pt(u+w/n,v,.065),c);
  }
 }
 pave(47,-2260,.211,39,54);
 bed(33,-2252,.211+pi/2,26);bed(65,-2258,.211+pi/2,26);
 for(let n=-2;n<=2;n++)box(51+n*2.75,.02,-2244-n*.58,.34,1.03,.34,.211,0x887158);
 pave(-5141,-7186,-.22,159,141);
 bed(-5126,-7253,-.22,62);bed(-5195,-7201,-.22+pi/2,55);bed(-5063,-7140,-.22+pi/2,34);
 bed(-5183,-7124,-.22,60);bed(-5095,-7110,-.22,74);
 pave(1011,-1454,.24,48,56);
 bed(991,-1447,pi/2+.24,27);bed(1033,-1461,pi/2+.24,29);
 for(let n=0;n<19;n++){
   let a=n*2*pi/19;
   if(n%5!==0)bed(2888+146*Math.cos(a),3478+146*Math.sin(a),pi/2-a,33)
 }
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('color',new T.Float32BufferAttribute(c,3));geo.setIndex(i);geo.computeVertexNormals();
 siteGroup.add(new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})));
 // Distance attenuated city lights, two scales in one draw, with a soft radial halo.
 const pts=[],rgb=[],intensity=[];
 function light(x,y,z,s,col){pts.push(x,y,z);rgb.push(...col);intensity.push(s)}
 const cream=[1,.66,.26],pink=[1,.217,.125],white=[.61,.831,1];
 for(let j=0;j<roadNight.length;j+=3){
   let x=roadNight[j],z=roadNight[j+1],tone=roadNight[j+2];
   light(x,5.9,z,tone===1?5.1:4.1,tone===1?cream:white)
 }
 function band(x,z,y,r,number,clr,s){
   for(let j=0;j<number;j++){
    const a=2*pi*j/number;
    light(x+r*Math.cos(a),y,z+r*Math.sin(a),s,clr);
   }
 }
 for(let [y,r] of [[106,7.3],[112.4,9.8],[118.4,13.1],[124,14],[132.9,5.7]])band(-396,-1943,y,r,20,y<115?white:cream,2.75);
 for(let y=146;y<194;y+=6)light(-396,y,-1943,3,y>173?pink:white);
 for(let j=0;j<5;j++){
   band(2154,5243,110+j*5.27,7.5-j*.6,12,cream,1.65);
   band(1012,-1441,5+j*5.9,7.35-j*.57,12,cream,1.35);
 }
 for(let j=0;j<4;j++)band(48,-2259,6.3+j*3.82,4.33-j*.27,10,cream,1.1);
 band(2888,3478,12,128,72,white,5.1);
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setAttribute('tint',new T.Float32BufferAttribute(rgb,3));g.setAttribute('strength',new T.Float32BufferAttribute(intensity,1));
 let mat=new T.ShaderMaterial({uniforms:{nt:U.uNight,dk:U.uDusk,air:U.uFog},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:`attribute vec3 tint;attribute float strength;varying vec3 clr;uniform float nt,dk,air;
 void main(){
  vec4 p=modelViewMatrix*vec4(position,1.);float d=length(p.xyz);
  gl_Position=projectionMatrix*p;gl_PointSize=clamp(strength*1620./max(d,3.),1.,57.);
  clr=tint*(nt+.16*dk)*smoothstep(0.,1.,1.-d*air*.48)*1.8;
 }`,fragmentShader:`varying vec3 clr;void main(){float d=length(gl_PointCoord-.5)*2.;
 gl_FragColor=vec4(clr*(exp(-d*5.)*.73+exp(-d*d*67.)*.84),1.);}`});
 let lights=new T.Points(g,mat);scene.add(lights);return lights;
};
