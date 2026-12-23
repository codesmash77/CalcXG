import React,{useRef,useState} from 'react';
import './SiteFooter.css';

export function ExternalMark(){
 return <svg className="external-mark" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M7 17 17 7M7 7h10v10"/></svg>
}

export default function SiteFooter(){
 const dialog=useRef(null),origin=useRef(null);
 const [page,setPage]=useState('privacy');
 function open(next,event){origin.current=event.currentTarget;setPage(next);dialog.current?.showModal()}
 return <>
  <footer className="calc-site-footer" aria-label="Creator and site information">
   <div className="calc-credit"><span>© 2026</span><a className="calc-footer-action" href="https://github.com/codesmash77" target="_blank" rel="noopener noreferrer">codesmash77 <ExternalMark/></a></div>
   <nav aria-label="Site information">
    <button type="button" className="calc-footer-action" aria-haspopup="dialog" onClick={event=>open('privacy',event)}>Privacy</button>
    <button type="button" className="calc-footer-action" aria-haspopup="dialog" onClick={event=>open('terms',event)}>Terms</button>
   </nav>
  </footer>
  <dialog className="calc-site-info" ref={dialog} aria-labelledby="calc-site-info-title" onClose={()=>origin.current?.focus({preventScroll:true})}>
   <header className="calc-info-header"><div><p className="calculator-eyebrow">CalcXG / site information</p><h2 id="calc-site-info-title">{page==='privacy'?'Privacy':'Terms of use'}</h2></div><button type="button" className="calc-info-close" onClick={()=>dialog.current?.close()}>Close</button></header>
   <div className="calc-info-body">
    {page==='privacy'?<>
     <h3>Local calculations and settings</h3><p>Calculator operations run in your browser. Calculation history, memory, appearance settings, currency preferences and previously retrieved rates are stored on this device. CalcXG has no account or cloud ledger and does not send your calculation history or memory to a server.</p>
     <h3>Currency requests</h3><p>When you open Currency mode, the app may request indicative exchange rates directly from Exchangerate.dev using the selected source currency. Your amount and target list are calculated locally and are not sent in that request. The provider and the website host may receive standard network request information such as your IP address or browser headers. External comparison and attribution links open the linked service only if you choose them.</p>
     <h3>Your controls</h3><p>Clear History removes saved arithmetic history; MC clears calculator memory. Your browser’s site-data controls can remove saved rates, currency preferences and all remaining local app settings. This may also remove offline assets. No personal documents or account details are required.</p>
    </>:<>
     <h3>Informational calculator</h3><p>CalcXG is provided as a general-purpose mathematical and currency-estimation tool. It uses finite floating-point calculations and may round displayed values. Check important results independently.</p>
     <h3>Indicative rates, not transaction prices</h3><p>The keyless exchange-rate feed is generally delayed by 15 minutes, may include daily reference rates, and may be unavailable or stale. Check each quote’s observation time and source. Estimates do not include fees, spreads or bank-specific prices and are not a settlement quote or financial advice.</p>
     <h3>Availability and external services</h3><p>Rates and offline functionality depend on the browser, network and data provider. External services apply their own terms. For the rate-source conditions, see <a href="https://exchangerate.dev/terms" target="_blank" rel="noopener noreferrer">Exchangerate.dev terms <ExternalMark/></a>.</p>
    </>}
   </div>
  </dialog>
 </>
}
