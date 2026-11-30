import fs from 'node:fs';
import path from 'node:path';
const ROOT=process.cwd(),broken=[];
function walk(dir){return fs.readdirSync(path.join(ROOT,dir),{withFileTypes:true}).flatMap(e=>{const p=path.posix.join(dir,e.name);return e.isDirectory()?walk(p):[p];});}
const pages=['index.html',...walk('pages'),...walk('recipes')].filter(f=>f.endsWith('.html'));let total=0;
for(const page of pages){const html=fs.readFileSync(path.join(ROOT,page),'utf8');
 for(const m of html.matchAll(/\b(?:href|src|poster)=["']([^"']+)["']/gi)){const raw=m[1].trim();if(!raw||raw.startsWith('#')||/^(mailto:|tel:|data:|javascript:|blob:|https?:|\/\/)/i.test(raw))continue;
  let p;try{p=decodeURIComponent(new URL(raw,'https://site.invalid/'+page).pathname);}catch{continue;}
  if(p.startsWith('/kozina.dz/'))p=p.slice('/kozina.dz/'.length);else p=p.replace(/^\//,'');if(!p||p.endsWith('/'))p+='index.html';
  total++;if(!fs.existsSync(path.join(ROOT,p)))broken.push(page+' -> '+raw+' ('+p+')');
 }}
if(broken.length){console.error('Broken local links/assets ('+broken.length+'):\n- '+broken.join('\n- '));process.exit(1);}
console.log('Local link and asset check passed: '+total+' references across '+pages.length+' HTML pages.');
