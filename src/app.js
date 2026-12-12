(async function(){
'use strict';
const $=s=>document.getElementById(s),all=s=>[...document.querySelectorAll(s)];
const icons={
 sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5M19 5l-1.5 1.5M5 19l1.5-1.5M19 19l-1.5-1.5M17 12a5 5 0 1 0-10 0 5 5 0 0 0 10 0',
 dusk:'M3 15h18M5 19h14M12 3v3M4 7l2 2M20 7l-2 2M7 15a5 5 0 0 1 10 0',moon:'M21 14a9 9 0 0 1-11-11A9.3 9.3 0 1 0 21 14Z',
 info:'M22 12a10 10 0 1 0-20 0 10 10 0 0 0 20 0M12 17v-6h-1.4M12 7.1v.6',
 full:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',shrink:'M9 3v6H3m18 0h-6V3m0 18v-6h6M3 15h6v6',
 close:'M5 5l14 14M5 19 19 5',plus:'M5 12h14M12 5v14',minus:'M5 12h14',
 home:'M4 10a8.1 8.1 0 1 1 .6 6M4 4v6h6M12 9l3 3-3 3-3-3Z',
 pin:'M19 10c0 5-7 12-7 12S5 15 5 10a7 7 0 1 1 14 0ZM14.5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0',
 mini:'M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2ZM9 3v15m6-12v15',
 loc:'M5 12a7 7 0 1 0 14 0 7 7 0 0 0-14 0M12 2v6m0 8v6M2 12h6m8 0h6',
 play:'M6 4.5v15L20 12Z',pause:'M6 5h4v14H6zM14 5h4v14h-4z'
};
const icon=(name,w=18)=>'<svg width="'+w+'" height="'+w+'" viewBox="0 0 24 24" stroke="currentColor" fill="'+(['play','pause'].includes(name)?'currentColor':'none')+'" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round"><path d="'+icons[name]+'"/></svg>';
all('[data-icon]').forEach(e=>e.innerHTML=icon(e.dataset.icon,e.dataset.icon=='loc'?13:17));
const paths=[
'M2 24h44M4 21h4v-8h5v8m3 0V10h5v11m2 0 5-13 4 13m-8-10h8m-7-3h6l-3-2V1m7 20V6h5v15m2 0v-9h3v9M9 27h32',
'M2 23q4-1 7-6l5-7 4 5 5-3 6 6 6-3 11 8ZM22 12V9l-3-1 6-3 6 3-3 1v6M25 5V1m-5 10h10M9 26h30',
'M3 24h42M8 24v-7h32v7M5 17l19-6 19 6ZM14 15V9l-4-1 14-5 14 5-4 1v6M15 9h18M20 24v-4q4-4 8 0v4M24 3V1',
'M3 24h42M15 24v-5l-5-2 14-4 14 4-5 2v5M13 18h22M17 15v-3l-5-1 12-4 12 4-5 1v3M17 11h14M20 8V6l-4-1 8-2 8 2-4 1v2M24 3V0M21 24v-4h6v4',
'M2 24h44M5 24V13l10-5v5l9-5v5l8-4v15m4 0V6h6v18M35 6l4-4 4 4M9 17h2m6 0h2m6 0h2M9 20h2m6 0h2m6 0h2M39 10v2',
'M3 16c3-10 39-10 42 0l-5 7H8ZM3 16c6 5 36 5 42 0M10 14q14-7 28 0-13 5-28 0ZM10 19l3 4m4-3 2 3m12-3-2 3m9-4-3 4',
'M2 24h44M5 21Q5 13 13 9q2 5 1 12M12 20Q13 9 24 4q5 8 2 17M20 21Q26 10 36 7l1 13M29 21Q34 13 42 13l2 8ZM8 21h31',
'M2 24h44M4 16Q23 3 44 16M6 15v7m36-7v7M4 19q18-12 40 0M13 15v9m22-9v9M17 12l3-7 3 6m5 0 2-8 3 9M7 27h34'
];
const glyph=i=>'<svg viewBox="0 0 48 29" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[i]+'"/></svg>';
// Target X,Y,Z, eye distance in metres, elevation and azimuth in degrees.
const stops=[
 ['濠河古城','濠河古城','环城水系','濠河环抱千年老城，电视塔与古塔隔水相望。',-319,67,-1840,702,14.8,-10,0],
 ['狼山','狼山 · 支云塔','五山滨江','江岸五山连绵起伏，支云塔立在狼山之巅。',2154,115,5243,163,20,-143,1],
 ['钟楼','钟楼与谯楼','老城中轴','钟楼的四面时钟，与身后谯楼的飞檐遥相呼应。',48,10,-2264,124,23,25,2],
 ['文峰塔','文峰塔','东南濠河','五层六角的文峰塔，掩映在濠河东南的绿意中。',1012,15,-1441,161,17,-25,3],
 ['唐闸古镇','唐闸 · 大生纱厂','运河工业遗存','从钟楼到锯齿形厂房，沿运河回望南通的纺织岁月。',-5137,9,-7194,270,26,154,4],
 ['体育场','南通体育场','新城中轴','从敞开的屋顶俯看绿茵场，蓝色看台环绕四周。',2888,14,3478,602,44,159,5],
 ['大剧院','紫琅湖 · 大剧院','中央创新区','五瓣屋顶朝湖面舒展，水道从建筑之间穿过。',7256,19,3462,495,12,-47,6],
 ['长江岸线','五山滨江','长江北岸','从长江上空北望，江岸与山林勾勒出城市南缘。',1880,17,5650,2480,17,-4,7]
];
const extras=[['南通电视塔',-396,85,-1943,440,20,-61],['光孝塔',-117,11,-2571,155,23,13]];
const files=window.CCFiles||{};
let data;
if(window.CCPacked){
 const raw=atob(window.CCPacked),bytes=new Uint8Array(raw.length);
 for(let j=0;j<raw.length;j++)bytes[j]=raw.charCodeAt(j);
 const stream=new Blob([bytes]).stream();
 data=await new Response(stream.pipeThrough(new DecompressionStream('gzip'))).json();
 window.CCPacked=null;
}else {data=await (await fetch('data/city.json')).json();data.lights=await (await fetch('data/lights.json')).json()}
$('loadmsg').textContent='正在构建城市与江岸';
const cv=$('map'),w=await createLandscape(data,files,cv),rad=Math.PI/180,clamp=THREE.MathUtils.clamp;
const state={x:0,y:0,z:0,dist:900,pitch:.68,yaw:0,dusk:0,night:0};
const stopBar=$('stops');
let active=0,sky=0,flight=null,playing=false,tourStart=0,lighting=null,dirty=true,labelOn=false,now=0,prev=0,showUntil=0;
let goal={...state},lastRender=0;
const destination=i=>{
 const s=stops[i],p=s.slice(4,10);
 return {x:p[0],y:p[1],z:p[2],dist:p[3]*(innerWidth<650?clamp(([4,5,6].includes(i) ? .838 : .61)*innerHeight/innerWidth,1.13,1.95):1),pitch:p[4]*rad,yaw:p[5]*rad};
};
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
function tell(t){$('hint').textContent=t;$('hint').hidden=false;showUntil=performance.now()+2300}
function card(i){
 active=i;let s=stops[i];
 $('index').textContent=String(i+1).padStart(2,'0')+'  /  0'+stops.length;
 $('sector').textContent=s[2];$('title').textContent=s[1];$('caption').textContent=s[3];
 all('#stops button').forEach((e,j)=>e.setAttribute('aria-current',i==j));
 const b=stopBar.children[i];stopBar.scrollTo({left:b.offsetLeft-stopBar.offsetLeft+b.clientWidth/2-stopBar.clientWidth/2,behavior:'smooth'});
}
function stop(){playing=false;$('tour').innerHTML=icon('play',16)+'<span>自动漫游</span>';$('tour').setAttribute('aria-label','自动漫游');$('tour').setAttribute('aria-pressed',false)}
function cancel(){
 if(playing)stop();
 if(flight){goal={...state};flight=null}
 dirty=true;
}
function fly(to,instant=false){
 const p=state,km=Math.hypot(to.x-p.x,to.z-p.z);
 to.yaw=p.yaw+wrap(to.yaw-p.yaw);
 if(instant){Object.assign(p,to);goal={...p};flight=null}
 else flight={from:{...p},to,km,start:performance.now(),len:Math.min(4000,1300+Math.sqrt(km)*22)};
 dirty=true;
}
function go(i,instant=false,autoplay=false){
 if(!autoplay)stop();i=(i+stops.length)%stops.length;
 card(i);fly(destination(i),instant);tourStart=performance.now()+(flight?.len||0)
}
stops.forEach((s,i)=>{
 const btn=document.createElement('button');btn.innerHTML=glyph(s[10])+s[0];btn.title=s[1];btn.onclick=()=>go(i);
 stopBar.append(btn);
});
function play(){
 if(playing){cancel();return}
 playing=true;$('tour').innerHTML=icon('pause',16)+'<span>停止漫游</span>';$('tour').setAttribute('aria-label','停止漫游');$('tour').setAttribute('aria-pressed',true);
 tourStart=performance.now();if(flight)tourStart+=flight.len;
}
$('tour').onclick=play;
function light(n,instant=false){
 sky=n;all('[data-sky]').forEach((b,i)=>b.setAttribute('aria-pressed',i==n));
 lighting={a:state.dusk,b:state.night,c:+(n==1),d:+(n==2),start:instant?-10000:performance.now()};dirty=true
}
all('[data-sky]').forEach((b,i)=>b.onclick=()=>light(i));
$('home').onclick=()=>go(active);
$('north').onclick=()=>{cancel();goal.yaw=state.yaw+wrap(-state.yaw)};
function zoom(v){cancel();goal.dist=clamp(goal.dist*v,48,14600);if(goal.dist>4200)goal.pitch=Math.max(goal.pitch,.74)}
$('plus').onclick=()=>zoom(.67);$('minus').onclick=()=>zoom(1.5);
cv.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(clamp(e.deltaY,-280,280)*.00155))},{passive:false});
cv.oncontextmenu=e=>e.preventDefault();
let fingers=new Map();
cv.onpointerdown=e=>{cancel();cv.setPointerCapture(e.pointerId);fingers.set(e.pointerId,{x:e.clientX,y:e.clientY,pan:e.button>0||e.shiftKey})};
cv.onpointerup=cv.onpointercancel=cv.onlostpointercapture=e=>fingers.delete(e.pointerId);
function pan(dx,dy){
 const f=goal.dist*.82/innerHeight,u=dx*f,v=dy*f/Math.max(.35,Math.sin(goal.pitch)),s=Math.sin(goal.yaw),c=Math.cos(goal.yaw);
 goal.x=clamp(goal.x-u*c-v*s,-12500,20900);goal.z=clamp(goal.z+u*s-v*c,-16200,23900);
 goal.y=w.ground(goal.x,goal.z)+clamp(goal.dist*.026,2,18);
}
cv.onpointermove=e=>{
 let a=fingers.get(e.pointerId);if(!a)return;
 const x=e.clientX,y=e.clientY,dx=x-a.x,dy=y-a.y;dirty=true;
 if(fingers.size>=2){
   const b=[...fingers.values()].find(k=>k!==a);
   zoom(clamp(Math.hypot(b.x-a.x,b.y-a.y)/Math.max(5,Math.hypot(b.x-x,b.y-y)),.76,1.32));pan(dx*.5,dy*.5);
 }else if(a.pan)pan(dx,dy);
 else {goal.yaw-=dx*.005;goal.pitch=clamp(goal.pitch+dy*.004,.102,1.544)}
 a.x=x;a.y=y;
};
function jump(x,z){cancel();fly({x,y:w.ground(x,z)+12,z,dist:clamp(state.dist,1200,4200),pitch:.84,yaw:state.yaw});$('title').textContent='自由漫游';$('sector').textContent='南通 · 崇川';$('caption').textContent='从空中细看水系、街道与街区。';all('#stops button').forEach(b=>b.setAttribute('aria-current',false))}
cv.ondblclick=e=>{const ray=new THREE.Raycaster();ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},w.camera);let hit=ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),0),new THREE.Vector3());if(hit&&hit.x>-12000&&hit.x<20900&&hit.z>-16000&&hit.z<23900)jump(hit.x,hit.z)};
let markers=[];
function marker(txt,x,y,z,action){
 let e=document.createElement('button');e.textContent=txt;e.onclick=action;e.hidden=true;$('labels').append(e);
 markers.push([e,new THREE.Vector3(x,y,z)]);
}
stops.forEach((s,i)=>{if(i&&i<7)marker(s[0],s[4],s[5]+(i===5?44:31),s[6],()=>go(i))});
extras.forEach(([name,x,y,z,d,p,a],i)=>marker(name,x,y+(i?20:109),z,()=>{
 cancel();card(0);$('title').textContent=name;$('sector').textContent='濠河地标';$('caption').textContent=i?'天宁寺一隅，光孝塔与古城相伴。':'从和平桥畔的电视塔回望濠河。';
 fly({x,y,z,dist:d,pitch:p*rad,yaw:a*rad});
}));
function togglePins(){labelOn=!labelOn;$('pins').setAttribute('aria-pressed',labelOn);dirty=true}
$('pins').onclick=togglePins;
$('wide').onclick=()=>{
 cancel();card(0);fly({x:-63,y:14,z:-1970,dist:innerWidth<640?3470:2350,pitch:.733,yaw:-.6});mini();
};
const mm=$('overview'),mc=mm.getContext('2d'),sx=x=>240+(x-4400)*.0109,sz=z=>240+(z-3850)*.0109;
function inset(){
 mc.clearRect(0,0,480,480);
 function poly(r,fill,line){
  mc.beginPath();for(let i=0;i<r.length;i+=2)mc.lineTo(sx(r[i]),sz(r[i+1]));mc.closePath();
  mc.fillStyle=fill;mc.fill();if(line){mc.strokeStyle=line;mc.lineWidth=2;mc.stroke()}
 }
 data.outline.forEach(r=>poly(r,'#81ab97','#c6d9ac'));
 data.inland.forEach(r=>poly(r,'#2d6372'));
 const pos=[[0,-2400,'濠河'],[-5200,-7300,'唐闸'],[2400,5900,'狼山'],[7050,3650,'紫琅湖']];
 mc.font='20px Microsoft YaHei';mc.textAlign='left';mc.lineWidth=4;mc.strokeStyle='#283832';mc.fillStyle='#fff9de';
 for(let [x,z,txt]of pos){let X=sx(x),Z=sz(z);mc.fillRect(X-3,Z-3,7,7);mc.strokeText(txt,X+9,Z+4);mc.fillText(txt,X+9,Z+4)}
 mc.save();mc.translate(sx(state.x),sz(state.z));mc.rotate(-state.yaw);
 mc.fillStyle='#ffdf7690';mc.beginPath();mc.moveTo(0,0);mc.lineTo(-27,-46);mc.lineTo(27,-46);mc.fill();mc.beginPath();mc.arc(0,0,8,0,Math.PI*2);mc.fillStyle='#ffd266';mc.fill();mc.stroke();mc.restore();
}
mm.onclick=e=>{let r=mm.getBoundingClientRect();jump(clamp(((e.clientX-r.left)/r.width*480-240)/.0109+4400,-12000,20700),clamp(((e.clientY-r.top)/r.height*480-240)/.0109+3850,-16000,23500))};
function mini(){$('minimap').hidden=!$('minimap').hidden;$('mini').setAttribute('aria-pressed',!$('minimap').hidden);inset()}
$('mini').onclick=$('closeMini').onclick=mini;
const dlg=$('dialog');
$('scope').textContent='场景采用公开地图中的 '+data.b.length.toLocaleString('zh-CN')+' 个建筑轮廓，包含周边过渡区。其中 '+data.tags+' 个根据楼层推算高度，其余按建筑用途、面积和位置估高。区域图依据开源地图边界绘制。';
$('help').onclick=$('credits').onclick=()=>{cancel();dlg.showModal()};
$('exit').onclick=()=>dlg.close();
dlg.onclick=e=>{if(e.target===dlg&&e.clientX<dlg.getBoundingClientRect().left)dlg.close()};
$('download').onclick=()=>{
 let href=URL.createObjectURL(new Blob([JSON.stringify({coordinates:'local meters x=(lng-120.86)*94492, z=(32-lat)*110891; b=[height,style,x0*2,z0*2,...]; trees=[x,z,radius*10,...]',attribution:'© OSM contributors, Overture Maps Foundation, Shi et al. (2023). ODbL 1.0',...data})],{type:'application/json'}));
 let a=document.createElement('a');a.href=href;a.download='Chongchuan-ODbL.json';a.click();setTimeout(()=>URL.revokeObjectURL(href),12000)
};
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{tell('当前窗口不支持全屏')}};
document.onfullscreenchange=()=>{$('full').innerHTML=icon(document.fullscreenElement?'shrink':'full')};
window.onresize=()=>{w.resize();dirty=true};
function hide(){document.body.classList.toggle('clean');if(document.body.classList.contains('clean'))tell('按 H 或 Esc 恢复界面')}
window.onkeydown=e=>{
 if(dlg.open||e.ctrlKey||e.metaKey||e.altKey)return;
 let k=e.key.toLowerCase();
 if(k===' '&&e.target.tagName==='BUTTON'&&e.target.matches(':focus-visible'))return;
 let actions={arrowleft:()=>go(active-1),arrowright:()=>go(active+1),' ':play,l:togglePins,r:()=>go(active),m:mini,h:hide,f:()=>$('full').click(),escape:()=>{cancel();document.body.classList.remove('clean');if(!$('minimap').hidden)mini()}};
 if(actions[k]){e.preventDefault();actions[k]()}
};
function hud(){
 $('north').style.transform='rotate('+state.yaw+'rad)';
 $('geo').textContent=(32-state.z/110891).toFixed(4)+'° N   ·   '+(120.86+state.x/94492).toFixed(4)+'° E';
 const alt=w.camera.position.y;$('alt').textContent=alt>=1000?(alt/1000).toFixed(2)+' km':Math.round(alt)+' m';
 if(!$('minimap').hidden)inset();
 let taken=[];
 for(let [e,v] of markers){
  if(!labelOn||w.camera.position.distanceTo(v)>8600){e.hidden=true;continue}
  let p=v.clone().project(w.camera),x=(p.x+1)*innerWidth/2,y=(1-p.y)*innerHeight/2-20;
  e.hidden=p.z>1||p.z<0||x<58||x>innerWidth-90||y<110||y>innerHeight-130||taken.some(([a,b])=>Math.abs(x-a)<90&&Math.abs(y-b)<48);
  if(!e.hidden){e.style.left=x+'px';e.style.top=y+'px';taken.push([x,y])}
 }
}
function frame(time){
 const dt=clamp((time-prev)*.001,.001,.13);
 prev=time;
 if(showUntil&&showUntil<time){$('hint').hidden=true;showUntil=0}
 if(lighting){
  let u=clamp((time-lighting.start)/920,0,1);u=u*u*(3-2*u);
  state.dusk=THREE.MathUtils.lerp(lighting.a,lighting.c,u);state.night=THREE.MathUtils.lerp(lighting.b,lighting.d,u);
  if(u===1)lighting=null;dirty=true
 }
 if(flight){
  const {from,to,km,start,len}=flight,t=clamp((time-start)/len,0,1),f=t*t*t*(10+t*(-15+6*t)),arch=Math.sin(f*Math.PI);
  for(let k in to)state[k]=THREE.MathUtils.lerp(from[k],to[k],f);
  state.dist+=arch*clamp(km*.44,0,5200);
  state.pitch=THREE.MathUtils.lerp(state.pitch,1.06,arch*.67);
  state.y=Math.max(state.y,w.ground(state.x,state.z)+3);
  if(t===1){flight=null;goal={...state}}dirty=true
 }else if(playing){
  let t=(time-tourStart)*.001;
  if(t>7.5){go(active+1,false,true)}
  else{state.yaw+=dt*.057;goal.yaw=state.yaw;dirty=true}
 }else{
  let f=1-Math.exp(-dt*12);
  for(let k of ['x','y','z','pitch','yaw','dist']){
   if(Math.abs(goal[k]-state[k])<.00001)continue;
   state[k]+=(goal[k]-state[k])*f;dirty=true;
  }
 }
 if(dirty||time-lastRender>75){
  const moving=!!flight||fingers.size>0;
  w.draw(state,time*.001,!moving);hud();lastRender=time;dirty=false;
 }
 if(!window.captureMode)requestAnimationFrame(frame);
}
go(0,true);light(0,true);frame(performance.now());$('loading').hidden=true;
window.chongchuan={go,light,world:w,state,stops,focus:(v)=>{cancel();Object.assign(state,v);goal={...state};dirty=true}};
})().catch(e=>{console.error(e);document.getElementById('loadmsg').textContent='无法加载场景，请用支持 WebGL 2 的新版 Chrome 或 Edge 打开离线版。'+e.message});
