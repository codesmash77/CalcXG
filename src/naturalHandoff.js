import {askCalc,activeCalculatorBuild} from './calculatorUpdateWorker';
const KEY='calc-natural-handoff-v1',ATTEMPT='calc-natural-attempt-v1',SCOPE='/update-handoff/v1/',build=/^[a-f0-9]{12}$/;
const delay=ms=>new Promise(r=>setTimeout(r,ms));
export function handoffRetryAllowed(target,now=Date.now()){
 try{const p=JSON.parse(sessionStorage.getItem(ATTEMPT)||'null');return !p||p.target!==target||!Number.isFinite(p.at)||p.at>now||now-p.at>=120000}catch{return false}
}
export async function beginNaturalHandoff(from,target,waiting,callbacks,getPublished){
 const safe=()=>document.visibilityState==='visible'&&navigator.onLine&&callbacks.eligible();
 if(!build.test(from)||!build.test(target)||from===target||!safe()||!handoffRetryAllowed(target))return 'deferred';
 const root=await navigator.serviceWorker.getRegistration('/');
 if(!root||root.scope!==location.origin+'/'||root.waiting!==waiting||await activeCalculatorBuild(root)!==from)return 'deferred';
 const proof=await askCalc(waiting,{type:'calcxg-handoff-preflight',target,current:from,schema:1},15000);
 if(!proof)return 'unsupported';
 if(!proof.ok||proof.build!==target||!build.test(proof.bridge??'')||proof.scope!==SCOPE||proof.schema!==1||!safe())return 'deferred';
 const scope=await Promise.race([navigator.serviceWorker.register(SCOPE+'sw.js',{scope:SCOPE,updateViaCache:'none'}),delay(12000).then(()=>null)]);
 if(!scope||scope.scope!==location.origin+SCOPE)return 'deferred';
 const end=Date.now()+12000;
 while(!scope.active&&Date.now()<end){if(!safe())return 'deferred';await delay(200)}
 if(!scope.active)return 'deferred';
 const bridge=await askCalc(scope.active,{type:'calc-handoff-version'},5000);
 if(!bridge?.ok||bridge.id!==proof.bridge||bridge.scope!==SCOPE||!safe())return 'deferred';
 const r=await navigator.serviceWorker.getRegistration('/');
 if(!r||r.waiting!==waiting||await activeCalculatorBuild(r)!==from||!safe()||await getPublished()!==target||!safe())return 'deferred';
 await callbacks.before();if(!safe())return 'deferred';
 const snapshot=await callbacks.prepare(target,{allowTransient:false});
 const final=await askCalc(waiting,{type:'calcxg-handoff-preflight',target,current:from,schema:1},15000);if(!final?.ok||final.build!==target||final.schema!==1||!safe())return 'deferred';
 const route=location.pathname+location.search+location.hash,at=Date.now();
 if(!snapshot||snapshot.target!==target||JSON.stringify(snapshot).length>3800||route.length>2048||!['/','/index.html'].includes(location.pathname)||!safe()||r.waiting!==waiting)return 'deferred';
 try{sessionStorage.setItem(KEY,JSON.stringify({from,target,route,at,snapshot}));sessionStorage.setItem(ATTEMPT,JSON.stringify({target,at,result:'entered'}))}catch{return 'deferred'}
 if(!safe()||r.waiting!==waiting){try{sessionStorage.removeItem(KEY)}catch{}return 'deferred'}
 location.replace(SCOPE);return 'started';
}
