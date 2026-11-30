import fs from 'node:fs';
import path from 'node:path';
const ROOT=process.cwd(),fail=[];
const read=f=>fs.readFileSync(path.join(ROOT,f),'utf8');
const exists=f=>fs.existsSync(path.join(ROOT,f));
function walk(dir){return fs.readdirSync(path.join(ROOT,dir),{withFileTypes:true}).flatMap(e=>{const p=path.posix.join(dir,e.name);return e.isDirectory()?walk(p):[p];});}
const htmlFiles=['index.html',...fs.readdirSync(ROOT).filter(f=>f.endsWith('.html')&&f!=='index.html'),...walk('pages'),...walk('recipes')].filter((f,i,a)=>f.endsWith('.html')&&a.indexOf(f)===i&&!/^google[0-9a-f]+\\.html$/i.test(f)&&f!=='recipes/recipe.html');
const dataFiles=walk('data').filter(f=>f.endsWith('.json'));
const slugs=new Set();let count=0,checked=0;
for(const file of dataFiles){
 let rows;try{rows=JSON.parse(read(file));}catch(e){fail.push(file+': invalid JSON '+e.message);continue;}
 if(!Array.isArray(rows)){fail.push(file+': JSON root must be an array');continue;}
 for(const r of rows){count++;const label=r.slug||r.title||r.id||file;
  for(const key of ['id','title','image','ingredients','method','description','date','steps','slug'])if(r[key]===undefined||r[key]===null||r[key]==='')fail.push(label+': missing '+key);
  if(!Array.isArray(r.ingredients)||!r.ingredients.length)fail.push(label+': ingredients must be a non-empty array');
  else r.ingredients.forEach((item,index)=>{if(!item||typeof item!=='object'||typeof item.name!=='string'||!item.name.trim())fail.push(label+': ingredient '+(index+1)+' must use the normalized object shape');});
  if(!Array.isArray(r.steps)||!r.steps.length)fail.push(label+': steps must be a non-empty array');
  else r.steps.forEach((item,index)=>{if(!item||typeof item!=='object'||typeof item.text!=='string'||!item.text.trim()||item.order!==index+1)fail.push(label+': step '+(index+1)+' must use the normalized object shape and order');});
  for(const key of ['prepTimeMinutes','cookTimeMinutes','servings','difficulty','relatedSlugs','collection'])if(!(key in r))fail.push(label+': missing recipe metadata field '+key);
  for(const key of ['prepTimeMinutes','cookTimeMinutes','servings'])if(r[key]!==null&&(!Number.isFinite(r[key])||r[key]<=0))fail.push(label+': '+key+' must be a positive number or null');
  if(r.difficulty!==null&&!['easy','medium','hard'].includes(r.difficulty))fail.push(label+': invalid difficulty');
  if(!Array.isArray(r.relatedSlugs))fail.push(label+': relatedSlugs must be an array');
  if(typeof r.collection!=='string'||!r.collection.trim())fail.push(label+': collection is required');
  if(typeof r.method!=='string'||!r.method.trim())fail.push(label+': method must be text');
  if(r.slug){if(slugs.has(r.slug))fail.push('duplicate recipe slug '+r.slug);slugs.add(r.slug);if(!exists('recipes/'+r.slug+'.html'))fail.push(label+': recipe HTML page missing');}
  if(typeof r.image==='string'&&!/^https?:\/\//i.test(r.image)&&!exists(r.image))fail.push(label+': missing local image '+r.image);
  if(r.video&&!/^https:\/\//i.test(r.video))fail.push(label+': video must use HTTPS');
 }
}
function localPath(page,raw){
 if(!raw||raw.startsWith('#')||/^(mailto:|tel:|data:|javascript:|blob:|https?:|\/\/)/i.test(raw))return null;
 let p;try{p=decodeURIComponent(new URL(raw,'https://site.invalid/'+page).pathname);}catch{return null;}
 if(p.startsWith('/kozina.dz/'))p=p.slice('/kozina.dz/'.length);else p=p.replace(/^\//,'');
 if(!p||p.endsWith('/'))p+='index.html';return p;
}
for(const page of htmlFiles){
 const h=read(page);
 if(!/<html\b[^>]*lang=/i.test(h))fail.push(page+': html lang missing');
 if(!/name=["']description["']/i.test(h))fail.push(page+': meta description missing');
 if(page!=='recipes/recipe.html'&&!/<link\s+rel=["']canonical["']/i.test(h))fail.push(page+': canonical missing');
 const loaders=(h.match(/<script\b[^>]+src=["'][^"']*javascript\/site-tags\.js[^"']*["']/gi)||[]).length;
 if(loaders!==1)fail.push(page+': expected one central site-tags.js loader, found '+loaders);
 if(/googletagmanager\/gtag\/js|gtag\s*\(\s*['"]config/i.test(h))fail.push(page+': direct GA4 tag found; GTM must be the only loader');
 if(/pagead\.googlesyndication\.com\/pagead\/js/i.test(h))fail.push(page+': AdSense library loaded outside central loader');
 if((h.match(/<section\b/gi)||[]).length!==(h.match(/<\/section>/gi)||[]).length)fail.push(page+': section tags are unbalanced');
 for(const m of h.matchAll(/\b(?:href|src|poster|action)=["']([^"']+)["']/gi)){const p=localPath(page,m[1].trim());if(p){checked++;if(!exists(p))fail.push(page+': missing local reference '+m[1]+' -> '+p);}}
 if(page.startsWith('recipes/')&&page!=='recipes/recipe.html'){
  if(!/application\/ld\+json/i.test(h))fail.push(page+': Recipe structured data missing');
  if(!/class="recipe-facts"/.test(h))fail.push(page+': recipe facts block missing');
  if(!/class="related-recipes"/.test(h))fail.push(page+': related recipes block missing');

  const recipeBlocks=[...h.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  let recipeData=null;
  for(const block of recipeBlocks){try{const data=JSON.parse(block[1]);if(data['@type']==='Recipe')recipeData=data;}catch(e){fail.push(page+': invalid recipe JSON-LD: '+e.message);}}
  if(!recipeData)fail.push(page+': Recipe JSON-LD object missing');
  else{
   if(!Array.isArray(recipeData.image)||!recipeData.image.every(x=>/^https:\/\//i.test(x)))fail.push(page+': Recipe images must be absolute HTTPS URLs');
   if(!Array.isArray(recipeData.recipeIngredient)||!recipeData.recipeIngredient.every(x=>typeof x==='string'))fail.push(page+': recipeIngredient must be an array of strings');
   if(!Array.isArray(recipeData.recipeInstructions)||!recipeData.recipeInstructions.every(x=>x['@type']==='HowToStep'&&typeof x.text==='string'))fail.push(page+': recipeInstructions must contain HowToStep objects');
  }
}
}
const sitemap=read('sitemap.xml'),urls=[...sitemap.matchAll(/<loc>([^<]+)<\/loc>/gi)].map(m=>m[1].trim());
if(!urls.length)fail.push('sitemap.xml has no loc entries');
for(const u of urls){try{let p=new URL(u).pathname;p=p.startsWith('/kozina.dz/')?p.slice('/kozina.dz/'.length):p.replace(/^\//,'');if(!exists(p))fail.push('sitemap target missing '+p);}catch{fail.push('invalid sitemap URL '+u);}}
for(const slug of slugs){const expected='https://imadtbn.github.io/kozina.dz/recipes/'+slug+'.html';if(!urls.includes(expected))fail.push('sitemap missing '+expected);}
const html=htmlFiles.map(read).join('\n');
for(const m of html.matchAll(/<ins\b[^>]*class=["'][^"']*adsbygoogle[^"']*["'][^>]*>/gi)){if(!m[0].includes('ca-pub-5656416032906373'))fail.push('AdSense unit publisher ID mismatch');if(!/data-ad-slot=["']\d+["']/.test(m[0]))fail.push('AdSense unit missing numeric slot ID');}
if(!read('javascript/site-tags.js').includes('stableWidth'))fail.push('AdSense loader has no stable-width guard');
if(!read('sw.js').includes("req.mode==='navigate'"))fail.push('Service worker does not distinguish navigations and assets');
if(!read('sw.js').includes('CACHE_PREFIX'))fail.push('Service worker cache cleanup is not scoped to this app');

const ogChecks=[
 ['og:title',/<meta\b(?=[^>]*property=["']og:title["'])[^>]*>/gi],
 ['og:description',/<meta\b(?=[^>]*property=["']og:description["'])[^>]*>/gi],
 ['og:type',/<meta\b(?=[^>]*property=["']og:type["'])[^>]*>/gi],
 ['og:url',/<meta\b(?=[^>]*property=["']og:url["'])[^>]*>/gi],
 ['og:image',/<meta\b(?=[^>]*property=["']og:image["'])[^>]*>/gi]
];
for(const page of htmlFiles){
 const h=read(page);
 for(const [key,pattern] of ogChecks){const n=[...h.matchAll(pattern)].length;if(n!==1)fail.push(page+': expected one '+key+', found '+n);}
 if(page!=='index.html'){
  const blocks=[...h.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  let hasBreadcrumb=false;
  for(const block of blocks){try{const data=JSON.parse(block[1]);if(data['@type']==='BreadcrumbList')hasBreadcrumb=true;}catch(e){fail.push(page+': invalid JSON-LD: '+e.message);}}
  if(!hasBreadcrumb)fail.push(page+': BreadcrumbList missing');
 }
 const imageTag=h.match(/<meta\b(?=[^>]*property=["']og:image["'])[^>]*>/i);
 if(imageTag){const src=imageTag[0].match(/\bcontent=["']([^"']+)["']/i)?.[1]||'';if(!/^https:\/\//i.test(src))fail.push(page+': og:image must be an absolute HTTPS URL');}
}
if(!exists('sitemap.html'))fail.push('HTML sitemap missing');
for(const category of ['algerien','salads','diet','traditional-desserts','modern-desserts']){
 const page='pages/'+category+'.html';
 if(exists(page)&&!read(page).includes('class="seo-recipe-directory"'))fail.push(page+': crawlable recipe directory missing');
}

if(fail.length){console.error('Validation failed ('+fail.length+'):\n- '+fail.join('\n- '));process.exit(1);}
console.log('Validation passed: '+count+' recipes, '+slugs.size+' unique slugs, '+htmlFiles.length+' HTML pages, '+checked+' local references and '+urls.length+' sitemap URLs.');
