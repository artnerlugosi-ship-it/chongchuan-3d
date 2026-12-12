// Synthetic boat traffic in local metres. The loops are contained inside the
// OSM water polygons with road crossings excluded, and are not shipping lanes.
window.createBoats = function createBoats(scene) {
  const T=THREE, pi=Math.PI;
  // centre x,z, vector to turning point, turn radius, speed (m/s), phase, scale
  const routes=[
    [226,-2923,136,-19,31,1.56,.28,1],
    [-318,-1682,22,111,21,1.32,.72,.96],
    [660,-1903,10,131,21,1.48,.23,1.05],
    [676,-1112,63,-18,21,1.12,.79,.9],
    [-81,-1070,12,68,15,1.18,.32,.81],
    [6995,3699,123,-29,44,1.68,.68,1],
    [6810,3930,-47,174,47,1.43,.38,.8],
    [700,6100,1050,1260,266,4.3,.29,1.12],
    [-355,6025,1160,1450,332,4.8,.80,.96],
    [-1900,5300,1470,1830,330,5.2,.32,1.23]
  ];
  const ochre=0xf4c67b, ivory=0xf9f2d9, teak=0x98412a, slate=0x234a5a;
  const night={value:0};
  const hullMaterial=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  hullMaterial.onBeforeCompile=s=>{
    s.uniforms.boatNight=night;
    s.fragmentShader='uniform float boatNight;\n'+s.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n'+
      'totalEmissiveRadiance+=boatNight*vec3(1.,.52,.15)*step(.7,vColor.r)*step(vColor.b,.34);'
    );
  };
  function model(kind) {
    const xyz=[],rgb=[];
    function panel(a,b,c,d,color) {
      const k=new T.Color(color);
      for(const p of [a,b,c,c,d,a]) {
        xyz.push(...p);
        rgb.push(k.r,k.g,k.b);
      }
    }
    function box(x,y,z,w,h,l,color) {
      const corner=i=>[x+(i&1?w:-w)/2,y+(i&2?h:0),z+(i&4?l:-l)/2];
      for(const [a,b,c,d] of [[2,3,7,6],[0,1,5,4],[0,2,3,1],[4,6,7,5],[0,2,6,4],[1,3,7,5]])
        panel(corner(a),corner(b),corner(c),corner(d),color);
    }
    const barge=kind===2,l=barge?106:kind?12:18,w=barge?18:kind?3.7:4.9,h=barge?3.5:1.1;
    // Bow faces local +Z. Taper and sheer are defined by cross-sections.
    const stations=[[-.5,.76,.16],[-.43,.99,.05],[.25,1,0],[.41,.83,.16],[.5,.13,.47]];
    function hull(i,f,y,side) {
      const [s,b,rise]=stations[i];
      return [side*b*w*f*.5,h*(y+rise),s*l*f];
    }
    for(let i=1;i<stations.length;i++) {
      for(const side of [-1,1]) {
        for(const [a,b,y,z,c] of [[.94,.98,-.66,.36,0xb14c33],[.98,1,.36,.9,slate],[1,1,.9,1,ivory]]) {
          panel(hull(i-1,a,y,side),hull(i,a,y,side),hull(i,b,z,side),hull(i-1,b,z,side),c);
        }
      }
      panel(hull(i-1,1,1,-1),hull(i,1,1,-1),hull(i,1,1,1),hull(i-1,1,1,1),barge?slate:0xc79062);
    }
    for(const i of [0,4]) panel(hull(i,.94,-.66,-1),hull(i,.94,-.66,1),hull(i,1,1,1),hull(i,1,1,-1),slate);
    if(barge) {
      const paints=[0xa54336,0x3d7293,0x297773,0xefbc78,0xd97347,0xede6d9,0x2c5368];
      for(let i=0;i<6;i++) for(let j=0;j<6;j++) {
        const n=(i*37+j*21+i*j*11)%17;
        for(let k=0;k<(n<5?1:n<14?2:3);k++)
          box(2.5*(j-2.5),3.57+2.62*k,12.2*i-26.7,2.41,2.57,12,paints[(n+k*3+j)%7]);
      }
      box(0,3.8,-40.5,13,8.4,10.5,ivory);
      box(0,12.2,-40.5,16,2.5,7.5,slate);
      box(0,14.7,-40.5,16.5,.63,8.3,ivory);
      box(0,15,-40.5,.45,6,.45,ivory);
      box(0,19,-40.5,5,.4,.45,ochre);
      for(const i of [-1,1]) {
        box(5.7*i,4,-47,1.8,9,2.2,teak);
        box(5.7*i,13,-47,1.9,1.4,2.3,slate);
      }
      for(let j=-3;j<=3;j++) box(2*j,12.6,-36.7,1.4,1.46,.15,ochre);
    } else if(kind===0) {
      box(0,1.09,-.4,3.66,1,12.6,teak);
      box(0,2,-.4,3.56,1.39,12.42,ochre);
      for(const side of [-1,1]) {
        for(let j=-6;j<=6;j++) box(side*1.85,1.2,j-.4,.14,2.3,.16,teak);
        for(const y of [1.8,3.2,3.48]) box(side*1.86,y,-.4,.16,.14,13,teak);
        // Gently upturned eaves and narrow ridge caps.
        for(let i=0;i<4;i++) for(let j=0;j<12;j++) {
          const p=(a,b)=>[side*.635*a,3.54+.94*(1-a/4)**2+.49*((b-6)/6)**6,b*1.2-7.6];
          panel(p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),i===3?0x477079:slate);
        }
        for(const end of [-1,1]) {
          box(1.8*side,2.97,6.49*end-.4,.42,.7,.42,0xf08338);
          box(1.8*side,2.85,6.49*end-.4,.18,.14,.18,ochre);
        }
      }
      box(0,4.4,-.4,.25,.22,14.5,teak);
    } else {
      box(0,1.12,-.72,3.1,.66,7.7,ivory);
      box(0,1.77,-.96,2.8,1.35,6.5,slate);
      box(0,3.11,-.95,3.48,.28,7.2,ivory);
      box(0,3.39,-1,.22,1,.22,ochre);
      for(const side of [-1,1]) for(let j=-2;j<=2;j++) box(side*1.43,1.74,j*1.45-1,.14,1.38,.15,ivory);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    geo.computeVertexNormals();
    return {geo,l,w};
  }
  function batch(geo,material,count,name) {
    const m=new T.InstancedMesh(geo,material,count);
    m.name=name;
    m.frustumCulled=false;
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(m);
    return m;
  }
  const fleet=[0,1,2].map((k)=>{
    const {geo,l,w}=model(k);
    return {mesh:batch(geo,hullMaterial,[5,2,3][k],['濠河画舫','紫琅湖游艇','长江货轮'][k]),l,w};
  });
  const foam=new T.BufferGeometry();
  const points=[],colors=[];
  for(const side of [-1,1]) for(const band of [0,1]) {
    for(let i=0;i<14;i++) {
      for(const [j,k] of [[0,0],[1,0],[1,1],[1,1],[0,1],[0,0]]) {
        const t=(i+j)/14;
        points.push(side*(.5+t*(1.43-.28*band)+k*(.11+.095*t)+.024*Math.sin(17*t)),.13,-.27-t*1.72);
        colors.push(.72,.94,.98,(1-t)**1.3*(band?.38:.83));
      }
    }
  }
  foam.setAttribute('position',new T.Float32BufferAttribute(points,3));
  foam.setAttribute('color',new T.Float32BufferAttribute(colors,4));
  const wakes=batch(foam,new T.MeshBasicMaterial({
    vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false
  }),routes.length,'尾波');
  const boat=new T.Object3D();
  function update(seconds,nt=0) {
    night.value=nt;
    wakes.material.opacity=.64-.48*nt;
    routes.forEach(([x,z,u,v,r,s,p,k],i)=>{
      const length=Math.hypot(u,v),a=length-r,half=2*a+pi*r;
      const d=(seconds*s+2*half*p)%(2*half),t=d%half,sign=d<half?1:-1;
      const angle=Math.max(t-2*a,0)/r;
      const X=sign*(t<2*a?t-a:a+r*Math.sin(angle));
      const Z=-sign*r*Math.cos(angle);
      const {mesh,l,w}=fleet[i<5?0:i<7?1:2];
      boat.position.set(x+(u*X-v*Z)/length,.06+.047*Math.sin(seconds*1.29+i),z+(v*X+u*Z)/length);
      boat.rotation.y=Math.atan2(u,v)-angle+(sign===1?0:pi);
      boat.scale.setScalar(k);
      boat.updateMatrix();
      mesh.setMatrixAt(i<5?i:i<7?i-5:i-7,boat.matrix);
      boat.position.y=.015;
      boat.scale.set(w*k,1,l*k*(1+.043*Math.sin(seconds*1.1+i)));
      boat.updateMatrix();
      wakes.setMatrixAt(i,boat.matrix);
    });
    for(const {mesh} of fleet) mesh.instanceMatrix.needsUpdate=true;
    wakes.instanceMatrix.needsUpdate=true;
  }
  update(0,0);
  return update;
};
