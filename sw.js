/* HBL v5.5 – Offline-App-Shell & Push-Empfang. Keine Nutzerdaten im SW-Cache. */
const CACHE="hbl-pwa-shell-v1177-schulzugang";
const ASSETS=["./hbl-smart.js?v=11.6.3","./hbl-smart.css?v=11.6.3","./hbl-clock.js?v=11.5.3","./hbl-clock.css?v=11.5.3","./hbl-search.js?v=11.5.1","./hbl-search.css?v=11.1.0","./hbl-guide.js?v=11.7.2","./hbl-guide.css?v=11.5.2","./hbl-actions.js?v=11.6.3","./hbl-actions.css?v=11.4.0","./hbl-mini.js?v=11.5.2","./hbl-mini.css?v=11.2.0","./hbl-nav-icons.js?v=11.1.0","./hbl-documents.js?v=11.5.4","./hbl-minutes.js?v=10.7.0","./hbl-notes.js?v=11.5.1","./hbl-notes.css?v=10.14.1","./hbl-grade-key.js?v=10.2.1","./hbl-grade-key.css?v=10.2.2","./hbl-work-time.js?v=11.6.3","./hbl-work-statistics.js?v=10.17.0","./hbl-work-time.css?v=10.12.0","./hbl-school.js?v=11.7.7","./hbl-school.css?v=11.7.5","./hbl-school-calendar.js?v=9.1.0","./hbl-calendar.css?v=10.13.0","./hbl-calendar-model.js?v=10.1.0","./hbl-calendar.js?v=11.3.0","./hbl-icon-180.png?v=10.8.2","./hbl-icon-48.png?v=10.8.2","./hbl-icon.svg?v=10.8.2","./hbl-sync-indicator.js?v=11.5.4","./hbl-workspace.js?v=11.2.0","./hbl-workspace.css?v=11.7.0","./hbl-pwa-update.js?v=8.1.0","./hbl-quickbar.css?v=9.0.0","./hbl-quickbar.js?v=11.1.0","./hbl-music.js?v=11.0.0","./supabase/functions/hbl-push-dispatch/push-policy.mjs?v=6.0.0","./mein-hbl.js?v=11.6.3","./hbl-grades.js?v=5.9.20","./hbl-participation-grades.js?v=7.4.0","./hbl-class-rosters.js?v=10.0.5","./hbl-seating.js?v=5.9.21","./hbl-seat-rating.js?v=10.19.2","./hbl-seat-view.js?v=10.19.2","./hbl-course-page.js?v=11.0.0","./hbl-course-page.css?v=10.19.4","./hbl-courses.js?v=10.0.10","./hbl-course-ids.js?v=5.9.10","./","./index.html","./mobile.css?v=10.16.1","./cloud.css?v=10.3.4",
 "./hbl-v55.css?v=6.0.6","./hbl-v56.css?v=11.7.6","./hbl-v57.css?v=5.9.7-chat","./hbl-v58.css?v=11.7.6","./hbl-v59.css?v=10.0.10","./mobile.js?v=11.2.0","./cloud.js?v=11.5.4",
 "./hbl-v55.js?v=10.19.5","./hbl-v56.js?v=11.7.6","./hbl-v57.js?v=11.2.0","./hbl-v58.js?v=10.8.9","./hbl-v59.js?v=6.0.7","./manifest.webmanifest?v=10.8.2","./manifest.webmanifest","./hbl-icon.svg","./hbl-app-vector-192.png","./hbl-app-vector-512.png","./hbl-icon-180.png","./hbl-icon-48.png","./hbl-app-vector-maskable-512.png"];
self.addEventListener("install",event=>{
 // Auch die beiden Shell-URLs "./" und "./index.html" müssen beim Update
 // frisch bezogen werden: sonst kann der neue Cache alte HTML-Versionen enthalten.
 event.waitUntil(caches.open(CACHE)
  .then(cache=>cache.addAll(ASSETS.map(path=>new Request(new URL(path,self.registration.scope),{cache:"reload"}))))
  .then(()=>self.skipWaiting()));
});
self.addEventListener("activate",event=>{
 event.waitUntil(Promise.all([
  caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith("hbl-pwa-shell-")&&k!==CACHE).map(k=>caches.delete(k)))),
  self.clients.claim()
 ]));
});
self.addEventListener("fetch",event=>{
 const req=event.request;
 if(req.method!=="GET")return;
 const url=new URL(req.url);
 if(url.origin!==self.location.origin||!url.pathname.startsWith(new URL(self.registration.scope).pathname))return;
 // Android may still request the manifest URL from an older installation.
 if(url.pathname===new URL("manifest.webmanifest",self.registration.scope).pathname){
  event.respondWith((async()=>{
   const cache=await caches.open(CACHE);
   try{
    const response=await fetch(req,{cache:"no-cache"});
    if(response.ok){
     await cache.put("./manifest.webmanifest",response.clone()).catch(()=>{});
     return response;
    }
   }catch{}
   return await cache.match("./manifest.webmanifest")||Response.error();
  })());
  return;
 }
 if(req.mode==="navigate"){
  // Ein Seitenwechsel ("?kurs=…" -> "./") darf NICHT die veraltete
  // HTTP-Cache-Version der Startseite liefern. Nur offline ist der PWA-Cache erlaubt.
  event.respondWith(fetch(req,{cache:"no-store"}).then(async res=>{
   if(res.ok){
    const copy=res.clone();
    await caches.open(CACHE).then(c=>c.put("./index.html",copy)).catch(()=>{});
   }
   return res;
  }).catch(async()=>await caches.match("./index.html")||Response.error()));
  return;
 }
 event.respondWith(caches.match(req).then(cached=>cached||fetch(req).then(res=>{
  if(res.ok&&["script","style","image","manifest"].includes(req.destination)){
   const copy=res.clone();caches.open(CACHE).then(c=>c.put(req,copy));
  }
  return res;
 })));
});
self.addEventListener("push",event=>{
 let data={};
 try{data=event.data?.json()||{};}catch(_){data={};}
 const title=typeof data.title==="string"?data.title.slice(0,90):"Schul-Dashboard HBL";
 const body=typeof data.body==="string"?data.body.slice(0,180):"Du hast eine Erinnerung.";
 const tag=typeof data.tag==="string"?data.tag.slice(0,180):"hbl-unterricht";
 event.waitUntil(self.registration.showNotification(title,{
  body,tag,icon:"./hbl-app-vector-192.png",badge:"./hbl-app-vector-192.png",data:{url:"./"},timestamp:Date.now()
 }));
});
self.addEventListener("notificationclick",event=>{
 event.notification.close();
 event.waitUntil((async()=>{
  const target=new URL("./",self.registration.scope).href;
  const windows=await self.clients.matchAll({type:"window",includeUncontrolled:true});
  const open=windows.find(x=>x.url.startsWith(target));
  if(open){await open.focus();return;}
  if(self.clients.openWindow)await self.clients.openWindow(target);
 })());
});
