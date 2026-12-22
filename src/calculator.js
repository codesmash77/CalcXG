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
  let tree;
  try {
    tree = parse(expression);
  } catch {
    throw new Error('Check the expression and close any open parentheses.');
  }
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
export const initialState = { expression: '', error: '', isResult: false, angle: 'RAD', history: [] };
const unaryPosition = prefix => !prefix || /[+*/^(-]$/.test(prefix);
const binaryOperator = /^[+*/^-]$/;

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
    ? { ...state, expression: next, error: '', isResult: false, continued }
    : { ...state, error: 'Maximum length is 160 characters.' };
  if (action.type === 'clear') return { ...initialState, angle: state.angle, history };
  if (action.type === 'angle' && (action.value === 'DEG' || action.value === 'RAD')) {
    return { ...state, angle: action.value };
  }
  if (action.type === 'clearHistory') return { ...state, history: [] };
  if (action.type === 'recall') {
    const precise = action.precise ?? Number(action.value);
    return { ...edit(action.value, { display: action.value, precise }), isResult: true };
  }
  if (action.type === 'backspace') {
    const next = expression.slice(0, -1);
    return edit(next, !state.isResult && state.continued && next.startsWith(state.continued.display)
      ? state.continued : undefined);
  }
  if (action.type === 'sign') {
    const next = toggleSign(expression);
    return edit(next, state.continued && next.startsWith(state.continued.display + expression[state.continued.display.length])
      ? state.continued : undefined);
  }
  if (action.type === 'percent') {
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
        history: [row, ...history].slice(0, historyLimit) };
    } catch (error) {
      return { ...state, error: error.message };
    }
  }
  if (action.type === 'input') {
    const value = action.value;
    if (!/^(?:[0-9.+*/^()-]|pi|e|(?:sqrt|sin|cos|tan|log|log10|abs|exp)\()$/.test(value)) {
      return state;
    }
    // An operator continues from the answer; a number or function starts fresh.
    const base = state.isResult && !binaryOperator.test(value) ? '' : expression;
    if (value === '.' && /[0-9]*\.[0-9]*$/.test(base)) return state;
    // Make keypad implicit multiplication explicit so "2" + "e" cannot turn
    // into an exponent token if another digit follows. Formatted results can
    // still contain ordinary scientific notation.
    const startsGroup = /^(?:\(|[a-z])/.test(value);
    const startsNumber = /^[.0-9]$/.test(value);
    const endsConstant = /pi$|(?:^|[+*/^(-])e$/.test(base);
    const endsGroup = base.endsWith(')') || endsConstant;
    const endsAtom = /[0-9.]$/.test(base) || endsGroup;
    const separator = (startsGroup && endsAtom) || (startsNumber && endsGroup) ? '*' : '';
    return edit(base + separator + value, base && state.continued ? state.continued : undefined);
  }
  return state;
}
