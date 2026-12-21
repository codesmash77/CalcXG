import { format, parse } from 'mathjs/number';

const maximumLength = 160;
const functions = new Set(['sqrt', 'sin', 'cos', 'tan', 'log', 'log10', 'abs', 'exp']);
const constants = new Set(['pi', 'e']);
const operators = new Set(['add', 'subtract', 'multiply', 'divide', 'pow', 'unaryPlus', 'unaryMinus']);

function permitted(node) {
  if (node.isConstantNode) return typeof node.value === 'number' && Number.isFinite(node.value);
  if (node.isParenthesisNode) return permitted(node.content);
  if (node.isSymbolNode) return constants.has(node.name);
  if (node.isOperatorNode) return operators.has(node.fn) && node.args.every(permitted);
  if (node.isFunctionNode) {
    return node.fn.isSymbolNode && functions.has(node.fn.name) &&
      node.args.length === 1 && permitted(node.args[0]);
  }
  return false;
}

function trigScope(angle) {
  if (angle !== 'DEG') return {
    tan: value => {
      const quarterTurns = value / (Math.PI / 2);
      return Math.abs(value % Math.PI) === Math.PI / 2 ||
        (Number.isInteger(quarterTurns) && Math.abs(quarterTurns % 2) === 1)
        ? NaN : Math.tan(value);
    },
  };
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

export function calculate(expression, angle = 'RAD') {
  if (!expression || expression.length > maximumLength) {
    throw new Error('Enter a calculation of up to 160 characters.');
  }
  let tree;
  try {
    tree = parse(expression);
  } catch {
    throw new Error('Check the expression and close any open parentheses.');
  }
  if (!permitted(tree)) throw new Error('Use numbers, arithmetic, and the listed functions.');
  let value;
  try {
    value = tree.evaluate(trigScope(angle));
  } catch {
    throw new Error('That calculation could not be completed.');
  }
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error('That calculation has no finite real result.');
  }
  return format(Object.is(value, -0) ? 0 : value, { precision: 14 });
}

export const historyLimit = 12;
export const initialState = { expression: '', error: '', isResult: false, angle: 'RAD', history: [] };
const unaryPosition = prefix => !prefix || /[+*/^(-]$/.test(prefix);
const binaryOperator = /^[+*/^-]$/;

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
  const edit = (next) => next.length <= maximumLength
    ? { ...state, expression: next, error: '', isResult: false }
    : { ...state, error: 'Maximum length is 160 characters.' };
  if (action.type === 'clear') return { ...initialState, angle: state.angle, history };
  if (action.type === 'angle' && (action.value === 'DEG' || action.value === 'RAD')) {
    return { ...state, angle: action.value };
  }
  if (action.type === 'clearHistory') return { ...state, history: [] };
  if (action.type === 'recall') return { ...edit(action.value), isResult: true };
  if (action.type === 'backspace') return edit(expression.slice(0, -1));
  if (action.type === 'sign') return edit(toggleSign(expression));
  if (action.type === 'percent') {
    const [prefix, operand] = splitOperand(expression);
    return operand
      ? edit(prefix + '(' + operand + '/100)')
      : { ...state, error: 'Enter a number before using percent.' };
  }
  if (action.type === 'evaluate') {
    if (!expression || state.isResult) return state;
    try {
      const result = calculate(expression, state.angle);
      return { ...state, expression: result, error: '', isResult: true,
        history: [{ expression, result, angle: state.angle }, ...history].slice(0, historyLimit) };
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
    return edit(base + separator + value);
  }
  return state;
}
