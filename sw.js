const CACHE_NAME='kozina-dz-v7';
const CACHE_PREFIX='kozina-dz-';
const BASE_PATH=new URL('./',self.registration.scope).pathname;
const APP_SHELL=[
 BASE_PATH,BASE_PATH+'index.html',BASE_PATH+'style/style-main.css',BASE_PATH+'style/commun-recipes-pages.css',BASE_PATH+'style/ads.css',
 BASE_PATH+'javascript/js-main.js',BASE_PATH+'javascript/commun.js',BASE_PATH+'javascript/recipe-ui.js',
 BASE_PATH+'javascript/site-tags.js',BASE_PATH+'javascript/analytics.js',BASE_PATH+'javascript/favorites.js',BASE_PATH+'javascript/collection-pages.js',BASE_PATH+'javascript/recipe-engagement.js',BASE_PATH+'style/phase5-ux.css',BASE_PATH+'manifest.json',
 BASE_PATH+'data/algerien.json',BASE_PATH+'data/diet.json',BASE_PATH+'data/modern-desserts.json',
 BASE_PATH+'data/salads.json',BASE_PATH+'data/traditional-desserts.json',
 BASE_PATH+'pages/favorites.html',BASE_PATH+'pages/seasonal.html',
 BASE_PATH+'icons/icon-192.png',BASE_PATH+'icons/icon-512.png'
];
self.addEventListener('install',event=>event.waitUntil(
 caches.open(CACHE_NAME).then(async cache=>{await Promise.allSettled(APP_SHELL.map(url=>cache.add(url)));})
 .then(()=>self.skipWaiting())
));
self.addEventListener('activate',event=>event.waitUntil(
 caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(CACHE_PREFIX)&&k!==CACHE_NAME).map(k=>caches.delete(k))))
 .then(()=>self.clients.claim())
));
async function cacheResponse(request,response){
 if(response&&response.ok&&response.type!=='opaque'){const cache=await caches.open(CACHE_NAME);await cache.put(request,response.clone());}
}
self.addEventListener('fetch',event=>{
 const req=event.request;if(req.method!=='GET')return;
 const url=new URL(req.url);if(url.origin!==self.location.origin||!url.pathname.startsWith(BASE_PATH))return;
 if(req.mode==='navigate'){
  event.respondWith((async()=>{
   try{const response=await fetch(req);if(response.ok)await cacheResponse(req,response);return response;}
   catch(error){const cached=await caches.match(req);if(cached)return cached;
    const shell=await caches.match(BASE_PATH+'index.html');if(shell)return shell;
    return new Response('أنت غير متصل بالإنترنت. حاول مجدداً عند عودة الاتصال.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});}
  })());return;
 }
 event.respondWith((async()=>{
  const cached=await caches.match(req);if(cached)return cached;
  try{const response=await fetch(req);if(response.ok)await cacheResponse(req,response);return response;}
  catch(error){return new Response('',{status:504,statusText:'Offline resource unavailable'});}
 })());
});
