import {exactDeserialize,exactToNumber} from './exactNumber.js';
import { historyLimit, initialState, formatAnswer, formatLegacyAnswer, isStoredExpression, validatedAnswer } from './calculator';

export const calculatorStorageKey = 'calcxg.settings.v1';
const key=calculatorStorageKey;
export function calculatorStorageToken(){try{return {ok:true,raw:window.localStorage.getItem(key)};}catch{return {ok:false,raw:null};}}
const maxSavedCharacters = 32768;
const initialHistoryWindow = historyLimit * 2;
const resultPattern = /^-?(?:\d+(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?$/i;
const validAngle = value => value === 'RAD' || value === 'DEG';

export function restoreCalculator() {
  try {
    const raw = window.localStorage.getItem(key);
    // The application's own payload is much smaller; ignore oversized legacy/tampered values.
    if(!raw||raw.length>maxSavedCharacters||raw.length>8192&&!raw.startsWith('{"version":1,"exactSchema":1,'))return initialState;
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.version !== 1) return initialState;
    const history = Array.isArray(parsed.history) ? parsed.history.slice(0, initialHistoryWindow).filter(entry =>
      entry && typeof entry.expression === 'string' && entry.expression.length > 0 &&
      entry.expression.length <= 160 && isStoredExpression(entry.expression) && typeof entry.result === 'string' &&
      entry.result.length <= 32 && resultPattern.test(entry.result) && Number.isFinite(Number(entry.result)) && validAngle(entry.angle)
    ).slice(0, historyLimit).map(entry => {
      const {expression,result,angle,precise,exact,approximate}=entry;
      if(exact!==undefined){const a=validatedAnswer(result,precise,exact,approximate);return a?{expression,result:a.display,angle,precise:a.precise,...(a.exact?{exact:a.exact}:{})}:{expression,result,angle,approximate:true};}
      if(approximate===true){const a=validatedAnswer(result,precise,undefined,true);return a?{expression,result:a.display,angle,...(Number(a.display)!==a.precise?{precise:a.precise}:{}),approximate:true}:{expression,result,angle,approximate:true};}
      // New-schema canonical terminating decimal displays are themselves the
      // exact value. Never run those through the 14-digit legacy formatter.
      if(parsed.exactSchema===1&&precise===undefined){const a=validatedAnswer(result,undefined,undefined,false);if(a)return {expression,result:a.display,angle,...(a.exact?{precise:a.precise,exact:a.exact}:{}),...(a.approximate&&!a.exact?{approximate:true}:{})};}
      // Restore exact internal values written by either formatter. Entries from
      // earlier versions without verified precise data are reformatted from the
      // saved display, without pretending to recover precision they never saved.
      const hasPrecise = Number.isFinite(precise) &&
        (formatAnswer(precise) === result || formatLegacyAnswer(precise) === result);
      return hasPrecise
        ? { expression, result: formatAnswer(precise), angle, precise }
        : { expression, result: formatAnswer(Number(result)), angle };
    }) : [];
    const memory=Number.isFinite(parsed.memory)?parsed.memory:null;let memoryExact;try{const r=exactDeserialize(parsed.memoryExact);if(r&&memory!==null&&exactToNumber(r)===memory)memoryExact=parsed.memoryExact;}catch{}return {...initialState,history,memory,memoryExact,memoryApproximate:memory!==null&&!memoryExact&&(parsed.memoryApproximate===true||parsed.memoryExact!==undefined||!Number.isSafeInteger(memory))||undefined,angle:validAngle(parsed.angle)?parsed.angle:initialState.angle};
  } catch {
    return initialState;
  }
}

export function saveCalculator(history, angle, expected = undefined, memory = undefined,memoryExact=undefined,memoryApproximate=undefined) {
  try {
    if(expected!==undefined&&window.localStorage.getItem(key)!==expected)return {ok:false,reason:'stale'};
    const raw=JSON.stringify({version:1,exactSchema:1,history,angle, ...(Number.isFinite(memory)?{memory,...(memoryExact?{memoryExact}:{}),...(memoryApproximate?{memoryApproximate:true}:{})}:{}) });
    if(raw.length>maxSavedCharacters)return {ok:false,reason:'unavailable'};window.localStorage.setItem(key,raw);
    return {ok:true,raw};
  } catch {
    // Storage may be disabled or full; current page still works.
    return {ok:false,reason:'unavailable'};
  }
}
