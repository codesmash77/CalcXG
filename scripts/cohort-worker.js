// CalcXG serves a coherent, verified release in each controlled app window.
// Activation is natural by default. Explicit install retains prior immutable bytes for all older documents.
const PREFIX = "calcxg-shell-";
const CACHE = PREFIX + "1";
const SHELL = __CALC_SHELL__;
const INTEGRITY = __CALC_INTEGRITY__;
const DEFERRED = __CALC_DEFERRED__;
const DEFERRED_META='/__calcxg-deferred-v1__';
const deferredPath=path=>/^\/theme-plates\/[a-z0-9-]+\.(?:webp|png|svg)$/.test(path);
const deferredDigest=/^sha256-[A-Za-z0-9+/]{43}=$/;
const deferredInflight=new Map();
const assets = new Set(SHELL);
const BRIDGE_ID=__CALC_BRIDGE_ID__,BRIDGE_SCOPE="/update-handoff/v1/",INSTALL_PRIOR="/__calcxg-install-prior-v1__";
const MAX_RETAINED_COHORTS=12,MAX_CLIENTS_PER_COHORT=1024,MAX_PATHS=2000;
const appRoute=path=>path==='/'||path==='/index.html';
const hasEntry=paths=>paths.some(p=>/^\/assets\/index-[\w-]+\.js$/.test(p));
const VERSION=CACHE.slice(PREFIX.length), META='/__calcxg-transition-v1__';
const ownWindowPath=new Set(['/','/index.html']);
const revision=/^[a-f0-9]{12}$/;
const badShell=()=>new Response('The verified local CalcXG release is incomplete. Copy or finish your current calculation, then reopen online.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
const fallbackPage=(status)=>new Response('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>CalcXG recovery</title><main><h1>'+ (status===404?'Page not found':'CalcXG temporarily unavailable') + '</h1><p>Copy or finish any open calculation, then reconnect. Saved history has not been cleared.</p><a href="/">Open calculator</a></main></html>',{status,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Content-Security-Policy':"default-src 'none'; base-uri 'none'; frame-ancestors 'none'"}});
const errorDocument=async(path,status)=>{const signed=path.replace(/^\//,'/recovery-doc/').replace(/\.html$/,'.txt');const c=await caches.open(CACHE),r=await c.match(signed);if(!r?.ok||!await verifiedResponse(signed,r))return fallbackPage(status===200?503:status);const h=new Headers(r.headers);h.set('Content-Type','text/html; charset=utf-8');h.set('Cache-Control','no-store');for(const k of ['Content-Encoding','Content-Length','ETag','Content-Disposition'])h.delete(k);return new Response(await r.arrayBuffer(),{status,headers:h})};

let transition,transitionLoading=null,transitionQueue=Promise.resolve();
async function readCohort(name){
 try{
  const cache=await caches.open(name),response=await cache.match(META);
  if(!response)return null;
  const raw=await response.text();if(raw.length>150000)throw Error('transition too large');
  const x=JSON.parse(raw);
  if(!['pending','active'].includes(x?.phase)||typeof x.previous!=='string'||!x.previous.startsWith(PREFIX)||x.previous===name||!revision.test(x.previous.slice(PREFIX.length))||!Array.isArray(x.oldPaths)||x.oldPaths.length>MAX_PATHS||new Set(x.oldPaths).size!==x.oldPaths.length||!x.oldPaths.includes('/index.html')||!hasEntry(x.oldPaths)||x.oldPaths.some(p=>typeof p!=='string'||!p.startsWith('/')||p.length>512)||!Array.isArray(x.newClients)||x.newClients.length>MAX_CLIENTS_PER_COHORT||new Set(x.newClients).size!==x.newClients.length||x.newClients.some(id=>typeof id!=='string'||id.length>128))throw Error('invalid transition');
  return x;
 }catch{return {phase:'invalid'};}
}
async function markInvalid(){
 const value={phase:'invalid'};transition=value;
 try{const c=await caches.open(CACHE);await c.put(META,new Response(JSON.stringify(value),{headers:{'Content-Type':'application/json'}}));}catch{/* startup rehash fails closed even if marker persistence fails */}
 return value;
}
async function loadTransition(){
 if(transition!==undefined)return transition;
 if(!transitionLoading)transitionLoading=(async()=>{
  const x=await readCohort(CACHE);
  if(x===null&&!await verifyInstalledShell())return markInvalid();
  if(transition===undefined)transition=x;
  return transition;
 })().catch(()=>markInvalid()).finally(()=>{transitionLoading=null});
 return transitionLoading;
}
// Recursively consult older cohorts from immutable caches, never guessing a
// client's version. Reading the prior marker afresh also covers an old worker
// finishing a navigation classification immediately before activation.
async function resolveLegacy(name,id,seen=new Set()){
 if(seen.has(name)||seen.size>=MAX_RETAINED_COHORTS||!(await caches.has(name)))return null;
 seen.add(name);const cohort=await readCohort(name);
 if(!cohort)return name;
 if(cohort.phase!=='active')return null;
 if(cohort.newClients.includes(id))return name;
 return resolveLegacy(cohort.previous,id,seen);
}
async function chainStatus(name,seen=new Set()){
 if(seen.has(name)||!(await caches.has(name)))return 'retained';
 if(seen.size>=MAX_RETAINED_COHORTS)return 'capacity';
 seen.add(name);
 const cache=await caches.open(name),cohort=await readCohort(name);
 const html=await (await cache.match('/index.html'))?.text();
 if(!html||html.length>256000||!html.includes('name="calcxg-build" content="'+name.slice(PREFIX.length)+'"'))return 'retained';
 // The index must point at its own immutable compiled entry, and the exact
 // referenced shell files must exist—not merely any JS from another build.
 const refs=[...html.matchAll(/(?:src|href)="(\/assets\/[A-Za-z0-9_.-]+\.(?:js|css))"/g)].map(m=>m[1]);
 if(!hasEntry(refs)||!(await Promise.all(refs.map(path=>cache.match(path)))).every(Boolean))return 'retained';
 if(!cohort)return null;
 if(cohort.phase!=='active'||!(await caches.has(cohort.previous)))return 'retained';
 const predecessor=await caches.open(cohort.previous);
 if(!(await Promise.all(cohort.oldPaths.map(path=>predecessor.match(path)))).every(Boolean))return 'retained';
 return chainStatus(cohort.previous,seen);
}
async function saveTransition(value){
 const cache=await caches.open(CACHE);
 if(value===null)await cache.delete(META);
 else await cache.put(META,new Response(JSON.stringify(value),{headers:{'Content-Type':'application/json'}}));
 transition=value;
}
function serial(task){
 const pending=transitionQueue.then(task);transitionQueue=pending.catch(()=>{});return pending;
}
// A new document is assigned only before its verified new HTML is served.
// All unknown or preexisting client IDs default to the old immutable shell.
// Keep the old cache for the entire explicit-activation generation, including
// navigation races and worker restarts. A later natural activation cleans it up.
async function markNewClient(id){
 if(!id)return false;
 return serial(async()=>{
  const x=await loadTransition();
  if(!x||x.phase!=='active')return false;
  if(x.newClients.includes(id))return true;
  if(x.newClients.length>=MAX_CLIENTS_PER_COHORT)return false;
  try{await saveTransition({...x,newClients:[...x.newClients,id]});return true;}catch{return false;}
 });
}
async function activeWorkerBuild(){
 const active=self.registration.active;if(!active)return null;
 return new Promise(resolve=>{
  const channel=new MessageChannel();let timer;
  const done=value=>{clearTimeout(timer);channel.port1.close();resolve(value);};
  channel.port1.onmessage=e=>done(revision.test(e.data?.build??'')?e.data.build:null);
  timer=setTimeout(()=>done(null),1600);
  try{active.postMessage({type:'calcxg-build-info'},[channel.port2]);}catch{done(null);}
 });
}
async function installStatus(source,hint){
 if(typeof FetchEvent!=='function'||!('resultingClientId' in FetchEvent.prototype))return {build:VERSION,canInstall:false,reason:'unsupported',otherWindows:0};
 const prior=(await caches.keys()).filter(k=>k.startsWith(PREFIX)&&k!==CACHE);
 const clients=await self.clients.matchAll({type:'window',includeUncontrolled:true});
 let valid=false;
 try{const url=new URL(source?.url??'');valid=source?.type==='window'&&url.origin===self.location.origin&&ownWindowPath.has(url.pathname)&&clients.some(c=>c.id===source.id);}catch{}
 const blockers=clients.filter(c=>c.id!==source?.id).length;
 if(!valid)return {build:VERSION,canInstall:false,reason:'windows',otherWindows:blockers};
 // Legacy Workbox caches have no unique immutable cohort identity.
 const activeBuild=await activeWorkerBuild();
 if(!activeBuild)return {build:VERSION,canInstall:false,reason:'legacy',otherWindows:blockers};
 const previous=PREFIX+activeBuild;
 if(!previous||!prior.includes(previous))return {build:VERSION,canInstall:false,reason:'retained',otherWindows:blockers};
 // Older compatible helpers already know the preflight protocol. A newer
 // waiting worker can enable an explicit migration across several retained
 // generations, but only from a verified document in the exact active cohort.
 // Legacy Workbox remains unsupported; never infer ownership from a hint.
 if(hint!==activeBuild)return {build:VERSION,canInstall:false,reason:'stale-window',otherWindows:blockers};
 const chainProblem=await chainStatus(previous);
 if(chainProblem)return {build:VERSION,canInstall:false,reason:chainProblem,otherWindows:blockers};
 if(await resolveLegacy(previous,source.id)!==previous)return {build:VERSION,canInstall:false,reason:'stale-window',otherWindows:blockers};
 const old=await caches.open(previous),html=await (await old.match('/index.html'))?.text();
 if(!html||!html.includes('name="calcxg-build" content="'+previous.slice(PREFIX.length)+'"'))return {build:VERSION,canInstall:false,reason:'retained',otherWindows:blockers};
 const candidate=await caches.open(CACHE);
 if(!(await Promise.all(SHELL.map(p=>candidate.match(p)))).every(Boolean))return {build:VERSION,canInstall:false,reason:'incomplete',otherWindows:blockers};
 const oldPaths=(await old.keys()).map(r=>new URL(r.url).pathname).filter(p=>p!==META&&p!==DEFERRED_META&&p!==INSTALL_PRIOR);
 if(oldPaths.length>MAX_PATHS||new Set(oldPaths).size!==oldPaths.length||!oldPaths.includes('/index.html')||!hasEntry(oldPaths))return {build:VERSION,canInstall:false,reason:'retained',otherWindows:blockers};
 return {build:VERSION,canInstall:true,otherWindows:blockers,previous,oldPaths};
}
self.addEventListener('message',event=>{
 const data=event.data,port=event.ports?.[0];
 if(!port||!data||typeof data.type!=='string')return;
 if(data.type==='calcxg-build-info'){port.postMessage({build:VERSION,schema:1});return;}
 if(data.type==='calcxg-handoff-active'){event.waitUntil((async()=>{try{const marker=await loadTransition();const intact=await verifyInstalledShell();if(!intact)await markInvalid();port.postMessage({ok:(!marker||marker.phase==='active')&&intact,build:VERSION})}catch{port.postMessage({ok:false,build:VERSION})}})());return;}
 if(data.type==='calcxg-handoff-preflight'){event.waitUntil((async()=>{try{const source=event.source,url=new URL(source?.url||''),windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});const previous=__CALC_PREVIOUS__,active=await activeWorkerBuild(),ok=data.target===VERSION&&active===previous&&(data.current===undefined||data.current===previous)&&(data.schema===undefined||data.schema===1)&&source?.type==='window'&&source.visibilityState==='visible'&&url.origin===self.location.origin&&ownWindowPath.has(url.pathname)&&windows.length===1&&windows[0].id===source.id&&windows[0].visibilityState==='visible'&&!await readCohort(CACHE)&&await verifyInstalledShell();port.postMessage({ok,build:VERSION,bridge:BRIDGE_ID,scope:BRIDGE_SCOPE,schema:1});}catch{port.postMessage({ok:false,build:VERSION});}})());return;}
 if(data.type==='calcxg-install-update'){port.postMessage({accepted:false,reason:'legacy'});return;}
 if(!['calcxg-update-preflight','calcxg-install-explicit-v2'].includes(data.type))return;
 event.waitUntil(serial(async()=>{
  const first=await installStatus(event.source,data.activeBuild);
  if(data.type==='calcxg-update-preflight'){port.postMessage({build:first.build,canInstall:first.canInstall,reason:first.reason,otherWindows:first.otherWindows});return;}
  if(data.confirmed!==true||data.revision!==VERSION||!first.canInstall||!await verifyInstalledShell()){port.postMessage({accepted:false,reason:first.reason||'invalid',otherWindows:first.otherWindows});return;}
  // Persist the previous-shell cohort policy before requesting activation.
  await saveTransition({phase:'pending',previous:first.previous,oldPaths:first.oldPaths,newClients:[]});
  const last=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  if(!last.some(c=>c.id===event.source.id)){
   await saveTransition(null);port.postMessage({accepted:false,reason:'windows',otherWindows:last.filter(c=>c.id!==event.source.id).length});return;
  }
  // Other existing or racing documents are safe: each resolves recursively
  // to its immutable cohort. No earlier caches are deleted here.
  port.postMessage({accepted:true,build:VERSION});
  await self.skipWaiting();
 }).catch(()=>{try{port.postMessage({accepted:false,reason:'incomplete'});}catch{}}));
});

// No HTML transformation accepted unless independently pinned.
const recoveryPath=path=>/^\/(?:403|404|500|502|503|504|maintenance|offline)\.html$/.test(path);
const anchor='<meta charset="UTF-8" />\n';
const netlifyNote=__CALC_NETLIFY_NOTE__;
async function digest(bytes){const out=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));return 'sha256-'+btoa(String.fromCharCode(...out));}
async function verifiedResponse(path,response){
 if(!response||!response.ok)return false;
 const bytes=await response.clone().arrayBuffer();if(bytes.byteLength>(path==='/index.html'?256*1024:32*1024*1024))return false;
 let hash=await digest(bytes);
 if(path==='/index.html'&&hash!==INTEGRITY[path]&&netlifyNote&&bytes.byteLength<=256*1024){
  const html=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes),marker=anchor+netlifyNote,idx=html.indexOf(marker);
  if(idx>=0&&idx<256&&html.lastIndexOf(marker)===idx){const cut=idx+anchor.length;hash=await digest(new TextEncoder().encode(html.slice(0,cut)+html.slice(cut+netlifyNote.length)));}
 }
 return hash===INTEGRITY[path];
}
async function verifyInstalledShell(){
 const c=await caches.open(CACHE);for(let i=0;i<SHELL.length;i+=4)if(!(await Promise.all(SHELL.slice(i,i+4).map(async path=>verifiedResponse(path,await c.match(path))))).every(Boolean))return false;return (await c.match(DEFERRED_META))?.text().then(raw=>raw===JSON.stringify(DEFERRED))??false;
}
async function verifiedPage(path='/index.html'){
 if(path!=='/index.html')throw Error('Invalid recovery document path');
 const response=await fetch(new Request(path,{cache:'reload',credentials:'omit',redirect:'error'}));
 if(!response.ok||!/^text\/html(?:;|$)/i.test(response.headers.get('Content-Type')??'')||!await verifiedResponse(path,response))throw Error('HTML integrity check failed');
 return response;
}

