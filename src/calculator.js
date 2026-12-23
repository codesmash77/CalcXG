import { create, format, parseDependencies } from 'mathjs/number';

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

function execute(node, trig, budget) {
  if (--budget.left < 0 || !node) throw new Error(syntaxError);
  if (node.isConstantNode && typeof node.value === 'number' && Number.isFinite(node.value)) {
    return node.value;
  }
  if (node.isParenthesisNode) return execute(node.content, trig, budget);
  if (node.isSymbolNode && node.name === 'ans' && Number.isFinite(budget.answer)) return budget.answer;
  if (node.isSymbolNode && constants.has(node.name)) return constants.get(node.name);
  if (node.isOperatorNode) {
    if (node.args.length === 1 && (node.fn === 'unaryPlus' || node.fn === 'unaryMinus')) {
      const x = execute(node.args[0], trig, budget);
      return node.fn === 'unaryMinus' ? -x : x;
    }
    if (node.args.length === 2 && binary.has(node.fn)) {
      const a = execute(node.args[0], trig, budget), b = execute(node.args[1], trig, budget);
      if (node.fn === 'pow' && Number.isInteger(b) && !Number.isSafeInteger(b)) throw new Error(precisionError);
      const result = real(binary.get(node.fn)(a, b));
      if (result === 0 && a !== 0 && b !== 0 && ['multiply', 'divide', 'pow'].includes(node.fn)) {
        throw new Error(underflowError);
      }
      return result;
    }
  }
  if (node.isFunctionNode && node.fn.isSymbolNode && node.args.length === 1 && scalarFunctions.has(node.fn.name)) {
    const op = Object.hasOwn(trig, node.fn.name) ? trig[node.fn.name] : scalarFunctions.get(node.fn.name);
    const result = real(op(execute(node.args[0], trig, budget)));
    if (node.fn.name === 'exp' && result === 0) throw new Error(underflowError);
    return result;
  }
  throw new Error(syntaxError);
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
function evaluateNumber(expression, angle, answer) {
  if (typeof expression !== 'string' || !expression || expression.length > maximumLength) {
    throw new Error('Enter a calculation of up to 160 characters.');
  }
  if (!grammar.test(expression)) throw new Error(syntaxError);
  for (const [literal] of expression.matchAll(numericToken)) {
    const value = real(Number(literal));
    if (value === 0 && /[1-9]/.test(literal.split(/e/i)[0])) throw new Error(underflowError);
    if (/^\d+(?:\.0*)?(?:e[+-]?0+)?$/i.test(literal) && !Number.isSafeInteger(value)) throw new Error(precisionError);
  }
  const tree=expressionTree(expression);
  // Walk only the permitted numeric AST; no Math.js compiler or evaluate scope.
  const value = execute(tree, trigScope(angle), { left: maximumNodes, answer });
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error('That calculation has no finite real result.');
  }
  return Object.is(value, -0) ? 0 : value;
}

// Keep ordinary magnitudes readable without changing the evaluation precision.
// Safe integers under the scientific-notation boundary need no rounding.
export const formatLegacyAnswer = value => format(value, { precision: 14 });
export const formatAnswer = value => Number.isSafeInteger(value) && Math.abs(value) < 1e15
  ? String(value)
  : format(value, { precision: 14, lowerExp: -9, upperExp: 15 });
export function calculate(expression, angle = 'RAD') {
  return formatAnswer(evaluateNumber(expression, angle));
}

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

export function calculatorReducer(state, action) {
  const { expression, history } = state;
  const edit = (next, continued = undefined) => next.length <= maximumLength
    ? { ...state, expression: next, error: '', isResult: false, continued, resultExpression: undefined }
    : { ...state, error: 'Maximum length is 160 characters.' };
  if (action.type === 'clear') return { ...initialState, angle: state.angle, history, memory: state.memory };
  if (action.type === 'angle' && (action.value === 'DEG' || action.value === 'RAD')) {
    return { ...state, angle: action.value };
  }
  if (action.type === 'clearHistory') return { ...state, history: [] };
  if (action.type === 'memoryClear') return { ...state, memory: null };
  if (action.type === 'memoryAdd' || action.type === 'memorySubtract') {
    if (!expression) return { ...state, error: 'Enter a value before storing memory.' };
    try {
      if (state.error) throw Error('Correct the expression before storing memory.');
      const suffix = continuedSuffix(state);
      const value = state.isResult ? (state.continued?.precise ?? Number(expression))
        : evaluateNumber(suffix ? 'ans' + suffix : expression, state.angle, suffix ? state.continued.precise : undefined);
      const current = state.memory ?? 0;
      const next = current + (action.type === 'memoryAdd' ? value : -value);
      if (!Number.isFinite(next) || (Number.isSafeInteger(current) && Number.isSafeInteger(value) && !Number.isSafeInteger(next)))
        throw Error('Memory result exceeds supported numeric precision.');
      return { ...state, memory: next, error: '' };
    } catch (error) { return { ...state, error: error.message }; }
  }
  if (action.type === 'memoryRecall') {
    if (!Number.isFinite(state.memory)) return { ...state, error: 'Memory is empty.' };
    const precise = state.memory;
    if (!expression || state.isResult) {
      const result = formatAnswer(precise);
      return { ...edit(result, {display: result, precise}), isResult: true };
    }
    if (!unaryPosition(expression) || incompleteExponent.test(expression))
      return { ...state, error: 'Add an operator before recalling memory.' };
    const number = Number.isInteger(precise) && !Number.isSafeInteger(precise) ? precise.toExponential() : String(precise);
    return edit(expression + '(' + number + ')', state.continued);
  }
  if (action.type === 'recall') {
    const precise = action.precise ?? Number(action.value);
    return { ...edit(action.value, { display: action.value, precise }), isResult: true, resultExpression: action.source };
  }
  if (action.type === 'backspace') {
    const next = expression.slice(0, -1);
    return edit(next, !state.isResult && state.continued && next.startsWith(state.continued.display)
      ? state.continued : undefined);
  }
  if (action.type === 'sign') {
    if(incompleteExponent.test(expression)||hasPartialSymbol(expression))return {...state,error:'Complete the exponent or function before changing its sign.'};
    const next = toggleSign(expression);
    return edit(next, state.continued && next.startsWith(state.continued.display + expression[state.continued.display.length])
      ? state.continued : undefined);
  }
  if (action.type === 'percent') {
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
      const precise = evaluateNumber(suffix ? 'ans' + suffix : expression, state.angle, suffix ? answer.precise : undefined);
      const result = formatAnswer(precise);
      const row = { expression: suffix ? 'Ans' + suffix : expression, result, angle: state.angle };
      if (Number(result) !== precise) row.precise = precise;
      return { ...state, expression: result, error: '', isResult: true, continued: { display: result, precise },
        history: [row, ...history].slice(0, historyLimit), resultExpression: row.expression };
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
