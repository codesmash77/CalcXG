// Guard shared history across compatible current-tab updates. Legacy Workbox
// windows must close naturally once before this generation protocol is active.
import {calculatorStorageKey,saveCalculator} from './calculatorStorage';
export const release=typeof __PERSONAL_RELEASE__==='string'?__PERSONAL_RELEASE__:'development';
const EPOCH='calcxg.write-generation.v1',valid=/^[a-f0-9]{12}$/;
function decode(raw){if(!raw)return null;try{const x=JSON.parse(raw);if(valid.test(x?.build??'')&&['active','pending'].includes(x?.phase)&&(x.phase==='active'||valid.test(x.previous??'')))return x;}catch{}return null;}
function epoch(){return decode(localStorage.getItem(EPOCH));}
function put(value){localStorage.setItem(EPOCH,JSON.stringify(value));}
function writable(){try{const raw=localStorage.getItem(EPOCH),e=decode(raw);return !raw||e?.phase==='active'&&e.build===release;}catch{return false;}}
export function canForceCalculator(){try{return Boolean(navigator.locks&&localStorage.getItem(calculatorStorageKey)!==undefined);}catch{return false;}}
export function saveCalculatorProtected(history,angle,expected,memory,memoryExact,memoryApproximate){
 const write=()=>writable()?saveCalculator(history,angle,expected,memory,memoryExact,memoryApproximate):{ok:false,reason:'stale'};
 // Older browsers retain the original synchronous compare-and-save behavior
 // but are not eligible for forced multi-window activation without Web Locks.
 try{return navigator.locks?navigator.locks.request('calcxg-history-write-v1',write).catch(()=>({ok:false,reason:'unavailable'})):write();}catch{return {ok:false,reason:'unavailable'};}
}
export async function adoptCalculatorBuild(build){
 if(build!==release||!valid.test(build))return false;
 try{const work=()=>{const e=epoch();if(e?.phase==='pending'&&e.build!==release)return false;put({phase:'active',build:release});return true;};return navigator.locks?await navigator.locks.request('calcxg-history-write-v1',work):work();}catch{return false;}
}
export async function reserveCalcGeneration(target,expected){
 if(!valid.test(target)||target===release||!canForceCalculator())return false;
 try{return await navigator.locks.request('calcxg-history-write-v1',()=>{
  if(!writable()||localStorage.getItem(calculatorStorageKey)!==expected)return false;
  put({phase:'pending',build:target,previous:release});return epoch()?.build===target;
 });}catch{return false;}
}
export async function cancelCalcGeneration(target,active){
 if(active!==release||!canForceCalculator())return false;
 try{return await navigator.locks.request('calcxg-history-write-v1',()=>{
  const e=epoch();if(e?.phase!=='pending'||e.build!==target||e.previous!==release)return false;put({phase:'active',build:release});return true;
 });}catch{return false;}
}
export const isCalcGenerationWritable=writable;
export const calcGenerationKey=EPOCH;
