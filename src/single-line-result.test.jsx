import {readFileSync} from 'node:fs';
import React from 'react';
import {fireEvent,render,screen,within,waitFor,cleanup} from '@testing-library/react';
import {afterEach,beforeEach,expect,test,vi} from 'vitest';
import '@testing-library/jest-dom/vitest';
import App from './App';
import CurrencyPanel from './CurrencyPanel';
import {normalizeLatest,saveFxCache} from './fxRates';
import {resultSizeTier} from './singleLineResult';
import {themes} from './themes';

let clipboardDescriptor;beforeEach(()=>{window.localStorage.clear();clipboardDescriptor=Object.getOwnPropertyDescriptor(window.navigator,'clipboard')});
afterEach(()=>{cleanup();vi.restoreAllMocks();vi.unstubAllGlobals();if(clipboardDescriptor)Object.defineProperty(window.navigator,'clipboard',clipboardDescriptor);else delete window.navigator.clipboard});
const readout=()=>screen.getByTestId('calculator-readout');
const sendKey=(key,target=document.body)=>fireEvent.keyDown(target,{key});
const calculateKeys=expression=>{[...expression].forEach(key=>sendKey(key));sendKey('Enter')};
function setMeasuredWidths(element,client,scroll){
 Object.defineProperties(element,{clientWidth:{configurable:true,get:()=>client},scrollWidth:{configurable:true,get:()=>scroll}});
 element.scrollLeft=0;fireEvent(window,new Event('resize'));
}

test('long exact results stay intact in a single-line presentation, copy raw value and continue exact arithmetic',async()=>{
 const clipboard=vi.fn(async()=>{});Object.defineProperty(window.navigator,'clipboard',{configurable:true,value:{writeText:clipboard}});
 render(<App/>);calculateKeys('1E20+1');
 const viewport=readout(),value=viewport.querySelector('.single-line-value');
 expect(viewport).toHaveClass('calculator-readout--result','single-line-viewport');
 expect(value.textContent).toBe('1.00000000000000000001e+20');
 expect(value).toHaveAttribute('data-size','wide');
 const copy=screen.getByRole('button',{name:'Copy result'});
 expect(viewport.contains(copy)).toBe(false);
 fireEvent.click(copy);await waitFor(()=>expect(clipboard).toHaveBeenCalledWith('1.00000000000000000001e+20'));
 expect(screen.getByRole('status')).toHaveTextContent('Result copied.');
 [...'-1E20'].forEach(key=>sendKey(key));sendKey('Enter');
 expect(readout()).toHaveTextContent(/^1$/);
 expect(screen.getByRole('button',{name:/Recall result 1\.00000000000000000001e\+20/})).toBeInTheDocument();
});

test('measured overflow is keyboard reachable, scrolls without changing result, clears when it fits and keeps editing unchanged',()=>{
 render(<App/>);calculateKeys('1E20+1');
 const viewport=readout(),text=viewport.textContent;setMeasuredWidths(viewport,150,490);
 expect(viewport).toHaveAttribute('tabindex','0');
 expect(viewport).toHaveAccessibleDescription('Scroll sideways for the full result.');
 viewport.focus();
 sendKey('End',viewport);expect(viewport.scrollLeft).toBe(340);
 sendKey('ArrowLeft',viewport);expect(viewport.scrollLeft).toBe(235);
 sendKey('Home',viewport);expect(viewport.scrollLeft).toBe(0);
 sendKey('ArrowRight',viewport);expect(viewport.scrollLeft).toBe(105);
 expect(viewport.textContent).toBe(text);
 setMeasuredWidths(viewport,500,490);expect(viewport).toHaveAttribute('tabindex','-1');
 expect(screen.queryByText('Scroll sideways for the full result.')).not.toBeInTheDocument();
 sendKey('Escape');['5','5','/','-'].forEach(key=>sendKey(key));
 expect(readout()).toHaveTextContent('55÷−');expect(readout()).toHaveClass('calculator-readout--editing');
 expect(readout()).not.toHaveClass('single-line-viewport');expect(readout().querySelector('.single-line-value')).toBeNull();
 expect(screen.getByText(/Swipe the expression/)).toBeInTheDocument();
 sendKey('Backspace');expect(readout()).toHaveTextContent(/^55÷$/);
});

