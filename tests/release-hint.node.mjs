import test from 'node:test';
import assert from 'node:assert/strict';
import {createReleaseHint,createWorkerDiscovery} from '../src/releaseHint.js';
const CURRENT='ed756055b40e',PREVIOUS='ff9de88f96c2',NEW='111111111111',NEWER='222222222222';
const validBuild=v=>typeof v==='string'&&/^[a-f0-9]{12}$/.test(v);
const makeHint=options=>createReleaseHint({endpoint:'/version.json',buildKey:'build',schema:1,validBuild,...options});
const makeDiscovery=options=>createWorkerDiscovery({validBuild,...options});
const d=(build=CURRENT,previous=PREVIOUS,schema=1)=>({build,previous,schema});
const res=(value=d(),etag='"abc"')=>new Response(JSON.stringify(value),{headers:{'Content-Type':'application/json; charset=utf-8',ETag:etag}});
test('exact descriptor cadence: immediate/conditional 304, focused 2s, unfocused 6s, no hidden/offline requests',async()=>{
 let time=0,visible=true,focused=true,calls=[],responses=[res(),new Response(null,{status:304}),new Response(null,{status:304})];
 const h=makeHint({now:()=>time,visible:()=>visible,focused:()=>focused,fetcher:async(url,opts)=>{calls.push({url,opts});return responses.shift()}});
 assert.deepEqual(await h.probe(),d());assert.equal(calls.length,1);assert.equal(calls[0].opts.credentials,'omit');assert.equal(calls[0].opts.cache,'no-store');assert.equal(calls[0].opts.redirect,'error');assert.equal(h.delay(),2000);
 time=1999;assert.deepEqual(await h.probe(),d());assert.equal(calls.length,1);
 time=2000;focused=false;assert.deepEqual(await h.probe(),d());assert.equal(calls.length,2);assert.equal(calls[1].opts.headers['If-None-Match'],'"abc"');assert.equal(h.delay(),6000);
 time=8000;visible=false;h.pause();assert.equal(await h.probe(),null);assert.equal(calls.length,2);
 visible=true;h.wake();assert.deepEqual(await h.probe(),d());assert.equal(calls.length,3);
});
test('cold 304, wrong MIME, schema, oversize, malformed or extra fields fail closed; bounded backoff and recovery',async()=>{
 let time=0,calls=0;const responses=[new Response(null,{status:304}),new Response('{}',{headers:{'Content-Type':'text/html'}}),res(d(NEW,CURRENT,2)),res({...d(),unexpected:'x'}),new Response('x'.repeat(513),{headers:{'Content-Type':'application/json'}}),res(d(NEW,CURRENT),'"ok"')];
 const h=makeHint({now:()=>time,visible:()=>true,focused:()=>true,fetcher:async()=>{calls++;return responses.shift()}});
 for(const delay of [2000,4000,8000,16000,30000]){assert.equal(await h.probe(),null);assert.equal(h.delay(),delay);time+=delay-1;assert.equal(await h.probe(),null);time++;}
 assert.equal(calls,5);assert.deepEqual(await h.probe(),d(NEW,CURRENT));assert.equal(h.delay(),2000);
});
test('one in-flight fetch, hidden abort/late response cannot authorize update, then fresh resume',async()=>{
 let time=0,visible=true,resolve,calls=0,signal;const h=makeHint({now:()=>time,visible:()=>visible,focused:()=>true,fetcher:(_url,o)=>{calls++;signal=o.signal;return new Promise(r=>resolve=r)}});
 const a=h.probe(),b=h.probe({force:true});assert.equal(a,b);await Promise.resolve();assert.equal(calls,1);
 visible=false;h.pause();assert(signal.aborted);resolve(res(d(NEW,CURRENT)));assert.equal(await a,null);assert.equal(await h.probe(),null);
 visible=true;h.wake();const c=h.probe();await Promise.resolve();assert.equal(calls,2);resolve(res());assert.deepEqual(await c,d());assert.equal(h.delay(),2000);
});
test('unchanged never worker.update; changed target one request, no overlap, bounded same-target retry and manual',async()=>{
 let time=0,calls=0,finish;const w=makeDiscovery({currentBuild:CURRENT,now:()=>time,update:()=>{calls++;return new Promise(r=>finish=r)}});
 assert.equal(w.request(CURRENT),null);assert.equal(w.request('bad'),null);
 const a=w.request(NEW),b=w.request(NEWER);assert.equal(a,b);await Promise.resolve();assert.equal(calls,1);finish();await a;
 time=29999;assert.equal(w.request(NEW),null);time=30000;const c=w.request(NEW);await Promise.resolve();assert.equal(calls,2);finish();await c;
 const manual=w.request(CURRENT,{manual:true});await Promise.resolve();assert.equal(calls,3);finish();await manual;
});
