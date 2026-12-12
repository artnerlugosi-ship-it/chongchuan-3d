const fs=require('node:fs');
const validator=require('gltf-validator');
process.chdir(__dirname+'/..');
(async()=>{
 let files=['Chongchuan.glb',...fs.readdirSync('models').filter(s=>s.endsWith('.glb')).map(f=>'models/'+f)];
 for(const f of files){
  let {issues,info}=await validator.validateBytes(new Uint8Array(fs.readFileSync(f)),{uri:f,maxIssues:20});
  console.log(f,info.totalTriangleCount,'triangles',issues.numErrors,'errors',issues.numWarnings,'warnings');
  if(issues.numErrors||issues.numWarnings)console.log(issues.messages.slice(0,4));
  if(issues.numErrors)process.exitCode=1;
 }
})().catch(e=>{console.error(e);process.exitCode=1})
