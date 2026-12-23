import {askCalc,activeCalculatorBuild,calcWorkerBuild} from './calculatorUpdateWorker';
import {release,calcGenerationKey,canForceCalculator,reserveCalcGeneration,cancelCalcGeneration} from './calculatorWriteGuard';
import {formatAnswer,formatLegacyAnswer,isStoredExpression} from './calculator';
import {validLook} from './themes';
import {sanitizeFxState} from './fxRates';
import {beginNaturalHandoff,handoffRetryAllowed} from './naturalHandoff';
export const AUTO_RESUME_KEY='calcxg.auto-resume.v1';
const validBuild=/^[a-f0-9]{12}$/;
const expressionGrammar=/^[0-9a-z.+*/^()\s-]*$/;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const epoch=()=>{try{return JSON.parse(localStorage.getItem(calcGenerationKey)||'null')}catch{return null}};
export function encodeResume(target,value){
 if(!validBuild.test(target)||!value||typeof value.expression!=='string'||value.expression.length>160||!expressionGrammar.test(value.expression))return null;
 const continued=value.continued&&Number.isFinite(value.continued.precise)&&typeof value.continued.display==='string'&&
  [formatAnswer(value.continued.precise),formatLegacyAnswer(value.continued.precise)].includes(value.continued.display)&&
  (value.expression===value.continued.display||value.expression.startsWith(value.continued.display)&&/^[+*/^-]/.test(value.expression.slice(value.continued.display.length)))?{display:value.continued.display,precise:value.continued.precise}:undefined;
 if(value.isResult&&(!value.expression||!Number.isFinite(Number(value.expression))))return null;
 return {version:1,target,created:Date.now(),expression:value.expression,isResult:Boolean(value.isResult),error:typeof value.error==='string'?value.error.slice(0,220):'',continued,scientific:Boolean(value.scientific),currencyMode:Boolean(value.currencyMode),currency:value.currency?sanitizeFxState(value.currency):undefined,
  look:validLook(value.look)?value.look:undefined,tone:value.tone==='light'||value.tone==='dark'?value.tone:undefined,motion:['system','on','still'].includes(value.motion)?value.motion:undefined,
  historyQuery:typeof value.historyQuery==='string'?value.historyQuery.slice(0,160):undefined,resultExpression:typeof value.resultExpression==='string'&&value.resultExpression.length<=160&&isStoredExpression(value.resultExpression)?value.resultExpression:undefined,
  scroll:Number.isFinite(value.scroll)?Math.max(0,Math.min(value.scroll,1000000)):0};
}
export function readResume(target=release){
 try{const raw=sessionStorage.getItem(AUTO_RESUME_KEY);if(!raw||raw.length>4096)return null;const v=JSON.parse(raw);if(v?.version!==1||!validBuild.test(v.target??'')||!validBuild.test(target)||!Number.isFinite(v.created)||Date.now()-v.created<0||Date.now()-v.created>120000||!(/^[a-f0-9]{16}$/).test(v.nonce??'')||new URL(location.href).searchParams.get('__calc_refresh')!==v.nonce)return null;return encodeResume(target,v)}catch{return null}
}
export function saveResume(snapshot){try{if(!snapshot)return false;sessionStorage.setItem(AUTO_RESUME_KEY,JSON.stringify(snapshot));return true}catch{return false}}
export function consumeResume(){try{sessionStorage.removeItem(AUTO_RESUME_KEY)}catch{/* session storage unavailable */}}
const visibleOnline=()=>document.visibilityState==='visible'&&navigator.onLine;
// Bound both the fetch and decoded body. A stalled version request must not
// hold the cross-tab update lock forever, and an oversized response is not
// a valid release manifest.
export async function getPublished(){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);
 let reader;
 try{
  const r=await fetch('/version.json',{cache:'no-store',credentials:'same-origin',redirect:'error',signal:controller.signal});
  if(!r.ok||!r.body||Number(r.headers.get('content-length'))>512)return null;
  reader=r.body.getReader();const decoder=new TextDecoder('utf-8',{fatal:true});let size=0,text='';
  for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>512)return null;text+=decoder.decode(value,{stream:true});}
  text+=decoder.decode();const v=JSON.parse(text);
  return v&&typeof v.build==='string'&&validBuild.test(v.build)?v.build:null;
 }catch{return null}finally{clearTimeout(timer);controller.abort();if(reader)void reader.cancel().catch(()=>{});}
}
export async function latestVisibleSnapshot(target,callbacks,transient){
 const latest=await callbacks.prepare(target,{allowTransient:transient});
 return latest&&visibleOnline()&&(transient||callbacks.eligible())?latest:null;
}
async function verifiedActivation(reg){
 if(!reg||reg.waiting||reg.installing||reg.active?.state!=='activated')return null;
 const active=await calcWorkerBuild(reg.active);if(!active)return null;
 const controller=await calcWorkerBuild(navigator.serviceWorker.controller);
 // A window which raced an already accepted activation may still be controlled
 // by its immutable predecessor. Its next same-origin scoped navigation uses
 // the verified activated registration; never initiate another Force from it.
 return controller===active||controller===release?active:null;
}
async function exactActive(reg,target){return await verifiedActivation(reg)===target}
async function reloadExact(target,reg,callbacks,transient=false){
 if(!visibleOnline()||!await exactActive(reg,target))return false;
 // Capture the very latest tab state immediately before navigation, not the
 // initial preflight. An input begun during an accepted activation may be
 // restored exactly; unsaved local history/settings still block via app CAS.
 const snapshot=await callbacks.prepare(target,{allowTransient:transient});
 if(!snapshot)return false;
 if(!visibleOnline()||!await exactActive(reg,target))return false;
 // Reacquire snapshot after asynchronous proof in case input/focus changed.
 const latest=await latestVisibleSnapshot(target,callbacks,transient);
 if(!latest||!visibleOnline()||(!transient&&!callbacks.eligible()))return false;
 const nonce=Array.from(crypto.getRandomValues(new Uint8Array(8)),x=>x.toString(16).padStart(2,'0')).join('');
 if(!saveResume({...latest,nonce}))return false;
 const url=new URL(location.href);url.searchParams.set('__calc_refresh',nonce);location.replace(url.href);return true;
}
export async function tryAutomaticUpdate(callbacks){
 if(!visibleOnline()||!('serviceWorker'in navigator)||!navigator.serviceWorker.controller||!canForceCalculator()||!navigator.locks)return false;
 // Cross-tab lock serializes automatic activations; the separate history
 // write lease still performs its exact compare-and-swap before Force.
 return navigator.locks.request('calcxg-automatic-update-v1',{ifAvailable:true},async lock=>{
  if(!lock||!visibleOnline()||!callbacks.eligible())return false;
  let reg=await navigator.serviceWorker.getRegistration('/');if(!reg)return false;
  const published=await getPublished();if(!published)return false;
  const marker=epoch();
  // A clean older document can automatically join the already verified new
  // active generation; an unfinished one remains pinned, never discarded.
  if(!reg.waiting&&!reg.installing){
   const active=await verifiedActivation(reg);
   if(active&&active!==release){
    try{await callbacks.before();return await reloadExact(active,reg,callbacks,false)}catch{return false}
   }
  }
  if(!callbacks.eligible()||published===release||marker?.phase==='pending')return false;
  let expected;try{expected=await callbacks.before()}catch{return false}
  if(!visibleOnline()||!callbacks.eligible())return false;
  // Do not wake an installing or soon-to-retire worker after activation
  // permission has been granted. Preflight itself verifies exact old active
  // cohort and the requesting current document before any state changes.
  try{await Promise.race([reg.update(),wait(18000)])}catch{/* retry later */}
  for(let i=0;i<50&&reg.installing;i++)await wait(350);
  if(reg.installing||!reg.waiting||!visibleOnline()||!callbacks.eligible())return false;
  const worker=reg.waiting,reply=await askCalc(worker,{type:'calcxg-update-preflight',activeBuild:release},16000);
  if(reply?.build!==published||worker!==reg.waiting)return false;
  if(reply.reason==='capacity'||(reply.canInstall&&reply.otherWindows===0)){
   if(!handoffRetryAllowed(published))return false;
   callbacks.status?.('Verifying a browser-managed update. Saved calculations remain protected.');
   let result='deferred';try{result=await beginNaturalHandoff(release,published,worker,callbacks,getPublished)}catch{}
   if(result==='started')return true;
   if(result!=='unsupported'||!reply.canInstall)return false;
  }
  if(!reply.canInstall)return false;
  try{expected=await callbacks.before()}catch{return false}
  if(!visibleOnline()||!callbacks.eligible()||worker!==reg.waiting)return false;
  if(!await reserveCalcGeneration(published,expected))return false;
  callbacks.status?.('Verified update is activating. Your calculation and history remain protected.');
  const result=await askCalc(worker,{type:'calcxg-install-update',revision:published,activeBuild:release,confirmed:true},22000);
  if(result?.accepted===false){await cancelCalcGeneration(published,await activeCalculatorBuild(reg));return false}
  for(let i=0;i<60;i++){
   reg=await navigator.serviceWorker.getRegistration('/');
   if(await exactActive(reg,published)){
    if(!visibleOnline())return false;
    try{return await reloadExact(published,reg,callbacks,true)}catch{return false}
   }
   await wait(1000);
  }
  // Never guess success or roll back an uncertain accepted activation.
  callbacks.status?.('Update activation is still being verified. Saved history remains protected.');
  return false;
 }).catch(()=>false);
}
