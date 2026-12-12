// Render each frame from the same offline WebGL scene at an explicit simulation time.
const {chromium}=require('./deps.cjs');
const {pathToFileURL}=require('node:url'),fs=require('node:fs'),{spawn}=require('node:child_process'),{once}=require('node:events');
const ffmpeg=require('./deps.cjs').ffmpeg;
process.chdir(__dirname+'/..');
const plan=[
 // caption, seconds, aim, begin and end (distance, pitch, yaw, dusk, night)
 ['濠河古城',5,[-319,64,-1840],[916,20,-17,0,0],[582,12,1,0,0]],
 ['钟楼与谯楼',3,[48,11,-2264],[149,27,34,0,0],[99,18,5,0,0]],
 ['文峰塔',3,[1012,16,-1441],[147,16,-15,0,0],[182,22,-43,0,0]],
 ['唐闸 · 大生纱厂',4,[-5137,10,-7194],[286,29,164,0,0],[216,19,135,0,0]],
 ['南通体育场',3,[2888,14,3478],[602,48,169,0,0],[498,34,139,0,0]],
 ['五山滨江',4,[1880,22,5650],[2970,22,-21,.08,0],[2125,14,1,.41,0]],
 ['狼山 · 支云塔',5,[2154,115,5243],[202,23,-159,.54,0],[138,15,-125,.87,0]],
 ['紫琅湖 · 大剧院',5,[7256,18,3462],[602,19,-54,1,0],[435,10,-34,0,1]],
 ['濠河夜色',5,[-343,73,-1854],[626,11,-9,0,1],[889,18,10,0,1]]
];
const fps=24,preview=process.argv.includes('check');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling']});
 let enc;
 try{
 const pg=await browser.newPage({viewport:{width:1280,height:720}});
 pg.on('pageerror',e=>console.error(e));pg.on('console',m=>{if(m.type()==='error')console.error(m.text())});
 await pg.addInitScript(()=>window.captureMode=true);
 await pg.goto(pathToFileURL(process.cwd()+'/Chongchuan.html').href);
 await pg.waitForFunction(()=>!!window.chongchuan,null,{timeout:60000});
 await pg.evaluate(({plan,fps,preview})=>{
   let frame=document.createElement('canvas');frame.width=1280;frame.height=720;
   let ctx=frame.getContext('2d',{alpha:false}),map=document.querySelector('#map');
   const vignette=ctx.createLinearGradient(0,432,0,720);
   vignette.addColorStop(0,'#081b2700');vignette.addColorStop(1,'#001821bb');
   window.movie=(i,j,t)=>{
    const [title,duration,xyz,a,b]=plan[i],f=j/(duration*fps-1),u=f*f*(3-2*f);
    let [dist,pitch,yaw,dusk,night]=a.map((v,k)=>v+(b[k]-v)*(k<3?f:u));
    chongchuan.world.draw({x:xyz[0],y:xyz[1],z:xyz[2],dist,pitch:pitch*Math.PI/180,yaw:yaw*Math.PI/180,dusk,night},t);
    ctx.drawImage(map,0,0);ctx.fillStyle=vignette;ctx.fillRect(0,432,1280,288);
    ctx.save();
    ctx.shadowColor='#001e25aa';ctx.shadowBlur=9;
    ctx.fillStyle='#ffe0a2';ctx.font='bold 14px Arial';ctx.letterSpacing='2px';
    ctx.fillText('NANTONG    /    CHONGCHUAN',57,578);
    ctx.fillStyle='#fffdf3';ctx.font='bold 56px STKaiti,KaiTi,SimSun';ctx.letterSpacing='4px';ctx.fillText(title,52,650);
    ctx.letterSpacing='0.3px';ctx.font='12px Arial';ctx.fillStyle='#e5e9e8';
    ctx.textAlign='right';ctx.fillText('© OpenStreetMap contributors  ·  Overture Maps  ·  Qian Shi et al. (2023)  ·  Mapzen / USGS',1235,678);
    ctx.font='bold 23px STKaiti,KaiTi,SimSun';ctx.letterSpacing='3px';ctx.fillStyle='#fff9df';ctx.fillText('云游崇川',1235,651);
    ctx.restore();
    if(!preview&&i===plan.length-1&&f>.87){ctx.fillStyle='rgba(8,23,31,'+((f-.87)/.13)+')';ctx.fillRect(0,0,1280,720)}
    return frame.toDataURL('image/jpeg',.955).split(',')[1];
   };
 },{plan,fps,preview});
 if(!preview){
   enc=spawn(ffmpeg,['-loglevel','error','-y','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','-','-vcodec','libx264','-pix_fmt','yuv420p','-crf','20','-maxrate','11M','-bufsize','18M','-preset','medium','-movflags','+faststart','-an','Chongchuan.mp4'],{windowsHide:true,stdio:['pipe','inherit','inherit']});
 }
 const start=Date.now();let t=0;
 for(let i=0;i<plan.length;i++){
   let n=plan[i][1]*fps;
   for(let j=0;j<n;j++){
    if(preview&&j!==0&&j!==n-1)continue;
    const buf=Buffer.from(await pg.evaluate(([i,j,t])=>movie(i,j,t),[i,j,t+j/fps]),'base64');
    if(preview)fs.writeFileSync('build/movie'+i+'-'+(j?1:0)+'.jpg',buf);
    else if(!enc.stdin.write(buf))await once(enc.stdin,'drain');
   }
   t+=plan[i][1];console.log(i,plan[i][0],t,(Date.now()-start)/1000);
 }
 if(enc){enc.stdin.end();let [code]=await once(enc,'close');if(code)throw Error('encoder exit '+code)}
 }finally{await browser.close();if(enc&&!enc.stdin.writableEnded)enc.stdin.end()}
})().catch(e=>{console.error(e);process.exitCode=1});
