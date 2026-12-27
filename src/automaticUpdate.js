import {askCalc,activeCalculatorBuild,calcWorkerBuild} from './calculatorUpdateWorker';
import {release,calcGenerationKey} from './calculatorWriteGuard';
import {formatAnswer,formatLegacyAnswer,isStoredExpression,validatedAnswer} from './calculator';
import {validLook} from './themes';
import {sanitizeFxState} from './fxRates';
import {beginNaturalHandoff,handoffRetryAllowed} from './naturalHandoff';
import {createReleaseHint} from './releaseHint';
export const AUTO_RESUME_KEY='calcxg.auto-resume.v1';
const validBuild=/^[a-f0-9]{12}$/;
const expressionGrammar=/^[0-9a-z.+*/^()\s-]*$/;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const epoch=()=>{try{return JSON.parse(localStorage.getItem(calcGenerationKey)||'null')}catch{return null}};
export function encodeResume(target,value){
 if(!validBuild.test(target)||!value||typeof value.expression!=='string'||value.expression.length>160||!expressionGrammar.test(value.expression))return null;
 const continued=value.continued&&typeof value.continued.display==='string'&&
  (value.expression===value.continued.display||value.expression.startsWith(value.continued.display)&&/^[+*/^-]/.test(value.expression.slice(value.continued.display.length)))?validatedAnswer(value.continued.display,value.continued.precise,value.continued.exact,value.continued.approximate):undefined;
 if(value.continued?.exact!==undefined&&!continued)return null;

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
export async function getPublishedDescriptor(){
 const probe=createReleaseHint({endpoint:'/version.json',buildKey:'build',schema:1,validBuild:v=>typeof v==='string'&&validBuild.test(v),visible:visibleOnline,focused:()=>document.hasFocus(),timeout:8000});
 return probe.probe({force:true});
}
export async function getPublished(){return (await getPublishedDescriptor())?.build??null;}
export async function latestVisibleSnapshot(target,callbacks,transient){
 const latest=await callbacks.prepare(target,{allowTransient:transient});
 return latest&&visibleOnline()&&(transient||callbacks.eligible())?latest:null;
}
// Network detection is separate from a clean, owned root-window safe point.
export async function tryAutomaticUpdate(callbacks,descriptor){
 if(!visibleOnline()||!('serviceWorker'in navigator)||!navigator.serviceWorker.controller||!navigator.locks)return false;
 return navigator.locks.request('calcxg-automatic-update-v1',{ifAvailable:true},async lock=>{
  if(!lock||!visibleOnline()||!callbacks.eligible())return false;
  const reg=await navigator.serviceWorker.getRegistration('/');if(!reg||reg.installing||!reg.waiting)return false;
  const published=descriptor?.build;
  if(descriptor?.schema!==1||descriptor.previous!==release||!validBuild.test(published??'')||published===release||epoch()?.phase==='pending')return false;
  if(await activeCalculatorBuild(reg)!==release||!callbacks.eligible())return false;
  const waiting=reg.waiting,reply=await askCalc(waiting,{type:'calcxg-update-preflight',activeBuild:release},16000);
  if(reply?.build!==published||waiting!==reg.waiting||!visibleOnline()||!callbacks.eligible())return false;
  if(!(reply.reason==='capacity'||reply.canInstall&&reply.otherWindows===0)||!handoffRetryAllowed(published))return false;
  callbacks.status?.('Verifying a browser-managed update. Saved calculations remain protected.');
  const current=async()=>{const d=await getPublishedDescriptor();return d?.schema===1&&d.previous===release?d.build:null;};
  return await beginNaturalHandoff(release,published,waiting,callbacks,current)==='started';
 }).catch(()=>false);
}
