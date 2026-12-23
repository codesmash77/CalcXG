import { expect, test } from 'vitest';
import { calculate, calculatorReducer, initialState } from './calculator';

const press = (state, value) => calculatorReducer(state, { type: 'input', value });
const type = (expression, state = initialState) => [...expression].reduce(press, state);
const action = (state, type, value) => calculatorReducer(state, { type, value });

test('operator precedence and scientific functions produce real results', () => {
  expect(calculate('(2+3)*4^2')).toBe('80');
  expect(calculate('sqrt(81)+cos(pi)')).toBe('8');
  expect(calculate('log10(1000)')).toBe('3');
  expect(calculate('0.1+0.2')).toBe('0.3');
});

test('rejects unrestricted Math.js constructs and non-finite results', () => {
  expect(() => calculate('x=1')).toThrow('listed functions');
  expect(() => calculate('2;3')).toThrow('listed functions');
  expect(() => calculate('[1,2]')).toThrow('listed functions');
  expect(() => calculate('sum(1,2)')).toThrow('listed functions');
  expect(() => calculate('1/0')).toThrow('finite real');
  expect(() => calculate('sqrt(-1)')).toThrow('finite real');
  expect(() => calculate('('.repeat(161))).toThrow('160');
});

test('keeps evaluated results editable, supports chaining and starts fresh on digits', () => {
  const result = action(type('11+1'), 'evaluate');
  expect(result.expression).toBe('12');
  expect(action(result, 'backspace').expression).toBe('1');
  expect(action(type('*2', result), 'evaluate').expression).toBe('24');
  expect(type('7', result).expression).toBe('7');
  expect(action(result, 'evaluate').history).toHaveLength(1);
});

test('changes the last operand sign in place and undoes it', () => {
  const value = type('2+3');
  const flipped = action(value, 'sign');
  expect(flipped.expression).toBe('2+-3');
  expect(action(flipped, 'sign').expression).toBe(value.expression);
  expect(action(flipped, 'evaluate').expression).toBe('-1');
  expect(action(type('2*(3+4)'), 'sign').expression).toBe('2*-(3+4)');
});

test('percent divides the last operand by 100 without contextual percentage assumptions', () => {
  expect(action(action(type('20*5'), 'percent'), 'evaluate').expression).toBe('1');
  expect(action(action(type('50+10'), 'percent'), 'evaluate').expression).toBe('50.1');
  expect(action(initialState, 'percent').error).toMatch(/enter a number/i);
});

test('an invalid expression stays editable; clearing does not erase history', () => {
  const invalid = action(type('1+'), 'evaluate');
  expect(invalid.expression).toBe('1+');
  expect(invalid.error).toBeTruthy();
  const repaired = action(press(invalid, '2'), 'evaluate');
  expect(repaired.expression).toBe('3');
  expect(repaired.error).toBe('');
  expect(action(repaired, 'clear').history).toEqual([{ expression: '1+2', result: '3', angle: 'RAD' }]);
});

test('supports radians and degrees without treating undefined tangents as finite', () => {
  expect(calculate('sin(30)', 'DEG')).toBe('0.5');
  expect(calculate('sin(pi/2)', 'RAD')).toBe('1');
  expect(calculate('sin(180)', 'DEG')).toBe('0');
  expect(calculate('cos(180)', 'DEG')).toBe('-1');
  expect(() => calculate('tan(90)', 'DEG')).toThrow('finite real');
  expect(() => calculate('tan(pi/2)', 'RAD')).toThrow('finite real');
  expect(() => calculate('tan(101*pi/2)', 'RAD')).toThrow('finite real');
  expect(Number(calculate('sin(1e-14)', 'DEG'))).toBeGreaterThan(0);
  expect(Number(calculate('tan(90-1e-14)', 'DEG'))).toBeGreaterThan(1e14);
});

