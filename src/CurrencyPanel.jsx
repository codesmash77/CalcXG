import React,{useEffect,useMemo,useRef,useState} from 'react';
import {currencies,currencyByCode} from './currencyCatalog';
import {FX_TTL,MAX_TARGETS,addTarget,convertAmount,fetchLatestRates,formatConvertedAmount,observationStale,observationExpired,formatRate,parseAmount,readFxCache,removeTarget,retryDeadline,saveFxCache,setAmount,setBase,swapTarget} from './fxRates';
import './CurrencyPanel.css';
import {ExternalMark} from './SiteFooter';
import {resultSizeTier,scrollResultKeys,useSingleLineResult} from './singleLineResult';

const utc=value=>{const d=new Date(value);return Number.isFinite(d.getTime())?new Intl.DateTimeFormat('en-GB',{timeZone:'UTC',dateStyle:'medium',timeStyle:'short'}).format(d)+' UTC':'Unknown observation'};
const marketNames={open:'Market open',weekend:'Weekend · last observation',interbank_closed:'Market closed · last observation'};
const sourceNames={live:'Delayed market quote',ecb_daily:'ECB daily reference',market_daily:'Daily market reference'};
const label=code=>currencyByCode.get(code)?.name||code;
function initialQuote(base){return readFxCache(base)}
function onlineNow(){return typeof navigator==='undefined'||navigator.onLine!==false}

function ConvertedAmount({text,code}){
 const viewport=useRef(null),overflow=useSingleLineResult(viewport,text);
 const hintId='fx-result-scroll-'+code;
 return <><strong className="fx-amount-viewport single-line-viewport" ref={viewport} role="group" aria-label={code+' converted amount'} tabIndex={overflow?0:undefined} aria-describedby={overflow?hintId:undefined} onKeyDown={scrollResultKeys}><span className="single-line-value" data-size={resultSizeTier(text)}>{text}</span></strong><span className="fx-unit">{code}</span>{overflow&&<p id={hintId} className="single-line-hint fx-amount-hint">Scroll sideways for the full amount.</p>}</>
}

