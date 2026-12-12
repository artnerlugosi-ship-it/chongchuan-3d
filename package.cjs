const fs=require('node:fs'),z=require('node:zlib');
process.chdir(__dirname);
const get=s=>fs.readFileSync(s,'utf8'),b64=f=>fs.readFileSync(f).toString('base64');
const files={};
for(let name of ['basin','city','old','hills','lake','mills','dem']){
 let ext=name==='dem'?'png':'webp';
 files[name]='data:image/'+ext+';base64,'+b64('data/'+name+'.'+ext);
}
const packed=z.gzipSync(JSON.stringify({...JSON.parse(get('data/city.json')),lights:JSON.parse(get('data/lights.json'))}),{level:8}).toString('base64');
let html=get('index.html').replace('<link rel="stylesheet" href="src/style.css">',()=>'<style>'+get('src/style.css')+'</style>').replace(/<script src="([^"]+)"><\/script>/g,(_,p)=>'<script>'+get(p).replace(/<\/script/gi,'<\\/script')+'</script>').replace('<!--DATA-->',()=>'<script>window.CCPacked="'+packed+'";window.CCFiles='+JSON.stringify(files)+'</script>');
html+='\n<!--\n'+get('vendor/three-LICENSE.txt')+'\n-->';
fs.writeFileSync('Chongchuan.html',html);
console.log('Standalone page',Math.round(html.length/1048576*10)/10,'MiB');
