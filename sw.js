const SHELL_CACHE="forest-explorer-shell-v19";
const ASSET_CACHE="forest-explorer-assets-v7";
const SHELL=["./","./index.html","./style.css","./app.js","./config.js","./world.js","./village.js","./nature.js","./story.js","./combat.js","./ui.js","./waylight.js","./sky.js","./weather.js","./villagers.js","./firstperson.js","./lines.js","./shop.js","./landscape.js","./fonts/fraktur-bold.woff","./fonts/Cardo-Regular.ttf","./fonts/Cardo-Italic.ttf","./fonts/FiraSans-Medium.ttf","./fonts/FiraSans-Bold.ttf","./site.webmanifest"];
self.addEventListener("install",e=>e.waitUntil((async()=>{const c=await caches.open(SHELL_CACHE);await c.addAll(SHELL);await self.skipWaiting();})()));
self.addEventListener("activate",e=>e.waitUntil((async()=>{const keys=await caches.keys();await Promise.all(keys.filter(k=>k.startsWith("forest-explorer-")&&![SHELL_CACHE,ASSET_CACHE].includes(k)).map(k=>caches.delete(k)));await self.clients.claim();})()));
self.addEventListener("fetch",e=>{const r=e.request;if(r.method!=="GET")return;const u=new URL(r.url);
if(u.origin===self.location.origin)e.respondWith((async()=>{const c=await caches.open(SHELL_CACHE);try{const res=await fetch(r,{cache:"no-cache"});if(res.ok)c.put(r,res.clone());return res;}catch{return await c.match(r,{ignoreSearch:true})||Response.error();}})());
else if(u.hostname==="cdn.jsdelivr.net")e.respondWith((async()=>{const c=await caches.open(ASSET_CACHE),hit=await c.match(r);if(hit)return hit;try{const res=await fetch(r);if(res.ok&&res.type!=="opaque")c.put(r,res.clone());return res;}catch{return hit||Response.error();}})());});
