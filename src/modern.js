// 崇川 · 现代地标。局部坐标与 OSM 平面坐标一致，长度单位为米。
// 曲面、立面和屋顶构件均在这里构造，每处地标只提交一次绘制。
(() => {
  'use strict';
  const {sin, cos, sqrt, PI, abs, hypot} = Math;
  const tau = 2 * PI;
  const lerp = (a,b,t) => a+(b-a)*t;
  const ring = (a,r,h) => [r*cos(a),h,r*sin(a)];
  const ice = 0xe5ece9, porcelain = 0xfff9e9, steel = 0x98abb5;
  const glass = 0x417387, charcoal = 0x314b5a, trim = 0xdcb885;

  // Each strip or grid has its own smooth normals. Adjacent panels can have
  // sharp edges without duplicating vertices for every single triangle.
  class Surface {
    constructor() {
      this.xyz = [];
      this.rgb = [];
      this.indices = [];
      this.palette = new Map();
    }
    vertex(p, color) {
      let c = this.palette.get(color);
      if (!c) {
        c = new THREE.Color(color);
        this.palette.set(color, c);
      }
      const id = this.xyz.length / 3;
      this.xyz.push(...p);
      this.rgb.push(c.r,c.g,c.b);
      return id;
    }
    grid(n,m,position,color) {
      const variable = typeof color === 'function';
      for(let j=0; j<=m; j++) for(let i=0; i<=n; i++) {
        const v = this.vertex(position(i/n,j/m), variable ? color(i/n,j/m,i,j) : color);
        if(i && j) this.indices.push(v-n-2,v-n-1,v, v-n-2,v,v-1);
      }
    }
    quad(a,b,c,d,color) {
      const v = this.vertex(a,color);
      this.vertex(b,color);
      this.vertex(c,color);
      this.vertex(d,color);
      this.indices.push(v,v+1,v+2, v,v+2,v+3);
    }
    beam(a,b,r,color,sides=5) {
      const axis = new THREE.Vector3().fromArray(b).sub(new THREE.Vector3().fromArray(a)).normalize();
      const u = new THREE.Vector3(0,1,0);
      if(abs(axis.y)>.97) u.set(1,0,0);
      u.cross(axis).normalize().multiplyScalar(r);
      const v = new THREE.Vector3().crossVectors(axis,u);
      this.grid(sides,1,(s,t)=>{
        const p = t ? b : a;
        const c = cos(tau*s), l = sin(tau*s);
        return [p[0]+u.x*c+v.x*l, p[1]+u.y*c+v.y*l, p[2]+u.z*c+v.z*l];
      },color);
    }
    annulus(a,b,y,color,n=80) {
      if(!a) {
        const middle = this.vertex([0,y,0],color);
        for(let i=0; i<=n; i++) {
          const v = this.vertex(ring(i*tau/n,b,y),color);
          if(i) this.indices.push(middle,v,v-1);
        }
      } else this.grid(n,1,(u,v)=>ring(u*tau, v ? b : a, y),color);
    }
    lathe(profile,n=48) {
      for(let i=1;i<profile.length;i++) {
        const [lo,a] = profile[i-1];
        const [hi,b,color] = profile[i];
        if(lo===hi) this.annulus(Math.min(a,b),Math.max(a,b),hi,color,n);
        else this.grid(n,1,(u,v)=>ring(u*tau,v ? b : a,v ? hi : lo),color);
      }
    }
    finish(name) {
      const geometry = new THREE.BufferGeometry();
      geometry.setIndex(this.indices);
      geometry.setAttribute('position',new THREE.Float32BufferAttribute(this.xyz,3));
      geometry.setAttribute('color',new THREE.Float32BufferAttribute(this.rgb,3));
      geometry.computeVertexNormals();
      geometry.computeBoundingSphere();
      const mesh = new THREE.Mesh(geometry,new THREE.MeshLambertMaterial({
        vertexColors:true, side:THREE.DoubleSide
      }));
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.name = name;
      const group = new THREE.Group();
      group.name = name;
      group.add(mesh);
      return group;
    }
  }

  // Heping Bridge. The two dark, stepped decks sit above a tapered concrete
  // shaft. The lower circular podium is 38.6 m across in the OSM footprint.
  function tv() {
    const g = new Surface();
    const gold = 0xdcb76a, red = 0xd65846;
    g.lathe([
      [0,24.4],[.32,24.4,steel],[.32,23.1,ice],[.63,23.1,steel],[.63,21.8,ice],
      [.95,21.8,steel],[.95,17.6,0xd2d0c7],[4.9,17.6,charcoal],[4.9,19.4,steel],
      [5.8,19.4,gold],[5.8,17.9,porcelain],[9.7,17.9,glass],[9.7,19.3,steel],
      [11.6,19.3,gold],[12.0,18.6,porcelain],[12.0,7.6,0xadb9b9],[14.6,6.45,0xc8c9c4],
      [104,3.87,0xf5f2e9],[105.3,4.35,0xc6c8c8],[105.7,6.55,charcoal],
      [107.6,8.65,0x617886],[108.3,8.65,ice],[108.6,8.25,charcoal],
      [112.1,8.85,0x335467],[112.1,9.42,steel],[112.7,9.42,ice],
      [113.3,8.05,charcoal],[114.7,7.68,0x8b9ba0],[117.3,11.98,0x425764],
      [117.9,12.65,steel],[118.5,12.65,0xc99864],[118.7,12.12,charcoal],
      [123.4,13.0,glass],[123.4,13.55,steel],[124.2,13.55,porcelain],
      [124.6,13.0,charcoal],[126.5,10.4,0x899aa4],[127.6,5.5,0xc4cdd0],
      [128,5.83,ice],[128.5,5.83,trim],[128.5,4.1,charcoal],[132.4,4.1,0x526a78],
      [132.4,5.58,0x849aa8],[133,5.58,porcelain],[134,2.35,steel],
      [150.8,1.87,0xc3c8cb],[151.2,2.58,charcoal],[151.7,2.58,ice],
      [151.7,1.21,steel],[171,1.04,steel],[171.8,1.8,charcoal],
      [172.1,1.8,ice],[172.1,.97,steel],[176,.97,red],[180,.91,ice],
      [184,.76,red],[188.4,.68,porcelain],[190.4,.55,red],[193.5,.17,steel],
      [193.5,0,red]
    ]);
    for(const [r0,r1,y0,y1,n,mat] of [
      [17.86,18.28,1,9.7,32,0xf1dcaa],[8.26,8.93,108.6,112.1,28,steel],
      [12.19,13.01,118.7,123.4,40,0xd5d8d3],[5.27,4.66,128.5,132.4,12,ice]
    ]) {
      for(let i=0;i<n;i++) g.beam(ring(tau*i/n,r0,y0),ring(tau*i/n,r1,y1),y0<3?.24:.098,mat);
    }
    for(let i=0;i<7;i++) {
      const y=135+i*2.32, r=2.52-.065*i;
      g.lathe([[y,r],[y+.26,r,ice],[y+.26,r-.4,steel]],24);
    }
    for(let i=0;i<4;i++) {
      const a=i*PI/2;
      g.beam(ring(a,1.5,151.6),ring(a,1.24,171),.13,porcelain);
      for(let j=0;j<8;j++) {
        g.beam(ring(a,1.5-j*.032,151.6+2.4*j),
               ring(a+PI/2,1.46-j*.032,154+2.4*j),.084,ice,4);
      }
    }
    return g.finish('南通电视塔');
  }

  // Zilang Lake. Sample the inner glass facade and outer scalloped contour
  // along a fan centred in the lakeside forecourt. The footprint is adapted
  // from © OpenStreetMap contributors. Elevation profiles are interpretive.
  function theatre() {
    const g = new Surface();
    // Each knot is [bearing from north in degrees, radial distance in m].
    const outer = [[-41,119],[-39,132],[-36,139],[-33,143],[-29,145],[-23,141],
      [-19,131],[-16,130],[-14.5,132],[-11,152],[-9,162],[-5,170],[-1,172],
      [4,170],[7,165],[9,159],[12.5,146],[15,145],[18,148],[19.6,153],
      [22,186],[25,205],[29,218],[32,223],[35,226],[38,226],[41.4,221],
      [45,213],[48,201],[50,190],[53,166],[55,160],[59,155],[64,157],
      [67,164],[69,171],[72,190],[75.6,200],[80,203],[82,201],[85.6,193],
      [91,170],[93,168],[99,181],[102,182],[104,181],[108,177],[112,166],[113,158]];
    const inner = [[-41,73],[-17,74],[3,74.5],[20,79],[28,80],[61,94],[72,100],[96,107],[113,111]];
    const crest = [[-41,19],[-30,29],[-18,24],[0,40],[15,28],[36,57],
      [60,26],[78,40],[93,24],[105,30],[113,22]];
    const edge = [[-41,14],[-29,18],[-18,13],[-1,22],[15,15],[37,26],
      [60,15],[79,21],[93,13],[104,17],[113,14]];
    // Cubic Hermite interpolation with monotone tangents avoids overshooting
    // the narrow recesses between neighbouring auditorium lobes.
    function section(keys,deg) {
      let i=0;
      while(i<keys.length-2 && keys[i+1][0]<deg) i++;
      const slope=j=>(keys[j+1][1]-keys[j][1])/(keys[j+1][0]-keys[j][0]);
      function tangent(j) {
        if(j===0 || j===keys.length-1) return slope(j===0 ? 0 : j-1);
        const a=slope(j-1), b=slope(j);
        return a*b<=0 ? 0 : 2*a*b/(a+b);
      }
      const w=keys[i+1][0]-keys[i][0], t=(deg-keys[i][0])/w;
      return lerp(keys[i][1],keys[i+1][1],t*t*(3-2*t))
        + w*t*(1-t)*((1-t)*tangent(i)-t*tangent(i+1));
    }
    function rib(u) {
      const deg=lerp(-41,113,u), a=deg*PI/180;
      const r=section(inner,deg), R=section(outer,deg);
      const h=section(edge,deg), H=section(crest,deg);
      const p=(radius,y)=>[-77+radius*sin(a),y,82-radius*cos(a)];
      const roof=(v,dy=0)=>p(lerp(r,R,v),lerp(h,H,v*(1.38-.38*v))+dy);
      return {p,r,R,h,H,roof};
    }
    const N=120;
    const ribs=Array.from({length:2*N+1},(_,i)=>rib(i/(2*N)));
    const at=u=>ribs[Math.round(u*2*N)];
    // A continuous brushed-metal skin, with raised snap-lock seams.
    g.grid(N*2,10,(u,v)=>at(u).roof(v), (u,v,i)=>i%2?0xd3dfe4:0xb9cbd4);
    for(let i=0;i<=N;i++) {
      const A=rib((i-.097)/N), B=rib((i+.097)/N);
      g.grid(1,10,(u,v)=>(u?B:A).roof(v,.18),i%4?ice:porcelain);
    }
    const skirt=(front,u,y,offset=0)=>{
      const {p,r,R}=at(u);
      return p(front?r+1.5-offset:R-1.1+offset,y);
    };
    for(const front of [false,true]) {
      const cap=u=>front?at(u).h:at(u).H;
      const lip=u=>front?at(u).r:at(u).R;
      g.grid(2*N,1,(u,v)=>at(u).p(lip(u),cap(u)-v*.82),porcelain);
      g.grid(2*N,1,(u,v)=>v?at(u).p(lip(u),cap(u)-.82):skirt(front,u,cap(u)-.82),steel);
      g.grid(2*N,1,(u,v)=>skirt(front,u,v?5.8:.9),charcoal);
      g.grid(2*N,1,(u,v)=>skirt(front,u,v?cap(u)-.8:5.8),(u,v,i)=>{
        if(front) return v ? 0x76afc1 : (i%9===0?0xd5aa78:0x376878);
        return [0xc3d0d4,0xd6dbd8,0xb4c5cc,0xcbd0cd,0xdfe2df][i%5];
      });
      for(let i=0;i<=N;i++) {
        const u=i/N;
        g.beam(skirt(front,u,1,.24),skirt(front,u,cap(u)-.75,.24),front?.21:.28,
          i%6?ice:porcelain,4);
      }
      for(const y of (front?[4,6,9.5,12]:[5.7])) {
        g.grid(2*N,1,(u,v)=>skirt(front,u,y+v*(y===6?.49:.21),.19),y===6?trim:steel);
      }
    }
    // Vertical end panels, their faceted uprights, and the recessed plinth.
    for(const j of [0,2*N]) {
      const {r,R,p,roof}=ribs[j];
      g.grid(18,1,(s,t)=>t?roof(s):p(lerp(r,R,s),1),
        (s,t,i)=>i%2?0xe1e7e4:0x94aeb7);
    }
    const paving=(u,t,y)=>{
      const {p,r,R}=at(u);
      return p(lerp(r-18,R+10,t),y);
    };
    g.grid(2*N,1,(u,v)=>paving(u,v,.72),0xc1bcb1);
    g.grid(2*N,1,(u,v)=>at(u).p(lerp(at(u).r-5,at(u).R+3,v),1),0x98978e);
    for(const t of [0,1]) g.grid(2*N,1,(u,v)=>paving(u,t,.72*v),steel);
    for(const u of [0,1]) g.grid(1,1,(v,t)=>paving(u,t,.72*v),steel);
    for(let i=0;i<6;i++) {
      g.grid(N,1,(u,v)=>at(u).p(at(u).r-7-i*1.9-v*.41,.76),i%2?porcelain:0x999588);
    }
    for(let i=0;i<8;i++) {
      const u=(i+.48)/8, r=at(u).r;
      const port=(s,t,y)=>rib(u+(s-.5)*.037).p(r+1.7-t*5.7,y);
      g.grid(1,1,(s,t)=>port(s,t,5.6),porcelain);
      for(const s of [0,1]) g.beam(port(s,.87,1),port(s,.87,5.6),.26,trim);
      for(let j=0;j<5;j++) {
        g.grid(1,1,(s,t)=>port(s,.8+(j+t)*.136,1.3-j*.105),j%2?ice:0xd2cfbf);
      }
    }
    return g.finish('南通大剧院');
  }

  // Nantong stadium. The roof lies on a spherical cap with a nominal 265 m
  // span. The two PTFE shell halves are shown parked above the side stands.
  function stadium() {
    const g = new Surface();
    const slate=0x647f8e;
    const radius=132.5, rise=55;
    const sphere=(radius*radius+rise*rise)/(2*rise);
    const arch=(x,z,lift=0)=>[x,sqrt(Math.max(0,sphere*sphere-x*x-z*z))-sphere+rise+lift,z];
    const circle=(u,r,y)=>ring(tau*u,r,y);
    const oval=(u,a,b,y)=>[a*cos(tau*u),y,b*sin(tau*u)];
    const M=128;
    // Plinth, cut stone joints and shaded public concourse.
    g.annulus(0,141,.38,0xbcb8ad,M);
    g.annulus(114,120,.44,0x9eafb0,M);
    g.annulus(139.5,140.5,.46,ice,M);
    g.grid(M,1,(u,v)=>circle(u,141,v*.38),slate);
    for(let i=0;i<72;i++) {
      g.grid(1,1,(u,v)=>circle((i+u*.055)/72,v?139.5:112,.46),ice);
    }
    g.lathe([[.4,109],[6,109,glass],[6,113,steel],[7.4,113,ice],[7.4,109,steel],
      [13.3,109,charcoal],[13.3,114,slate],[14.5,114,ice],[17.7,111,glass],
      [18.2,111,steel],[18.2,105,charcoal]],96);
    for(let j=0;j<96;j++) {
      const u=j/96;
      g.beam(circle(u,111,.44),circle(u+.004,113,13.4),.57,ice,4);
      if(j%2===0) g.beam(circle(u,111,.44),circle(u-.01,113,13.4),.42,steel,4);
    }
    // Seating bowl. Aisles are geometric strips separating the coloured bays.
    const seat=(u,v,dy=0)=>oval(u,55+44*v,93+14*v,
      2.4+v*(16.1+6.4*cos(tau*u)**2)+dy);
    g.grid(M,1,(u,v)=>v?seat(u,0):circle(u,109,.48),0x45616b);
    for(let j=0;j<16;j++) {
      const tone=[0x407ba1,0x60abc1,0x4982a0,0x7db5c9,0x507e99][j%5];
      g.grid(M,1,(u,v)=>seat(u,(j+v)/16),j===7 || j===15 ? 0xcddfe1 : tone);
    }
    g.grid(M,1,(u,v)=>v?seat(u,1):circle(u,109,15.2),charcoal);
    for(let j=0;j<44;j++) {
      g.grid(1,2,(u,v)=>seat((j+.15*u)/44,v,.15),ice);
      if(j%2===0) g.grid(1,1,(u,v)=>seat((j+.2+.4*u)/44,.45+.08*v,.24),charcoal);
    }
    // 400 m running track and 105 x 68 m pitch. Model the lane markings as
    // strips rather than lines, so they remain legible from oblique angles.
    function track(u,r,y) {
      const t=4*u;
      if(t<=1) return [r*cos(PI*t),y,42+r*sin(PI*t)];
      if(t<=2) return [-r,y,42-(t-1)*84];
      if(t<=3) return [-r*cos(PI*t),y,-42-r*sin(PI*t)];
      return [r,y,-42+(t-3)*84];
    }
    g.grid(96,1,(u,v)=>track(u,36.5+11*v,.78),0xbb614b);
    for(let j=0;j<=8;j++) g.grid(96,1,(u,v)=>track(u,36.5+1.3*j+.15*v,.84),0xefdfcf);
    g.grid(96,1,(u,v)=>{
      const p=track(u,36.55,.79);
      return [p[0]*(v?1:.38),.79,p[2]*(v?1:.38)];
    },0x578b60);
    function paint(x,z,w,d,y=.97,c=porcelain) {
      g.quad([x,y,z],[x+w,y,z],[x+w,y,z+d],[x,y,z+d],c);
    }
    for(let j=0;j<14;j++) paint(-34,-52.5+7.5*j,68,7.5,.88,j%2?0x56934e:0x67a55b);
    for(const dir of [-1,1]) {
      paint(34*dir-.17,-52.5,.34,105);
      paint(-34,52.5*dir-.17,68,.34);
      for(const [w,d] of [[40.32,16.5],[18.32,5.5]]) {
        paint(-w/2,dir*(52.5-d)-.17,w,.34);
        for(const s of [-1,1]) paint(w*.5*s-.17,52.5*dir,.34,-d*dir);
      }
      for(const s of [-1,1]) g.beam([s*3.66,.92,dir*52.5],[s*3.66,3.38,dir*52.5],.16,ice);
      g.beam([-3.66,3.38,dir*52.5],[3.66,3.38,dir*52.5],.17,porcelain);
    }
    paint(-34,-.17,68,.34);
    g.annulus(8.98,9.32,.97,porcelain,48);
    // Fixed cap with a long central opening and a scalloped, lifted rim.
    const roof=(u,v,lift=0)=>{
      const a=tau*u;
      const inside=1/hypot(cos(a)/59,sin(a)/101);
      const r=lerp(inside,116+3.3*cos(12*a),v);
      return arch(r*cos(a),r*sin(a),lift);
    };
    g.grid(144,9,(u,v)=>roof(u,v),(u,v,i,j)=>j<2?steel:(i%3?0xabbfc8:0xe1e9ea));
    for(const t of [0,1]) {
      g.grid(144,1,(u,v)=>roof(u,t,v?-2:.7),t?ice:slate);
      g.grid(144,1,(u,v)=>roof(u,t+(t?-1:1)*.054*v,.75),porcelain);
    }
    for(let i=0;i<24;i++) {
      const s=i/24;
      const p=circle(s,132.5,1.01);
      // Concrete foot of each paired brace at the edge of the cap.
      g.grid(1,1,(u,v)=>circle(s+(u-.5)*.005,132.5,.39+v*.94),slate);
      for(const d of [-1,1]) g.beam(p,roof(s+d*.012,1,-1),.95,ice);
      g.grid(1,6,(u,v)=>roof(s+(u-.5)*.002,v,.34),ice);
    }
    for(const dir of [-1,1]) {
      // Six rails continue under each retractable panel. The crown at the
      // north and south ends drops with the spherical surface.
      for(let i=0;i<6;i++) {
        const z=33*(i-2.5), x0=59*sqrt(1-(z/101)**2), x1=sqrt(radius**2-z*z);
        const rail=(u,dz,h)=>{
          const p=arch(dir*lerp(x0,x1,u),z+dz,h);
          p[1]=Math.max(.54,p[1]);
          return p;
        };
        g.grid(10,1,(u,v)=>rail(u,(v-.5)*2.05,1.19),ice);
        for(let k=0;k<10;k++) g.beam(rail(k/10,0,k%2?.9:-1.7),
          rail((k+1)/10,0,k%2?-1.7:.9),.4,steel,4);
      }
      const wing=(u,v,h=0)=>{
        const t=lerp(-1.35,1.35,v), z=98*sin(t), width=53*cos(t);
        const x=dir*(60+width*u);
        return arch(x,z,2.65+1.18*sin(PI*u)+h);
      };
      g.grid(10,48,(u,v)=>wing(u,v),(u,v,i,j)=>j%4?0xe9eeea:0xc7d3d6);
      for(const u of [0,1]) g.grid(48,1,(v,s)=>wing(u,v,s?.44:-1.45),ice);
      for(const v of [0,1]) g.grid(10,1,(u,s)=>wing(u,v,s?.44:-1.45),steel);
      for(let j=1;j<16;j++) g.grid(8,1,(u,v)=>wing(u,(j+.063*v)/16,.29),porcelain);
    }
    return g.finish('南通体育会展中心体育场');
  }
  window.buildModern = function(key) {
    switch(key) {
      case 'tv': return tv();
      case 'theatre': return theatre();
      case 'stadium': return stadium();
      default: throw new Error('未知地标 ' + key);
    }
  };
})();
