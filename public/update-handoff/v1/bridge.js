/* A separate service-worker scope releases this idle browser window from the
 * root worker. Only the browser may activate the waiting root worker. */
const KEY='calc-natural-handoff-v1',ATTEMPT='calc-natural-attempt-v1',RESUME='calcxg.auto-resume.v1',ROOT_ROUTES=new Set(['/','/index.html']),revision=/^[a-f0-9]{12}$/;
const status=document.querySelector('#status'),retry=document.querySelector('#retry'),home=document.querySelector('#home');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
function read(){try{
 const raw=sessionStorage.getItem(KEY)||'';if(raw.length>8192)return null;
 const m=JSON.parse(raw),u=new URL(m?.route,location.origin),s=m?.snapshot;
 if(!m||!revision.test(m.from)||!revision.test(m.target)||m.from===m.target||u.origin!==location.origin||!ROOT_ROUTES.has(u.pathname)||m.route!==u.pathname+u.search+u.hash||m.route.length>2048||!Number.isFinite(m.at)||m.at<=0||s?.version!==1||s.target!==m.target||typeof s.expression!=='string'||s.expression.length>160||!(/^[0-9a-z.+*/^()\s-]*$/).test(s.expression)||JSON.stringify(s).length>3800)return null;
 return {...m,url:u};
 }catch{return null;}}
function ask(worker,type,ms=3000){return new Promise(resolve=>{if(!worker){resolve(null);return}const ch=new MessageChannel();let done=false;const finish=v=>{if(done)return;done=true;clearTimeout(t);ch.port1.close();resolve(v)};const t=setTimeout(()=>finish(null),ms);ch.port1.onmessage=e=>finish(e.data);try{worker.postMessage({type},[ch.port2])}catch{finish(null)}})}
let working=false,departing=false,retryTimer=0,automaticRetries=0;
function leave(m,build,result){
 if(departing||document.hidden||!navigator.onLine)return;
 try{
  const nonce=Array.from(crypto.getRandomValues(new Uint8Array(8)),x=>x.toString(16).padStart(2,'0')).join('');
  const next=new URL(m.route,location.origin);next.searchParams.set('__calc_refresh',nonce);
  sessionStorage.setItem(RESUME,JSON.stringify({...m.snapshot,target:build,created:Date.now(),nonce}));
  sessionStorage.setItem(ATTEMPT,JSON.stringify({target:m.target,at:Date.now(),result}));
  sessionStorage.removeItem(KEY);departing=true;location.replace(next.href);
 }catch{fail('Could not restore the calculator view. Your saved history stays on this device.')}
}
function fail(message,again=false){status.textContent=message;retry.hidden=false;home.hidden=false;const m=read();if(m)home.href=m.route;if(again&&m&&!document.hidden&&automaticRetries<3){automaticRetries++;clearTimeout(retryTimer);retryTimer=setTimeout(()=>void run(),8000);}}
async function run(){
 if(working||departing||document.hidden||!navigator.onLine)return;clearTimeout(retryTimer);const m=read();if(!m){fail('No current verified update handoff. Your calculator is unchanged. Return to the calculator.');return;}working=true;retry.hidden=true;home.hidden=true;
 const end=Date.now()+12000;let actual=null;
 try{
  while(Date.now()<end){
   const root=await navigator.serviceWorker.getRegistration('/');
   if(root?.scope!==location.origin+'/'){await delay(350);continue}
   const active=root.active;
   const answer=await ask(active,'calcxg-build-info');actual=revision.test(answer?.build??'')?answer.build:null;
   if(document.hidden)return;
   if(actual===m.target&&active?.state==='activated'){
    const verified=await ask(active,'calcxg-handoff-active',5000);
    if(verified?.ok&&verified.build===m.target&&root.active===active){leave(m,m.target,'activated');return}
   }
   await delay(350);
  }
  if(document.hidden)return;
  
  // A newer worker may have won a deployment race. Never send the user to
  // an unknown or damaged app package merely because the timeout elapsed.
  if(actual&&revision.test(actual)){const root=await navigator.serviceWorker.getRegistration('/'),active=root?.active;const verified=await ask(active,'calcxg-handoff-active',5000);if(verified?.ok&&verified.build===actual&&root.active===active){leave(m,actual,actual===m.from?'timeout':'superseded');return}}
  fail('The active release could not be verified. Your calculator data is untouched. Reconnect and check activation again.',true);
 }catch{fail('Could not verify the app update. Your calculator data is untouched. Retrying when available.',true);}
 finally{working=false;}
}
retry.addEventListener('click',()=>{automaticRetries=0;void run()});window.addEventListener('online',()=>{automaticRetries=0;void run()});document.addEventListener('visibilitychange',()=>{if(!document.hidden){automaticRetries=0;void run()}});void run();
