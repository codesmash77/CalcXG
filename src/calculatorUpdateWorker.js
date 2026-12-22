import { adoptCalculatorBuild,release } from './calculatorWriteGuard';
const valid=/^[a-f0-9]{12}$/;
export function askCalc(worker,message,timeout=8000){
 if(!worker)return Promise.resolve(null);
 return new Promise(resolve=>{const ch=new MessageChannel();let timer,done=false;const finish=v=>{if(done)return;done=true;clearTimeout(timer);ch.port1.close();resolve(v)};ch.port1.onmessage=e=>finish(e.data);timer=setTimeout(()=>finish(null),timeout);try{worker.postMessage(message,[ch.port2]);}catch{ch.port2.close();finish(null)}});
}
export async function calcWorkerBuild(worker){const reply=await askCalc(worker,{type:'calcxg-build-info'},4000);return valid.test(reply?.build??'')?reply.build:null;}
export async function activeCalculatorBuild(reg){const r=reg??await navigator.serviceWorker.getRegistration('/');if(r?.active?.state!=='activated')return null;const [a,c]=await Promise.all([calcWorkerBuild(r.active),calcWorkerBuild(navigator.serviceWorker.controller)]);return a&&a===c?a:null;}
export function registerCalculatorWorker(){
 if(!('serviceWorker'in navigator)||!import.meta.env.PROD)return;
 const adopt=async()=>{try{const r=await navigator.serviceWorker.getRegistration('/');if(r?.waiting||r?.installing)return;const build=await activeCalculatorBuild(r);if(build===release)await adoptCalculatorBuild(build);}catch{/* safe fallback */}};
 navigator.serviceWorker.addEventListener('controllerchange',()=>void adopt());
 void navigator.serviceWorker.register('/service-worker.js',{scope:'/',updateViaCache:'none'}).then(()=>adopt()).catch(()=>{});
}