test('uses unambiguous multiplication around numbers, constants, functions, and groups', () => {
  const input = ['2', 'e', '+', '2'].reduce(press, initialState);
  expect(input.expression).toBe('2*e+2');
  expect(Number(action(input, 'evaluate').expression)).toBeCloseTo(2 * Math.E + 2);
  const withPi = ['2', 'pi'].reduce(press, initialState);
  expect(action(withPi, 'sign').expression).toBe('2*-pi');
  expect(action(action(type('2(3)'), 'sign'), 'evaluate').expression).toBe('-6');
  const withRoot = ['2', 'sqrt(', '4', ')'].reduce(press, initialState);
  expect(action(withRoot, 'evaluate').expression).toBe('4');
});

test('handles nested operators, implicit multiplication and extreme finite numbers without an evaluator', () => {
  expect(calculate('-2^2 + 4^-2')).toBe('-3.9375');
  expect(calculate('2(3+4)')).toBe('14');
  expect(calculate('1/2pi')).toBe('1.5707963267949');
  expect(calculate('1e-309*2')).toBe('2e-309');
  expect(calculate('('.repeat(78) + '2' + ')'.repeat(78))).toBe('2');
  expect(() => calculate(null)).toThrow('160');
});

test('rejects invalid intermediate terms even when the final IEEE value appears finite', () => {
  for (const formula of ['1/(1/0)', 'sqrt(-1)^0', 'exp(1000)^0', 'tan(pi/2)^0', '1/(10^400)']) {
    expect(() => calculate(formula)).toThrow('finite real');
  }
  expect(calculate('1/(10^300)')).toBe('1e-300');
});

test('exact radians quadrants agree with degrees without snapping nearby values', () => {
  expect(calculate('cos(pi/2)')).toBe('0');
  expect(calculate('sin(-pi)')).toBe('0');
  expect(calculate('cos(2*pi)')).toBe('1');
  expect(Number(calculate('cos(pi/2+1e-13)'))).not.toBe(0);
});

test('carries hidden double precision through operators and history recall without changing the display', () => {
  const oneThird = action(type('1/3'), 'evaluate');
  expect(oneThird.expression).toBe('0.33333333333333');
  expect(oneThird.history[0].precise).toBe(1 / 3);
  expect(action(type('*3', oneThird), 'evaluate').expression).toBe('1');
  const recalled = calculatorReducer(initialState, {type:'recall',value:oneThird.expression,precise:oneThird.history[0].precise});
  expect(action(type('*3', recalled), 'evaluate').expression).toBe('1');
  expect(action(type('^2', action(type('0-2'), 'evaluate')), 'evaluate').expression).toBe('4');
  expect(type('7', oneThird).continued).toBeUndefined();
  const reduced = action(action(type('*', oneThird), 'backspace'), 'backspace');
  expect(reduced.continued).toBeUndefined();
});

test('reports unsafe integer, overflow, and zero underflow without suppressing real zeros', () => {
  for (const text of ['(-1)^9007199254740993', '9007199254740992.0']) expect(() => calculate(text)).toThrow(/integer/);
  for (const text of ['1e-324', '1e-300*1e-300', '1e-300/1e300', 'exp(-1000)', '1e-100^4']) expect(() => calculate(text)).toThrow(/too close to zero/);
  for (const text of ['1e999', '1e300*1e300']) expect(() => calculate(text)).toThrow(/finite real/);
  expect(calculate('1e300')).toBe('1e+300');
  expect(calculate('0/1e300')).toBe('0');
  expect(calculate('0e-999')).toBe('0');
});

test('history distinguishes chained Ans from a newly entered negative power', () => {
  const negative = action(type('0-2'), 'evaluate');
  const chained = action(type('^2', negative), 'evaluate');
  expect(chained.history[0]).toEqual({expression:'Ans^2',result:'4',angle:'RAD'});
  expect(action(type('-2^2'), 'evaluate').history[0]).toEqual({expression:'-2^2',result:'-4',angle:'RAD'});
  expect(action(type('*3', action(type('1/3'), 'evaluate')), 'evaluate').history[0].expression).toBe('Ans*3');
});

