import { saveCalculatorProtected, calcGenerationKey, isCalcGenerationWritable } from './calculatorWriteGuard';
import React, { useEffect, useReducer, useRef, useState } from 'react';
import { calculatorReducer, continuedSuffix, memoryDisplay } from './calculator';
import { restoreCalculator, calculatorStorageToken, calculatorStorageKey } from './calculatorStorage';
import { UpdateCenter } from './UpdateCenter';
import './App.css';
import './Themes.css';
import './ApprovedConsole.css';
import './ReadableContrast.css';
import './SingleLineResult.css';
import './PrecisionStudio.css';
import './WorldMaterials.css';
import './SculpturalCase.css';
import {InstrumentCase} from './InstrumentCase';
import {resultSizeTier,scrollResultKeys,useSingleLineResult} from './singleLineResult';
import {themes, validLook, defaultLook, themeFor, themePreview} from './themes';
import {ThemeScene} from './ThemeScene';
import {ThemeInstrument} from './ThemeInstrument';
import {ThemeSeal} from './ThemeSeal';
import {CommandContent} from './CommandIcon';
import {BrandMark} from './BrandMark';
import SiteFooter from './SiteFooter';
import {encodeResume,readResume,consumeResume} from './automaticUpdate';
import {readFxState,sanitizeFxState,writeFxState} from './fxRates';
const CurrencyPanel=React.lazy(()=>import('./CurrencyPanel'));

const keypad = [
  ['AC', 'Clear all', 'clear'], ['±', 'Change sign', 'sign'], ['%', 'Percent', 'percent'], ['÷', 'Divide', 'input', '/'],
  ['7'], ['8'], ['9'], ['×', 'Multiply', 'input', '*'],
  ['4'], ['5'], ['6'], ['−', 'Subtract', 'input', '-'],
  ['1'], ['2'], ['3'], ['+', 'Add'],
  ['0'], ['.', 'Decimal point'], ['⌫', 'Backspace', 'backspace'], ['=', 'Equals', 'evaluate'],
];
const scientific = [
  ['(', 'Open parenthesis'], [')', 'Close parenthesis'], ['xʸ', 'Power', 'input', '^'], ['√', 'Square root', 'input', 'sqrt('],
  ['sin', 'Sine', 'input', 'sin('], ['cos', 'Cosine', 'input', 'cos('], ['tan', 'Tangent', 'input', 'tan('], ['π', 'Pi', 'input', 'pi'],
  ['ln', 'Natural logarithm', 'input', 'log('], ['log₁₀', 'Base ten logarithm', 'input', 'log10('], ['|x|', 'Absolute value', 'input', 'abs('], ['e', 'Euler’s number', 'input', 'e'],
];

const guideKey = 'calcxg.guide.v1';

function showFirstUseHint() {
  try { return window.localStorage.getItem(guideKey) !== 'seen'; }
  catch { return true; }
}

const display = value => value.replace(/\*/g, '×').replace(/\//g, '÷').replace(/-/g, '−');

function keyAction(event) {
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey ||
      event.target.closest?.('input, textarea, select, [contenteditable="true"]')) return undefined;
  const { key } = event;
  if (key === 'Enter' && event.target.closest?.('button, summary, a')) return undefined;
  if (key === '=' || key === 'Enter') return { type: 'evaluate' };
  if (key === 'Escape') return { type: 'clear' };
  if (key === 'Backspace') return { type: 'backspace' };
  if (key === '%') return { type: 'percent' };
  if (/^[0-9.+*/^()E-]$/.test(key)) return { type: 'input', value: key };
  return undefined;
}

function keyToken(type,value) { return type === 'input' ? `input:${value}` : type; }

function KeyGrid({ keys, label, dispatch, kind = 'basic' }) {
  return (
    <div className={'key-grid key-grid--'+kind} role="group" aria-label={label}>
      {keys.map(([caption, name = caption, type = 'input', value = caption]) => {
        const role = type === 'evaluate' ? 'equals' : kind === 'scientific' ? 'function' : /^[0-9.]$/.test(caption) ? 'number' : /^[÷×−+]$/.test(caption) ? 'binary' : 'utility';
        return (
          <button type="button" key={caption} aria-label={name}
            data-key-token={keyToken(type,value)}
            className={'key key--'+role+(['function','binary','utility'].includes(role)?' key--operator':'')}
            onClick={() => dispatch({ type, value })}>{caption}</button>
        );
      })}
    </div>
  );
}

