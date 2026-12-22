import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, expect, test } from 'vitest';
import '@testing-library/jest-dom/vitest';

beforeEach(() => window.localStorage.clear());
afterEach(cleanup);
import App from './App';

const click = name => fireEvent.click(screen.getByRole('button', { name }));
const key = value => fireEvent.keyDown(document.body, { key: value });
const readout = () => screen.getByTestId('calculator-readout');

test('uses the real keypad to evaluate, edit and recall a result', () => {
  render(<App />);
  ['9', 'Add', '3', 'Equals'].forEach(click);
  expect(readout()).toHaveTextContent('12');
  click('Backspace');
  expect(readout()).toHaveTextContent(/^1$/);
  click('Recall result 12 for 9+3 in radians');
  expect(readout()).toHaveFocus();
  expect(readout()).toHaveTextContent('12');
  click('Clear history');
  expect(screen.getByText('No calculations yet.')).toBeInTheDocument();
});

test('supports physical keyboard and inline, recoverable errors', () => {
  render(<App />);
  ['1', '/', '0', 'Enter'].forEach(key);
  expect(screen.getByRole('status')).toHaveTextContent('no finite real result');
  ['Backspace', '2', '='].forEach(key);
  expect(readout()).toHaveTextContent('0.5');
  expect(screen.getByRole('status')).toHaveTextContent('Result: 0.5');
  key('Escape');
  expect(readout()).toHaveTextContent(/^0$/);
});

test('includes accessible scientific controls with a radians hint', () => {
  render(<App />);
  click('Scientific');
  expect(screen.getByText('Trig uses radians.')).toBeInTheDocument();
  ['Square root', '8', '1', 'Close parenthesis', 'Equals'].forEach(click);
  expect(readout()).toHaveTextContent(/^9$/);
});

test('keeps history and angle after reload and removes cleared history from storage', () => {
  const first = render(<App />);
  click('Scientific');
  click('Degrees');
  ['Sine', '3', '0', 'Close parenthesis', 'Equals'].forEach(click);
  expect(readout()).toHaveTextContent(/^0\.5$/);
  first.unmount();

  const second = render(<App />);
  click('Scientific');
  expect(screen.getByRole('button', { name: 'Degrees' })).toHaveAttribute('aria-pressed', 'true');
  click('Recall result 0.5 for sin(30) in degrees');
  expect(readout()).toHaveTextContent(/^0\.5$/);
  click('Clear history');
  second.unmount();
  render(<App />);
  expect(screen.getByText('No calculations yet.')).toBeInTheDocument();
});

test('does not break setup when saved calculator data is malformed', () => {
  window.localStorage.setItem('calcxg.settings.v1', '{bad');
  render(<App />);
  expect(readout()).toHaveTextContent(/^0$/);
  expect(screen.getByText('No calculations yet.')).toBeInTheDocument();
});

test('ignores oversized saved history before JSON parsing', () => {
  window.localStorage.setItem('calcxg.settings.v1', JSON.stringify({
    version: 1, angle: 'DEG', history: [{ expression: 'x'.repeat(9000), result: '2', angle: 'DEG' }],
  }));
  render(<App />);
  click('Scientific');
  expect(screen.getByRole('button', { name: 'Radians' })).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByText('No calculations yet.')).toBeInTheDocument();
});

test('offers first-use help without blocking the keypad and remembers Skip', () => {
  const app = render(<App />);
  expect(screen.getByRole('complementary', { name: 'First-use tip' })).toBeInTheDocument();
  ['2','Add','3','Equals'].forEach(click);
  expect(readout()).toHaveTextContent('5');
  click('Skip');
  expect(screen.queryByRole('complementary', { name: 'First-use tip' })).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Help' })).toHaveFocus();
  app.unmount();
  render(<App />);
  expect(screen.queryByRole('complementary', { name: 'First-use tip' })).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: /Recall result 5/ })).toBeInTheDocument();
});

test('keypad and keyboard protect invalid repeated operators and incomplete history',()=>{
 render(<App/>);
 ['6','6','Divide','Multiply','Subtract','Divide'].forEach(click);
 expect(readout()).toHaveTextContent(/^66÷$/);
 click('Equals');expect(screen.getByRole('status')).toHaveTextContent(/check the expression/i);
 expect(screen.getByText('No calculations yet.')).toBeInTheDocument();
 ['2','Enter'].forEach(key);expect(readout()).toHaveTextContent(/^33$/);
 key('Escape');['6','*','-','2','Enter'].forEach(key);expect(readout()).toHaveTextContent(/^−12$/);
 key('Escape');['1','.','5','.'].forEach(key);expect(readout()).toHaveTextContent(/^1\.5$/);
 key('Escape');['1','E','-','2','Enter'].forEach(key);expect(readout()).toHaveTextContent(/^0\.01$/);
});
test('motion preference cycles and survives reload without disturbing history',()=>{
 const first=render(<App/>);click('Background motion: System');expect(screen.getByRole('main')).toHaveAttribute('data-motion','on');click('Background motion: On');expect(screen.getByRole('main')).toHaveAttribute('data-motion','still');first.unmount();render(<App/>);expect(screen.getByRole('main')).toHaveAttribute('data-motion','still');click('Background motion: Still');expect(screen.getByRole('main')).toHaveAttribute('data-motion','system');
});