test('implicit multiplication cannot hide an unsafe integer or underflow', () => {
  for (const expr of ['9007199254740993pi', '9007199254740993e0pi', '9007199254740993(2)'])
    expect(() => calculate(expr)).toThrow(/integer/);
  expect(() => calculate('1e-324pi')).toThrow(/too close to zero/);
  expect(calculate('2pi')).toBe('6.2831853071796');
  expect(calculate('2e2*pi')).toBe('628.31853071796');
  expect(() => calculate('Ans^2')).toThrow();
});

test('shows plain decimal for ordinary magnitudes and scientific notation only at extremes', () => {
  for (const [formula, expected] of [
    ['100000+120000', '220000'], ['1/1000000', '0.000001'],
    ['10^9', '1000000000'], ['10^14', '100000000000000'],
    ['999999999999999', '999999999999999'], ['-10^14', '-100000000000000'],
    ['1/10^9', '0.000000001'], ['10^15', '1e+15'], ['1/10^10', '1e-10']
  ]) expect(calculate(formula)).toBe(expected);
  const result = action(type('10^9/3'), 'evaluate');
  expect(result.expression).toBe('333333333.33333');
  expect(result.history[0].precise).toBe(1e9/3);
  expect(action(type('*3', result), 'evaluate').expression).toBe('1000000000');
});

test('replaces repeated binary operators, keeps unary minus, rejects incomplete evaluation',()=>{
 const screenshot=type('66/*-/');expect(screenshot.expression).toBe('66/');const failed=action(screenshot,'evaluate');expect(failed.error).toBeTruthy();expect(failed.history).toHaveLength(0);
 expect(action(type('6*-2'),'evaluate').expression).toBe('-12');
 expect(action(type('2^-3'),'evaluate').expression).toBe('0.125');
 expect(action(type('2--3'),'evaluate').expression).toBe('5');
 expect(type('2*--').expression).toBe('2*-');
 expect(type('/').expression).toBe('');
 expect(type('(-*').expression).toBe('(-');
 expect(action(type('66/*-/2'),'evaluate').expression).toBe('33');
});
test('guards decimal points, unmatched closing groups and empty functions while retaining repair',()=>{
 const d=type('1.2.');expect(d.expression).toBe('1.2');expect(d.error).toMatch(/decimal/);
 expect(type('2)').expression).toBe('2');expect(type('()').expression).toBe('(');
 const incomplete=['sqrt(',')'].reduce(press,initialState);expect(incomplete.expression).toBe('sqrt(');expect(action(incomplete,'evaluate').history).toHaveLength(0);
 expect(action(type('4)',incomplete),'evaluate').expression).toBe('2');
 expect(action(type('2(3+4)'),'evaluate').expression).toBe('14');
 expect(action(type('1.5E-2'),'evaluate').expression).toBe('0.015');
 expect(type('1E+-').expression).toBe('1e-');expect(type('1E*').expression).toBe('1e');
 expect(()=>calculate('2++3')).toThrow();expect(()=>calculate('2***3')).toThrow();expect(()=>calculate('2.3.4')).toThrow();
 expect(calculate('2e+3')).toBe('2000');
});

