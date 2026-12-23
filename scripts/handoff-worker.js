// Intentionally separate, narrower scope. Never activate or delete root caches.
const ID=__CALC_HANDOFF_ID__,SCOPE='/update-handoff/v1/',CACHE='calc-handoff-v1-'+ID,FILES=__CALC_HANDOFF_FILES__;
async function verified(){
 const c=await caches.open(CACHE);
 for(const [path,wanted] of Object.entries(FILES)){const r=await c.match(path);if(!r||!r.ok)return false;const bytes=await r.arrayBuffer(),hash='sha256-'+btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))));if(hash!==wanted)return false;}
 return true;
}
self.addEventListener('install',e=>e.waitUntil((async()=>{const c=await caches.open(CACHE);try{await c.addAll(Object.entries(FILES).map(([path,integrity])=>new Request(path,{cache:'reload',credentials:'omit',redirect:'error',integrity})));if(!await verified())throw Error('Incomplete handoff');}catch(err){await caches.delete(CACHE);throw err;}})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{if(await verified()){await self.clients.claim()}})()));
self.addEventListener('message',e=>{if(e.data?.type==='calc-handoff-version'&&e.ports[0])e.waitUntil((async()=>{e.ports[0].postMessage({ok:await verified(),id:ID,scope:SCOPE})})())});
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==self.location.origin)return;if(r.mode==='navigate'&&u.pathname===SCOPE){e.respondWith((async()=>{const c=await caches.open(CACHE),file=await c.match(SCOPE+'shell.txt');if(!file||!await verified())return new Response('Verified handoff unavailable. Return to CalcXG online.',{status:503});return new Response(await file.arrayBuffer(),{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Content-Security-Policy':"default-src 'self'; base-uri 'none'; object-src 'none'; form-action 'none'; frame-ancestors 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self'",'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}})})());return;}if(Object.hasOwn(FILES,u.pathname))e.respondWith((async()=>await(await caches.open(CACHE)).match(u.pathname)||new Response('Verified handoff unavailable',{status:503}))());});