export default function CurrencyPanel({value,onChange}){
 const [quote,setQuote]=useState(()=>initialQuote(value.base));
 const [online,setOnline]=useState(onlineNow);
 const [loading,setLoading]=useState(false),[issue,setIssue]=useState(''),[cached,setCached]=useState(true);
 const [nextRetry,setNextRetry]=useState(()=>retryDeadline());
 const [amountIssue,setAmountIssue]=useState('');
 const latestQuote=useRef(null),lastAttempt=useRef(0);
 const [clock,setClock]=useState(Date.now),[request,setRequest]=useState({id:0,manual:false});
 const picker=useRef(null),trigger=useRef(null),searchInput=useRef(null);
 const [pickerMode,setPickerMode]=useState('source'),[query,setQuery]=useState('');
 const q=quote?.base===value.base?quote:null;latestQuote.current=q;
 const currentTime=clock,age=q?Math.max(0,currentTime-q.retrievedAt):Infinity;
 const valid=parseAmount(value.amount);
 const refresh=()=>setRequest(x=>({id:x.id+1,manual:true}));
 useEffect(()=>{
  const refreshIfDue=(reconnected=false)=>{const now=Date.now(),prior=latestQuote.current;if(onlineNow()&&document.visibilityState==='visible'&&(!prior||now-prior.retrievedAt>=FX_TTL)&&(reconnected||now-lastAttempt.current>=5*60000))setRequest(x=>({id:x.id+1,manual:false}))};
  const sync=e=>{setOnline(onlineNow());setClock(Date.now());refreshIfDue(e?.type==='online')};
  window.addEventListener('online',sync);window.addEventListener('offline',sync);window.addEventListener('focus',sync);document.addEventListener('visibilitychange',sync);
  const tick=setInterval(()=>setClock(Date.now()),15000);
  const poll=setInterval(()=>refreshIfDue(),60000);
  return()=>{window.removeEventListener('online',sync);window.removeEventListener('offline',sync);window.removeEventListener('focus',sync);document.removeEventListener('visibilitychange',sync);clearInterval(tick);clearInterval(poll)}
 },[]);
 useEffect(()=>{
  const base=value.base,prior=readFxCache(base),controller=new AbortController();
  let active=true,timer;
  setQuote(prior);setCached(Boolean(prior));setIssue('');setClock(Date.now());
  const now=Date.now(),retry=retryDeadline();setNextRetry(retry);
  if(!online||document.visibilityState==='hidden'){setLoading(false);return()=>{active=false;controller.abort()}}
  if(retry>now){setIssue('Rate checks are paused until the service allows another request.');setLoading(false);return()=>{active=false;controller.abort()}}
  if(prior&&now-prior.retrievedAt<(request.manual?60000:FX_TTL)){setLoading(false);return()=>{active=false;controller.abort()}}
  setLoading(true);
  timer=setTimeout(async()=>{
   try{
    lastAttempt.current=Date.now();const latest=await fetchLatestRates(base,{signal:controller.signal});
    if(!active||controller.signal.aborted)return;
    saveFxCache(latest);setQuote(latest);setCached(false);setIssue('');setClock(Date.now());setNextRetry(retryDeadline());
   }catch(error){
    if(!active||controller.signal.aborted)return;
    setIssue(error?.name==='FxRetryError'?error.message:'Could not retrieve rates. Try again later or use a clearly labeled saved quote.');
    if(error?.until)setNextRetry(error.until);
   }finally{if(active&&!controller.signal.aborted)setLoading(false)}
  },350);
  return()=>{active=false;clearTimeout(timer);controller.abort()}
 },[value.base,request,online]);
 useEffect(()=>{
  if(!online||nextRetry<=Date.now())return;
  const timer=setTimeout(()=>{setClock(Date.now());if(document.visibilityState==='visible'&&onlineNow())setRequest(x=>({id:x.id+1,manual:false}))},Math.max(0,nextRetry-Date.now())+100);
  return()=>clearTimeout(timer);
 },[nextRetry,online]);
 const matches=useMemo(()=>{
  const words=query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return currencies.filter(row=>words.every(word=>(row.code+' '+row.name).toLowerCase().includes(word)));
 },[query]);
 function openPicker(mode,event){
  trigger.current=event.currentTarget;setPickerMode(mode);setQuery('');picker.current?.showModal();
  requestAnimationFrame(()=>searchInput.current?.focus());
 }
 function choose(code){
  onChange(s=>pickerMode==='source'?setBase(s,code):addTarget(s,code));picker.current?.close();
 }
 const canRefresh=online&&!loading&&currentTime>=nextRetry&&(!q||age>=60000);
 const refreshLabel=loading?'Checking…':!online?'Offline':nextRetry>currentTime?'Rate limit pause':q&&age<60000?'Refresh in '+Math.max(1,Math.ceil((60000-age)/1000))+'s':'Refresh rates';
 return <section className="currency-panel" aria-labelledby="currency-heading">
  <header className="fx-heading"><div><p className="calculator-eyebrow">FX / rate desk</p><h2 id="currency-heading">Currency converter</h2></div><span className="fx-status" data-state={online?'online':'offline'}>{online?'Indicative rate desk':'Offline'}</span></header>
  <div className="fx-input-grid">
   <label className="fx-field"><span>Amount</span><input type="text" inputMode="decimal" autoComplete="off" spellCheck={false} maxLength={19} aria-label="Amount to convert" value={value.amount} onChange={e=>{const proposed=e.target.value;if(setAmount(value,proposed)===value&&proposed!==value.amount){setAmountIssue('Use only non-negative decimal digits (12 integer and 6 decimal places).');return;}setAmountIssue('');onChange(s=>setAmount(s,proposed));}}/></label>
   <div className="fx-field"><span>Source currency</span><button type="button" className="fx-currency-pick" onClick={e=>openPicker('source',e)} aria-haspopup="dialog" aria-label={'Choose source currency, currently '+value.base}><strong>{value.base}</strong><small>{label(value.base)}</small><span aria-hidden="true">⌄</span></button></div>
  </div>
  {(amountIssue||valid===null)&&<p className="fx-message" role="status">{amountIssue||'Enter a non-negative decimal amount, up to 12 integer and 6 decimal digits.'}</p>}
  <div className="fx-provider-line"><a href="https://exchangerate.dev" target="_blank" rel="noopener noreferrer">Rates by Exchangerate.dev</a><button type="button" className="fx-control" disabled={!canRefresh} onClick={refresh} aria-label="Refresh exchange rates">{refreshLabel}</button></div>
  <p className="fx-message" role="status" aria-live="polite">{!online?'Offline: only previously retrieved quotes can be shown.':issue||(!q&&loading?'Retrieving indicative rates…':q?((cached?'Saved quote · ':'Retrieved · ')+utc(new Date(q.retrievedAt).toISOString())):'No exchange-rate quote available.')}
   {nextRetry>currentTime&&<span> Retry after {utc(new Date(nextRetry).toISOString())}.</span>}
  </p>
  {q&&<p className="fx-caption">{cached||!online||age>=FX_TTL?'At last retrieval: ':''}{marketNames[q.session]} · {q.delayMinutes}-minute delayed market feed; daily references are separately identified. Rates are indicative, not bank or settlement rates.{age>=FX_TTL?' Saved quote is older than the refresh interval.':''}</p>}
  <div className="fx-target-header"><h3>Convert to</h3><button type="button" className="fx-control" disabled={value.targets.length>=MAX_TARGETS} aria-haspopup="dialog" onClick={e=>openPicker('target',e)}>+ Add currency</button></div>
  <div className="fx-targets">
   {value.targets.map(code=>{
    const rate=q?.rates[code],expired=rate&&observationExpired(rate,currentTime),stale=rate&&observationStale(rate,q,currentTime),converted=rate&&!expired?convertAmount(value.amount,rate.rate):null;
    return <article className="fx-target" key={code} aria-labelledby={'fx-target-'+code}>
     <div className="fx-target-head"><h4 id={'fx-target-'+code}>{code}<small>{label(code)}</small></h4><div className="fx-target-actions"><button type="button" aria-label={'Swap '+value.base+' and '+code} title={'Swap source and '+code+' (amount unchanged)'} onClick={()=>onChange(s=>swapTarget(s,code))}>⇄</button><button type="button" aria-label={'Remove '+code} disabled={value.targets.length===1} onClick={()=>onChange(s=>removeTarget(s,code))}>×</button></div></div>
     <div className="fx-converted" data-testid={'fx-result-'+code}>{converted!==null?<ConvertedAmount text={formatConvertedAmount(value.amount,rate.rate,code)} code={code}/>:<strong>—</strong>}</div>
     {rate?<><p className="fx-quote">1 {value.base} = {formatRate(rate.rate)} {code}</p><p className="fx-quote-note">{sourceNames[rate.source]}{rate.source==='live'?' · '+q.delayMinutes+' min delay':''}{rate.derived?' · Derived via another rate':''}<br/>Observed {utc(rate.observedAt)}{rate.providerStale?' · Provider marked stale':''}{stale&&!rate.providerStale?' · Observation is stale':''}{expired?' · Observation expired; refresh required':''}{!online||cached||age>=FX_TTL?' · Saved quote':''}</p>{!expired&&valid!==null&&converted===null&&<p className="fx-quote-note">Amount too large for a reliable numeric display.</p>}</>:<p className="fx-quote-note">{loading?'Awaiting rate…':'No available rate for this currency.'}</p>}
     <a className="fx-compare" href={'https://www.google.com/finance/quote/'+value.base+'-'+code} target="_blank" rel="noopener noreferrer">Compare on Google Finance <ExternalMark/></a>
    </article>
   })}
  </div>
  <p className="fx-caption">Indicative conversion is computed on this device from the received decimal rate, rounded to currency precision. Observation age is checked separately from retrieval time; expired rates are not converted. Only the selected source currency is requested. Exchange fees and spreads are not included.</p>
  <dialog className="fx-picker" ref={picker} aria-labelledby="fx-picker-heading" onClose={()=>trigger.current?.focus({preventScroll:true})}>
   <header className="fx-heading"><div><p className="calculator-eyebrow">{currencies.length} supported currencies</p><h2 id="fx-picker-heading">{pickerMode==='source'?'Choose source currency':'Add target currency'}</h2></div><button type="button" className="fx-control" onClick={()=>picker.current?.close()}>Close</button></header>
   <label className="fx-field"><span>Search currencies</span><input type="search" ref={searchInput} value={query} maxLength={80} placeholder="e.g. AED, dirham, yen" onChange={e=>setQuery(e.target.value)}/></label>
   <div className="fx-options" role="group" aria-label="Currency options">
    {matches.map(row=><button type="button" key={row.code} className="fx-option" disabled={pickerMode==='source'?row.code===value.base:row.code===value.base||value.targets.includes(row.code)||value.targets.length>=MAX_TARGETS} onClick={()=>choose(row.code)}><strong>{row.code}</strong><span>{row.name}</span></button>)}
    {!matches.length&&<p>No matching currency.</p>}
   </div>
  </dialog>
 </section>
}
