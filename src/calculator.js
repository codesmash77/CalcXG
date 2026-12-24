import { create, format, parseDependencies } from 'mathjs/number';
import {exactLiteral,exactToNumber,exactBinary,exactNegate,exactAbs,exactSqrt,exactDisplay,exactSerialize,exactDeserialize,exactEquals,exactIntegerExpression,exactLimitError} from './exactNumber.js';

const { parse } = create(parseDependencies);
const maximumLength = 160;
const numericToken = /(?<![a-z0-9_.])(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?/gi;
const precisionError = 'That integer is too large to represent exactly. Use a smaller integer.';
const underflowError = 'That calculation is too close to zero to represent.';
const maximumNodes = maximumLength * 2;
const grammar = /^[0-9a-z.+*/^()\s-]+$/;
const syntaxError = 'Use numbers, arithmetic, and the listed functions.';
const constants = new Map([['pi', Math.PI], ['e', Math.E]]);
const binary = new Map([
  ['add', (a, b) => a + b], ['subtract', (a, b) => a - b],
  ['multiply', (a, b) => a * b], ['divide', (a, b) => a / b],
  ['pow', Math.pow],
]);
const scalarFunctions = new Map([
  ['sqrt', Math.sqrt], ['sin', Math.sin], ['cos', Math.cos],
  ['tan', Math.tan], ['log', Math.log], ['log10', Math.log10],
  ['abs', Math.abs], ['exp', Math.exp],
]);

function real(value) {
  if (!Number.isFinite(value)) throw new Error('That calculation has no finite real result.');
  return value;
}

const exactValue=ratio=>({ratio,number:exactToNumber(ratio)});
const approximateValue=number=>({number:real(number),ratio:null});
function binaryValue(op,a,b,sameExpression=false){
  if(op==='pow'&&a.number<0&&(!b.ratio||b.ratio.d!==1n))throw Error('A negative base requires a proven integer exponent in this calculator.');
  if(a.ratio&&b.ratio){const ratio=exactBinary(op,a.ratio,b.ratio);if(ratio)return exactValue(ratio);}
  const x=a.number,y=b.number;
  if(op==='pow'&&Number.isInteger(y)&&!Number.isSafeInteger(y))throw Error(precisionError);
  const result=real(binary.get(op)(x,y));
  if(result===0&&x!==0&&y!==0&&['multiply','divide','pow'].includes(op))throw Error(underflowError);
  // Never silently lose a small addend or report a false zero after an
  // approximate intermediate. Exact rational-only paths never need this guard.
  if((op==='add'||op==='subtract')&&((x!==0&&y!==0&&(result===x||result===(op==='add'?y:-y)))||(result===0&&x!==0&&y!==0&&!sameExpression)))throw Error('That calculation contains cancellation or a value too small to preserve reliably. Use smaller values.');
  return approximateValue(result);
}
function execute(node,trig,budget){
 if(--budget.left<0||!node)throw Error(syntaxError);
 if(node.isConstantNode&&typeof node.value==='number'&&Number.isFinite(node.value)){
  const literal=budget.literals[budget.at++];if(typeof literal!=='string'||Number(literal)!==node.value)throw Error('Numeric literal provenance could not be verified.');
  return exactValue(exactLiteral(literal));
 }
 if(node.isParenthesisNode)return execute(node.content,trig,budget);
 if(node.isSymbolNode&&node.name==='ans'&&budget.answer)return budget.answer;
 if(node.isSymbolNode&&constants.has(node.name))return approximateValue(constants.get(node.name));
 if(node.isOperatorNode){
  if(node.args.length===1&&['unaryPlus','unaryMinus'].includes(node.fn)){const x=execute(node.args[0],trig,budget);return node.fn==='unaryMinus'?(x.ratio?exactValue(exactNegate(x.ratio)):approximateValue(-x.number)):x;}
  if(node.args.length===2&&binary.has(node.fn)){const start=budget.at,a=execute(node.args[0],trig,budget),mid=budget.at,b=execute(node.args[1],trig,budget),end=budget.at;const same=mid-start===end-mid&&budget.literals.slice(start,mid).every((x,i)=>x===budget.literals[mid+i])&&node.args[0].toString()===node.args[1].toString();return binaryValue(node.fn,a,b,same);}
 }
 if(node.isFunctionNode&&node.fn.isSymbolNode&&node.args.length===1&&scalarFunctions.has(node.fn.name)){
  const name=node.fn.name,x=execute(node.args[0],trig,budget);
  if(x.ratio&&name==='abs')return exactValue(exactAbs(x.ratio));
  if(x.ratio&&name==='sqrt'){const r=exactSqrt(x.ratio);if(r)return exactValue(r);}
  let value=x.number;
  if(x.ratio&&(name==='log'||name==='log10')&&value===1){const delta=exactBinary('subtract',x.ratio,exactLiteral('1'));if(delta.n!==0n){const result=Math.log1p(exactToNumber(delta))/(name==='log10'?Math.LN10:1);if(result===0)throw Error(underflowError);return approximateValue(result);}}
  if(['sin','cos','tan'].includes(name)){
   if(budget.angle==='DEG'&&x.ratio){const d=x.ratio.d,n=x.ratio.n%(360n*d);const reduced={n,d};value=exactToNumber(reduced);if(value%90===0&&n%(90n*d)!==0n)throw Error('Angle lies too close to a quadrant to calculate reliably.');}
   else if(Math.abs(value)>1e15)throw Error('Angle is too large to reduce reliably. Use a smaller angle.');
   else if(budget.angle!=='DEG'&&x.ratio&&value!==0&&Number.isSafeInteger(value/(Math.PI/2)))throw Error('Angle lies too close to a quadrant to calculate reliably. Use symbolic pi or a less rounded angle.');
  }
  const fn=Object.hasOwn(trig,name)?trig[name]:scalarFunctions.get(name);const result=real(fn(value));
  if(name==='exp'&&result===0)throw Error(underflowError);
  return approximateValue(result);
 }
 throw Error(syntaxError);
}


function trigScope(angle) {
  if (angle !== 'DEG') {
    const quadrant = value => {
      const q = value / (Math.PI / 2);
      return Number.isSafeInteger(q) && q * (Math.PI / 2) === value ? (q % 4 + 4) % 4 : -1;
    };
    return {
    sin: value => [0, 1, 0, -1][quadrant(value)] ?? Math.sin(value),
    cos: value => [1, 0, -1, 0][quadrant(value)] ?? Math.cos(value),
    tan: value => {
      const quarterTurns = value / (Math.PI / 2);
      return Math.abs(value % Math.PI) === Math.PI / 2 ||
        (Number.isInteger(quarterTurns) && Math.abs(quarterTurns % 2) === 1)
        ? NaN : Math.tan(value);
    },
    };
  }
  const normalize = degrees => degrees % 360;
  const quadrant = degrees => ((degrees / 90) % 4 + 4) % 4;
  const radians = degrees => normalize(degrees) * Math.PI / 180;
  return {
    sin: degrees => {
      const d = normalize(degrees);
      return d % 90 === 0 ? [0, 1, 0, -1][quadrant(d)] : Math.sin(radians(degrees));
    },
    cos: degrees => {
      const d = normalize(degrees);
      return d % 90 === 0 ? [1, 0, -1, 0][quadrant(d)] : Math.cos(radians(degrees));
    },
    tan: degrees => {
      const d = normalize(degrees);
      if (Math.abs(d % 180) === 90) return NaN;
      return d % 180 === 0 ? 0 : Math.tan(radians(degrees));
    },
  };
}

function expressionTree(expression) {
 if(typeof expression!=='string'||!expression||expression.length>maximumLength)throw Error('Enter a calculation of up to 160 characters.');
 if(!grammar.test(expression))throw Error(syntaxError);
 const joined=expression.replace(/\s/g,'');
 if(/(?:\d+(?:\.\d*)?|\.\d+)e[+-]?$/.test(joined))throw Error('Enter the exponent digits first.');
 const compact=joined.replace(/(?:\d+(?:\.\d*)?|\.\d+)e[+-]?\d+/g,'N');
 if(/[+*/^\-][+*/^]/.test(compact)||/[+*/^\-]--/.test(compact)||/\(\)|\d*\.\d*\./.test(compact))throw Error('Check the operators, decimal points and parentheses.');
 try{return parse(expression)}catch{throw Error('Check the expression and close any open parentheses.');}
}
export function isStoredExpression(expression){
  if(typeof expression!=='string'||!expression||expression.length>maximumLength)return false;
  try{
    const tree=expressionTree(expression.replace(/^Ans(?=[+*/^-])/,'ans'));let left=maximumNodes;
    const allowed=node=>{
      if(--left<0||!node)return false;
      if(node.isConstantNode)return typeof node.value==='number'&&Number.isFinite(node.value);
      if(node.isSymbolNode)return constants.has(node.name)||(node.name==='ans'&&/^Ans(?=[+*/^-])/.test(expression));
      if(node.isParenthesisNode)return allowed(node.content);
      if(node.isOperatorNode)return (node.args.length===1&&['unaryPlus','unaryMinus'].includes(node.fn)||node.args.length===2&&binary.has(node.fn))&&node.args.every(allowed);
      return Boolean(node.isFunctionNode&&node.fn.isSymbolNode&&node.args.length===1&&scalarFunctions.has(node.fn.name)&&node.args.every(allowed));
    };
    return allowed(tree);
  }catch{return false;}
}
function evaluateNumber(expression,angle,answer){
 if(typeof expression!=='string'||!expression||expression.length>maximumLength)throw Error('Enter a calculation of up to 160 characters.');
 if(!grammar.test(expression))throw Error(syntaxError);
 const literals=[...expression.matchAll(numericToken)].map(x=>x[0]);
 for(const literal of literals){const value=real(Number(literal));if(value===0&&/[1-9]/.test(literal.split(/e/i)[0]))throw Error(underflowError);if(/^\d+(?:\.0*)?(?:e[+-]?0+)?$/i.test(literal)&&!Number.isSafeInteger(value))throw Error(precisionError);}
 const tree=expressionTree(expression),budget={left:maximumNodes,answer,literals,at:0,angle};
 const value=execute(tree,trigScope(angle),budget);if(budget.at!==literals.length)throw Error('Numeric literal provenance could not be verified.');return value;
}

// Preserve the original number formatter for backwards-compatible legacy rows.
export const formatLegacyAnswer=value=>format(value,{precision:14});
export const formatAnswer=value=>Number.isSafeInteger(value)&&Math.abs(value)<1e15?String(value):format(value,{precision:14,lowerExp:-9,upperExp:15});
function viewOf(value){
 const exact=value.ratio?exactDisplay(value.ratio):null,display=exact??formatAnswer(value.number);
 const precise=Object.is(value.number,-0)?0:value.number;
 const out={display,precise};
 // Only retain a rational payload when the visible decimal is not itself
 // exactly that value. The display alone is sufficient for terminating results.
 if(value.ratio){let displayed;try{displayed=exactLiteral(display)}catch{}if(!exactEquals(displayed,value.ratio)){out.exact=exactSerialize(value.ratio);out.approximate=true;}}
 else out.approximate=true;
 return out;
}
// Validate stored/displayed answers against bounded canonical rational metadata;
// legacy values with no rational provenance remain approximate, not invented.
export function answerValue(display,precise,exact,approximate=false){
 if(typeof display!=='string'||display.length>32||!Number.isFinite(Number(display)))throw Error('Stored calculation is invalid.');
 if(exact!==undefined){const ratio=exactDeserialize(exact);if(!ratio)throw Error('Stored exact precision is invalid.');const value=exactValue(ratio),view=viewOf(value);if(view.display!==display||Number.isFinite(precise)&&precise!==view.precise)throw Error('Stored exact precision does not match the display.');return value;}
 if(approximate||Number.isFinite(precise)&&Number(display)!==precise)return approximateValue(Number.isFinite(precise)?precise:Number(display));
 return exactValue(exactLiteral(display));
}
export function validatedAnswer(display,precise,exact,approximate=false){
 try{if(exact!==undefined)return viewOf(answerValue(display,precise,exact,approximate));if(Number.isFinite(precise)&&Number(display)!==precise&&![formatAnswer(precise),formatLegacyAnswer(precise)].includes(display))return null;const v=answerValue(display,precise,undefined,approximate);return viewOf(v);}catch{return null;}
}
export function memoryDisplay(number,exact){if(!Number.isFinite(number))return '—';try{const r=exactDeserialize(exact);return r&&exactToNumber(r)===number?viewOf(exactValue(r)).display:formatAnswer(number)}catch{return formatAnswer(number)}}
export function calculate(expression,angle='RAD'){return viewOf(evaluateNumber(expression,angle)).display;}

export const historyLimit = 12;
export const initialState = { expression: '', error: '', isResult: false, angle: 'RAD', history: [], memory: null };
const unaryPosition = prefix => !prefix || /[+*/^(-]$/.test(prefix);
const binaryOperator = /^[+*/^-]$/;
const numericEnd=/(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/;
const incompleteExponent=/(?:\d+(?:\.\d*)?|\.\d+)e[+-]?$/;
const atomEnd=/(?:[0-9.]|pi|e|\))$/;
const partialFunction=/[a-z0-9]+$/;
function hasPartialSymbol(base){const m=base.match(/[a-z][a-z0-9]*$/);return Boolean(m&&m[0]!=='pi'&&m[0]!=='e'&&!/^e\d+$/.test(m[0]));}
function completeAtom(base){if(hasPartialSymbol(base))return false;return atomEnd.test(base)&&!incompleteExponent.test(base)&&!/(?:^|[+*/^(-])\.$/.test(base);}
function openCount(base){return [...base].reduce((n,c)=>n+(c==='('?1:c===')'?-1:0),0);}
function trailingUnaryMinus(base){return base.endsWith('-')&&unaryPosition(base.slice(0,-1));}
function inputEdit(base,value){
  // Keyboard E is explicit scientific notation; the labelled Euler key is
  // still the mathematical constant e and uses multiplication.
  if(value==='E'){
    if(!numericEnd.test(base)||/e[+-]?\d+$/i.test(base)||!completeAtom(base))return {error:'Enter a number before its scientific exponent.'};
    return {next:base+'e'};
  }
  if(incompleteExponent.test(base)){
    if(/^\d$/.test(value))return {next:base+value};
    if(/^[+-]$/.test(value))return {next:base.replace(/[+-]$/,'')+value};
    return {error:'Enter the exponent digits first.'};
  }
  if(value===')'){
    if(openCount(base)<=0)return {error:'There is no open parenthesis to close.'};
    if(!completeAtom(base))return {error:'Enter a value before closing the parenthesis.'};
    return {next:base+value};
  }
  if(binaryOperator.test(value)){
    if(!base||base.endsWith('('))return value==='-'?{next:base+value}:{error:'Enter a value before this operator.'};
    if(trailingUnaryMinus(base)){
      if(value==='-')return {error:'A negative sign is already entered.'};
      const prefix=base.slice(0,-1);
      if(binaryOperator.test(prefix.slice(-1))&&completeAtom(prefix.slice(0,-1)))return {next:prefix.slice(0,-1)+value};
      return {error:'Enter a value after the negative sign.'};
    }
    if(binaryOperator.test(base.slice(-1)))return value==='-'?{next:base+value}:{next:base.slice(0,-1)+value};
    if(!completeAtom(base))return {error:'Complete this value before adding an operator.'};
    return {next:base+value};
  }
  // Backspacing into a function name leaves it editable, not an accidental
  // unknown symbol. The user may close it with '(' or backspace the name.
  const suffix=base.match(partialFunction)?.[0];
  if(suffix&&/[a-z]/.test(suffix)&&!completeAtom(base)&&!incompleteExponent.test(base)){
    if(value==='('&&scalarFunctions.has(suffix))return {next:base+'('};
    return {error:'Finish or erase the function name first.'};
  }
  if(value==='.'&&(/[0-9]*\.[0-9]*$/.test(base)||/e[+-]?\d+$/.test(base)))return {error:'This number already has a decimal or exponent.'};
  const startsGroup=/^(?:\(|[a-z])/.test(value);
  const startsNumber=/^[.0-9]$/.test(value);
  const endsConstant=/pi$|(?:^|[+*/^(-])e$/.test(base);
  const endsGroup=base.endsWith(')')||endsConstant;
  const endsAtom=/[0-9.]$/.test(base)||endsGroup;
  if(startsGroup&&!completeAtom(base)&&base.endsWith('.'))return {error:'Complete this decimal before adding a group.'};
  const separator=(startsGroup&&endsAtom)||(startsNumber&&endsGroup)?'*':'';
  return {next:base+separator+value};
}

export function continuedSuffix(state) {
  const answer = state.continued;
  if (!answer || state.isResult || !state.expression.startsWith(answer.display)) return '';
  const suffix = state.expression.slice(answer.display.length);
  return binaryOperator.test(suffix[0] ?? '') ? suffix : '';
}

function splitOperand(expression) {
  if (expression.endsWith(')')) {
    let depth = 1;
    for (let i = expression.length - 2; i >= 0; i -= 1) {
      if (expression[i] === ')') depth += 1;
      if (expression[i] === '(') depth -= 1;
      if (!depth) {
        const fn = expression.slice(0, i).match(/[a-z][a-z0-9]*$/);
        const start = i - (fn ? fn[0].length : 0);
        return [expression.slice(0, start), expression.slice(start)];
      }
    }
    return [expression, ''];
  }
  const match = expression.match(/(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$|pi$|e$/);
  return match ? [expression.slice(0, match.index), match[0]] : [expression, ''];
}

function toggleSign(expression) {
  const [prefix, operand] = splitOperand(expression);
  if (prefix.endsWith('-') && unaryPosition(prefix.slice(0, -1))) {
    return prefix.slice(0, -1) + operand;
  }
  if (!operand && !unaryPosition(prefix)) return expression;
  return prefix + '-' + operand;
}

function resultState(state,value,source){
 const answer=viewOf(value),row={expression:source,result:answer.display,angle:state.angle};
 if(Number(answer.display)!==answer.precise||answer.exact)row.precise=answer.precise;
 if(answer.exact)row.exact=answer.exact;
 if(answer.approximate&&!answer.exact)row.approximate=true;
 return {...state,expression:answer.display,error:'',isResult:true,continued:answer,history:[row,...state.history].slice(0,historyLimit),resultExpression:source};
}
function currentAnswer(state){const a=state.continued;return answerValue(state.expression,a?.precise,a?.exact,a?.approximate);}
function memoryAnswer(state){
 if(!Number.isFinite(state.memory))return exactValue(exactLiteral('0'));
 if(state.memoryExact){const ratio=exactDeserialize(state.memoryExact);if(!ratio||exactToNumber(ratio)!==state.memory)throw Error('Stored memory precision is invalid.');return exactValue(ratio);}
 return state.memoryApproximate?approximateValue(state.memory):exactValue(exactLiteral(String(state.memory)));
}
export function calculatorReducer(state, action) {
  const { expression, history } = state;
  const edit = (next, continued = undefined) => next.length <= maximumLength
    ? { ...state, expression: next, error: '', isResult: false, continued, resultExpression: undefined }
    : { ...state, error: 'Maximum length is 160 characters.' };
  if (action.type === 'clear') return { ...initialState, angle: state.angle, history, memory:state.memory,memoryExact:state.memoryExact,memoryApproximate:state.memoryApproximate };
  if (action.type === 'angle' && (action.value === 'DEG' || action.value === 'RAD')) {
    return { ...state, angle: action.value };
  }
  if (action.type === 'clearHistory') return { ...state, history: [] };
  if (action.type === 'memoryClear') return { ...state, memory:null,memoryExact:undefined,memoryApproximate:undefined };
  if (action.type === 'memoryAdd' || action.type === 'memorySubtract') {
    if(!expression)return {...state,error:'Enter a value before storing memory.'};
    try{if(state.error)throw Error('Correct the expression before storing memory.');const suffix=continuedSuffix(state),answer=state.continued;
      const value=state.isResult?currentAnswer(state):evaluateNumber(suffix?'ans'+suffix:expression,state.angle,suffix?answerValue(answer.display,answer.precise,answer.exact,answer.approximate):undefined);
      const next=binaryValue(action.type==='memoryAdd'?'add':'subtract',memoryAnswer(state),value);
      const metadata=next.ratio?exactSerialize(next.ratio):undefined;
      return {...state,memory:next.number,memoryExact:metadata,memoryApproximate:!next.ratio||undefined,error:''};
    }catch(e){return {...state,error:e.message};}
  }
  if(action.type==='memoryRecall'){
    if(!Number.isFinite(state.memory))return {...state,error:'Memory is empty.'};
    try{const value=memoryAnswer(state),answer=viewOf(value);
      if(!expression||state.isResult)return {...edit(answer.display,answer),isResult:true};
      if(!unaryPosition(expression)||incompleteExponent.test(expression))throw Error('Add an operator before recalling memory.');
      if(!value.ratio)throw Error('Recall an approximate memory into an empty display first to retain its precision.');
      const n=exactIntegerExpression(value.ratio.n),d=exactIntegerExpression(value.ratio.d),text=value.ratio.d===1n?n:n+'/'+d;
      if(expression.length+text.length+2>maximumLength)throw Error('Recall this exact memory into an empty display first.');
      return edit(expression+'('+text+')',state.continued);
    }catch(e){return {...state,error:e.message};}
  }
  if(action.type==='recall'){
    const answer=validatedAnswer(action.value,action.precise,action.exact,action.approximate);
    if(!answer)return {...state,error:'Stored answer could not be verified. Enter its value manually.'};
    return {...edit(answer.display,answer),isResult:true,resultExpression:action.source};
  }
  if (action.type === 'backspace') {
    const next = expression.slice(0, -1);
    return edit(next, !state.isResult && state.continued && next.startsWith(state.continued.display)
      ? state.continued : undefined);
  }
  if (action.type === 'sign') {
    if(state.isResult){try{const v=currentAnswer(state);return resultState(state,v.ratio?exactValue(exactNegate(v.ratio)):approximateValue(-v.number),'Ans*-1');}catch(e){return {...state,error:e.message};}}
    if(incompleteExponent.test(expression)||hasPartialSymbol(expression))return {...state,error:'Complete the exponent or function before changing its sign.'};
    const next = toggleSign(expression);
    return edit(next, state.continued && next.startsWith(state.continued.display + expression[state.continued.display.length])
      ? state.continued : undefined);
  }
  if (action.type === 'percent') {
    if(state.isResult){try{return resultState(state,binaryValue('divide',currentAnswer(state),exactValue(exactLiteral('100'))),'Ans/100');}catch(e){return {...state,error:e.message};}}
    if(!completeAtom(expression))return {...state,error:'Enter a number before using percent.'};
    const [prefix, operand] = splitOperand(expression);
    return operand
      ? edit(prefix + '(' + operand + '/100)', state.continued && prefix.startsWith(state.continued.display) ? state.continued : undefined)
      : { ...state, error: 'Enter a number before using percent.' };
  }
  if (action.type === 'evaluate') {
    if (!expression || state.isResult) return state;
    try {
      const answer = state.continued;
      const suffix = continuedSuffix(state);
      const value=evaluateNumber(suffix?'ans'+suffix:expression,state.angle,suffix?answerValue(answer.display,answer.precise,answer.exact,answer.approximate):undefined);
      return resultState(state,value,suffix?'Ans'+suffix:expression);
    } catch (error) {
      return { ...state, error: error.message };
    }
  }
  if (action.type === 'input') {
    const value = action.value;
    if (!/^(?:[0-9.+*/^()-]|pi|e|E|(?:sqrt|sin|cos|tan|log|log10|abs|exp)\()$/.test(value)) {
      return state;
    }
    // An operator continues from the answer; a number or function starts fresh.
    const base = state.isResult && !binaryOperator.test(value) ? '' : expression;
    const applied=inputEdit(base,value);
    if(applied.error)return {...state,error:applied.error};
    return edit(applied.next,base&&state.continued?state.continued:undefined);
  }
  return state;
}
