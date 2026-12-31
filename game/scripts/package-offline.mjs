// Package the built Three.js draft as a self-contained, private offline HTML.
// Usage: npm run build && node scripts/package-offline.mjs /absolute/output.html
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const game=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const dist=path.join(game,'dist'), assets=path.join(dist,'assets');
const files=fs.readdirSync(assets);
const jsName=files.find(f=>f.endsWith('.js')),cssName=files.find(f=>f.endsWith('.css'));
if(files.filter(f=>f.endsWith('.js')).length!==1||files.filter(f=>f.endsWith('.css')).length!==1)
  throw new Error('Expected the single Vite JS/CSS bundle.');
let html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
let js=fs.readFileSync(path.join(assets,jsName),'utf8'),css=fs.readFileSync(path.join(assets,cssName),'utf8');
let embedded=0;
for(const file of files){
  const ext=path.extname(file),mime={'.ttf':'font/ttf','.m4a':'audio/mp4','.png':'image/png','.glb':'model/gltf-binary'}[ext];
  if(!mime)continue;
  const url='data:'+mime+';base64,'+fs.readFileSync(path.join(assets,file)).toString('base64');
  if(ext==='.ttf'){
    const token='url(./'+file+')';
    if(!css.includes(token))throw new Error('Missing font '+file);
    css=css.replaceAll(token,'url("'+url+'")');
  }else{
    const token='new URL(`'+file+'`,import.meta.url).href';
    if(!js.includes(token))throw new Error('Missing JS asset '+file);
    js=js.replaceAll(token,JSON.stringify(url));
  }
  embedded++;
}
if(embedded!==21)throw new Error('Expected 21 embedded media and character assets; found '+embedded);
if(/<\/script/i.test(js))throw new Error('Unsafe script delimiter');
const script=/<script type="module" crossorigin src="[^"]+"><\/script>/;
const style=/<link rel="stylesheet" crossorigin href="[^"]+">/;
if(!script.test(html)||!style.test(html))throw new Error('Could not find output bundle tags.');
html=html.replace(script,()=>'<script type="module">'+js+'</script>').replace(style,()=>'<style>'+css+'</style>');
const licensePaths=[path.join(game,'node_modules/three/LICENSE'),...['dm-sans','barlow-condensed'].map(x=>path.join(game,'../fonts',x,'OFL.txt'))];
const notices=licensePaths.filter(p=>fs.existsSync(p)).map(p=>fs.readFileSync(p,'utf8')).join('\n\n').replaceAll('--','—');
html=html.replace('</html>','<!-- Bundled third-party license notices:\n'+notices+'\n-->\n</html>');
const out=path.resolve(process.argv[2]||path.join(dist,'Khabarwala_v0.5_Offline_Playable.html'));
fs.writeFileSync(out,html);console.log('Verified embedded assets:',embedded,'| Offline file:',out,'| bytes:',fs.statSync(out).size);
