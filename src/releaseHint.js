// A descriptor is a tiny discovery hint, never authority to adopt a worker.
// Its schema is exact; the existing verified preflight, saved-state and
// single-window handoff remain the only reload path.
export function createReleaseHint({endpoint,buildKey,schema,validBuild,fetcher=fetch,now=Date.now,visible,focused,timeout=6500}){
 const validDescriptor=d=>d&&Object.getPrototypeOf(d)===Object.prototype&&Object.keys(d).length===3&&validBuild(d[buildKey])&&validBuild(d.previous)&&d[buildKey]!==d.previous&&d.schema===schema;
 let cached=null,etag=null,current=null,controller=null,pending=null,due=0,failures=0,epoch=0;
 const cadence=()=>focused()?2000:6000;
 const validator=value=>typeof value==='string'&&value.length<=160&&/^(?:W\/)?"[^"\x00-\x1f\x7f]+"$/.test(value)?value:null;
 const wake=()=>{due=0;};
 const pause=()=>{epoch++;controller?.abort();due=0;current=null;};
 const delay=()=>Math.max(250,due-now());
 async function body(response){
  const length=response.headers.get('content-length');
  if(length!==null&&(!/^\d+$/.test(length)||Number(length)>512))throw Error('Oversize release hint');
  const reader=response.body?.getReader();
  if(!reader){const raw=await response.text();if(new TextEncoder().encode(raw).length>512)throw Error('Oversize release hint');return raw;}
  let size=0;const chunks=[];
  try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>512)throw Error('Oversize release hint');chunks.push(value);}}
  catch(e){void reader.cancel().catch(()=>{});throw e}finally{reader.releaseLock()}
  const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}return new TextDecoder('utf-8',{fatal:true}).decode(bytes);
 }
 function probe({force=false}={}){
  if(!visible())return Promise.resolve(null);
  if(pending)return pending;
  if(!force&&now()<due)return Promise.resolve(current);
  const started=now(),generation=epoch,abort=new AbortController();controller=abort;
  const timer=setTimeout(()=>abort.abort(),timeout);
  pending=(async()=>{
   try{
    const headers=etag&&cached?{'If-None-Match':etag}:{};
    const r=await Promise.resolve().then(()=>fetcher(endpoint,{cache:'no-store',redirect:'error',credentials:'omit',headers,signal:abort.signal}));
    let next,newETag;
    if(r.status===304){if(!etag||!cached)throw Error('Unvalidated release hint');next=cached;newETag=etag;}
    else{
     if(r.status!==200||!/^application\/json(?:\s*;|$)/i.test(r.headers.get('content-type')||''))throw Error('Invalid release hint response');
     next=JSON.parse(await body(r));if(!validDescriptor(next))throw Error('Invalid release hint descriptor');newETag=validator(r.headers.get('etag'));
    }
    if(abort.signal.aborted||generation!==epoch||!visible())return null;
    cached=current=Object.freeze({[buildKey]:next[buildKey],previous:next.previous,schema:next.schema});etag=newETag;failures=0;due=Math.max(started+cadence(),now()+250);return current;
   }catch{
    if(generation===epoch&&visible()){current=null;failures=Math.min(failures+1,5);due=now()+Math.min(30000,2000*2**(failures-1));}return null;
   }finally{clearTimeout(timer);if(controller===abort)controller=null;pending=null;}
  })();return pending;
 }
 return {probe,wake,pause,delay};
}
// The browser worker request stays in-flight until it really settles, even
// after the UI has resumed checking. Same descriptor never causes a hot loop.
export function createWorkerDiscovery({update,now=Date.now,currentBuild,validBuild}){
 let pending=null,lastTarget=null,lastAt=-Infinity;
 return {request(target,{manual=false}={}){
  if(pending)return pending;
  if(!manual&&(!validBuild(target)||target===currentBuild||target===lastTarget&&now()-lastAt<30000))return null;
  lastTarget=target;lastAt=now();pending=Promise.resolve().then(update).catch(()=>null).finally(()=>{pending=null});return pending;
 }};
}

