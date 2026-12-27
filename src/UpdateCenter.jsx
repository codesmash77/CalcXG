import React,{useEffect,useRef,useState} from 'react';
import { askCalc,activeCalculatorBuild,calcWorkerBuild } from './calculatorUpdateWorker';
import { release,canForceCalculator,reserveCalcGeneration,cancelCalcGeneration } from './calculatorWriteGuard';
import './UpdateCenter.css';
import {tryAutomaticUpdate,getPublishedDescriptor} from './automaticUpdate';
import {createReleaseHint,createWorkerDiscovery} from './releaseHint';
const initial='Updates are checked automatically while CalcXG is visible and online. An unfinished calculation is protected; saved history stays here.';
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const valid=/^[a-f0-9]{12}$/;
function blocked(reason){
 if(reason==='legacy')return 'This earlier offline cache must install the compatible updater normally once. Finish or copy your work, close all CalcXG windows, then reopen.';
 if(reason==='cohort-retained')return 'The waiting release uses the older updater. Check again when the compatible multi-generation update is available.';
 if(reason==='capacity')return 'The verified offline generation limit was reached. Save current work and reopen CalcXG normally once to retire unused older caches.';
 if(reason==='stale-window')return 'This window uses an older release. Open or reload a clean calculator window using the current release, then check again.';
 if(reason==='windows')return 'The current app window could not be safely identified. Check again from CalcXG.';
 return 'Safe Force update could not be verified. Finish or copy current work, close every CalcXG window, then reopen normally.';
}
export function UpdateCenter({beforeReload,autoReady=false,prepareAutoReload,availableHint=false,triggerClass='',triggerContent}) {
 const dialog=useRef(null),trigger=useRef(null),manual=useRef(null),busyRef=useRef(false),candidate=useRef(null),forceTarget=useRef(null),prepared=useRef(false);
 const [waiting,setWaiting]=useState(false),[forceReady,setForceReady]=useState(false),[phase,setPhase]=useState('idle'),[message,setMessage]=useState(initial),[busy,setBusy]=useState(false);
 const status=(p,text)=>{setPhase(p);setMessage(text)};
 const start=()=>{if(busyRef.current)return false;busyRef.current=true;setBusy(true);return true;};
 const stop=()=>{busyRef.current=false;setBusy(false);};
 const latest=useRef(null);latest.current={beforeReload,prepareAutoReload,autoReady};
 const automatic=useRef(null);
 automatic.current=async descriptor=>{
  const state=latest.current;
  if(!state.autoReady||!state.prepareAutoReload||document.querySelector('dialog[open]')||document.visibilityState!=='visible'||!navigator.onLine||!start())return;
  try{await tryAutomaticUpdate({
    eligible:()=>Boolean(latest.current.autoReady&&!document.querySelector('dialog[open]')&&document.visibilityState==='visible'&&navigator.onLine),
    before:()=>latest.current.beforeReload(),
    prepare:(target,options)=>latest.current.prepareAutoReload(target,options),
    status:text=>setMessage(text)
  },descriptor);}finally{stop();}
 };
 const wakeAuto=useRef(()=>{}),workerHint=useRef(null);
 useEffect(()=>{
  if(!('serviceWorker'in navigator))return;
  let timer=0,due=Infinity,disposed=false,suspended=false,running=false,descriptor=null,registration=null;
  const TICK=2500,visible=()=>!disposed&&!suspended&&document.visibilityState==='visible'&&navigator.onLine;
  const validBuild=v=>typeof v==='string'&&valid.test(v);
  const hints=createReleaseHint({endpoint:'/version.json',buildKey:'build',schema:1,validBuild,visible,focused:()=>document.hasFocus()});
  const discovery=createWorkerDiscovery({currentBuild:release,validBuild,update:()=>visible()?registration?.update():null});
  workerHint.current=(target,r,options)=>{registration=r;return discovery.request(target,options)};
  const clear=()=>{clearTimeout(timer);timer=0;due=Infinity;};
  const schedule=(ms=0)=>{if(!visible()){clear();return;}const at=Date.now()+ms;if(timer&&due<=at)return;clear();due=at;timer=setTimeout(()=>{timer=0;due=Infinity;void tick()},ms);};
  async function tick(){if(!visible())return;if(running||busyRef.current){schedule(TICK);return;}running=true;try{
   descriptor=await hints.probe();if(!visible())return;
   if(descriptor?.build&&descriptor.build!==release){const reg=await navigator.serviceWorker.getRegistration('/');if(!visible())return;
    if(reg&&!reg.installing&&(!reg.waiting||await calcWorkerBuild(reg.waiting)!==descriptor.build)&&visible())void workerHint.current?.(descriptor.build,reg,{manual:false});
    if(reg?.waiting)setWaiting(true);}
   if(visible()&&descriptor?.schema===1&&descriptor.previous===release)await automatic.current?.(descriptor);
  }catch{/* explicit check remains available */}finally{running=false;if(visible())schedule(hints.delay());}}
  const wake=()=>{if(visible())schedule();else{hints.pause();descriptor=null;clear()}};wakeAuto.current=wake;
  const wakeHint=()=>{hints.wake();wake()};
  const pageHide=()=>{suspended=true;wake()},pageShow=()=>{suspended=false;wakeHint()};
  for(const event of ['focus','online'])window.addEventListener(event,wakeHint);window.addEventListener('offline',wake);window.addEventListener('pagehide',pageHide);window.addEventListener('pageshow',pageShow);document.addEventListener('visibilitychange',wakeHint);document.addEventListener('close',wake,true);navigator.serviceWorker.addEventListener('controllerchange',wake);wakeHint();
  return()=>{disposed=true;hints.pause();clear();wakeAuto.current=()=>{};workerHint.current=null;for(const event of ['focus','online'])window.removeEventListener(event,wakeHint);window.removeEventListener('offline',wake);window.removeEventListener('pagehide',pageHide);window.removeEventListener('pageshow',pageShow);document.removeEventListener('visibilitychange',wakeHint);document.removeEventListener('close',wake,true);navigator.serviceWorker.removeEventListener('controllerchange',wake);};
 },[]);
 useEffect(()=>{if(autoReady)wakeAuto.current();},[autoReady]);

 async function prove(target){
  if(!valid.test(target??''))return false;
  const r=await navigator.serviceWorker.getRegistration('/');
  if(!r||r.waiting||r.installing||r.active?.state!=='activated'||await activeCalculatorBuild(r)!==target)return false;
  setWaiting(false);setForceReady(false);candidate.current=null;
  status(prepared.current?'reload':'external',prepared.current?'Verified update active. Reload only this calculator window. Other open calculators keep their old view.':'A newer verified release is active. Reload this window when ready; any unfinished calculation is protected.');
  return true;
 }
 useEffect(()=>{
  if(!('serviceWorker'in navigator))return;
  const inspect=async()=>{try{const r=await navigator.serviceWorker.getRegistration('/');if(forceTarget.current){await prove(forceTarget.current);return;}if(r?.waiting){setWaiting(true);return;}if(r?.installing)return;const a=await activeCalculatorBuild(r);if(a&&a!==release)await prove(a);}catch{/* explicit check handles */}};
  const change=()=>{void inspect();navigator.serviceWorker.controller?.addEventListener('statechange',()=>void inspect(),{once:true});};
  void inspect();navigator.serviceWorker.addEventListener('controllerchange',change);
  return()=>navigator.serviceWorker.removeEventListener('controllerchange',change);
 },[]);
 useEffect(()=>{if(availableHint)setWaiting(true);},[availableHint]);
 const open=()=>{if(!dialog.current?.open){if(manual.current&&!prepared.current)manual.current.open=false;dialog.current?.showModal();}};
 const check=async()=>{
  if(!start())return;setForceReady(false);candidate.current=null;status('checking','Checking for a new verified version…');
  try{
   if(!navigator.onLine)throw Error('You’re offline. Connect to check for an update.');
   const data=await getPublishedDescriptor();if(!valid.test(data?.build??'')||data.schema!==1)throw Error('Could not verify the published version.');
   const target=data.build,r=await navigator.serviceWorker?.getRegistration('/');
   if(!r)throw Error('Offline registration is not ready. Reopen once online.');
   if(target!==release&&await prove(target))return;
   await Promise.race([(workerHint.current?workerHint.current(target,r,{manual:true}):r.update().catch(()=>{}))??Promise.resolve(),wait(20000)]);
   for(let i=0;i<50&&(r.installing||!r.waiting);i++){if(!r.waiting&&!r.installing&&target!==release&&await prove(target))return;if(i>2&&!r.installing&&!r.waiting)break;await wait(500);}
   if(target!==release&&await prove(target))return;
   const worker=r.waiting;setWaiting(!!worker);
   if(!worker){status('checked',target===release?'You have the latest published version.':'The new version is not yet verified. Check again shortly.');return;}
   const reply=await askCalc(worker,{type:'calcxg-update-preflight',activeBuild:release},18000);
   if(worker!==r.waiting||reply?.build!==target){status('waiting','An update is waiting. Close all CalcXG windows after saving, or check again for Force availability.');return;}
   if(!reply.canInstall){status('waiting',blocked(reply.reason));return;}
   if(!canForceCalculator()){status('waiting','This browser cannot coordinate shared history writes for Force update. Finish work and activate normally.');return;}
   candidate.current={worker,build:target};setForceReady(true);status('waiting','Verified update downloaded. Force update only this calculator window, or install normally. Other calculator windows keep their exact older view.');
  }catch(e){status('idle',e.message||'Could not check updates. Saved history is unchanged.');}
  finally{stop();}
 };
 const install=async()=>{
  if(!start())return;try{await beforeReload?.();status('staged','Update verified and waiting. Finish or copy calculations, close every app tab and installed window, then reopen online. No saved data is erased.');}
  catch(e){status('waiting',e.message||'Finish current work and try again.');}finally{stop();}
 };
 const force=async()=>{
  if(!start())return;
  try{
   const expected=await beforeReload?.();
   const r=await navigator.serviceWorker.getRegistration('/'),next=candidate.current;
   if(!next||r?.waiting!==next.worker)throw Error('The waiting release changed. Check for updates again.');
   const reply=await askCalc(next.worker,{type:'calcxg-update-preflight',activeBuild:release},18000);
   if(reply?.build!==next.build||!reply.canInstall)throw Error(blocked(reply?.reason));
   const finalExpected=await beforeReload?.();if(finalExpected!==expected)throw Error('Saved history changed. Check again.');
   if(!confirm('Force update only this calculator window? There is no unfinished calculation here. Saved history stays on this device, and other windows keep their exact older views.'))return;
   if(!await reserveCalcGeneration(next.build,expected))throw Error('Could not safely reserve shared history writes. Copy results and use the normal update path.');
   prepared.current=true;forceTarget.current=next.build;status('activating','Verifying and activating the new calculator. Do not reload until confirmed.');
   const answer=await askCalc(next.worker,{type:'calcxg-install-explicit-v2',revision:next.build,activeBuild:release,confirmed:true},22000);
   if(answer?.accepted===false){await cancelCalcGeneration(next.build,await activeCalculatorBuild());prepared.current=false;forceTarget.current=null;throw Error(blocked(answer.reason));}
   status('activating',answer?.accepted?'Force update accepted. Waiting for browser activation of the verified version…':'Force reply pending. Waiting for verified activation…');
   for(let i=0;i<55;i++){if(await prove(next.build))return;await wait(1000);}
   status('unconfirmed','Activation is not confirmed yet. Check activation again or safely close all windows. Saved history stays protected.');
  }catch(e){status(prepared.current?'unconfirmed':'waiting',e.message||'Activation is not confirmed.');}
  finally{stop();}
 };
 const recheck=async()=>{if(!forceTarget.current||!start())return;try{if(!await prove(forceTarget.current))status('unconfirmed','The new active version is still unconfirmed; keep this window open and check again.');}finally{stop();}};
 const reload=async()=>{
  if(!start())return;
  try{
   if(!prepared.current)await beforeReload?.();
   const r=await navigator.serviceWorker?.getRegistration('/');
   if(r?.waiting||r?.installing)throw Error('The update is waiting. Use Force if available, or close every window and reopen.');
   if(forceTarget.current&&await activeCalculatorBuild(r)!==forceTarget.current)throw Error('The new active version is unconfirmed. Check activation again.');
   if(!confirm('Reload this calculator window? Saved history remains on this device.'))return;
   const url=new URL(location.href);url.searchParams.set('__calc_refresh',Array.from(crypto.getRandomValues(new Uint8Array(8)),x=>x.toString(16).padStart(2,'0')).join(''));location.replace(url.href);
  }catch(e){status(prepared.current?'unconfirmed':waiting?'waiting':'idle',e.message||'Save work before reloading.');}
  finally{stop();}
 };
 const locked=busy||prepared.current;
 const close=()=>{if(!locked)dialog.current?.close();};
 return <>
  <button type="button" className={triggerClass} ref={trigger} onClick={open} aria-haspopup="dialog" aria-label={waiting?'Updates available':'Updates'} title={waiting?'An update is ready':'Check app updates'} data-update-pending={waiting || undefined}>{triggerContent?triggerContent({waiting}):waiting?'Updates available':'Updates'}</button>
  <dialog className="safe-update-dialog" ref={dialog} aria-label="App updates" onCancel={e=>{if(locked)e.preventDefault();}} onClose={()=>trigger.current?.focus({preventScroll:true})}>
   <header><h2>App updates</h2>{!locked&&<button type="button" onClick={close}>Close</button>}</header>
   <p className="safe-update-status" role="status" aria-live="polite">{message===initial?'Updates are checked automatically. Unfinished calculations and saved history are protected.':message}</p>
   <details className="safe-update-manual" ref={manual}>
    <summary>Manual update controls</summary>
    <p className="safe-update-version">Build {release}</p>
    <div className="safe-update-actions">
    {!prepared.current&&<button type="button" onClick={check} disabled={busy}>Check for updates</button>}
    {!prepared.current&&waiting&&<button type="button" onClick={install} disabled={busy}>Install update</button>}
    {!prepared.current&&forceReady&&<button type="button" onClick={force} disabled={busy}>Force update</button>}
    {phase==='staged'&&<button type="button" onClick={()=>status('waiting','Installation is not forced. The verified update remains waiting.')}>Cancel installation guidance</button>}
    {phase==='unconfirmed'&&prepared.current&&<button type="button" onClick={recheck} disabled={busy}>Check activation again</button>}
    {(phase==='reload'||phase==='external'||(!prepared.current&&!waiting&&!busy))&&<button type="button" onClick={reload} disabled={busy}>{phase==='reload'||phase==='external'?'Reload':'Reload current app'}</button>}
   </div>
   <p className="safe-update-note">Keep all saved browser data. Clean visible windows update automatically; compatible Force updates preserve older windows and block stale history writes. Closing all windows is needed only for legacy caches or the verified generation limit.</p>
   </details>
  </dialog>
 </>;
}
