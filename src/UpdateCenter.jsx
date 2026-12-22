import React,{useEffect,useRef,useState} from 'react';
import './UpdateCenter.css';
const EVENT='APP_COUNT_WINDOWS_FOR_UPDATE_V1';
const release=typeof __PERSONAL_RELEASE__==='string'?__PERSONAL_RELEASE__:'development';
const marker='app.update-request.v1';
const initialText='Check for a newer offline version. Updating never clears your saved data.';
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function settle(worker){
 if(!worker)return;
 for(let i=0;i<150&&worker.state==='installing';i++)await sleep(100);
}
async function checkWorker(reg){
 if(reg.waiting&&navigator.serviceWorker.controller)return reg.waiting;
 if(navigator.onLine===false)throw Error('You’re offline. Connect to check for a new version.');
 await reg.update();
 await settle(reg.installing);
 if(reg.waiting&&navigator.serviceWorker.controller)return reg.waiting;
 if(reg.installing)throw Error('The update is still downloading. Check again shortly.');
 if(!navigator.serviceWorker.controller)throw Error('Offline app setup is finishing. Reload once while online, then check again.');
 return null;
}
function countWindows(worker){
 return new Promise(resolve=>{
  const channel=new MessageChannel();
  const done=value=>{clearTimeout(timer);channel.port1.close();resolve(Number.isInteger(value)&&value>0?value:null);};
  const timer=setTimeout(()=>done(null),1000);
  channel.port1.onmessage=e=>done(e.data?.count);
  try{worker.postMessage({type:EVENT},[channel.port2]);}catch{done(null);}
 });
}
function requestedRelease(){try{return localStorage.getItem(marker);}catch{return null;}}
function noteRequest(){try{localStorage.setItem(marker,release);}catch{/* Update still installs naturally. */}}
function clearRequest(){try{localStorage.removeItem(marker);}catch{/* No saved app data changed. */}}
export function UpdateCenter({beforeReload,availableHint=false,triggerClass=''}) {
 const dialog=useRef(null),trigger=useRef(null),busyRef=useRef(false);
 const [waiting,setWaiting]=useState(false),[phase,setPhase]=useState('idle'),[message,setMessage]=useState(initialText);
 const staged=useRef(false),priorController=useRef(null);
 const status=(next,text)=>{setPhase(next);setMessage(text);};
 useEffect(()=>{
  if(!('serviceWorker' in navigator))return;
  let stopped=false,registration,observed;
  const update=()=>{
   if(stopped||!registration)return;
   const hasWaiting=Boolean(registration.waiting&&navigator.serviceWorker.controller);setWaiting(hasWaiting);
   if(staged.current&&priorController.current&&navigator.serviceWorker.controller&&navigator.serviceWorker.controller!==priorController.current){
    status('reload','A newer worker became active. Reload to use its version. Saved data remains untouched.');
   }else if(!staged.current&&requestedRelease()&&requestedRelease()!==release&&registration.active?.state==='activated'&&navigator.serviceWorker.controller){
    clearRequest();status('updated','Update installed. You’re using the new build. Your saved data stays in this browser.');
   }
  };
  const observe=()=>{observed?.removeEventListener('statechange',update);observed=registration?.installing;observed?.addEventListener('statechange',update);update();};
  navigator.serviceWorker.getRegistration().then(reg=>{if(stopped||!reg)return;registration=reg;reg.addEventListener('updatefound',observe);observe();}).catch(()=>{});
  navigator.serviceWorker.addEventListener('controllerchange',update);
  return()=>{stopped=true;registration?.removeEventListener('updatefound',observe);observed?.removeEventListener('statechange',update);navigator.serviceWorker.removeEventListener('controllerchange',update);};
 },[]);
 useEffect(()=>{if(availableHint&&!staged.current)setWaiting(true);},[availableHint]);
 const open=async()=>{
  if(dialog.current?.open)return;dialog.current?.showModal();
  if(staged.current||phase==='updated')return;
  if('serviceWorker' in navigator){
   try{const reg=await navigator.serviceWorker.getRegistration();const available=Boolean(reg?.waiting&&navigator.serviceWorker.controller);setWaiting(available);if(available)status('waiting','A newer version has downloaded. Finish or save active work, then choose Install update.');}
   catch{status('idle','Could not read the offline app registration. Try Check for updates.');}
  }else status('idle','This browser does not support offline app updates. Reload while online to fetch the website.');
 };
 const check=async()=>{
  if(busyRef.current)return;busyRef.current=true;status('checking','Checking for a new version…');
  try{
   const reg=await navigator.serviceWorker?.getRegistration();if(!reg)throw Error('Offline app registration is not ready. Reload once online.');
   const worker=await checkWorker(reg);setWaiting(Boolean(worker));
   status(worker?'waiting':'checked',worker?'A newer version is downloaded and waiting. Choose Install update.':'No waiting update found. You can reload the current app if needed.');
  }catch(error){status('idle',error?.message||'Could not check for an update. Try again online.');}
  finally{busyRef.current=false;}
 };
 const install=async()=>{
  if(busyRef.current||staged.current)return;busyRef.current=true;status('checking','Verifying saved work and checking open app windows…');
  try{
   await beforeReload?.();
   const reg=await navigator.serviceWorker?.getRegistration();
   if(!reg?.waiting||!navigator.serviceWorker.controller)throw Error('No waiting update is available. Check for updates first.');
   priorController.current=navigator.serviceWorker.controller;
   const count=await countWindows(reg.waiting);noteRequest();staged.current=true;
   status('staged',(count&&count>1?'There are '+count+' app windows open. ':'')+'The update is downloaded and ready to install. Close every app tab and installed window, including this one, then reopen. The new version activates only after the old windows close.');
  }catch(error){status('waiting',error?.message||'Could not prepare the update. Finish current work and try again.');}
  finally{busyRef.current=false;}
 };
 const reload=async()=>{
  if(busyRef.current)return;busyRef.current=true;
  try{if(!staged.current)await beforeReload?.();location.reload();}
  catch(error){status(waiting?'waiting':'idle',error?.message||'Save current work before reloading.');busyRef.current=false;}
 };
 const cancelStage=()=>{staged.current=false;clearRequest();status('waiting','Installation is not forced. The downloaded update remains waiting until all app windows close.');};
 const locked=phase==='checking'||phase==='staged'||phase==='reload';
 const close=()=>{if(!locked)dialog.current?.close();};
 return <>
  <button type="button" className={triggerClass} ref={trigger} onClick={open} aria-haspopup="dialog">{waiting?'Updates available':'Updates'}</button>
  <dialog className="safe-update-dialog" ref={dialog} aria-label="App updates" onCancel={e=>{if(locked)e.preventDefault();}} onClose={()=>trigger.current?.focus({preventScroll:true})}>
   <header><h2>App updates</h2>{!locked&&<button type="button" onClick={close}>Close</button>}</header>
   <p className="safe-update-version">Build {release}</p>
   <p className="safe-update-status" role="status" aria-live="polite">{message}</p>
   <div className="safe-update-actions">
    {!staged.current&&<button type="button" onClick={check} disabled={locked}>Check for updates</button>}
    {!staged.current&&waiting&&<button type="button" onClick={install} disabled={locked}>Install update</button>}
    {phase==='staged'&&<button type="button" onClick={cancelStage}>Cancel installation guidance</button>}
    {(phase==='reload'||(!staged.current&&!waiting&&!locked))&&<button type="button" onClick={reload}>{phase==='reload'||phase==='updated'?'Reload':'Reload current app'}</button>}
   </div>
   <p className="safe-update-note">Keep all saved browser data. A downloaded update never replaces an older open window. Closing every app window protects drafts and offline files.</p>
  </dialog>
 </>;
}