const validRootCache=name=>typeof name==='string'&&name!==CACHE&&name.startsWith(PREFIX)&&revision.test(name.slice(PREFIX.length));
async function installedPrior(){
 try{const c=await caches.open(CACHE),r=await c.match(INSTALL_PRIOR);if(!r)return null;const raw=await r.text();if(raw.length>8192)return null;const m=JSON.parse(raw);if(m?.build!==VERSION||!Array.isArray(m.prior)||m.prior.length>64||!m.prior.every(validRootCache)||new Set(m.prior).size!==m.prior.length)return null;return m.prior;}catch{return null}
}
self.addEventListener("install", event => event.waitUntil((async()=>{
 // The registration installs one candidate at a time. Capture earlier shell
 // keys before opening this candidate; never infer "old" from a later snapshot.
 const prior=(await caches.keys()).filter(validRootCache).slice(0,64);
 const cache=await caches.open(CACHE);
 try{
  const page=await verifiedPage();
  await cache.addAll(SHELL.filter(p=>p!=='/index.html').map(path=>new Request(path,{cache:'reload',credentials:'omit',redirect:'error',integrity:INTEGRITY[path]})));
  await cache.put('/index.html',page);
  await cache.put(DEFERRED_META,new Response(JSON.stringify(DEFERRED),{headers:{'Content-Type':'application/json'}}));
  await cache.put(INSTALL_PRIOR,new Response(JSON.stringify({build:VERSION,prior}),{headers:{'Content-Type':'application/json'}}));
 }catch(error){await caches.delete(CACHE);throw error;}
})()));
self.addEventListener("activate", event => event.waitUntil((async()=>{
 const previous=(await caches.keys()).filter(validRootCache);
 const x=await loadTransition();
 if(x?.phase==='pending'&&previous.includes(x.previous)&&!await chainStatus(x.previous)){
  // Never delete an old shell on explicit activation. Existing/racing docs
  // remain pinned to exact prior cohorts. A damaged candidate fails closed.
  if(!await verifyInstalledShell()){await markInvalid();return;}
  await saveTransition({...x,phase:'active'});
 }else if(x){
  await markInvalid();
 }else{
  // Browser-native activation proves old controlled windows are absent.
  // Rehash before reclamation. A damaged active shell stays fail-closed
  // on this worker and after restart; never serve its cached bytes.
  if(!await verifyInstalledShell()){await markInvalid();return;}
  const earlier=await installedPrior();
  // A later candidate may already be installing/waiting. Never delete its
  // cache, even if it appeared in a concurrent keys() snapshot.
  if(earlier&&!self.registration?.installing&&!self.registration?.waiting){
   for(const key of earlier){if(self.registration?.installing||self.registration?.waiting)break;if(previous.includes(key))await caches.delete(key);}
  }
  if(earlier&&earlier.length===0&&!previous.length&&!(await caches.keys()).some(k=>k.startsWith('workbox-precache-')))await self.clients.claim();
 }
})()));
async function deferredManifest(name){
 if(name===CACHE)return DEFERRED;
 try{
  if(!(await caches.has(name)))return null;
  const c=await caches.open(name),r=await c.match(DEFERRED_META);if(!r)return {};
  const raw=await r.text();if(raw.length>24000)throw Error('manifest too large');
  const m=JSON.parse(raw),keys=Object.keys(m);if(!m||Array.isArray(m)||keys.length>64||keys.some(p=>!deferredPath(p)||!deferredDigest.test(m[p]??'')))throw Error('invalid deferred manifest');
  return m;
 }catch{return null;}
}
async function verifiedDeferred(name,path){
 if(!name||!(await caches.has(name)))return badShell();
 const c=await caches.open(name),cached=await c.match(path);if(cached)return cached;
 const manifest=await deferredManifest(name),integrity=manifest?.[path];
 if(!deferredDigest.test(integrity??''))return badShell();
 const key=name+' '+path;let pending=deferredInflight.get(key);
 if(!pending){
  pending=(async()=>{try{
    const response=await fetch(new Request(path,{cache:'reload',credentials:'omit',redirect:'error',integrity}));
    if(!response.ok||!/^image\//i.test(response.headers.get('Content-Type')??''))return badShell();
    try{await c.put(path,response.clone());}catch{/* optional art can still display online if storage quota is exhausted */}
    return response;
   }catch{return badShell();}})();
  deferredInflight.set(key,pending);pending.finally(()=>deferredInflight.delete(key));
 }
 return (await pending).clone();
}
self.addEventListener("fetch", event => {
 const request=event.request,url=new URL(request.url);
 if(request.method!=='GET'||url.origin!==self.location.origin||request.headers.has('Range'))return;
 // Release descriptor and operational APIs are always network-only.
 if(url.pathname==='/version.json'||url.pathname==='/service-worker.js'||url.pathname==='/.netlify'||url.pathname.startsWith('/.netlify/')||url.pathname==='/api'||url.pathname.startsWith('/api/'))return;
 const document=request.mode==='navigate';if(document&&url.pathname.startsWith(BRIDGE_SCOPE))return;
 const navigate=document&&appRoute(url.pathname);
 const path=navigate?'/index.html':url.pathname;
 if(document&&!navigate&&!recoveryPath(path)&&!assets.has(path)&&!deferredPath(path)){event.respondWith((async()=>{const x=await loadTransition();if(x?.phase==='invalid'||x?.phase==='pending')return fallbackPage(503);if(x?.phase==='active'&&!await markNewClient(event.resultingClientId))return fallbackPage(503);return errorDocument('/404.html',404)})());return;}
 const recoveryDocument=document&&recoveryPath(path);
 if(recoveryDocument){event.respondWith((async()=>{const x=await loadTransition();if(x?.phase==='invalid'||x?.phase==='pending')return fallbackPage(503);if(x?.phase==='active'&&!await markNewClient(event.resultingClientId))return fallbackPage(503);return errorDocument(path,200)})());return;}
 if(!navigate&&deferredPath(path)){
  event.respondWith((async()=>{
   const x=await loadTransition();
   if(x?.phase==='invalid'||x?.phase==='pending')return badShell();
   const name=!x||x.newClients.includes(event.clientId)?CACHE:await resolveLegacy(x.previous,event.clientId);
   return verifiedDeferred(name,path);
  })());return;
 }
 if(!navigate&&!assets.has(path)){
  event.respondWith((async()=>{
   const x=await loadTransition();
   if(x?.phase==='invalid'||x?.phase==='pending')return badShell();
   if(x?.phase==='active'&&!x.newClients.includes(event.clientId)){
    const oldName=await resolveLegacy(x.previous,event.clientId);
    if(!oldName)return badShell();
    const cached=await (await caches.open(oldName)).match(path);
    if(cached)return cached;
    // Known immutable paths from a different cohort must never come from network.
    if(x.oldPaths.includes(path)||path.startsWith('/assets/')||/\.(?:m?js|css|svg|png|webp|webmanifest|json|txt|woff2?|ico)$/i.test(path))return badShell();
   }
   return fetch(request);
  })());return;
 }
 event.respondWith((async()=>{
  const x=await loadTransition();
  if(x?.phase==='invalid'||x?.phase==='pending')return document?fallbackPage(503):badShell();
  if(!x)return (await caches.open(CACHE)).match(path).then(r=>r||(document?fallbackPage(503):badShell()));
  const useNew=navigate||recoveryDocument?await markNewClient(event.resultingClientId):x.newClients.includes(event.clientId);
  // Do not fall back across immutable generations, even for missing bytes.
  if(useNew)return (await caches.open(CACHE)).match(path).then(r=>r||(document?fallbackPage(503):badShell()));
  const oldName=await resolveLegacy(x.previous,event.clientId);
  if(!oldName)return badShell();
  return (await caches.open(oldName)).match(path).then(r=>r||(document?fallbackPage(503):badShell()));
 })());
});
