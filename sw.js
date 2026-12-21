const SHELL_CACHE="forest-explorer-shell-v1";
const ASSET_CACHE="forest-explorer-assets-v1";
const SHELL=["./","./index.html","./style.css","./app.js","./config.js","./site.webmanifest"];
self.addEventListener("install",event=>event.waitUntil((async()=>{const c=await caches.open(SHELL_CACHE);await c.addAll(SHELL);await self.skipWaiting();})()));
self.addEventListener("activate",event=>event.waitUntil((async()=>{const keys=await caches.keys();await Promise.all(keys.filter(k=>![SHELL_CACHE,ASSET_CACHE].includes(k)).map(k=>caches.delete(k)));await self.clients.claim();})()));
self.addEventListener("fetch",event=>{
 const req=event.request;if(req.method!=="GET")return;
 const url=new URL(req.url);
 if(url.origin===self.location.origin){
  event.respondWith((async()=>{const cache=await caches.open(SHELL_CACHE);const hit=await cache.match(req);if(hit)return hit;try{const res=await fetch(req);if(res.ok)cache.put(req,res.clone());return res;}catch(e){return hit||Response.error();}})());
 }else if(url.hostname==="cdn.jsdelivr.net"){
  event.respondWith((async()=>{const cache=await caches.open(ASSET_CACHE);const hit=await cache.match(req);if(hit)return hit;try{const res=await fetch(req);if(res.ok&&res.type!=="opaque")cache.put(req,res.clone());return res;}catch(e){return hit||Response.error();}})());
 }
});