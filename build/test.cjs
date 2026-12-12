const {chromium}=require('./deps.cjs');
const {pathToFileURL}=require('node:url'),fs=require('node:fs');
process.chdir(__dirname+'/..');
(async()=>{
 let browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling']});
 try{
 let pg=await browser.newPage({viewport:{width:1360,height:800}});pg.setDefaultTimeout(65000);
 pg.on('pageerror',e=>console.log(e));pg.on('console',m=>{if(m.type()!=='warning'||!m.text().includes('deprecated'))console.log(m.type(),m.text().slice(-2000))});
 const start=Date.now();await pg.goto(pathToFileURL(process.cwd()+'/Chongchuan.html').href);
 await pg.waitForFunction(()=>window.chongchuan||document.getElementById('loadmsg').textContent.includes('无法'));
 console.log('start',Date.now()-start,await pg.evaluate(()=>document.getElementById('loadmsg').textContent));
 if(!(await pg.evaluate(()=>!!window.chongchuan)))return;
 for(let key of process.argv.slice(2)){
  if(key==='mobile')await pg.setViewportSize({width:390,height:844});
  if(key==='map')await pg.locator('#mini').click();
  if(key==='labels')await pg.locator('#pins').click();
  if(key==='help')await pg.locator('#help').click();
  if(key==='tour'){await pg.locator('#tour').click();await pg.waitForTimeout(3150)}
  if(key==='full')await pg.setViewportSize({width:1920,height:1080});
  if(key==='clean')await pg.keyboard.press('h');
  if(key[0]==='{')await pg.evaluate(o=>chongchuan.focus(o),JSON.parse(key));
  if(/^\d/.test(key))await pg.evaluate(k=>{chongchuan.go(+k[0],true);chongchuan.light(+k[1]||0,true)},key);
  await pg.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
  console.log('frame',key,Date.now()-start,await pg.evaluate(()=>{let c=chongchuan;return [c.world.renderer.info.render.triangles,c.world.renderer.info.render.calls,c.state.dist]}));
  await pg.screenshot({path:'build/shot'+(key.startsWith('{')?JSON.parse(key).id||'x':key)+'.png',timeout:60000});
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
