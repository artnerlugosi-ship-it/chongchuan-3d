const {chromium}=require('./deps.cjs');
const assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
process.chdir(__dirname+'/..');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader']});
 try{
  let page=await browser.newPage({viewport:{width:1536,height:864}});
  const errors=[],requests=[];page.setDefaultTimeout(35000);
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  page.on('request',r=>{if(/^https?/.test(r.url()))requests.push(r.url())});
  await page.goto(pathToFileURL(process.cwd()+'/Chongchuan.html').href);
  await page.waitForSelector('#loading',{state:'hidden'});
  const state=()=>page.evaluate(()=>({...chongchuan.state})),snap=async f=>{await page.mouse.move(5,6);await page.waitForTimeout(420);await page.screenshot({path:f+'.png'})};
  await snap('Cover');await page.locator('#light button').nth(2).click();await page.waitForFunction(()=>chongchuan.state.night>.999);await snap('build/night');
  await page.locator('#light button').first().click();await page.locator('#tour').click();
  assert.equal(await page.locator('#tour').getAttribute('aria-pressed'),'true');
  await page.waitForFunction(()=>document.querySelector('#title').textContent.includes('狼山'));await page.waitForFunction(()=>Math.abs(chongchuan.state.dist-163)<.1);
  await page.locator('#tour').click();assert.equal(await page.locator('#tour').getAttribute('aria-pressed'),'false');console.log('guided flight ok');
  let before=await state();await page.mouse.move(600,324);await page.mouse.down();await page.mouse.move(786,373,{steps:8});await page.mouse.up();await page.waitForTimeout(500);assert.notEqual(before.yaw,(await state()).yaw);
  await page.locator('#plus').click();await page.waitForTimeout(700);assert.ok((await state()).dist<before.dist);
  await page.mouse.move(715,379);await page.mouse.down({button:'right'});await page.mouse.move(620,325,{steps:7});await page.mouse.up({button:'right'});await page.waitForTimeout(550);assert.notEqual((await state()).x,before.x);
  await page.locator('#home').click();await page.waitForFunction(()=>Math.abs(chongchuan.state.dist-163)<.1);console.log('drag / pan / zoom / reset ok');
  await page.locator('#mini').click();await page.locator('#wide').click();await page.waitForFunction(()=>Math.abs(chongchuan.state.dist-2350)<.05&&Math.abs(chongchuan.state.x+63)<.05);
  await page.locator('#pins').click();await snap('build/overview');assert.ok(await page.locator('#labels button:visible').count()>=4);console.log('overview ok');
  await page.locator('#mini').click();await page.locator('#overview').click({position:{x:95,y:80}});await page.waitForTimeout(3400);console.log('map target',await state());
  await page.locator('#closeMini').click();await page.locator('#pins').click();
  await page.locator('#help').click();await snap('build/info');await page.keyboard.press('Escape');
  await page.setViewportSize({width:390,height:844});await page.locator('#stops button').nth(6).click();await page.waitForFunction(()=>Math.abs(chongchuan.state.x-7256)<.15);await snap('build/phone');
  await page.keyboard.press('h');assert.equal(await page.locator('header').isVisible(),false);await page.keyboard.press('Escape');
  console.log('PASS',await page.title(),'requests',requests,'errors',errors);
  assert.equal(errors.length,0);assert.equal(requests.length,0);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
