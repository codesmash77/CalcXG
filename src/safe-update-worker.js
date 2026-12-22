// Report other windows for guidance only. Never call skipWaiting or force
// activation: an unobserved/concurrent window could still be using the old shell.
self.addEventListener('message', event => {
 if(event.data?.type!=='APP_COUNT_WINDOWS_FOR_UPDATE_V1'||!event.ports?.[0])return;
 const port=event.ports[0],source=event.source;
 event.waitUntil((async()=>{
  try{
   if(!source?.id||source.type!=='window'||!source.url.startsWith(self.registration.scope))throw Error();
   const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
   port.postMessage({count:windows.length});
  }catch{port.postMessage({count:null});}
 })());
});
