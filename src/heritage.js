/* 南通三塔与钟楼谯楼。比例以米计，塔心为原点，北向 -Z。
   塔高、层级和形制参照南通佛教网《广教寺》《天宁寺》《五福寺》。
   狼山中轴、钟楼及谯楼相对位置参照 © OpenStreetMap contributors。
   局部院落、色彩、饰件为示意。几何体在生成时直接合批，每处仅一次绘制。 */
(() => {
  'use strict';
  const { PI, sin, cos, tan, abs } = Math;
  const vermilion = 0xb44125, wood = 0x752c21, brown = 0x51271e;
  const black = 0x202732, plaster = 0xefe5cd, ochre = 0xe7ad51;
  const stone = 0xb7b2a3, step = 0xd1cabc, brick = 0x848587;
  const gold = 0xf2ba50, darkGold = 0xb47527;
  const greyTiles = [0x46505a, 0x515a65, 0x677380, 0x262c39];
  const glazedTiles = [0xc47b26, 0xd98d2b, 0xf6c269, 0x703821];

  window.buildHeritage = function buildHeritage(key) {
    const positions = [], colors = [], palette = new Map();
    let ox = 0, oz = 0, angle = 0, ca = 1, sa = 0;
    const point = (x, y, z) => [ox + x*ca + z*sa, y, oz - x*sa + z*ca];
    function local(x, z, a, fn) {
      const previous = [ox, oz, angle, ca, sa];
      [ox,,oz] = point(x, 0, z);
      angle += a;
      ca = cos(angle);
      sa = sin(angle);
      fn();
      [ox, oz, angle, ca, sa] = previous;
    }
    function tri(c, a, b, d) {
      let v = palette.get(c);
      if (!v) {
        v = new THREE.Color(c);
        palette.set(c, v);
      }
      positions.push(...a, ...b, ...d);
      for (let i = 0; i < 3; i++) colors.push(v.r, v.g, v.b);
    }
    function face(c, a, b, d, e) {
      tri(c, a, b, d);
      tri(c, a, d, e);
    }
    function box(c, x, y, z, w, h, d) {
      const x0 = x-w/2, x1 = x+w/2, z0 = z-d/2, z1 = z+d/2, y0 = y-h/2, y1 = y+h/2;
      const a = point(x0,y0,z1), b = point(x1,y0,z1), p = point(x1,y0,z0), q = point(x0,y0,z0);
      const A = point(x0,y1,z1), B = point(x1,y1,z1), P = point(x1,y1,z0), Q = point(x0,y1,z0);
      face(c,a,b,B,A); face(c,b,p,P,B); face(c,p,q,Q,P); face(c,q,a,A,Q);
      face(c,A,B,P,Q); face(c,q,p,b,a);
    }
    function panel(c,x,y,z,w,h) {
      face(c, point(x-w/2,y-h/2,z), point(x+w/2,y-h/2,z),
        point(x+w/2,y+h/2,z), point(x-w/2,y+h/2,z));
    }
    function frustum(c, n, x, y, z, r, top, h) {
      const v = (i,t) => {
        const a = (2*i-1)*PI/n, s = t ? top : r;
        return point(x+s*sin(a),y+t*h,z+s*cos(a));
      };
      for (let i = 0; i < n; i++) {
        const a = v(i,0), b = v(i+1,0), d = v(i+1,1), e = v(i,1);
        tri(c,a,b,d);
        if (top) {
          tri(c,a,d,e);
          tri(c,e,d,point(x,y+h,z));
        }
        tri(c,b,a,point(x,y,z));
      }
    }
    function lantern(x, y, z) {
      frustum(darkGold,6,x,y-.41,z,.05,.04,.84);
      frustum(0xe44224,8,x,y-.27,z,.16,.26,.28);
      frustum(0xff6532,8,x,y+.01,z,.26,.16,.27);
      frustum(gold,6,x,y-.30,z,.13,.22,.09);
      frustum(gold,6,x,y+.21,z,.22,.12,.09);
    }
    function rail(width, y, z, segments, c, cap) {
      for (let i = 0; i <= segments; i++) {
        const x = (i/segments-.5)*width;
        box(c,x,y+.44,z,.13,.88,.13);
        if (!(i%2)) box(cap,x,y+.91,z,.17,.09,.17);
      }
      box(c,0,y+.75,z,width,.12,.14);
      box(c,0,y+.25,z,width,.09,.11);
    }
    // Parametric roof slope. The lower corners rise and curl beyond the fascia.
    // u = -1..1 along an eave, v = 0..1 from the ridge down to the drip line.
    function roofFace(y, wide, deep, topW, topD, rise, curl, tiles, divisions) {
      function at(u, v, offset = 0) {
        const tip = u**4*v**3;
        return point(
          u*(topW + v*(wide-topW) + tip*.19*curl),
          y + rise*(1-v)**1.53 + tip*curl + offset,
          topD + v*(deep-topD) + tip*.19*curl
        );
      }
      for (let i = 0; i < divisions; i++) {
        const a = 2*i/divisions-1, b = 2*(i+1)/divisions-1;
        for (let j = 0; j < 4; j++) {
          const c = j/4, d = c+.25;
          const tint = i%2 ? tiles[0] : tiles[1];
          face(tint,at(a,d),at(b,d),at(b,c),at(a,c));
        }
        face(tiles[2],at(a,1,-.10),at(b,1,-.10),at(b,1),at(a,1));
        face(tiles[3],at(a,1,-.24),at(b,1,-.24),at(b,1,-.10),at(a,1,-.10));
        // The soffit ends at the first purlin. Extending it to the ridge would
        // cut through the bowed tile surface and obscure the glaze.
        face(brown,at(a,1,-.24),at(a,.75,-.18),at(b,.75,-.18),at(b,1,-.24));
      }
      // Raised hip mouldings, shared between adjacent faces.
      for (const s of [-1,1]) {
        for (let j = 0; j < 4; j++) {
          const a = j/4, b = a+.25;
          face(tiles[2],at(s,a,.15),at(s,b,.15),at(.95*s,b,.01),at(.95*s,a,.01));
        }
        const t = s*.14;
        tri(tiles[2],at(s,1),at(s,.88,.1),point(s*wide+t,y+curl+.53,deep+.13));
      }
    }
    function roof(w, d, y, rise, tiles, curl, rich) {
      const W = w/2, D = d/2, ridge = W*.67;
      for (let i = 0; i < 2; i++) {
        local(0,0,PI*i,() => {
          roofFace(y,W,D,ridge,.12,rise,curl,tiles,rich?22:10);
          local(0,0,PI/2,() => roofFace(y,D,W,.12,ridge,rise,curl,tiles,rich?12:6));
        });
      }
      box(tiles[3],0,y+rise,0,ridge*2+.6,.34,.44);
      box(tiles[2],0,y+rise+.22,0,ridge*2+.83,.19,.39);
      for (const s of [-1,1]) {
        box(tiles[2],s*(ridge+.27),y+rise+.45,0,.44,.67,.46);
        box(tiles[3],s*(ridge+.42),y+rise+.63,0,.36,.29,.42);
      }
    }
    function stairs(x,z,y,w,count,dy,dz) {
      for (let j = 0; j < count; j++) {
        box(j%2 ? step : stone,x,y-dy*(j+.5),z+dz*(j+.5),w,dy,dz);
      }
    }
    function hall(x,z,y,w,d,h,rotation=0,rich=false,wall=plaster,tiles=greyTiles,bays=5) {
      local(x,z,rotation,() => {
        const W = w*.40, D = d*.37, lintel = y+h*.60;
        box(stone,0,y+.23,0,w*.89,.68,d*.86);
        box(step,0,y+.62,0,w*.91,.18,d*.88);
        box(wall,0,(y+lintel)/2+.26,0,2*W,lintel-y-.38,2*D);
        box(wood,0,lintel-.04,0,2*W+.60,.46,2*D+.70);
        box(brown,0,lintel+.23,0,2*W+1.0,.25,2*D+1.0);
        box(tiles[3],0,lintel+.59,0,2*W-.54,1.07,2*D-.60);
        for (let i = 0; i < 4; i++) {
          const span = i%2 ? D : W, f = i%2 ? W : D;
          const n = i%2 ? 3 : bays;
          local(0,0,i*PI/2,() => {
            const pitch = 2*span/n, height = lintel-y-1.35;
            for (let j = 0; j < n; j++) {
              const a = (j+.5)*pitch-span;
              const full = i===0 && Math.abs(j-n/2+.5)<1.1;
              const mid = y+.75+height*(full?.5:.60);
              const hh = height*(full?1:.72);
              panel(wood,a,mid,f+.03,pitch*.72,hh);
              panel(black,a,mid+.08,f+.055,pitch*.61,hh*.81);
              if (rich || !i) {
                panel(vermilion,a,mid,f+.07,.12,hh);
                panel(wood,a,mid+.3,f+.08,pitch*.68,.12);
              }
              if (rich) box(darkGold,a,lintel-.39,f+.13,pitch-.31,.11,.16);
            }
            for (let j = 0; j <= n; j++) {
              const a = j*pitch-span;
              box(vermilion,a,(y+lintel)/2+.29,f+.13,.32,lintel-y-.5,.32);
              if (rich) {
                box(0x355247,a,lintel-.22,f+.29,.57,.31,.62);
                box(stone,a,y+.91,f+.13,.45,.43,.45);
              }
            }
            if (!i && rich) {
              stairs(0,d*.44,y+.71,w*.38,4,.18,.36);
              for (const s of [-1,1]) lantern(s*span*.80,lintel-.62,f+.72);
              box(gold,0,lintel-.42,f+.42,pitch*.92,.79,.14);
              panel(black,0,lintel-.42,f+.51,pitch*.90,.70);
            }
          });
        }
        if (rich) {
          roof(w,d,lintel+.44,h*.19,tiles,Math.min(.99,w*.045),true);
          box(wood,0,y+h*.79,0,w*.69,.98,d*.60);
          roof(w*.86,d*.83,y+h*.79,h*.21,tiles,Math.min(.82,w*.035),true);
        } else roof(w,d,lintel+.37,h*.36,tiles,Math.min(.84,w*.04),false);
      });
    }

    function pagoda(n, height, baseRadius, tiles, wall, floor) {
      const a = PI/n, scale = height/35;
      const base = floor+1.10, storey = height*.148;
      frustum(brick,n,0,floor,0,baseRadius+.9,baseRadius+.56,.88);
      frustum(step,n,0,floor+.85,0,baseRadius+.73,baseRadius+.73,.25);
      for (let i = 0; i < 5; i++) {
        const y = base+i*storey;
        const r = baseRadius*(1-i*.078);
        const f = r*cos(a), width = 2*r*sin(a);
        const eave = y+storey*.76, eaveD = f+1.76*scale;
        const topD = i===4 ? .16 : f*.76;
        const lift = storey*(i===4?.52:.35);
        frustum(wall,n,0,y,0,r,r,storey*.82);
        frustum(wood,n,0,y+.03,0,r+.88,r+.88,.27);
        frustum(vermilion,n,0,y+.28,0,r+.92,r+.92,.11);
        frustum(brown,n,0,eave-.36,0,r+.65,r+.76,.45);
        frustum(darkGold,n,0,eave+.025,0,r+.82,r+.82,.12);
        for (let j = 0; j < n; j++) {
          local(0,0,j*2*a,() => {
            const span = width*.5, outer = f+.80*cos(a);
            const doors = n===4 ? 3 : 1;
            for (let k = 0; k < doors; k++) {
              const x = (k/doors-.5+.5/doors)*width*.87;
              const w = width/(doors===1 ? 2.25 : 5);
              const h = storey*.51;
              panel(wood,x,y+.38+h/2,f+.03,w,h);
              panel(black,x,y+.39+h/2,f+.055,w*.75,h*.88);
              panel(vermilion,x,y+.39+h/2,f+.08,.095,h);
              panel(wood,x,y+.38+h*.76,f+.09,w,.14);
            }
            // Posts, brackets, and galleries are real geometry, not textures.
            const posts = n===4 ? 4 : 2;
            for (let k = 0; k < posts; k++) {
              const x = ((2*k)/(posts-1)-1)*span*.96;
              box(vermilion,x,y+.5*(eave-y),outer-.05,.20,eave-y,.21);
              box(wood,x,eave-.22,outer,.45,.28,.45);
              box(gold,x,eave-.045,outer+.05,.61,.11,.54);
            }
            rail(2*outer*tan(a),y+.39,outer,n===4?8:4,vermilion,ochre);
            roofFace(eave+.19,eaveD*tan(a),eaveD,topD*tan(a),topD,lift,
              .82*scale,tiles,n===4?16:10);
          });
        }
      }
      const crown = base+storey*(4+.76+.52)+.16;
      const finial = floor+height-crown;
      const metal = n===4 ? gold : 0x574635;
      frustum(metal,10,0,crown,0,.30,.09,finial*.97);
      frustum(darkGold,10,0,crown,0,.81,.32,finial*.19);
      for (let j = 0; j < 7; j++) {
        const y = crown+finial*(.19+.083*j), r = (.83-.067*j)*scale;
        frustum(metal,10,0,y,0,r,r*.5,.17);
        frustum(gold,10,0,y-.056,0,r,r,.06);
      }
      frustum(darkGold,10,0,crown+finial*.81,0,.10,.28,.29);
      frustum(gold,10,0,crown+finial*.81+.29,0,.28,0,finial*.19-.29);
    }

    function langshan() {
      // Summit axis through 圆通宝殿, 支云塔, 大圣殿, aligned with the ridge.
      local(0,0,-.855,() => {
        box(brick,0,-3.65,1,29,7.54,51);
        box(stone,0,.19,1,29.4,.23,51.45);
        box(step,0,.36,1,13.2,.10,49);
        for (const s of [-1,1]) {
          hall(s*11.50,3,.32,27.5,6.15,6.55,-s*PI/2,false,ochre,greyTiles,7);
          hall(s*11.50,-16.4,.32,10.4,6.15,7.04,-s*PI/2,false,ochre,greyTiles,3);
          box(ochre,s*13.68,.97,21.6,.72,1.31,9.42);
          box(greyTiles[0],s*13.68,1.68,21.6,.96,.15,9.65);
        }
        pagoda(4,35,5.69,glazedTiles,ochre,.41);
        hall(0,-15.64,.42,18.1,13.07,13.98,0,true,ochre,greyTiles);
        hall(0,17.90,.42,14.98,11.93,11.29,0,true,ochre,greyTiles);
        stairs(0,26.72,.30,9.85,18,.18,.42);
        box(brick,0,-6.29,39,17.95,6.72,10.8);
        box(stone,0,-2.98,39,18.2,.29,11.15);
        hall(0,39,-2.84,15,8.69,9.15,0,false,ochre);
        for (const s of [-1,1]) {
          box(brick,s*6.63,-5.34,30.54,3.35,5.70,7.85);
          box(ochre,s*5.05,-1.24,30.54,.47,3.03,7.85);
        }
      });
    }
    function wenfeng() {
      local(0,0,.135,() => {
        box(stone,0,.09,0,42,.26,42);
        box(step,0,.23,0,29,.10,32);
        for (const s of [-1,1]) {
          hall(17.12*s,1,.24,30.75,8,6.48,-s*PI/2,false,plaster,greyTiles,9);
          box(plaster,12.28*s,1.26,19.62,16.94,2.15,.52);
          box(greyTiles[0],12.28*s,2.46,19.62,17.02,.32,.92);
        }
        hall(0,-16.55,.24,23.4,9.17,7.6);
        hall(0,18.27,.24,11.4,6.96,7.13,0,false,plaster,greyTiles,3);
        pagoda(6,39,6.36,greyTiles,plaster,.29);
      });
    }
    function guangxiao() {
      local(0,0,.155,() => {
        box(stone,10,.10,12,42,.27,55);
        box(step,10,.25,11,35,.14,51);
        hall(15.42,-7.88,.33,22.4,11.81,10.7,0,false,plaster);
        hall(15.42,14.48,.33,18.33,20.3,18.3,0,true,plaster,greyTiles,3);
        hall(15.42,33.8,.33,16.7,9.91,8.21);
        hall(-4.75,24.1,.33,23.84,8.4,7.25,PI/2);
        pagoda(8,30,4.94,greyTiles,plaster,.33);
      });
    }

    // Clock and archway.
    function dial(y,z) {
      function at(a,r,d) { return point(r*sin(a),y+r*cos(a),z+d); }
      for (let j = 0; j < 40; j++) {
        const a = j*PI/20, b = (j+1)*PI/20;
        tri(0xfff2d2,point(0,y,z+.13),at(b,1.51,.13),at(a,1.51,.13));
        face(black,at(a,1.51,.13),at(b,1.51,.13),at(b,1.63,.12),at(a,1.63,.12));
        face(step,at(a,1.63,.12),at(b,1.63,.12),at(b,1.77,0),at(a,1.77,0));
      }
      for (let j = 0; j < 12; j++) {
        const a = j*PI/6, w = j%3 ? .03 : .055;
        face(black,at(a-w,1.15,.15),at(a+w,1.15,.15),at(a+w,1.44,.15),at(a-w,1.44,.15));
      }
      for (const [a,r] of [[-PI*.30,.91],[PI*.33,1.31]]) {
        face(black,at(a-PI/2,.09,.17),at(a+PI/2,.09,.17),at(a+.028,r,.17),at(a-.028,r,.17));
      }
    }
    function arch(w,d,h,r,c,trim) {
      const spring = h-r-.48;
      for (const s of [-1,1]) {
        box(c,s*(w/4+r/2),h/2,0,w/2-r,h,d);
        box(trim,s*(r+.18),spring/2,d/2+.09,.35,spring,.23);
        box(trim,s*(r+.18),spring/2,-d/2-.09,.35,spring,.23);
      }
      for (let j = 0; j < 16; j++) {
        const a = j*PI/16, b = (j+1)*PI/16;
        const p = (a,rad,z) => point(rad*cos(a),spring+rad*sin(a),z);
        const D = d/2;
        face(brick,p(a,r,D),p(b,r,D),p(b,r,-D),p(a,r,-D));
        for (const s of [-1,1]) {
          face(c,p(a,r,s*D),p(b,r,s*D),point(r*cos(b),h,s*D),point(r*cos(a),h,s*D));
          face(trim,p(a,r,s*(D+.16)),p(b,r,s*(D+.16)),p(b,r+.35,s*(D+.16)),p(a,r+.35,s*(D+.16)));
        }
      }
      box(trim,0,h,0,w+.46,.35,d+.42);
    }
    function bell() {
      const pink = 0xc98063, cream = 0xf4dcaf;
      local(0,0,.211,() => {
        box(stone,0,.03,-10.25,30,.18,32);
        local(0,-15.98,0,() => {
          arch(28.7,17,6.35,2.21,brick,stone);
          for (let i = 0; i < 2; i++) {
            local(0,0,i*PI,() => {
              for (const s of [-1,1]) {
                local(8.61*s,8.37,0,() => rail(11.22,6.50,0,10,step,plaster));
              }
            });
          }
          hall(0,0,6.56,25.4,14.12,9.97,0,false,0xc5bdab);
        });
        arch(7.17,7.94,5.96,2.14,pink,cream);
        for (const [w,y,h] of [[6.15,6.10,4.18],[5.69,10.28,3.64],[5.18,13.92,4.35],[4.55,18.27,3.02]]) {
          box(pink,0,y+h/2,0,w,h,w);
          box(cream,0,y,0,w+.61,.28,w+.61);
          box(0x98543e,0,y+h-.26,0,w+.27,.15,w+.27);
          for (let i = 0; i < 4; i++) {
            local(0,0,i*PI/2,() => {
              const d = w/2;
              for (const s of [-1,1]) {
                box(cream,s*(d-.35),y+h/2,d+.06,.29,h-.23,.22);
                box(cream,s*(d-.35),y+h-.45,d+.10,.49,.27,.34);
              }
              if (y===13.92) dial(y+h*.49,d+.029);
              else {
                for (const s of [-1,1]) {
                  panel(cream,s*.65,y+h*.48,d+.05,1.21,h*.70);
                  panel(black,s*.65,y+h*.48,d+.08,.89,h*.62);
                  panel(stone,s*.65,y+h*.48,d+.09,.08,h*.61);
                  panel(stone,s*.65,y+h*.55,d+.10,.87,.10);
                }
                if (y===10.28 && !i) {
                  box(cream,0,y+.09,d+.38,4.91,.24,1.00);
                  rail(4.72,y+.19,d+.80,10,cream,step);
                  panel(black,0,y+h-.74,d+.18,2.22,.60);
                }
              }
            });
          }
        }
        box(cream,0,21.38,0,5.31,.41,5.31);
        frustum(0x455459,4,0,21.58,0,3.86,2.34,1.13);
        frustum(0x556869,4,0,22.71,0,2.34,.37,2.91);
        frustum(gold,8,0,25.59,0,.24,.06,.43);
        frustum(black,6,0,25.91,0,.055,.055,2.35);
        face(0xc23722,point(0,28.24,0),point(-1.14,28.20,.23),point(-1.14,27.18,.23),point(0,27.21,0));
        face(0xd9492d,point(-1.14,28.20,.23),point(-2.01,28.13,-.10),point(-2.01,27.15,-.10),point(-1.14,27.18,.23));
      });
    }
    const models = { langshan, wenfeng, guangxiao, bell };
    if (!Object.prototype.hasOwnProperty.call(models,key)) throw new Error('Unknown heritage landmark ' + key);
    models[key]();
    const g = new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    g.computeVertexNormals();
    const material = new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
    const mesh = new THREE.Mesh(g,material);
    mesh.name = key + '-architecture';
    mesh.castShadow = mesh.receiveShadow = true;
    const group = new THREE.Group();
    group.name = key;
    group.add(mesh);
    return group;
  };
})();
