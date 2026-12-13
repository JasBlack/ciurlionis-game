import {build} from 'vite';
import fs from 'node:fs';
import {resolve} from 'node:path';
const assets = {};
const embed = (name, type) => {
  assets['./'+name] = 'data:'+type+';base64,'+fs.readFileSync('public/'+name,'base64');
};
for (const name of fs.readdirSync('public/figure')) embed('figure/'+name,'model/gltf-binary');
for (const name of fs.readdirSync('public/paintings')) embed('paintings/'+name,'image/webp');
embed('audio/journey.m4a','audio/mp4');
const dir = resolve('dist/standalone');
await build({build:{outDir:dir,copyPublicDir:false},plugins:[{
  name:'offline',enforce:'pre',transform(code,id) {
    if(id.endsWith('/figure/man.js')) return code.replace('base + man','window.media[base + man]').replace('base + clips','window.media[base + clips]').replace("await (await fetch(new URL('./hands-anymove.json', import.meta.url))).json()",fs.readFileSync('src/figure/hands-anymove.json','utf8'));
    if(id.endsWith('/journey/story.js'))return code.replace("new Audio('./audio/journey.m4a')","new Audio(window.media['./audio/journey.m4a'])");
    if(id.endsWith('/journey/gallery.js'))return code.replace('./paintings/${i}.webp',"${window.media['./paintings/'+i+'.webp']}");
  }
}]});
let html=fs.readFileSync(dir+'/index.html','utf8').replace(/<link [^>]+>/g, tag=>tag.includes('stylesheet')?'<style>'+fs.readFileSync(dir+'/'+tag.match(/href="([^"]+)/)[1],'utf8')+'</style>':'');
html=html.replace(/\.\/fonts\/[-\w.]+\.woff2/g,name=>'data:font/woff2;base64,'+fs.readFileSync('public/'+name.slice(1),'base64'));
const notices=['LICENSE','LICENSE-oil-paint.txt','public/RAPIER-LICENSE.txt','node_modules/three/LICENSE','public/LICENSES/OFL-1.1-Cormorant-Garamond.txt','README.md'].map(f=>fs.readFileSync(f,'utf8')).join('\n');
html=html.replace(/<script type="module" crossorigin src="([^"]+)"><\/script>/,(_,path)=>`<script type="text/plain" id="credits">${notices}</script>
<script type="module">
window.media=${JSON.stringify(assets)};
for (const [k,v] of Object.entries(window.media)) {
  window.media[k]=URL.createObjectURL(await (await fetch(v)).blob());
}
${fs.readFileSync(dir+'/'+path,'utf8').replace(/<\/script/gi,'<\\/script')}
</script>`);
fs.writeFileSync('dist/Kelione-Dream.html',html);