test('long negative/scientific and exact terminating results retain source digits across all thirteen styles and both tones',()=>{
 const show=HTMLDialogElement.prototype.showModal,close=HTMLDialogElement.prototype.close;
 HTMLDialogElement.prototype.showModal=function(){this.setAttribute('open','')};
 HTMLDialogElement.prototype.close=function(){this.removeAttribute('open');this.dispatchEvent(new Event('close'))};
 try{
  render(<App/>);calculateKeys('-1.234567890123456789');
  const expected='−1.234567890123456789';
  expect(readout().querySelector('.single-line-value').textContent).toBe(expected);
  for(const theme of themes){
   fireEvent.click(screen.getByRole('button',{name:/Choose visual theme, currently/}));
   let dialog=screen.getByRole('dialog',{name:'Visual themes'});
   fireEvent.click(within(dialog).getByRole('button',{name:new RegExp(theme.name)}));
   expect(readout().querySelector('.single-line-value').textContent).toBe(expected);
   fireEvent.click(screen.getByRole('button',{name:/Switch to (light|dark) theme/}));
   expect(readout().querySelector('.single-line-value').textContent).toBe(expected);
   fireEvent.click(screen.getByRole('button',{name:/Switch to (light|dark) theme/}));
   expect(readout().querySelector('.single-line-value').textContent).toBe(expected);
  }
 }finally{HTMLDialogElement.prototype.showModal=show;HTMLDialogElement.prototype.close=close}
});

test('currency value is exact one-line amount, currency code separate, cached fixture never contacts provider',()=>{
 const fetcher=vi.fn(async()=>{throw new Error('No external provider permitted in test')});vi.stubGlobal('fetch',fetcher);
 vi.spyOn(window.navigator,'onLine','get').mockReturnValue(false);
 const now=Date.now(),iso=x=>new Date(x).toISOString();
 const quote=normalizeLatest({result:'success',base:'USD',market_session:'open',timestamp:iso(now),effective_at:{AED:iso(now-900000)},rates:{AED:1},sources:{AED:'live'},stale:{AED:false},derived_symbols:[],unavailable:[],delayed_minutes:15},'USD',now);
 saveFxCache(quote,now,localStorage);
 const onChange=vi.fn();render(<CurrencyPanel value={{amount:'999999999999.999999',base:'USD',targets:['AED']}} onChange={onChange}/>);
 const result=screen.getByTestId('fx-result-AED');
 const viewport=result.querySelector('.fx-amount-viewport'),text=viewport.querySelector('.single-line-value');
 expect(text.textContent).toBe('1,000,000,000,000.00');
 expect(result.querySelector('.fx-unit').textContent).toBe('AED');
 expect(viewport.textContent).toBe(text.textContent);expect(viewport).toHaveClass('single-line-viewport');
 setMeasuredWidths(viewport,100,330);expect(viewport).toHaveAttribute('tabindex','0');
 expect(viewport).toHaveAccessibleDescription('Scroll sideways for the full amount.');
 viewport.focus();sendKey('End',viewport);expect(viewport.scrollLeft).toBe(230);
 expect(text.textContent).toBe('1,000,000,000,000.00');expect(onChange).not.toHaveBeenCalled();expect(fetcher).not.toHaveBeenCalled();
});

test('length-based sizing never changes significant digits or chooses unreadably small text classes',()=>{
 for(const [text,tier] of [['12345678','short'],['123456789','medium'],['12345678901234','long'],['1.00000000000000000001e+20','wide']])expect(resultSizeTier(text)).toBe(tier);
});


test('source release CSS keeps the complete intrinsic value reachable and Copy in an independent nonfloating row',()=>{
 const css=readFileSync('src/SingleLineResult.css','utf8');
 const viewport=css.match(/\.single-line-viewport\{([^}]+)\}/)[1];
 const value=css.match(/\.single-line-value\{([^}]+)\}/)[1];
 expect(viewport).toContain('overflow-x:auto');expect(viewport).toContain('max-inline-size:100%');expect(viewport).toContain('direction:ltr');
 expect(value).toContain('inline-size:max-content');expect(value).toContain('min-inline-size:100%');expect(value).toContain('white-space:nowrap');expect(value).toContain('word-break:normal');
 expect(css).not.toMatch(/text-overflow|line-clamp/);
 expect(css).toMatch(/\.calculator-result-tools \.result-copy\{[^}]*float:none/);
 const fx=readFileSync('src/CurrencyPanel.css','utf8');
 expect(fx).toMatch(/\.fx-converted\{[^}]*grid-template-columns:minmax\(0,1fr\) auto/);
});
