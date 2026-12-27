import {afterEach,expect,test} from 'vitest';
import {encodeResume,readResume,saveResume,consumeResume,AUTO_RESUME_KEY} from './automaticUpdate';
const build='abcde1234567',nonce='0123456789abcdef';
afterEach(()=>{sessionStorage.clear();history.replaceState(null,'','/')});
test('validated fresh auto resume preserves exact chained precision, visual and scientific settings',()=>{
 const snapshot=encodeResume(build,{expression:'0.33333333333333*',isResult:false,continued:{display:'0.33333333333333',precise:1/3},scientific:true,look:'iris',tone:'light',motion:'on',scroll:432});
 expect(snapshot.continued.precise).toBe(1/3);expect(saveResume({...snapshot,nonce})).toBe(true);history.replaceState(null,'','/?__calc_refresh='+nonce);
 expect(readResume(build)).toMatchObject({expression:'0.33333333333333*',scientific:true,look:'iris',tone:'light',motion:'on',scroll:432,continued:{precise:1/3}});
 consumeResume();expect(readResume(build)).toBeNull();
});
test('rejects malformed snapshots and expired no-nonce restores without touching saved history',()=>{
 localStorage.setItem('calcxg.settings.v1','{"version":1,"history":[]}');
 expect(encodeResume(build,{expression:'<script>x</script>'})).toBeNull();
 expect(encodeResume(build,{expression:'foo',isResult:true})).toBeNull();
 const valid=encodeResume(build,{expression:'7+',scientific:false});saveResume({...valid,nonce});
 expect(readResume(build)).toBeNull();
 history.replaceState(null,'','/?__calc_refresh='+nonce);sessionStorage.setItem(AUTO_RESUME_KEY,JSON.stringify({...valid,nonce,created:Date.now()-180000}));
 expect(readResume(build)).toBeNull();expect(localStorage.getItem('calcxg.settings.v1')).toBe('{"version":1,"history":[]}');localStorage.clear();
});
test('preserves currency mode and sanitized local conversion preferences during validated successor resume',()=>{
 const r=encodeResume(build,{expression:'12',isResult:true,currencyMode:true,currency:{amount:'10.25',base:'AED',targets:['USD','EUR','USD','AED']}});
 expect(r.currencyMode).toBe(true);expect(r.currency).toEqual({amount:'10.25',base:'AED',targets:['USD','EUR']});
 const corrupted=encodeResume(build,{expression:'',currencyMode:true,currency:{amount:'<script>',base:'invalid',targets:['USD','XXX']}});
 expect(corrupted.currency).toEqual({amount:'1',base:'USD',targets:['AED']});
});

import {vi} from 'vitest';
import {getPublished,latestVisibleSnapshot} from './automaticUpdate';
afterEach(()=>{vi.restoreAllMocks();vi.unstubAllGlobals();vi.useRealTimers()});
const published={build,previous:'123456789abc',schema:1},jsonResponse=value=>new Response(typeof value==='string'?value:JSON.stringify(value),{headers:{'Content-Type':'application/json'}});
test('bounded manifest accepts only an exact string release/schema and rejects oversized/malformed or wrong MIME responses',async()=>{
 vi.spyOn(document,'visibilityState','get').mockReturnValue('visible');vi.spyOn(navigator,'onLine','get').mockReturnValue(true);
 const fetch=vi.fn().mockResolvedValueOnce(jsonResponse(published)).mockResolvedValueOnce(jsonResponse({...published,build:[build]})).mockResolvedValueOnce(jsonResponse(' '.repeat(513)+JSON.stringify(published))).mockResolvedValueOnce(jsonResponse('invalid')).mockResolvedValueOnce(jsonResponse({...published,schema:2})).mockResolvedValueOnce(new Response(JSON.stringify(published),{headers:{'Content-Type':'text/html'}}));
 vi.stubGlobal('fetch',fetch);
 expect(await getPublished()).toBe(build);
 expect(await getPublished()).toBeNull();
 expect(await getPublished()).toBeNull();
 expect(await getPublished()).toBeNull();
 expect(await getPublished()).toBeNull();
 expect(await getPublished()).toBeNull();
 expect(fetch.mock.calls[0][1]).toMatchObject({cache:'no-store',credentials:'omit',redirect:'error'});
});
test('stalled manifest terminates at eight seconds and later checks can succeed',async()=>{
 vi.useFakeTimers();vi.spyOn(document,'visibilityState','get').mockReturnValue('visible');vi.spyOn(navigator,'onLine','get').mockReturnValue(true);
 const fetch=vi.fn().mockImplementationOnce((url,{signal})=>new Promise((resolve,reject)=>signal.addEventListener('abort',()=>reject(new DOMException('Aborted','AbortError')),{once:true}))).mockResolvedValueOnce(jsonResponse(published));
 vi.stubGlobal('fetch',fetch);const request=getPublished();
 await vi.advanceTimersByTimeAsync(8000);expect(await request).toBeNull();
 expect(await getPublished()).toBe(build);
});
test('visibility changed inside the final async preparation prevents navigation snapshot; safe visible retry succeeds',async()=>{
 let visible=true,eligible=true;
 vi.spyOn(document,'visibilityState','get').mockImplementation(()=>visible?'visible':'hidden');
 vi.spyOn(navigator,'onLine','get').mockReturnValue(true);
 const snapshot={target:build};
 const callbacks={eligible:()=>eligible,prepare:async()=>{visible=false;return snapshot}};
 expect(await latestVisibleSnapshot(build,callbacks,false)).toBeNull();
 visible=true;callbacks.prepare=async()=>snapshot;expect(await latestVisibleSnapshot(build,callbacks,false)).toBe(snapshot);
 eligible=false;expect(await latestVisibleSnapshot(build,callbacks,false)).toBeNull();
 expect(await latestVisibleSnapshot(build,callbacks,true)).toBe(snapshot);
});
