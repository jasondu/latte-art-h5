// App shell for Pour Studio. Online fetches bypass the HTTP cache and refresh
// this cache, so a deploy is picked up on the next launch instead of sticking
// to a broken shell. Offline, the last successful shell is served.
//
// fluid.js, gpu.js and studio.js are in that shell. After one online visit
// that finishes installing this worker, the studio can open again and a pour
// can run without the network. The first visit still needs the network.
// Umami, Web Share targets and Facebook are not part of the cache.
//
// Keep SHELL aligned with the script and stylesheet URLs in index.html.
const CACHE='pour-studio-shell-v4';
const SHELL=[
  './',
  './index.html',
  './manifest.json',
  './style.css?v=desktop-layout',
  './dialogs.js?v=soft-dialogs',
  './fluid.js?v=etching-needle',
  './gpu.js?v=etching-needle',
  './history.js?v=bilingual',
  './i18n.js?v=install-guide',
  './studio.js?v=install-guide',
  './sample.jpg',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-192.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png'
];

self.addEventListener('install',event=>{
  event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(SHELL)).then(()=>self.skipWaiting()));
});

self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));
});

self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET')return;
  const url=new URL(request.url);
  if(url.origin!==self.location.origin)return;
  event.respondWith(networkFirst(request));
});

async function networkFirst(request){
  const cache=await caches.open(CACHE);
  try{
    const response=await fetch(request,{cache:'reload'});
    if(response&&response.ok&&response.type==='basic')cache.put(request,response.clone());
    return response;
  }catch(error){
    const cached=await cache.match(request);
    if(cached)return cached;
    if(request.mode==='navigate'){
      const shell=await cache.match('./index.html')||await cache.match('./');
      if(shell)return shell;
    }
    throw error;
  }
}
