// 60-second product walkthrough. Uses the real local app and its UI event handlers.
// node build/demo.cjs [check|mux]  •  optional original music at build/demo-score.wav
const {chromium,ffmpeg}=require('./deps.cjs'),{pathToFileURL}=require('node:url');
const fs=require('node:fs'),{spawn,spawnSync}=require('node:child_process'),{once}=require('node:events');
process.chdir(__dirname+'/..');
const fps=30,check=process.argv.includes('check'),silent='build/demo-silent.mp4',score='build/demo-score.wav',out='Chongchuan-demo.mp4';
function mux(){
 if(!fs.existsSync(score)){console.log('Silent version ready at',silent);return}
 const r=spawnSync(ffmpeg,['-loglevel','error','-y','-i',silent,'-i',score,'-map','0:v','-map','1:a','-c:v','copy','-c:a','aac','-b:a','192k','-ar','48000','-t','60','-movflags','+faststart','-metadata','title=云游崇川 · 南通三维城市漫游',out],{windowsHide:true,stdio:'inherit'});
 if(r.status!==0)throw Error('Audio encode failed');
 console.log(out,fs.statSync(out).size,'bytes');
}
if(process.argv.includes('mux')){mux();process.exit(0)}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows','--hide-scrollbars']});
 let enc;
 try{
 const p=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1.5});
 const errors=[];p.on('pageerror',e=>{errors.push(e);console.error(e)});p.on('console',m=>{if(m.type()==='error')console.error(m.text())});
 // Hold the viewer's animation loop while Chrome's own compositor stays live.
 await p.addInitScript(()=>{
   const req=window.requestAnimationFrame.bind(window);
   window.requestAnimationFrame=f=>{if(f.name==='frame'){window.tick=f;return 0}return req(f)};
   window.timeMs=10000;Object.defineProperty(performance,'now',{value:()=>window.timeMs});
 });
 await p.goto(pathToFileURL(process.cwd()+'/Chongchuan.html').href);
 await p.waitForFunction(()=>window.chongchuan&&!!window.tick,null,{timeout:45000});
 const cdp=await p.context().newCDPSession(p);
 await p.addStyleTag({content:`
   *{transition:none!important}#viewfilm{pointer-events:none;position:fixed;inset:0;z-index:1234}
   #map{cursor:none!important}#stops button{width:80px}
   #light button{font-size:14px}#caption{font-size:15px}
   #credits{font-size:10px}
 `});
 await p.evaluate(()=>{
   const panel=document.createElement('canvas');panel.width=1920;panel.height=1080;panel.id='viewfilm';panel.style.width='100%';panel.style.height='100%';document.body.append(panel);
   const C=panel.getContext('2d'),q=s=>document.querySelector(s),app=window.chongchuan;
   const rad=Math.PI/180,mix=(a,b,t)=>a+(b-a)*t,unit=x=>Math.max(0,Math.min(1,x)),smooth=v=>{let t=unit(v);return t*t*(3-2*t)};
   const show=(t,a,b,k=.34)=>smooth((t-a)/k)*smooth((b-t)/k);
   const gold='#ffdda0',ivory='#fffdf4',kai='STKaiti,KaiTi,SimSun',ui='"Microsoft YaHei UI","Microsoft YaHei",sans-serif';
   function text(s,x,y,font,color=ivory,k=0,align='left'){
     C.save();C.font=font;C.textAlign=align;C.letterSpacing=k+'px';C.fillStyle=color;C.shadowColor='#041b2dcc';C.shadowBlur=12;C.shadowOffsetY=3;C.fillText(s,x,y);C.restore()
   }
   function line(x,y,w,color=gold){C.fillStyle=color;C.fillRect(x,y,w,2)}
   function guide(t,a,b,label){
     let alpha=show(t,a,b);if(!alpha)return;
     C.save();C.globalAlpha=alpha;C.font='500 24px '+ui;let w=C.measureText(label).width+94,x=960-w/2,y=61+(1-alpha)*10;
     C.beginPath();C.roundRect(x,y,w,60,30);C.fillStyle='#0d2a33df';C.fill();C.strokeStyle='#fff2ca66';C.lineWidth=1;C.stroke();
     C.beginPath();C.arc(x+33,y+30,5,0,2*Math.PI);C.fillStyle=gold;C.fill();
     text(label,x+55,y+38,'500 24px '+ui,ivory,.32);
     C.restore()
   }
   const tip=new Path2D('M 0 0 L 2 31 L 10 23 L 16 37 L 22 34 L 16 20 L 28 20 Z');
   function pointer(x,y,alpha,dt=99,down=false){
     if(alpha<=0)return;
     C.save();C.translate(x*1.5,y*1.5);C.globalAlpha=alpha;
     if((dt>=0&&dt<.55)||down){
       const phase=down?0:dt/.55;
       C.beginPath();C.arc(0,0,24+28*phase,0,2*Math.PI);
       C.fillStyle='rgba(255,216,133,'+(.22*(1-phase))+')';C.fill();C.strokeStyle='rgba(255,222,146,'+(1-phase)+')';C.lineWidth=3;C.stroke()
     }
     C.lineWidth=2.4;C.lineJoin='round';C.shadowColor='#011018aa';C.shadowBlur=6;C.fillStyle=ivory;C.strokeStyle='#123139';C.stroke(tip);C.fill(tip);C.restore();
   }
   const center=selector=>{
      let r=q(selector).getBoundingClientRect();return [r.left+r.width*.5,r.top+r.height*.5]
   };
   let pinBtn=[0,0],wide=[0,0],bell=[0,0],mini=center('#mini'),tour=center('#tour'),set=center('[data-sky="1"]'),night=center('[data-sky="2"]');
   const cursor=(t,start,end,way)=>{
     if(t<start||t>end)return;let a=way[0],b=a,tap=-100;
     for(const pt of way){if(pt[0]<=t){a=pt;if(pt[2])tap=pt[0]}else{b=pt;break}}
     if(a[0]>b[0])b=a;
     const f=smooth((t-a[0])/Math.max(.001,b[0]-a[0]));
     pointer(mix(a[1][0],b[1][0],f),mix(a[1][1],b[1][1],f),show(t,start,end,.22),t-tap)
   };
   const shots=[
     [0,5,'云游崇川','南通市崇川区  ·  三维城市漫游',[-319,67,-1840],[1280,26,-26,0,0],[702,14.8,-10,0,0]],
     [30,33.75,'唐闸 · 大生纱厂','沿运河走近纺织工业遗存',[-5137,10,-7194],[272,30,168,0,0],[202,18,137,0,0]],
     [33.75,37.5,'南通体育场','从空中俯瞰环形看台',[2888,14,3478],[563,53,166,0,0],[451,32,137,0,0]],
     [37.5,41.25,'五山滨江','越过长江，望向北岸',[1880,22,5650],[2990,23,-21,0,0],[2010,15,1,.16,0]],
     [41.25,45,'狼山 · 支云塔','从山林间绕塔而行',[2154,115,5243],[208,24,-166,.16,0],[121,14,-132,.26,0]],
     [55,60,'濠河夜色','云游崇川  ·  南通',[-343,73,-1854],[624,11,-12,0,1],[978,20,9,0,1]]
   ];
   function cinema(t,S){
     let [a,b,name,line2,xyz,v,w]=S,u=(t-a)/(b-a),f=a===0?1-(1-u)**2:u;
     const [dist,pitch,yaw,dusk,night]=v.map((x,i)=>mix(x,w[i],f));
     app.world.draw({x:xyz[0],y:xyz[1],z:xyz[2],dist,pitch:pitch*rad,yaw:yaw*rad,dusk,night},t+10);
     const bg=C.createLinearGradient(0,540,0,1080);bg.addColorStop(0,'#031d2800');bg.addColorStop(1,'#021f2ade');C.fillStyle=bg;C.fillRect(0,540,1920,540);
     C.save();
     const fade=show(t,a+.02,b-.05,.45);C.globalAlpha=fade;C.translate(0,(1-fade)*20);
     const isTitle=a===0;
     line(92,isTitle?693:754,56);
     text('NANTONG     /     CHONGCHUAN',169,isTitle?700:761,'600 19px Arial',gold,3);
     text(name,83,878,'bold '+(isTitle?153:96)+'px '+kai,ivory,isTitle?13:6);
     text(line2,95,944,'400 '+(isTitle?33:28)+'px '+ui,ivory,isTitle?6:3);
     C.restore();
     text('© OpenStreetMap contributors   ·   Overture Maps   ·   Qian Shi et al. (2023)   ·   Mapzen / USGS',1850,1025,'16px Arial','#ebf4ef',.3,'right');
     if(t>55)text('楼高多为估算，地标细部为艺术化重建',1850,983,'19px '+ui,'#ebf4ef',1,'right');
     if(t>59.25){C.fillStyle='rgba(6,24,31,'+smooth((t-59.25)/.71)+')';C.fillRect(0,0,1920,1080)}
   }
   window.advance=(j)=>{
     let t=j/30;window.timeMs=10000+t*1000;C.clearRect(0,0,1920,1080);
     const S=shots.find(v=>t>=v[0]&&t<v[1]);document.body.classList.toggle('clean',!!S);
     if(S){cinema(t,S);return}
     const click=s=>q(s).click();
     if(j===150)app.go(0,true);
     if(j===300){click('#mini');wide=center('#wide')}
     if(j===354){click('#wide');pinBtn=center('#pins')}
     if(j===421)click('#pins');
     if(j===480)click('#labels button:nth-child(2)');
     if(j===508)click('#pins');
     if(j===564)click('#tour');
     if(j===1350){app.go(6,true);app.light(0,true)}
     if(j===1410)click('[data-sky="1"]');
     if(j===1515)click('[data-sky="2"]');
     // Keep water, lights and distant foliage updating even when the camera rests.
     app.world.draw(app.state,t+10,true);window.tick(window.timeMs);
     if(j===421)bell=center('#labels button:nth-child(2)');
     if(t<9.35){
       const f=smooth((t-5.7)/2);
       const x=mix(794,703,f),y=mix(324,350,f);
       pointer(x,y,show(t,5.15,9.28),t-8.22,t>=5.7&&t<=7.7);
     }
     guide(t,5,7.8,'拖动画面，环看濠河两岸');
     guide(t,7.8,9.9,'滚动鼠标，拉近视角');
     cursor(t,9.32,12.42,[[9.32,[1058,400]],[10,mini,1],[10.5,mini],[11.36,wide],[11.8,wide,1]]);
     guide(t,9.95,13.64,'打开区域地图，俯瞰濠河全景');
     cursor(t,13.43,16.6,[[13.43,[1130,398]],[421/30,pinBtn,1],[14.5,pinBtn],[15.57,bell],[16,bell,1]]);
     guide(t,13.65,17.3,'点选地标，飞往钟楼');
     cursor(t,17.92,19.5,[[17.92,[823,538]],[18.54,tour],[18.8,tour,1]]);
     guide(t,18.1,22.38,'开启自动漫游，沿途环看八处景点');
     cursor(t,45.96,51.37,[[45.96,[889,146]],[46.78,set],[47,set,1],[49.86,set],[50.33,night],[50.5,night,1]]);
     guide(t,45.4,49.74,'切换时段，看夕照落在紫琅湖畔');
     guide(t,50,54.32,'入夜，窗灯与岸线一同亮起');
   };
 });
 if(!check){
   enc=spawn(ffmpeg,['-loglevel','error','-y','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','-','-an','-vcodec','libx264','-pix_fmt','yuv420p','-crf','19','-maxrate','10900k','-bufsize','15M','-preset','fast','-movflags','+faststart',silent],{windowsHide:true,stdio:['pipe','inherit','inherit']});
 }
 const start=Date.now(),keys=new Set([150,171,231,246,248,250,252,254,256,300,354,421,480,508,564,1350,1410,1515]);
 const record=new Set([23,125,195,267,335,390,458,478,543,591,739,837,884,942,1065,1199,1290,1368,1475,1584,1730]);
 for(let j=0;j<1800;j++){
  if(check&&!(keys.has(j)||record.has(j)||j%3===0&&((j>=150&&j<900)||(j>=1350&&j<1650))))continue;
  if(j===171){await p.mouse.move(794,324);await p.mouse.down()}
  if(j>=171&&j<=231){
    let t=(j-171)/60,u=t*t*(3-2*t);await p.mouse.move(794-91*u,324+26*u)
  }
  if(j===231)await p.mouse.up();
  if(j>=246&&j<=256&&j%2===0)await p.mouse.wheel(0,-29);
  await p.evaluate(k=>window.advance(k),j);
  if(errors.length)throw errors[0];
  if(check&&!record.has(j))continue;
  const {data}=await cdp.send('Page.captureScreenshot',{format:'jpeg',quality:94,fromSurface:true,clip:{x:0,y:0,width:1280,height:720,scale:1.5},optimizeForSpeed:true});
  const buf=Buffer.from(data,'base64');
  if(record.has(j))fs.writeFileSync('build/demo-'+j+'.jpg',buf);
  if(enc&&!enc.stdin.write(buf))await once(enc.stdin,'drain');
  if(j%150===0||check)console.log('Frame',j,'/',1800,((Date.now()-start)*.001).toFixed(1)+'s');
 }
 if(enc){
   enc.stdin.end();const [code]=await once(enc,'close');
   if(code)throw Error('ffmpeg exited '+code);
   mux();
 }
 }finally{await browser.close();if(enc&&!enc.stdin.writableEnded)enc.stdin.end()}
})().catch(e=>{console.error(e);process.exitCode=1});
