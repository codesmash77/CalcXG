import React, { useEffect, useReducer, useRef, useState } from 'react';
import { calculatorReducer } from './calculator';
import { restoreCalculator, saveCalculator } from './calculatorStorage';
import './App.css';

const keypad = [
  ['AC', 'Clear all', 'clear'], ['±', 'Change sign', 'sign'], ['%', 'Percent', 'percent'], ['⌫', 'Backspace', 'backspace'],
  ['7'], ['8'], ['9'], ['÷', 'Divide', 'input', '/'],
  ['4'], ['5'], ['6'], ['×', 'Multiply', 'input', '*'],
  ['1'], ['2'], ['3'], ['−', 'Subtract', 'input', '-'],
  ['0'], ['.', 'Decimal point'], ['=', 'Equals', 'evaluate'], ['+', 'Add'],
];
const scientific = [
  ['(', 'Open parenthesis'], [')', 'Close parenthesis'], ['xʸ', 'Power', 'input', '^'], ['√', 'Square root', 'input', 'sqrt('],
  ['sin', 'Sine', 'input', 'sin('], ['cos', 'Cosine', 'input', 'cos('], ['tan', 'Tangent', 'input', 'tan('], ['π', 'Pi', 'input', 'pi'],
  ['ln', 'Natural logarithm', 'input', 'log('], ['log₁₀', 'Base ten logarithm', 'input', 'log10('], ['|x|', 'Absolute value', 'input', 'abs('], ['e', 'Euler’s number', 'input', 'e'],
];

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
  if (/^[0-9.+*/^()-]$/.test(key)) return { type: 'input', value: key };
  return undefined;
}

function KeyGrid({ keys, label, dispatch }) {
  return (
    <div className="key-grid" role="group" aria-label={label}>
      {keys.map(([caption, name = caption, type = 'input', value = caption]) => {
        const isOperator = !/^[0-9.]$/.test(caption);
        return (
          <button type="button" key={caption} aria-label={name}
            className={type === 'evaluate' ? 'key key--equals' : isOperator ? 'key key--operator' : 'key'}
            onClick={() => dispatch({ type, value })}>{caption}</button>
        );
      })}
    </div>
  );
}

function App() {
  const [state, dispatch] = useReducer(calculatorReducer, undefined, restoreCalculator);
  const [scientificMode, setScientificMode] = useState(false);
  const readout = useRef(null);
  const { expression, error, isResult, history, angle } = state;

  useEffect(() => saveCalculator(history, angle), [history, angle]);

  useEffect(() => {
    function handleKey(event) {
      const action = keyAction(event);
      if (action) {
        event.preventDefault();
        dispatch(action);
        if (action.type === 'input' && event.target.closest?.('button, summary, a')) {
          readout.current?.focus({ preventScroll: true });
        }
      }
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  return (
    <main className="calculator-shell">
      <section className="calculator" aria-labelledby="calculator-title">
        <header className="calculator-header">
          <div className="calculator-brand">
            <img className="calculator-mark" src={import.meta.env.BASE_URL + 'calcxg-mark-v2.svg'} width="44" height="44" alt="" />
            <div>
              <p className="calculator-eyebrow">Precision console</p>
              <h1 id="calculator-title">Calc<span>XG</span></h1>
            </div>
          </div>
          <a className="history-jump" href="#calculator-history">History <span aria-hidden="true">↓</span></a>
        </header>
        <div className="calculator-display">
          <div className="readout-label"><span>Expression</span><span>{scientificMode ? angle : 'BASIC'}</span></div>
          <div className="calculator-readout" data-testid="calculator-readout" role="group" aria-label="Calculator display" ref={readout} tabIndex={-1}>
            {display(expression || '0')}
          </div>
          <p className="calculator-error" role="status" aria-live="polite">
            {error || (isResult ? <span className="sr-only">Result: {display(expression)}</span> : null)}
          </p>
        </div>
        <div className="calculator-controls">
          <div className="segmented" role="group" aria-label="Keypad mode">
            <button type="button" aria-pressed={!scientificMode} onClick={() => setScientificMode(false)}>Basic</button>
            <button type="button" aria-pressed={scientificMode} onClick={() => setScientificMode(true)}>Scientific</button>
          </div>
          {scientificMode && (
            <div className="segmented segmented--angle" role="group" aria-label="Angle unit">
              <button type="button" aria-label="Degrees" aria-pressed={angle === 'DEG'}
                onClick={() => dispatch({ type: 'angle', value: 'DEG' })}>DEG</button>
              <button type="button" aria-label="Radians" aria-pressed={angle === 'RAD'}
                onClick={() => dispatch({ type: 'angle', value: 'RAD' })}>RAD</button>
            </div>
          )}
        </div>
        {scientificMode && (
          <div className="calculator-science">
            <p>Trig uses {angle === 'DEG' ? 'degrees' : 'radians'}.</p>
            <KeyGrid keys={scientific} label="Scientific keypad" dispatch={dispatch} />
          </div>
        )}
        <KeyGrid keys={keypad} label="Calculator keypad" dispatch={dispatch} />
        <p className="calculator-help"><kbd>Enter</kbd> solve <kbd>Backspace</kbd> edit <kbd>Esc</kbd> clear</p>
      </section>
      <section className="calculator-history" id="calculator-history" tabIndex={-1} aria-labelledby="history-title">
        <header>
          <h2 id="history-title">History</h2>
          <button type="button" className="history-clear"
            disabled={!history.length} onClick={() => dispatch({ type: 'clearHistory' })}>Clear history</button>
        </header>
        {history.length ? (
          <ol>
            {history.map(({ expression: input, result, angle: unit }, index) => (
              <li key={index}>
                <button type="button" className="history-item"
                  aria-label={'Recall result ' + display(result) + ' for ' + display(input) + ' in ' + (unit === 'DEG' ? 'degrees' : 'radians')}
                  onClick={() => {
                    dispatch({ type: 'recall', value: result });
                    readout.current?.focus();
                  }}>
                  <span>{display(input)} = <small>{unit}</small></span><strong>{display(result)}</strong>
                </button>
              </li>
            ))}
          </ol>
        ) : <p>No calculations yet.</p>}
      </section>
    </main>
  );
}

export default App;
