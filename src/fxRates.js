import {currencyByCode} from './currencyCatalog';
export const FX_PROVIDER='https://api.exchangerate.dev';
export const FX_CACHE_KEY='calcxg.fx-rates.v1';
export const FX_STATE_KEY='calcxg.currency.v1';
const BUDGET_KEY='calcxg.fx-budget.v1';
const RETRY_KEY='calcxg.fx-retry.v1';
export const FX_TTL=15*60*1000;
const RETENTION=7*24*60*60*1000;
export const MAX_TARGETS=12;
const MAX_AMOUNT=1e12;
const MAX_OUTPUT=1e15;
const sourceTypes=new Set(['live','ecb_daily','market_daily']);
const sessions=new Set(['open','weekend','interbank_closed']);
export const DEFAULT_FX={amount:'1',base:'USD',targets:['AED','EUR','GBP']};
const accessibleStorage=()=>{try{return globalThis.localStorage}catch{return null}};
const known=code=>typeof code==='string'&&currencyByCode.has(code);
const record=x=>x&&typeof x==='object'&&!Array.isArray(x);
const timestamp=x=>typeof x==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z$/.test(x)&&Number.isFinite(Date.parse(x))?Date.parse(x):null;
const validAmountText=x=>typeof x==='string'&&/^\d{0,12}(?:\.\d{0,6})?$/.test(x);
export function sanitizeFxState(x){
 if(!record(x))return {...DEFAULT_FX,targets:[...DEFAULT_FX.targets]};
 const base=known(x.base)?x.base:DEFAULT_FX.base;
 const targets=Array.isArray(x.targets)?[...new Set(x.targets.filter(code=>known(code)&&code!==base))].slice(0,MAX_TARGETS):DEFAULT_FX.targets.filter(code=>code!==base);
 if(!targets.length)targets.push(base==='USD'?'AED':'USD');
 return {amount:validAmountText(x.amount)?x.amount:DEFAULT_FX.amount,base,targets};
}
export function readFxState(storage=accessibleStorage()){
 try{return sanitizeFxState(JSON.parse(storage.getItem(FX_STATE_KEY)||'null'))}catch{return sanitizeFxState(null)}
}
export function writeFxState(state,storage=accessibleStorage()){
 try{storage.setItem(FX_STATE_KEY,JSON.stringify(sanitizeFxState(state)));return true}catch{return false}
}
export function parseAmount(amount){
 if(!validAmountText(amount)||!/[0-9]/.test(amount))return null;
 const n=Number(amount);return Number.isFinite(n)&&n>=0&&n<MAX_AMOUNT?n:null;
}
export function setAmount(state,value){return validAmountText(value)?{...state,amount:value}:state}
export function setBase(state,base){
 if(!known(base)||base===state.base)return state;
 const targets=state.targets.filter(x=>x!==base);
 return sanitizeFxState({...state,base,targets:targets.length?targets:[state.base]});
}
export function addTarget(state,code){
 return !known(code)||code===state.base||state.targets.includes(code)||state.targets.length>=MAX_TARGETS?state:{...state,targets:[...state.targets,code]}
}
export function removeTarget(state,code){return state.targets.length<=1?state:{...state,targets:state.targets.filter(x=>x!==code)}}
export function swapTarget(state,code){
 if(!state.targets.includes(code))return state;
 return sanitizeFxState({...state,base:code,targets:state.targets.map(x=>x===code?state.base:x)});
}
export function normalizeLatest(payload,base,now=Date.now()){
 if(!known(base)||!record(payload)||payload.result!=='success'||payload.base!==base||!sessions.has(payload.market_session)||
  !record(payload.rates)||!record(payload.effective_at)||!record(payload.sources)||!record(payload.stale))throw Error('Unexpected provider response.');
 const served=timestamp(payload.timestamp);
 if(served===null||served>now+5*60*1000||served<now-RETENTION)throw Error('Provider response timestamp is invalid.');
 const derived=new Set(Array.isArray(payload.derived_symbols)?payload.derived_symbols:[]);
 const unavailable=new Set(Array.isArray(payload.unavailable)?payload.unavailable:[]);
 const rates={};
 for(const [code,rate] of Object.entries(payload.rates)){
  const observed=timestamp(payload.effective_at[code]),source=payload.sources[code],stale=payload.stale[code];
  if(!known(code)||code===base||unavailable.has(code)||typeof rate!=='number'||!Number.isFinite(rate)||rate<=0||rate>1e12||
    observed===null||observed>served+60000||!sourceTypes.has(source)||typeof stale!=='boolean')continue;
  rates[code]={rate,observedAt:payload.effective_at[code],source,stale,derived:derived.has(code)};
 }
 if(!Object.keys(rates).length)throw Error('Provider returned no usable rates.');
 // This keyless feed is documented as delayed; a missing/invalid delay must
 // never cause the UI to imply a paid real-time rate.
 const delay=Number.isInteger(payload.delayed_minutes)&&payload.delayed_minutes>=15&&payload.delayed_minutes<=1440?payload.delayed_minutes:15;
 return {base,rates,session:payload.market_session,servedAt:payload.timestamp,retrievedAt:now,delayMinutes:delay};
}
function normalizeCache(x,now){
 if(!record(x)||!known(x.base)||!record(x.rates)||!sessions.has(x.session)||timestamp(x.servedAt)===null||
   !Number.isFinite(x.retrievedAt)||x.retrievedAt>now+60000||now-x.retrievedAt>RETENTION||!Number.isInteger(x.delayMinutes)||x.delayMinutes<15||x.delayMinutes>1440)return null;
 const rates={};
 for(const [code,q] of Object.entries(x.rates)){
  if(!known(code)||code===x.base||!record(q)||typeof q.rate!=='number'||!Number.isFinite(q.rate)||q.rate<=0||q.rate>1e12||
  timestamp(q.observedAt)===null||timestamp(q.observedAt)>timestamp(x.servedAt)+60000||!sourceTypes.has(q.source)||typeof q.stale!=='boolean'||typeof q.derived!=='boolean')continue;
  rates[code]={rate:q.rate,observedAt:q.observedAt,source:q.source,stale:q.stale,derived:q.derived};
 }
 return Object.keys(rates).length?{base:x.base,rates,session:x.session,servedAt:x.servedAt,retrievedAt:x.retrievedAt,delayMinutes:x.delayMinutes}:null;
}
let inMemoryCache=[];
export function readFxCache(base,now=Date.now(),storage=accessibleStorage()){
 let local=[];
 try{const raw=storage.getItem(FX_CACHE_KEY);if(raw&&raw.length<=180000){const data=JSON.parse(raw);if(data?.version===1&&Array.isArray(data.quotes))local=data.quotes.slice(0,5)}}catch{}
 return [...local,...inMemoryCache].map(x=>normalizeCache(x,now)).filter(x=>x&&x.base===base).sort((a,b)=>b.retrievedAt-a.retrievedAt)[0]||null;
}
export function saveFxCache(quote,now=Date.now(),storage=accessibleStorage()){
 let old=[];
 try{const raw=storage.getItem(FX_CACHE_KEY);if(raw&&raw.length<=180000){const data=JSON.parse(raw);if(data?.version===1&&Array.isArray(data.quotes))old=data.quotes.slice(0,5)}}catch{}
 const combined=[quote,...inMemoryCache,...old].map(x=>normalizeCache(x,now)).filter(Boolean).sort((a,b)=>b.retrievedAt-a.retrievedAt);
 const unique=[...new Map(combined.reverse().map(x=>[x.base,x])).values()].sort((a,b)=>b.retrievedAt-a.retrievedAt).slice(0,5);
 inMemoryCache=unique;
 try{storage.setItem(FX_CACHE_KEY,JSON.stringify({version:1,quotes:unique}))}catch{}
}
export function convertAmount(amount,rate){
 const n=parseAmount(amount);
 if(n===null||typeof rate!=='number'||!Number.isFinite(rate)||rate<=0)return null;
 const value=n*rate;
 return Number.isFinite(value)&&value<MAX_OUTPUT?value:null;
}
export function formatConverted(value,code){
 const minor=currencyByCode.get(code)?.minor??2;
 if(!Number.isFinite(value)||value<0)return '—';
 const digits=Math.max(minor,value>0&&value<1?Math.min(8,Math.max(minor,Math.ceil(-Math.log10(value))+2)):minor);
 if(value>0&&value<1e-8)return '< 0.00000001';
 return new Intl.NumberFormat('en-US',{minimumFractionDigits:minor,maximumFractionDigits:digits}).format(value);
}
export function formatRate(rate){
 return Number.isFinite(rate)&&rate>0?new Intl.NumberFormat('en-US',{maximumSignificantDigits:8,notation:rate<1e-7?'scientific':'standard'}).format(rate):'—';
}
export function retryAfter(value,now=Date.now()){
 const n=typeof value==='string'&&/^\d+$/.test(value.trim())?Number(value)*1000:Date.parse(value)-now;
 return now+Math.max(30000,Math.min(86400000,Number.isFinite(n)&&n>=0?n:60000));
}
export class FxRetryError extends Error {constructor(message,until){super(message);this.name='FxRetryError';this.until=until}}
let recent=[],retryUntil=0;
export function retryDeadline(storage=accessibleStorage(),now=Date.now()){
 let saved=0;try{saved=Number(storage.getItem(RETRY_KEY)||'0')}catch{}
 return Math.max(retryUntil,Number.isFinite(saved)&&saved<=now+86400000?saved:0);
}
function setRetry(until,storage){retryUntil=until;try{storage.setItem(RETRY_KEY,String(until))}catch{}}
async function admit(now,storage){
 const work=()=>{
  const existing=retryDeadline(storage,now);if(existing>now)throw new FxRetryError('Rate service is temporarily paused.',existing);
  let stored=[];try{const raw=storage.getItem(BUDGET_KEY);if(raw&&raw.length<2000){const x=JSON.parse(raw);if(Array.isArray(x))stored=x}}catch{}
  const all=[...new Set([...recent,...stored])].filter(t=>Number.isFinite(t)&&t<=now&&now-t<3600000).sort((a,b)=>a-b);
  const perMinute=all.filter(t=>now-t<60000);
  if(perMinute.length>=8||all.length>=90){
   const until=Math.max(now+1000,perMinute.length>=8?perMinute[0]+60000:0,all.length>=90?all[0]+3600000:0);
   throw new FxRetryError('Rate checks are paused briefly to stay within the free service limit.',until);
  }
  const ticket=all.includes(now)?now+0.001:now;recent=[...all,ticket];try{storage.setItem(BUDGET_KEY,JSON.stringify(recent))}catch{}
 };
 return globalThis.navigator?.locks?globalThis.navigator.locks.request('calcxg-fx-rate-budget-v1',work):work();
}
export async function fetchLatestRates(base,{signal,now=Date.now(),storage=accessibleStorage(),fetcher=globalThis.fetch}={}){
 if(!known(base))throw Error('Unsupported source currency.');
 if(signal?.aborted)throw new DOMException('Aborted','AbortError');
 await admit(now,storage);
 const controller=new AbortController(),cancel=()=>controller.abort();
 signal?.addEventListener('abort',cancel,{once:true});if(signal?.aborted)cancel();
 const timer=setTimeout(cancel,15000);
 try{
  const response=await fetcher(FX_PROVIDER+'/v1/latest/'+base,{signal:controller.signal,credentials:'omit',mode:'cors',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',headers:{Accept:'application/json'}});
  if(response.status===429){const until=retryAfter(response.headers.get('Retry-After'),Date.now());setRetry(until,storage);throw new FxRetryError('Rate service limit reached; next refresh is delayed.',until)}
  if(!response.ok)throw Error('Rate service is temporarily unavailable.');
  const raw=await response.text();if(raw.length>180000)throw Error('Unexpectedly large rate response.');
  return normalizeLatest(JSON.parse(raw),base,Date.now());
 } finally {clearTimeout(timer);signal?.removeEventListener('abort',cancel)}
}
