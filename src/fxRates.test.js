import {expect,test,vi} from 'vitest';
import {currencies} from './currencyCatalog';
import {DEFAULT_FX,FX_CACHE_KEY,FX_TTL,addTarget,convertAmount,fetchLatestRates,formatConverted,normalizeLatest,parseAmount,readFxCache,readFxState,removeTarget,retryAfter,sanitizeFxState,saveFxCache,setAmount,setBase,swapTarget,writeFxState,FxRetryError} from './fxRates';
const now=Date.now(),iso=x=>new Date(x).toISOString();
const payload=(base='USD')=>({result:'success',base,market_session:'open',timestamp:iso(now),effective_at:{AED:iso(now-900000),EUR:iso(now-86400000),JPY:iso(now-900000)},rates:{AED:3.6725,EUR:.93,JPY:160},sources:{AED:'live',EUR:'ecb_daily',JPY:'live'},stale:{AED:false,EUR:true,JPY:false},derived_symbols:['JPY'],unavailable:[],delayed_minutes:15});
function storage(){const values=new Map();return{getItem:key=>values.get(key)??null,setItem:(k,v)=>values.set(k,String(v)),removeItem:k=>values.delete(k)}}
test('catalog covers all 144 documented codes without embedding rate values',()=>{expect(currencies).toHaveLength(144);expect(currencies.find(x=>x.code==='AED')).toMatchObject({name:'United Arab Emirates Dirham'});expect(currencies.every(x=>Object.keys(x).sort().join()==='code,minor,name')).toBe(true)});
test('normalizes source/observation/stale/derived separately, rejects invalid records or unmatched base',()=>{
 const q=normalizeLatest(payload(),'USD',now);expect(q.rates.AED).toMatchObject({rate:3.6725,source:'live',stale:false});expect(q.rates.EUR).toMatchObject({source:'ecb_daily',stale:true,observedAt:iso(now-86400000)});expect(q.rates.JPY.derived).toBe(true);
 const corrupted=payload();corrupted.rates.EUR=0;corrupted.unavailable=['JPY'];expect(Object.keys(normalizeLatest(corrupted,'USD',now).rates)).toEqual(['AED']);
 expect(()=>normalizeLatest(payload('EUR'),'USD',now)).toThrow();expect(()=>normalizeLatest({...payload(),market_session:'unknown'},'USD',now)).toThrow();
 expect(normalizeLatest({...payload(),delayed_minutes:undefined},'USD',now).delayMinutes).toBe(15);
});
test('bounded decimal amounts, safe conversion, ordinary/tiny formatting and no duplicate targets',()=>{
 expect(parseAmount('.5')).toBe(.5);expect(parseAmount('0')).toBe(0);for(const x of ['','.', '-1','1e3','1234567890123','1.1234567','Infinity'])expect(parseAmount(x)).toBeNull();
 expect(convertAmount('100',3.6725)).toBe(367.25);expect(convertAmount('999999999999',10000)).toBeNull();
 expect(formatConverted(.0000123,'AED')).not.toBe('0.00');expect(formatConverted(1.234,'AED')).toBe('1.23');
 const s=sanitizeFxState({amount:'5',base:'USD',targets:['EUR','USD','EUR','XXX','AED']});expect(s.targets).toEqual(['EUR','AED']);
 expect(addTarget(s,'EUR')).toBe(s);expect(addTarget(s,'USD')).toBe(s);expect(swapTarget(s,'EUR')).toEqual({amount:'5',base:'EUR',targets:['USD','AED']});
 expect(setBase(s,'AED').targets).toEqual(['EUR']);expect(setBase({...s,base:'AED',targets:['EUR']},'EUR').targets).toEqual(['AED']);expect(removeTarget({...s,targets:['EUR']},'EUR').targets).toEqual(['EUR']);expect(setAmount(s,'-1')).toBe(s);
});
test('persists validated currency preferences and exact quote metadata; ignores corrupted/expired cache',()=>{
 const local=storage(),s={amount:'123.456',base:'AED',targets:['EUR','JPY']};expect(writeFxState(s,local)).toBe(true);expect(readFxState(local)).toEqual(s);
 local.setItem('calcxg.currency.v1','{"amount":"1e900","base":"XXX","targets":["USD","USD"]}');expect(readFxState(local)).toEqual({amount:'1',base:'USD',targets:['AED']});
 const q=normalizeLatest(payload(),'USD',now);saveFxCache(q,now,local);expect(readFxCache('USD',now+FX_TTL,local).rates.EUR).toEqual(q.rates.EUR);expect(readFxCache('USD',now+8*86400000,local)).toBeNull();
 const fresh=storage();fresh.setItem(FX_CACHE_KEY,'<script>');expect(readFxCache('AED',now,fresh)).toBeNull();
});
test('keyless fetch sends only base code, omits credentials, validates response and honors Retry-After',async()=>{
 const local=storage(),fetcher=vi.fn(async(url,options)=>({ok:true,status:200,headers:new Headers(),text:async()=>JSON.stringify(payload())}));
 const quote=await fetchLatestRates('USD',{fetcher,storage:local});expect(quote.rates.AED.rate).toBe(3.6725);
 const [url,opts]=fetcher.mock.calls[0];expect(url).toBe('https://api.exchangerate.dev/v1/latest/USD');expect(opts.credentials).toBe('omit');expect(opts.redirect).toBe('error');expect(opts.headers).toEqual({Accept:'application/json'});
 const aborted=new AbortController();aborted.abort();await expect(fetchLatestRates('USD',{fetcher,signal:aborted.signal,storage:local})).rejects.toMatchObject({name:'AbortError'});
 expect(retryAfter('120',now)).toBe(now+120000);expect(retryAfter('garbage',now)).toBe(now+60000);
 const limited=vi.fn(async()=>({ok:false,status:429,headers:new Headers({'Retry-After':'90'})}));await expect(fetchLatestRates('USD',{fetcher:limited,storage:local})).rejects.toBeInstanceOf(FxRetryError);
 await expect(fetchLatestRates('EUR',{fetcher,storage:local})).rejects.toBeInstanceOf(FxRetryError);
 expect(fetcher).toHaveBeenCalledTimes(1);
});