test('exhaustively keeps operator pairs/triples in a repairable mathematical prefix',()=>{
 const ops=['+','-','*','/','^'];const sequences=ops.flatMap(a=>ops.flatMap(b=>[[a,b],...ops.map(c=>[a,b,c])]));
 for(const sequence of sequences){
  const start=type('7');const state=sequence.reduce(press,start);
  expect(state.expression,sequence.join('')).toMatch(/^7[+*\/^-]-?$/);
  const incomplete=action(state,'evaluate');expect(incomplete.history).toHaveLength(0);expect(incomplete.error).toBeTruthy();
  const done=action(press(state,'2'),'evaluate');expect(done.error,sequence.join('')).toBe('');expect(done.history).toHaveLength(1);expect(Number.isFinite(Number(done.expression))).toBe(true);
  const empty=sequence.reduce(press,initialState);expect(empty.expression).toMatch(/^-?$/);expect(action(press(empty,'2'),'evaluate').history).toHaveLength(1);
  const group=sequence.reduce(press,type('2*('));expect(group.expression).toMatch(/^2\*\(-?$/);expect(action(type('3)',group),'evaluate').error).toBe('');
 }
});
test('the exact 55 divide-minus-multiply-divide sequence replaces pending operators',()=>{
 const state=type('55/-*/');expect(state.expression).toBe('55/');expect(action(state,'evaluate').history).toHaveLength(0);expect(action(type('2',state),'evaluate').expression).toBe('27.5');
});
test('incomplete exponent cannot become Euler, a percent or accidental signed subtraction',()=>{
 for(const formula of ['1E','1E+','1E-']){
  const state=type(formula);expect(state.expression).toMatch(/^1e[+-]?$/);
  for(const operation of ['evaluate','sign','percent']){const next=action(state,operation);expect(next.expression).toBe(state.expression);expect(next.error).toBeTruthy();expect(next.history).toHaveLength(0);}
  expect(press(state,'*').expression).toBe(state.expression);
  expect(action(press(state,'2'),'evaluate').history).toHaveLength(1);
 }
 for(const formula of ['1e','1e+','1e-'])expect(()=>calculate(formula)).toThrow(/exponent/);
 expect(Number(calculate('1*e'))).toBeCloseTo(Math.E);
 expect(action(type('1E+2'),'evaluate').expression).toBe('100');expect(action(type('1E-2'),'evaluate').expression).toBe('0.01');
});
test('partially erased functions and constants must be repaired instead of turning into numbers',()=>{
 const root=action(press(initialState,'sqrt('),'backspace'),log=action(action(press(initialState,'log10('),'backspace'),'backspace');
 expect(root.expression).toBe('sqrt');expect(log.expression).toBe('log1');
 for(const state of [root,log,action(press(initialState,'pi'),'backspace')]){
  for(const value of ['+','*','/','^','2','.',')']){const next=press(state,value);expect(next.expression).toBe(state.expression);expect(next.error).toBeTruthy();}
  expect(action(state,'percent').expression).toBe(state.expression);expect(action(state,'sign').expression).toBe(state.expression);expect(action(state,'evaluate').history).toHaveLength(0);
 }
 expect(action(type('81)',press(root,'(')),'evaluate').expression).toBe('9');
 expect(action(type('100)',press(action(log,'backspace'),'(')),'evaluate').expression).toBe('4.6051701859881');
});
test('percent and signs retain valid negative operands, scientific numbers, and nested groups',()=>{
 const cases=[['5*-2','percent','-0.1'],['1E-2','percent','0.0001'],['2*(3+4)','sign','-14'],['2^-3','evaluate','0.125']];
 for(const [formula,op,expected] of cases){const v=action(type(formula),op),done=op==='evaluate'?v:action(v,'evaluate');expect(done.expression).toBe(expected);}
 expect(action(type('.5+0.5'),'evaluate').expression).toBe('1');
 expect(type('1..2').expression).toBe('1.2');expect(type('1E+2.').expression).toBe('1e+2');
});

test('memory stores exact result, survives AC, and recalls precise value', () => {
  const oneThird=action(type('1/3'),'evaluate');
  const stored=action(oneThird,'memoryAdd');
  expect(stored.memory).toBe(1/3);
  const recalled=action(action(stored,'clear'),'memoryRecall');
  expect(action(type('*3',recalled),'evaluate').expression).toBe('1');
  expect(action(recalled,'memoryClear').memory).toBe(null);
  expect(action(recalled,'clearHistory').memory).toBe(1/3);
});
test('memory can add/subtract or recall a signed value after an operator; invalid input cannot overwrite it', () => {
  const first=action(type('5'),'memoryAdd');
  const negative=action(type('9',action(first,'clear')),'memorySubtract');
  // AC clears the expression but preserves memory.
  expect(negative.memory).toBe(-4);
  const recalled=action(type('2*',action(negative,'clear')),'memoryRecall');
  expect(action(recalled,'evaluate').expression).toBe('-8');
  expect(action(type('1+',action(negative,'clear')),'memoryAdd').memory).toBe(-4);
  expect(action(type('3',action(negative,'clear')),'memoryRecall').error).toMatch(/operator/);
});