function App() {
  const resume=useRef(undefined);if(resume.current===undefined)resume.current=readResume();
  const [state, dispatch] = useReducer(calculatorReducer,resume.current,snapshot=>{const base=restoreCalculator();return snapshot?{...base,expression:snapshot.expression,isResult:snapshot.isResult,error:snapshot.error,continued:snapshot.continued,resultExpression:snapshot.resultExpression}:base;});
  const [scientificMode, setScientificMode] = useState(()=>Boolean(resume.current?.scientific));
  const [currencyMode,setCurrencyMode]=useState(()=>Boolean(resume.current?.currencyMode));
  const [fxHistoryExpanded,setFxHistoryExpanded]=useState(false);
  const [fxState,setFxState]=useState(()=>resume.current?.currency?sanitizeFxState(resume.current.currency):readFxState());
  const fxSaved=useRef(true);
  useEffect(()=>{fxSaved.current=writeFxState(fxState)},[fxState]);
  function chooseCalcMode(science){setCurrencyMode(false);setScientificMode(science)}
  useEffect(()=>{if(!resume.current)return;consumeResume();const top=resume.current.scroll;let frame=requestAnimationFrame(()=>{frame=requestAnimationFrame(()=>window.scrollTo({top:Math.min(top,Math.max(0,document.documentElement.scrollHeight-innerHeight)),behavior:'auto'}))});return()=>cancelAnimationFrame(frame)},[]);
  const [theme,setTheme]=useState(()=>{try{return resume.current?.tone||(localStorage.getItem('calcxg.theme.v1')==='light'?'light':'dark')}catch{return 'dark'}});
  const [look,setLook]=useState(()=>{try{const value=localStorage.getItem('calcxg.look.v1');return resume.current?.look||(validLook(value)?value:defaultLook)}catch{return defaultLook}});
  const motion='on'; // Full motion by default; existing resume schema retained.
  const [previousScene,setPreviousScene]=useState(null);
  const lookDialog=useRef(null),lookButton=useRef(null);
  const [lookPreviewOpen,setLookPreviewOpen]=useState(false);
  function openLookDialog(){setLookPreviewOpen(true);lookDialog.current?.showModal()}
  function closeLookPreview(){setLookPreviewOpen(false);lookButton.current?.focus({preventScroll:true})}
  function setAppearance(nextLook,nextTone){
    if(!validLook(nextLook)||(nextTone!=='dark'&&nextTone!=='light')||(nextLook===look&&nextTone===theme))return;
    setPreviousScene({look,tone:theme});
    setLook(nextLook);setTheme(nextTone);
    try{localStorage.setItem('calcxg.look.v1',nextLook);localStorage.setItem('calcxg.theme.v1',nextTone)}catch{/* this visit only */}
  }
  useEffect(()=>{if(!previousScene)return;const timer=setTimeout(()=>setPreviousScene(null),220);return()=>clearTimeout(timer)},[previousScene]);
  function toggleTheme(){setAppearance(look,theme==='dark'?'light':'dark')}

  function chooseLook(next){setAppearance(next,theme);lookDialog.current?.close();lookButton.current?.focus({preventScroll:true})}
  const [motionVisible,setMotionVisible]=useState(()=>!document.hidden);
  useEffect(()=>{const sync=()=>setMotionVisible(!document.hidden);document.addEventListener('visibilitychange',sync);return()=>document.removeEventListener('visibilitychange',sync)},[]);
  const [showTop,setShowTop]=useState(false);
  useEffect(()=>{let frame=0;const measure=()=>{frame=0;setShowTop(window.scrollY>180)};const onScroll=()=>{if(!frame)frame=requestAnimationFrame(measure)};window.addEventListener('scroll',onScroll,{passive:true});measure();return()=>{window.removeEventListener('scroll',onScroll);if(frame)cancelAnimationFrame(frame)}},[]);
  function goTop(){window.scrollTo({top:0,behavior:'smooth'})}

  const [showHint, setShowHint] = useState(showFirstUseHint);
  const readout = useRef(null);
  const swipe = useRef(null);
  const helpButton = useRef(null);
  const helpDialog = useRef(null);

  function dismissHint(focusHelp = false) {
    setShowHint(false);
    try { window.localStorage.setItem(guideKey, 'seen'); } catch { /* Still dismissed for this visit. */ }
    if (focusHelp) helpButton.current?.focus();
  }

  function openGuide() {
    const dialog = helpDialog.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    dismissHint();
  }
  const { expression, error, isResult, history, angle, memory, memoryExact, memoryApproximate } = state;
  const [historyQuery,setHistoryQuery]=useState(()=>resume.current?.historyQuery||'');
  const query=historyQuery.trim().toLowerCase();
  const visibleHistory=history.filter(row=>!query||[row.expression,row.result,row.angle,display(row.expression),display(row.result)].some(value=>value.toLowerCase().includes(query)));
  const latestCalculation=useRef(null);latestCalculation.current={expression,error,isResult,history,angle,memory,memoryExact,memoryApproximate,historyQuery,resultExpression:state.resultExpression,continued:state.continued,scientific:scientificMode,currencyMode,currency:fxState,look,tone:theme,motion};
  const storage=useRef(calculatorStorageToken());
  const savedState=useRef({history,angle,memory,memoryExact,memoryApproximate});
  const saveQueue=useRef(Promise.resolve());
  const [historyIssue,setHistoryIssue]=useState('');
  const staleHistory='Another window changed saved history. This window cannot overwrite it; copy unsaved results before reloading.';
  const beforeUpdate=async()=>{
    await saveQueue.current;
    const latest=latestCalculation.current;
    if(latest.currencyMode&&!fxSaved.current)throw Error('This window cannot persist the currency settings. Keep this tab open until storage becomes available.');
    if(latest.expression&&(!latest.isResult||latest.error))throw Error('Finish the expression or clear it before updating. Unsaved calculations will not be discarded.');
    const actual=calculatorStorageToken();
    // A remote tab may have saved newer history while this window has not
    // changed its own saved snapshot. Reloading that clean window is safe;
    // only genuinely unsaved local history/angle or unfinished input blocks.
    if(!storage.current.ok||!actual.ok||savedState.current.history!==latest.history||savedState.current.angle!==latest.angle||savedState.current.memory!==latest.memory||savedState.current.memoryExact!==latest.memoryExact||savedState.current.memoryApproximate!==latest.memoryApproximate)
      throw Error('This window has unsaved history or settings. Download a backup or resolve the history warning before updating.');
    return actual.raw;
  };
  const prepareAutoReload=async(target,{allowTransient=false}={})=>{
    await saveQueue.current;
    const latest=latestCalculation.current,actual=calculatorStorageToken();
    if(document.querySelector('dialog[open]'))return null;
    if(latest.currencyMode&&!fxSaved.current)return null;
    if(!actual.ok||!storage.current.ok||savedState.current.history!==latest.history||savedState.current.angle!==latest.angle||savedState.current.memory!==latest.memory||savedState.current.memoryExact!==latest.memoryExact||savedState.current.memoryApproximate!==latest.memoryApproximate)return null;
    if(!allowTransient&&latest.expression&&(!latest.isResult||latest.error))return null;
    return encodeResume(target,{...latest,scroll:window.scrollY});
  };
  function downloadHistoryBackup(){
    const blob=new Blob([JSON.stringify({version:1,exactSchema:1,history,angle,memory,memoryExact,memoryApproximate,expression,isResult,continued:state.continued},null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='calcxg-history-backup.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
  }
  const suffix = continuedSuffix(state);
  const canSwipeEdit = Boolean(expression && !isResult);
  const displayValue=display(suffix ? 'Ans' + suffix : expression || '0');
  const singleLineResult=isResult&&!error;
  const resultOverflow=useSingleLineResult(readout,displayValue,singleLineResult&&!currencyMode);
  function startReadoutSwipe(event) {
    if (event.pointerType !== 'touch') return;
    if (!event.isPrimary || !canSwipeEdit) { swipe.current = null; return; }
    swipe.current = { id: event.pointerId, x: event.clientX, y: event.clientY, vertical: false };
  }
  function moveReadoutSwipe(event) {
    const g=swipe.current;
    if (!g || event.pointerId !== g.id) return;
    const dx=Math.abs(event.clientX-g.x),dy=Math.abs(event.clientY-g.y);
    if (dy>10&&dy>dx) g.vertical=true;
  }
  function finishReadoutSwipe(event) {
    const g=swipe.current;swipe.current=null;
    if (!g || event.pointerType !== 'touch' || event.pointerId !== g.id || !canSwipeEdit || g.vertical) return;
    const dx=Math.abs(event.clientX-g.x),dy=Math.abs(event.clientY-g.y);
    const selection=window.getSelection();
    if (selection&&!selection.isCollapsed&&(readout.current?.contains(selection.anchorNode)||readout.current?.contains(selection.focusNode))) return;
    if (dx>=42&&dx>=dy*1.6) dispatch({type:'backspace'});
  }


  const [copyStatus, setCopyStatus] = useState(null);

  async function copyResult() {
    try {
      await navigator.clipboard.writeText(expression);
      setCopyStatus({expression,message:state.continued?.approximate?'Displayed approximation copied.':'Result copied.'});
    } catch {
      setCopyStatus({ expression, message: 'Could not copy. Select the result to copy it manually.' });
    }
  }

  useEffect(() => {
    if(savedState.current.history===history&&savedState.current.angle===angle&&savedState.current.memory===memory&&savedState.current.memoryExact===memoryExact&&savedState.current.memoryApproximate===memoryApproximate)return;
    if(!storage.current.ok){setHistoryIssue('This browser could not save history. Copy results before closing.');return;}
    const apply=saved=>{
      if(saved.ok){storage.current={ok:true,raw:saved.raw};savedState.current={history,angle,memory,memoryExact,memoryApproximate};setHistoryIssue('');}
      else setHistoryIssue(saved.reason==='stale'?staleHistory:'This browser could not save history. Copy results before closing.');
    };
    const persist=()=>{if(savedState.current.history===history&&savedState.current.angle===angle&&savedState.current.memory===memory&&savedState.current.memoryExact===memoryExact&&savedState.current.memoryApproximate===memoryApproximate)return;const saved=saveCalculatorProtected(history,angle,storage.current.raw,memory,memoryExact,memoryApproximate);if(saved?.then)return saved.then(apply);apply(saved);};
    if(navigator.locks)saveQueue.current=saveQueue.current.then(persist,persist);else persist();
  }, [history, angle, memory, memoryExact,memoryApproximate,staleHistory]);
  useEffect(()=>{
    const handle=e=>{if(e.storageArea===localStorage&&((e.key===calculatorStorageKey&&e.newValue!==storage.current.raw)||(e.key===calcGenerationKey&&!isCalcGenerationWritable())))setHistoryIssue(staleHistory);};
    window.addEventListener('storage',handle);return()=>window.removeEventListener('storage',handle);
  },[staleHistory]);

  useEffect(() => {
    let feedback=null, feedbackTimer;
    function clearFeedback(){clearTimeout(feedbackTimer);feedback?.removeAttribute('data-key-feedback');feedback=null;}
    function flashAcceptedKey(action){
      clearFeedback();
      const token=keyToken(action.type,action.value);
      feedback=Array.from(document.querySelectorAll('.calculator .key[data-key-token]')).find(el=>el.dataset.keyToken===token);
      if(feedback){feedback.setAttribute('data-key-feedback','true');feedbackTimer=setTimeout(clearFeedback,160);}
    }
    function handleKey(event) {
      if (currencyMode || document.querySelector('dialog[open]')) return;
      const action = keyAction(event);
      if (action) {
        event.preventDefault();
        dispatch(action);
        flashAcceptedKey(action);
        if (action.type === 'input' && event.target.closest?.('button, summary, a')) {
          readout.current?.focus({ preventScroll: true });
        }
      }
    }
    window.addEventListener('keydown', handleKey);
    return () => {window.removeEventListener('keydown', handleKey);clearFeedback();};
  }, [currencyMode]);

  return (
    <main className="calculator-shell" data-theme={theme} data-look={look} data-motion={motion} data-motion-visible={motionVisible} data-scientific={!currencyMode&&scientificMode?'true':'false'} data-mode={currencyMode?'currency':scientificMode?'scientific':'basic'} data-transition={previousScene?'true':'false'}>
      {previousScene&&<ThemeScene key={previousScene.look+'-'+previousScene.tone} look={previousScene.look} tone={previousScene.tone} previous/>}
      <ThemeScene key={look+'-'+theme} look={look} tone={theme} enter={Boolean(previousScene)}/>
      <div className="console-chassis">
        <InstrumentCase look={look}/>
        <header className="calculator-header">
          <div className="calculator-brand">
            <BrandMark/>
            <div>
              <p className="calculator-eyebrow">{themeFor(look).name}</p>
              <h1 id="calculator-title">Calc<span>XG</span></h1>
            </div>
          </div>
          <nav className="command-rail" aria-label="Calculator controls">
            <div className="command-cluster" role="group" aria-label="Appearance">
              <button type="button" className="guide-trigger command-control visual-theme-trigger" ref={lookButton} aria-haspopup="dialog" aria-label={'Choose visual theme, currently '+themeFor(look).name} title={'Choose visual theme · '+themeFor(look).name} onClick={openLookDialog}><CommandContent icon="styles" caption="Styles"/></button>
              <button type="button" className="guide-trigger command-control calculator-theme" onClick={toggleTheme} aria-label={theme==='dark'?'Switch to light theme':'Switch to dark theme'} title={theme==='dark'?'Switch to light theme':'Switch to dark theme'}><CommandContent icon={theme==='dark'?'light':'dark'} caption={theme==='dark'?'Light':'Dark'}/></button>
            </div>
            <div className="command-cluster" role="group" aria-label="Navigation and help">
              <button type="button" ref={helpButton} className="guide-trigger command-control" aria-haspopup="dialog" title="Calculator help" onClick={openGuide}><CommandContent icon="help" caption="Help"/></button>
              <a className="history-jump command-control" href="#calculator-history" title="Jump to calculation history" onClick={()=>{if(currencyMode)setFxHistoryExpanded(true)}}><CommandContent icon="history" caption="History"/></a>
            </div>
            <div className="command-cluster" role="group" aria-label="Updates">

              <UpdateCenter triggerClass="guide-trigger command-control command-update" triggerContent={({waiting})=><CommandContent icon="updates" caption="Updates" status={waiting}/>} beforeReload={beforeUpdate} autoReady={!expression||isResult&&!error} prepareAutoReload={prepareAutoReload}/>
            </div>
          </nav>
        </header>
        <section className="calculator" aria-labelledby="calculator-title">
        {historyIssue&&<aside className="calculator-hint" aria-label="History warning"><p role="alert">{historyIssue}</p><button type="button" onClick={downloadHistoryBackup}>Download this tab’s history</button><button type="button" onClick={()=>{if(window.confirm('Reload saved history and discard any unsaved calculation in this tab?'))window.location.reload();}}>Reload saved history</button></aside>}
        <div className="calculator-controls">
          <div className="segmented" role="group" aria-label="Keypad mode">
            <button type="button" aria-pressed={!currencyMode&&!scientificMode} onClick={() => chooseCalcMode(false)}>Basic</button>
            <button type="button" aria-pressed={!currencyMode&&scientificMode} onClick={() => chooseCalcMode(true)}>Scientific</button>
            <button type="button" aria-pressed={currencyMode} onClick={() => setCurrencyMode(true)}>Currency</button>
          </div>
          {!currencyMode&&scientificMode && (
            <div className="segmented segmented--angle" role="group" aria-label="Angle unit">
              <button type="button" aria-label="Degrees" aria-pressed={angle === 'DEG'}
                onClick={() => dispatch({ type: 'angle', value: 'DEG' })}>DEG</button>
              <button type="button" aria-label="Radians" aria-pressed={angle === 'RAD'}
                onClick={() => dispatch({ type: 'angle', value: 'RAD' })}>RAD</button>
            </div>
          )}
        </div>
        {currencyMode?<React.Suspense fallback={<p role="status">Opening currency desk…</p>}><CurrencyPanel value={fxState} onChange={setFxState}/></React.Suspense>:<>
        <div className="calculator-display">
          <div className="readout-label"><span>Expression</span><span>{scientificMode ? angle : 'BASIC'}</span></div>
          {isResult&&state.resultExpression&&<div className="actual-equation">{display(state.resultExpression)} =</div>}
          <div className={'calculator-readout'+(canSwipeEdit?' calculator-readout--editing':'')+(singleLineResult?' calculator-readout--result single-line-viewport':'')} data-testid="calculator-readout" role="group" aria-label="Calculator display" ref={readout}
            tabIndex={singleLineResult&&resultOverflow?0:-1} aria-describedby={singleLineResult&&resultOverflow?'calculator-result-scroll-hint':undefined}
            onKeyDown={singleLineResult?scrollResultKeys:undefined}
            onPointerDown={startReadoutSwipe} onPointerMove={moveReadoutSwipe} onPointerUp={finishReadoutSwipe} onPointerCancel={()=>{swipe.current=null;}}>
            {singleLineResult?<span className="single-line-value" data-size={resultSizeTier(displayValue)}>{displayValue}</span>:displayValue}
          </div>
          {canSwipeEdit&&<p className="calculator-swipe-hint">Swipe the expression left or right to delete the last entry.</p>}
          <p className="calculator-error" role="status" aria-live="polite">
            {error || (isResult && copyStatus?.expression === expression ? copyStatus.message : null) || (isResult ? <span className="sr-only">Result: {display(expression)}</span> : null)}
          </p>
          {isResult&&!error&&state.continued?.approximate&&<p className="calculator-precision-note">{state.continued.exact?'Rounded display · exact fraction retained':'Approximate result'}</p>}
          {isResult && !error && (
            <div className="calculator-result-tools">
              {resultOverflow&&<p id="calculator-result-scroll-hint" className="single-line-hint calculator-precision-note">Scroll sideways for the full result.</p>}
              <button type="button" className="guide-trigger result-copy" onClick={copyResult}>Copy result</button>
            </div>
          )}
        </div>
        {showHint && (
          <aside className="calculator-hint" aria-label="First-use tip">
            <p>New to CalcXG? Try the quick guide or start calculating.</p>
            <div>
              <button type="button" onClick={openGuide} aria-haspopup="dialog">Quick guide</button>
              <button type="button" onClick={() => dismissHint(true)}>Skip</button>
            </div>
          </aside>
        )}
        <div className="memory-bank" role="group" aria-label="Calculator memory">
          <span className="memory-value" aria-live="polite">MEM <strong>{Number.isFinite(memory)?display(memoryDisplay(memory,memoryExact)):'—'}</strong></span>
          <button className="memory-control" aria-label="Clear memory" disabled={memory===null} onClick={()=>dispatch({type:'memoryClear'})}>MC</button>
          <button className="memory-control" aria-label="Recall memory" disabled={memory===null} onClick={()=>dispatch({type:'memoryRecall'})}>MR</button>
          <button className="memory-control" aria-label="Add to memory" disabled={!expression} onClick={()=>dispatch({type:'memoryAdd'})}>M+</button>
          <button className="memory-control" aria-label="Subtract from memory" disabled={!expression} onClick={()=>dispatch({type:'memorySubtract'})}>M−</button>
        </div>
        <div className="calc-input-banks">{scientificMode&&<div className="calc-functions">
        {scientificMode && (
          <div className="calculator-science">
            <p>Trig uses {angle === 'DEG' ? 'degrees' : 'radians'}.</p>
            <KeyGrid keys={scientific} label="Scientific keypad" dispatch={dispatch} kind="scientific" />
          </div>
        )}
        </div>}
        <KeyGrid keys={keypad} label="Calculator keypad" dispatch={dispatch} />
        </div>
        <p className="calculator-help"><span><kbd>Enter</kbd> solve</span><span><kbd>Backspace</kbd> edit</span><span><kbd>Esc</kbd> clear</span></p>
        </>}
      </section>
      <section className="calculator-history" data-fx-collapsed={currencyMode&&!fxHistoryExpanded?'true':'false'} id="calculator-history" tabIndex={-1} aria-labelledby="history-title">
        <header>
          <h2 id="history-title">{currencyMode?'Calculator history':'History'}</h2>
          {currencyMode?<button type="button" className="history-disclosure" aria-expanded={fxHistoryExpanded} aria-controls="calculator-history-body" onClick={()=>setFxHistoryExpanded(v=>!v)}>{fxHistoryExpanded?'Hide':'Show'} history <span className="history-count">{history.length}</span><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m6 9 6 6 6-6"/></svg></button>:<button type="button" className="history-clear" disabled={!history.length} onClick={() => dispatch({ type: 'clearHistory' })}>Clear history</button>}
        </header>
        <div className="precision-engraving" aria-hidden="true">
          <strong>Precision atelier</strong>
          <svg viewBox="0 0 176 40" fill="none" focusable="false">
            <path d="M2 20h38m-19-9v18M48 5h12l-8 15 8 15H48M70 29l8-18 9 18m-16-5h15" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" opacity=".75"/>
            <g className="precision-orbit"><ellipse cx="113" cy="20" rx="22" ry="12" transform="rotate(35 113 20)" stroke="currentColor" strokeWidth=".9"/><ellipse cx="113" cy="20" rx="22" ry="12" transform="rotate(-35 113 20)" stroke="currentColor" strokeWidth=".9"/><circle cx="113" cy="20" r="3" fill="currentColor"/></g>
            <path d="M141 10h34m-33 20h33M150 14v12m8-12v12m8-12v12" stroke="currentColor" strokeWidth=".9" opacity=".4"/>
            <path className="precision-sweep" d="M140 20h35" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/>
          </svg>
        </div>
        <div className="calculator-history-body" id="calculator-history-body" hidden={currencyMode&&!fxHistoryExpanded}>
        {currencyMode&&<button type="button" className="history-clear" disabled={!history.length} onClick={() => dispatch({ type: 'clearHistory' })}>Clear history</button>}
        <label className="history-search"><span>Search history</span><input type="search" value={historyQuery} maxLength={160} placeholder="Expression or result" onChange={e=>setHistoryQuery(e.target.value)}/></label>
        {history.some(row => row.expression.startsWith('Ans')) && <p><strong>Ans</strong> means the previous answer at its stored precision.</p>}
        {history.length && !visibleHistory.length ? <p>No matching calculations.</p> : visibleHistory.length ? (
          <ol>
            {visibleHistory.map(({ expression: input, result, angle: unit, precise, exact, approximate }, index) => (
              <li key={index}>
                <button type="button" className="history-item"
                  aria-label={'Recall result ' + display(result) + ' for ' + display(input) + ' in ' + (unit === 'DEG' ? 'degrees' : 'radians')}
                  onClick={() => {
                    dispatch({ type: 'recall', value: result, precise,exact,approximate, source: input });
                    if(currencyMode){setCurrencyMode(false);requestAnimationFrame(()=>readout.current?.focus());}else readout.current?.focus();
                  }}>
                  <span>{display(input)} = <small>{unit}{exact||approximate?' · Approx.':''}</small></span><strong>{display(result)}</strong>
                </button>
              </li>
            ))}
          </ol>
        ) : <p>No calculations yet.</p>}
        </div>
        <ThemeInstrument key={look+'-'+theme} look={look} tone={theme}/>
      </section>
      </div>
      <SiteFooter/>
      <dialog className="look-dialog" ref={lookDialog} aria-labelledby="look-dialog-title" onClose={closeLookPreview}>
        <header className="look-dialog-heading"><div><p className="calculator-eyebrow">13 worlds / one calculator</p><h2 id="look-dialog-title">Visual themes</h2></div><button type="button" className="guide-trigger" onClick={()=>lookDialog.current?.close()}>Close</button></header>
        <p className="look-dialog-note">Every style has its own dark and light mode. Your calculation, history and settings stay here.</p>
        <div className="look-grid" role="group" aria-label="Available visual themes">
          {themes.map(t=><button key={t.id} type="button" data-look-option={t.id} className="look-option" aria-pressed={look===t.id} onClick={()=>chooseLook(t.id)}><ThemeSeal look={t.id}/><span className="look-preview" aria-hidden="true">{lookPreviewOpen&&<img src={themePreview(t.id,theme)} loading="lazy" decoding="async" alt="" width="128" height="80"/>}<span className="look-swatch"><i/><i/><i/></span></span><span className="look-option-copy"><span className="look-option-name">{t.letter} · {t.name}</span><small>{t.tag}</small></span><span aria-hidden="true" className="look-selected">{look===t.id?'●':'○'}</span></button>)}
        </div>
      </dialog>
      <dialog className="calculator-guide" ref={helpDialog} aria-labelledby="calcxg-guide-title"
        onClose={() => helpButton.current?.focus({ preventScroll: true })}>
        <div className="calculator-guide-heading">
          <div>
            <p className="calculator-eyebrow">Quick guide</p>
            <h2 id="calcxg-guide-title">Using CalcXG</h2>
          </div>
          <button type="button" className="guide-trigger" autoFocus onClick={() => helpDialog.current?.close()}>Close</button>
        </div>
        <dl>
          <div><dt>Enter and edit</dt><dd>Tap the keypad or type numbers and operators. <kbd>Enter</kbd> or <kbd>=</kbd> solves, <kbd>Backspace</kbd> removes the last entry (or swipe across an unfinished expression on a touch screen), and <kbd>Esc</kbd> or <strong>AC</strong> clears the display. <strong>±</strong> changes the sign; <strong>%</strong> divides by 100.</dd></div>
          <div><dt>Scientific mode</dt><dd>Switch to <strong>Scientific</strong> for parentheses, powers, roots, logs, absolute value, sine, cosine, tangent, π and e. Close the parenthesis after entering a function’s value.</dd></div>
          <div><dt>Degrees or radians</dt><dd>Choose <strong>DEG</strong> for degrees or <strong>RAD</strong> for radians. In DEG, try <code>sin(30)</code> to get <code>0.5</code>.</dd></div>
          <div><dt>Recall a calculation</dt><dd>Tap a row in <strong>History</strong> to reuse its result. History stays in this browser. <strong>Clear history</strong> removes the saved list; AC does not.</dd></div>
          <div><dt>Memory</dt><dd>M+ and M− evaluate and add or subtract the current value from memory. MR retains exact rational values; approximate memory uses the stored numeric precision. Recall into an empty display if an expression cannot safely hold the value. MC clears memory. Search history by expression or result.</dd></div>
          <div><dt>Currency converter</dt><dd>Choose Currency, enter an amount, select a source and add one or more targets. Swap any pair or remove a target. Conversion is local; the indicative provider quotes are delayed and their observation time appears for every currency. Saved quotes are labeled offline.</dd></div>
          <div><dt>Appearance and motion</dt><dd>Open <strong>Styles</strong> to choose one of 13 visual worlds. The sun/moon control switches dark or light. Background motion runs while the workspace is visible, and pauses when the tab is hidden. Your calculation and history stay unchanged.</dd></div>
          <div><dt>Install and use offline</dt><dd>Use your browser’s Install or Add to Home Screen option if offered. Once the first online visit finishes loading, CalcXG can work offline in supported browsers.</dd></div>
        </dl>
      </dialog>
      {showTop&&<button type="button" className="calc-scroll-top" aria-label="Back to top" onClick={goTop}><span aria-hidden="true">↑</span><small>Top</small></button>}
    </main>
  );
}

export default App;
