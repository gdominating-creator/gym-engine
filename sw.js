// Gym Engine service worker. All paths are relative to the scope, so the app works
// both at the site root and under a GitHub Pages project path (/repo-name/).
const CACHE_NAME='gym-engine-shell-3fb7ba578418d838';
const BASE=new URL('./',self.location).href;
const FILES=['./','style.css','layout.js','palette.js','settings.js','analysis-core.js','analysis.js','app.js','import.js','pwa.js','manifest.webmanifest','icons/gym-192.png','icons/gym-512.png','icons/apple-touch-icon.png'].map(path=>new URL(path,BASE).href);
const SHELL=FILES[0];
const PATHS=new Set(FILES);
const NAVIGATION=new Set([SHELL,new URL('index.html',BASE).href]);
const clean=url=>{const u=new URL(url);u.search='';u.hash='';return u.href};
async function fresh(request){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),5000);
  try{return await fetch(request,{cache:'no-store',signal:controller.signal})}finally{clearTimeout(timer)}
}
async function prepare(){
  const cache=await caches.open(CACHE_NAME);
  try{
    for(const url of FILES){
      const response=await fresh(new Request(url));
      if(!response.ok)throw Error('precache');
      await cache.put(url,response);
    }
  }catch(error){await caches.delete(CACHE_NAME);throw error;}
}
self.addEventListener('install',event=>event.waitUntil((async()=>{await prepare();await self.skipWaiting()})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const name of await caches.keys())if(name.startsWith('gym-engine-shell-')&&name!==CACHE_NAME)await caches.delete(name);
  await self.clients.claim();
})()));
// Network first: online visits always get the newest published version, offline uses the cache.
async function networkFirst(request,key){
  const cache=await caches.open(CACHE_NAME);
  try{
    const response=await fresh(request);
    if(!response.ok)throw Error('fetch');
    await cache.put(key,response.clone());
    return response;
  }catch{
    const cached=await cache.match(key);
    if(cached)return cached;
    if(key===SHELL)return new Response('<!doctype html><html lang="ru"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Gym Engine</title><body style="font-family:system-ui;padding:32px"><h1>Нужно первое подключение</h1><p>Открой Gym Engine с интернетом и дождись статуса «Готово офлайн».</p></body></html>',{status:503,headers:{'Content-Type':'text/html; charset=utf-8'}});
    return Response.error();
  }
}
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET'||new URL(request.url).origin!==self.location.origin)return;
  const url=clean(request.url);
  if(request.mode==='navigate'&&NAVIGATION.has(url)){event.respondWith(networkFirst(request,SHELL));return;}
  if(PATHS.has(url))event.respondWith(networkFirst(request,url));
});
self.addEventListener('message',event=>{
  if(!['GYM_OFFLINE_STATUS','GYM_PREPARE_OFFLINE'].includes(event.data?.type)||!event.ports?.[0])return;
  event.waitUntil((async()=>{
    if(event.data.type==='GYM_PREPARE_OFFLINE'){try{await prepare()}catch{event.ports[0].postMessage({ready:false,error:true});return;}}
    const cache=await caches.open(CACHE_NAME),ready=(await Promise.all(FILES.map(url=>cache.match(url)))).every(Boolean);
    event.ports[0].postMessage({ready,version:CACHE_NAME});
  })());
});
