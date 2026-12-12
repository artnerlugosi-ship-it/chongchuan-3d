/* 唐闸 · 大生纱厂。钟楼原点取自 OSM node 12822669629，院落朝向沿南市街。
   以 1915 年门楼、五层四面钟、清花间锯齿屋面和公事厅为原型。
   此处为工业建筑群的概括表现，厂内相对位置、设备、烟囱均为示意。 */
window.buildTangzha = function buildTangzha() {
  'use strict';
  const { PI, sin, cos } = Math;
  const pos = [], cols = [], lut = new Map();
  const red = 0xac4e34, rust = 0x873e2b, redLight = 0xc36746, iron = 0x344248;
  const cream = 0xf0dcb3, stone = 0xbfaf93, roof = 0x526571, dark = 0x243236;
  const windowBlue = 0x435d69, steel = 0x819198, sage = 0x568051;
  let ox = 0, oz = 0, a = 0, s = 0, c = 1;
  const p = (x,y,z) => [ox+x*c+z*s,y,oz+z*c-x*s];
  function at(x,z,angle,draw) {
    const old = [ox,oz,a,s,c];
    [ox,,oz] = p(x,0,z);
    a += angle;
    s = sin(a); c = cos(a);
    draw();
    [ox,oz,a,s,c] = old;
  }
  function tri(t,u,v,w) {
    let color = lut.get(t);
    if (!color) {
      color = new THREE.Color(t);
      lut.set(t,color);
    }
    pos.push(...u,...v,...w);
    for (let i=0;i<3;i++) cols.push(color.r,color.g,color.b);
  }
  function quad(t,u,v,w,m) {
    tri(t,u,v,w);
    tri(t,u,w,m);
  }
  function box(t,x,y,z,w,h,d) {
    const X = w/2, Z = d/2, b = y-h/2, f = y+h/2;
    const A=p(x-X,b,z+Z), B=p(x+X,b,z+Z), C=p(x+X,b,z-Z), D=p(x-X,b,z-Z);
    const E=p(x-X,f,z+Z), F=p(x+X,f,z+Z), G=p(x+X,f,z-Z), H=p(x-X,f,z-Z);
    quad(t,A,B,F,E); quad(t,B,C,G,F); quad(t,C,D,H,G);
    quad(t,D,A,E,H); quad(t,E,F,G,H); quad(t,D,C,B,A);
  }
  function panel(t,x,y,z,w,h) {
    quad(t,p(x-w/2,y-h/2,z),p(x+w/2,y-h/2,z),p(x+w/2,y+h/2,z),p(x-w/2,y+h/2,z));
  }
  function tapered(t,x,y,z,b,r,h,n=12) {
    for (let i=0;i<n;i++) {
      const u=2*PI*i/n, v=2*PI*(i+1)/n;
      const l=p(x+b*sin(u),y,z+b*cos(u)), m=p(x+b*sin(v),y,z+b*cos(v));
      const j=p(x+r*sin(u),y+h,z+r*cos(u)), k=p(x+r*sin(v),y+h,z+r*cos(v));
      quad(t,l,m,k,j);
      tri(t,j,k,p(x,y+h,z));
    }
  }
  function windowBay(x,y,z,w,h,trim) {
    panel(trim,x,y,z,w+.36,h+.43);
    panel(dark,x,y,z+.04,w,h);
    panel(windowBlue,x,y+.11,z+.07,w-.14,h-.40);
    for (const f of [-1,1]) panel(iron,x+w*f/6,y,z+.10,.08,h);
    panel(iron,x,y,z+.11,w,.10);
    panel(cream,x,y-h/2-.16,z+.13,w+.47,.19);
  }
  function dial(y,z) {
    const pt = (ang,r,d) => p(r*sin(ang),y+r*cos(ang),z+d);
    for(let i=0;i<40;i++) {
      const u=i*PI/20, v=(i+1)*PI/20;
      tri(0xfff6df,pt(u,1.73,.23),pt(0,0,.23),pt(v,1.73,.23));
      quad(iron,pt(u,1.73,.23),pt(v,1.73,.23),pt(v,1.85,.20),pt(u,1.85,.20));
      quad(cream,pt(u,1.85,.20),pt(v,1.85,.20),pt(v,2.13,.01),pt(u,2.13,.01));
    }
    // Separate strokes for Roman numerals remain crisp without a texture atlas.
    const numerals = ['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
    numerals.forEach((str,index) => {
      const theta=index*PI/6;
      function xy(x,v) { return p(x*cos(theta)+v*sin(theta),y+v*cos(theta)-x*sin(theta),z+.26); }
      for (let i=0;i<str.length;i++) {
        const mid=(i-(str.length-1)/2)*.16;
        const stroke=(x,x1) => quad(dark,xy(mid+x-.026,1.26),xy(mid+x+.026,1.26),
          xy(mid+x1+.026,1.59),xy(mid+x1-.026,1.59));
        if(str[i]==='I') stroke(0,0);
        if(str[i]==='V') { stroke(0,-.072); stroke(0,.072); }
        if(str[i]==='X') { stroke(.066,-.066); stroke(-.066,.066); }
      }
    });
    for(const [u,r] of [[-.95,.90],[1.04,1.22]]) {
      quad(dark,pt(u-PI/2,.077,.28),pt(u+PI/2,.077,.28),pt(u+.035,r,.28),pt(u-.035,r,.28));
    }
  }
  function archedTower() {
    const R=2.40, D=3.47, spring=2.87, lintel=5.86;
    for (const f of [-1,1]) {
      box(rust,3.03*f,lintel/2,0,1.26,lintel,2*D);
      for (const t of [-1,1]) {
        box(stone,f*(R+.19),spring/2,t*(D+.09),.38,spring,.20);
        box(cream,3.02*f,.51,t*(D+.09),1.27,1.04,.29);
      }
    }
    for(let i=0;i<18;i++) {
      const u=PI*i/18, v=PI*(i+1)/18;
      const pt = (a,r,z) => p(r*cos(a),spring+r*sin(a),z);
      quad(iron,pt(u,R,D),pt(v,R,D),pt(v,R,-D),pt(u,R,-D));
      for (const t of [-1,1]) {
        quad(red,pt(u,R,D*t),pt(v,R,D*t),p(R*cos(v),lintel,D*t),p(R*cos(u),lintel,D*t));
        quad(i%2 ? cream : stone,pt(u,R,3.65*t),pt(v,R,3.65*t),pt(v,R+.40,3.65*t),pt(u,R+.40,3.65*t));
      }
    }
    box(red,0,13.57,0,7.30,15.42,6.94);
    for(const y of [5.86,9.30,12.73,16.18,21.17]) {
      box(rust,0,y-.22,0,7.54,.19,7.15);
      box(cream,0,y,0,7.79,.27,7.41);
      box(stone,0,y+.16,0,7.59,.09,7.22);
    }
    box(iron,0,21.27,0,7.10,.20,6.95);
    for(let i=0;i<4;i++) {
      at(0,0,i*PI/2,() => {
        const f=i%2 ? 3.65:3.47, w=i%2?3.47:3.65;
        for(const t of [-1,1]) {
          box(redLight,t*(w-.31),13.56,f+.06,.59,15.32,.20);
          for(const y of [7.54,10.94,14.39]) {
            windowBay(1.05*t,y,f+.03,1.05,2.09,stone);
            panel(cream,1.05*t,y+1.22,f+.16,1.63,.19);
          }
          box(cream,t*(w-.34),20.66,f+.18,.69,.31,.28);
          box(stone,t*(w-.34),16.72,f+.18,.69,.32,.28);
        }
        if(i%2) windowBay(0,3.08,f+.06,2.61,2.72,stone);
        dial(18.93,f+.06);
        box(red,0,21.71,f-.24,w*2,.83,.53);
        for(let j=0;j<=4;j++) {
          const x=(j/2-1)*(w-.38);
          box(redLight,x,22.34,f-.26,.86,.67,.59);
          box(cream,x,22.72,f-.26,.91,.16,.65);
        }
      });
    }
    tapered(steel,0,21.33,0,.08,.05,5.50,6);
    quad(0xe2472d,p(0,26.71,0),p(-1.46,26.61,.31),p(-1.46,25.12,.31),p(0,25.18,0));
    quad(0xc63121,p(-1.46,26.61,.31),p(-2.48,26.75,-.04),p(-2.48,25.19,-.04),p(-1.46,25.12,.31));
  }
  // East and west end walls follow each tooth. The glazed slope is divided
  // into individual north-light panes, with an iron cap along each ridge.
  function shed(cx,cz,w,d,count,h) {
    at(cx,cz,0,() => {
      const X=w/2,Z=d/2,pitch=w/count,peak=h+pitch*.45;
      box(red,0,h/2,0,w,h,d);
      box(rust,0,.61,0,w+.32,1.24,d+.33);
      for(let j=0;j<count;j++) {
        const x=j*pitch-X, b=x+pitch*.22;
        for(const t of [-1,1]) {
          tri(j%2?red:redLight,p(x,h,Z*t),p(x+pitch,h,Z*t),p(b,peak,Z*t));
          panel(iron,x+pitch*.39,h+.75,(Z+.06)*t,1.24,.57);
          if(j>0) box(rust,x,h/2,t*(Z+.16),.49,h+.43,.36);
        }
        const divs=Math.ceil(d/1.8);
        for(let k=0;k<divs;k++) {
          const z=-Z-.32+k*(d+.64)/divs, z1=z+(d+.64)/divs;
          quad(k%2?roof:0x617682,p(b,peak,z),p(b,peak,z1),p(x+pitch,h,z1),p(x+pitch,h,z));
          quad(k%4?0x95b5bf:0x83a6b5,p(x,h,z),p(x,h,z1),p(b,peak,z1),p(b,peak,z));
          quad(iron,p(x,h+.02,z),p(x,h+.02,z+.12),p(b,peak+.02,z+.12),p(b,peak+.02,z));
        }
        box(steel,b,peak,0,.26,.18,d+.84);
        box(iron,x,h,0,.32,.19,d+.86);
      }
      for(let side=0;side<4;side++) {
        at(0,0,side*PI/2,() => {
          const f=side%2?X:Z, span=side%2?d:w;
          const n=side%2 ? Math.floor(d/4) : count*2;
          const width=span/n;
          box(stone,0,h-.12,f+.12,span+.26,.24,.33);
          for(let i=0;i<n;i++) {
            const x=width*(i+.5)-span/2;
            if(!side && i===1) {
              box(iron,x,2.40,f+.08,width*.97,4.72,.18);
              for(let j=1;j<10;j++) panel(roof,x,j*.46,f+.19,width*.91,.08);
              box(roof,x,4.87,f+.93,width+.72,.22,2.22);
            } else windowBay(x,h*.52,f+.04,width*.58,h*.54,stone);
            if(side%2) box(rust,x-width*.50,h*.48,f+.08,.34,h*.96,.40);
          }
        });
      }
    });
  }
  function office(x,z,w,d) {
    at(x,z,0,() => {
      const X=w/2,Z=d/2;
      box(cream,0,4.16,0,w,8.32,d);
      box(stone,0,.52,0,w+.62,1.07,d+.62);
      box(0x6c5344,0,4.37,0,w+.21,.27,d+.19);
      for(let i=0;i<4;i++) {
        at(0,0,i*PI/2,() => {
          const f=i%2 ? X : Z, span=i%2 ? d:w, n=i%2 ? 3:5;
          const width=span/n;
          for(let j=0;j<n;j++) {
            const a=(j+.5)*width-span/2;
            for(const y of [2.53,6.38]) {
              windowBay(a,y,f+.06,width*.49,2.17,0x79513b);
            }
            if(i===0) box(0x71432e,a-width*.5,4.13,f+1.12,.27,8.26,.28);
          }
          if(i===0) {
            box(0x71432e,X,4.13,f+1.12,.27,8.26,.28);
            box(stone,0,4.31,f+.70,w+.34,.26,1.53);
            box(0x71432e,0,5.29,f+1.15,w,.17,.19);
            for(let j=0;j<30;j++) box(0x71432e,j*w/30-X,4.86,f+1.15,.09,.90,.11);
            box(stone,0,.18,f+.76,w+.65,.42,2.29);
          }
        });
      }
      for(const t of [-1,1]) {
        quad(t>0?roof:iron,p(-X-1,8.22,t*(Z+1.71)),p(X+1,8.22,t*(Z+1.71)),
          p(X*.67,11.61,0),p(-X*.67,11.61,0));
        tri(0x435458,p(t*(X+1),8.22,-Z-1.71),p(t*(X+1),8.22,Z+1.71),p(t*X*.67,11.61,0));
        box(dark,0,8.19,t*(Z+1.71),w+2.1,.23,.27);
      }
      box(iron,0,11.60,0,w*.69,.38,.51);
    });
  }
  function chimney(x,z) {
    tapered(rust,x,.10,z,3.83,3.75,3.4,20);
    tapered(redLight,x,3.41,z,3.17,1.62,34.4,20);
    for(let j=0;j<11;j++) {
      const r=3.17-1.55*(j/11);
      tapered(j%3?rust:iron,x,3.43+j*3.09,z,r+.09,r+.07,.21,20);
    }
    tapered(rust,x,37.80,z,1.69,1.88,1.03,20);
    tapered(iron,x,38.81,z,1.92,1.92,.34,20);
    tapered(0x19242b,x,39.16,z,1.44,1.44,.02,20);
    for(const h of [12,25,34]) {
      const r=3.17-1.55*(h-3.4)/34.4;
      tapered(iron,x,h,z,r+.59,r+.59,.15,20);
    }
  }
  function garden(x,z,w,d,trees) {
    box(stone,x,.41,z,w,.50,d);
    box(sage,x,.65,z,w-.32,.19,d-.32);
    for(let i=0;i<trees;i++) {
      const xx=x+(w>=d ? (i+.5-trees/2)*w/trees : 0);
      const zz=z+(w<d ? (i+.5-trees/2)*d/trees : 0);
      const h=3.5+.48*sin(xx*9+zz*3);
      tapered(0x61493b,xx,.65,zz,.24,.18,h-.30,6);
      tapered(0x345938,xx,h-.54,zz,.86,2.19,2.57,8);
      tapered(i%3 ? 0x427343:0x668841,xx,h+2.03,zz,2.19,.62,2.81,8);
    }
  }
  // The clock is the origin. The mill yard extends southwest behind it.
  at(0,0,3*PI/4,() => {
    box(0xb8aa98,-31,.01,-45,102,.28,106);
    box(0xcfc3ae,-.1,.17,-45,10,.09,106);
    box(0xcfc3ae,-30,.17,-31,99,.08,5.8);
    archedTower();
    shed(-65.5,-13,25,20,4,6.74);
    shed(-56,-65,44,58,6,7.64);
    shed(-3.4,-81.4,36,23,5,6.38);
    shed(-1.2,-47.5,31,25,4,7.17);
    office(-29.2,-19.6,23.8,14);
    chimney(-25.7,-51.2);
    garden(-42,-4.35,12,5,2);
    garden(-16.2,-4.35,11.8,5,2);
    garden(-8,-17,3.12,19,3);
    garden(10,-17,3.12,19,3);
    garden(-47.6,-31.11,44,3.16,7);
    garden(-80.35,-63,2.2,42,6);
    garden(17.6,-64,2.4,47,7);
    for (const t of [-1,1]) {
      box(red,t*11,1.43,0,14.7,2.63,.51);
      box(cream,t*11,2.79,0,14.8,.23,.68);
      for(let j=0;j<4;j++) {
        const x=t*(6.1+j*4.1);
        box(rust,x,1.62,0,.72,3.01,.84);
        box(cream,x,3.19,0,.89,.26,.99);
      }
    }
    for (let i=0;i<6;i++) {
      const x=-18+i*5.3;
      box(0x9d673f,x,1.05,-64,3.4,1.78,2.71);
      for(const t of [-1,1]) box(iron,x+t*.95,1.07,-64,.11,1.84,2.78);
    }
    for(let i=0;i<3;i++) {
      const x=-27.48+i*3.07;
      tapered(steel,x,.2,-76,1.37,1.37,6.6,14);
      tapered(iron,x,6.8,-76,1.39,.41,.84,14);
    }
  });
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));
  g.computeVertexNormals();
  const m=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
  const mesh=new THREE.Mesh(g,m);
  mesh.name='dasheng-mill';
  mesh.castShadow=mesh.receiveShadow=true;
  const group=new THREE.Group();
  group.name='tangzha';
  group.add(mesh);
  return group;
};
