import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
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
test('all thirteen visual styles and independent tone choices preserve current calculation and history',()=>{
 const show=HTMLDialogElement.prototype.showModal,close=HTMLDialogElement.prototype.close;
 HTMLDialogElement.prototype.showModal=function(){this.setAttribute('open','')};
 HTMLDialogElement.prototype.close=function(){this.removeAttribute('open');this.dispatchEvent(new Event('close'))};
 try{
  const first=render(<App/>);['2','Add','3','Equals'].forEach(click);expect(readout()).toHaveTextContent('5');
  key('Escape');['5','5','/','-'].forEach(key);expect(readout()).toHaveTextContent('55÷−');
  const choices=['Transit City','Tactical HUD','Street Hologram','Mechanical Core','Neon Arcade','Crystal Lab','Amber Signal','Runeglass','Infinity Field','Eclipse Ink','Ember Scroll','Crimson Storm','Crimson Iris'];
  for(let i=0;i<choices.length;i++){
    fireEvent.click(screen.getByRole('button',{name:/Choose visual theme, currently/}));
    expect(screen.getByRole('dialog',{name:'Visual themes'})).toBeInTheDocument();
    const dialog=screen.getByRole('dialog',{name:'Visual themes'});
    expect(within(dialog).getAllByRole('button',{name:/^[A-M] · /})).toHaveLength(13);
    fireEvent.click(within(dialog).getByRole('button',{name:new RegExp(choices[i])}));
    expect(readout()).toHaveTextContent('55÷−');
    expect(screen.getByRole('button',{name:/Recall result 5/})).toBeInTheDocument();
    const instrument=first.container.querySelector('.theme-instrument');
    {expect(instrument).toHaveAttribute('aria-hidden','true');expect(instrument.querySelectorAll('button,input,a')).toHaveLength(0);expect(instrument.querySelector('.scene-motion')).not.toBeNull();}
  }
  expect(screen.getByRole('main')).toHaveAttribute('data-look','iris');
  click('Switch to light theme');expect(screen.getByRole('main')).toHaveAttribute('data-theme','light');
  expect(screen.getByRole('main')).toHaveAttribute('data-motion','on');expect(screen.queryByRole('button',{name:/Background motion/})).not.toBeInTheDocument();
  first.unmount();render(<App/>);expect(screen.getByRole('main')).toHaveAttribute('data-look','iris');expect(screen.getByRole('main')).toHaveAttribute('data-theme','light');expect(screen.getByRole('main')).toHaveAttribute('data-motion','on');expect(screen.getByRole('button',{name:/Recall result 5/})).toBeInTheDocument();
 }finally{HTMLDialogElement.prototype.showModal=show;HTMLDialogElement.prototype.close=close}
},15000);
test('invalid stored appearance preferences safely fall back to the original default',()=>{
 localStorage.setItem('calcxg.look.v1','unknown');localStorage.setItem('calcxg.motion.v1','unknown');render(<App/>);expect(screen.getByRole('main')).toHaveAttribute('data-look','transit');expect(screen.getByRole('main')).toHaveAttribute('data-motion','on');
});

test('presents a coherent accessible right-hand arithmetic rail without dropping any controls',()=>{
 render(<App/>);
 const bank=screen.getByRole('group',{name:'Calculator keypad'});
 const buttons=within(bank).getAllByRole('button');
 expect(buttons).toHaveLength(20);
 expect([3,7,11,15,19].map(i=>buttons[i].getAttribute('aria-label'))).toEqual(['Divide','Multiply','Subtract','Add','Equals']);
 expect(buttons[18]).toHaveAccessibleName('Backspace');
 expect(buttons[0]).toHaveClass('key--utility');
 expect(buttons[4]).toHaveClass('key--number');
 expect(buttons[3]).toHaveClass('key--binary');
 ['1','2','Multiply','3','Equals'].forEach(click);
 expect(readout()).toHaveTextContent(/^36$/);
 click('Scientific');
 expect(within(screen.getByRole('group',{name:'Scientific keypad'})).getAllByRole('button')).toHaveLength(12);
 expect(screen.getByRole('button',{name:'Sine'})).toHaveClass('key--function');
});

test('groups all five command rail actions with accessible names',()=>{
 render(<App/>);
 const rail=screen.getByRole('navigation',{name:'Calculator controls'});
 expect(within(rail).getByRole('group',{name:'Appearance'})).toBeInTheDocument();
 expect(within(rail).getByRole('button',{name:/Choose visual theme, currently/})).toBeInTheDocument();
 expect(within(rail).getByRole('button',{name:'Switch to light theme'})).toBeInTheDocument();
 expect(within(rail).getByRole('button',{name:'Help'})).toBeInTheDocument();
 expect(within(rail).getByRole('link',{name:'History'})).toHaveAttribute('href','#calculator-history');
 expect(within(rail).queryByRole('button',{name:/Background motion/})).not.toBeInTheDocument();
 expect(within(rail).getByRole('button',{name:'Updates'})).toBeInTheDocument();
 click('Switch to light theme');
 expect(within(rail).getByRole('button',{name:'Switch to dark theme'})).toBeInTheDocument();
 expect(within(rail).queryByRole('button',{name:/Background motion/})).not.toBeInTheDocument();
});

test('Currency mode discloses saved calculator history without clearing its rows or search query', async()=>{
 const descriptor=Object.getOwnPropertyDescriptor(navigator,'onLine');
 Object.defineProperty(navigator,'onLine',{configurable:true,value:false});
 try{
  render(<App/>); ['9','Multiply','7','Equals'].forEach(click);
  fireEvent.change(screen.getByRole('searchbox',{name:'Search history'}),{target:{value:'63'}});
  click('Currency');
  expect(await screen.findByRole('heading',{name:'Currency converter'},{timeout:15000})).toBeInTheDocument();
  const disclosure=screen.getByRole('button',{name:'Show history 1'});
  expect(disclosure).toHaveAttribute('aria-expanded','false');
  expect(screen.queryByRole('button',{name:/Recall result 63/})).not.toBeInTheDocument();
  fireEvent.click(disclosure);
  expect(screen.getByRole('button',{name:'Hide history 1'})).toHaveAttribute('aria-expanded','true');
  expect(screen.getByRole('searchbox',{name:'Search history'})).toHaveValue('63');
  click('Hide history 1');
  fireEvent.click(screen.getByRole('link',{name:'History'}));
  expect(screen.getByRole('button',{name:'Hide history 1'})).toHaveAttribute('aria-expanded','true');
  click('Recall result 63 for 9×7 in radians');
  expect(readout()).toHaveTextContent('63');
  expect(screen.getByRole('searchbox',{name:'Search history'})).toHaveValue('63');
 }finally{if(descriptor)Object.defineProperty(navigator,'onLine',descriptor);else delete navigator.onLine}
});

test('approved image previews are absent before opening Styles and unloaded when it closes',()=>{
 const show=HTMLDialogElement.prototype.showModal,close=HTMLDialogElement.prototype.close;
 HTMLDialogElement.prototype.showModal=function(){this.setAttribute('open','')};
 HTMLDialogElement.prototype.close=function(){this.removeAttribute('open');this.dispatchEvent(new Event('close'))};
 try{
  const app=render(<App/>);
  expect(app.container.querySelectorAll('.look-preview img')).toHaveLength(0);
  fireEvent.click(screen.getByRole('button',{name:/Choose visual theme, currently/}));
  const dialogs=screen.getByRole('dialog',{name:'Visual themes'});
  const imgs=dialogs.querySelectorAll('.look-preview img');
  expect(imgs).toHaveLength(13);
  expect([...imgs].every(i=>i.getAttribute('src').startsWith('/theme-plates/preview-')&&i.getAttribute('loading')==='lazy'&&i.getAttribute('alt')==='')).toBe(true);
  fireEvent.click(within(dialogs).getByRole('button',{name:'Close'}));
  expect(app.container.querySelectorAll('.look-preview img')).toHaveLength(0);
  click('Switch to light theme');fireEvent.click(screen.getByRole('button',{name:/Choose visual theme, currently/}));
  expect([...app.container.querySelectorAll('.look-preview img')].every(i=>i.getAttribute('src').includes('-light-'))).toBe(true);
 }finally{HTMLDialogElement.prototype.showModal=show;HTMLDialogElement.prototype.close=close}
});

test('approved XG vector brand is live, decorative, and default visible; full motion is default and no pause control is offered',()=>{
 const {container}=render(<App/>);
 const mark=container.querySelector('svg.calculator-mark');
 expect(mark).toHaveAttribute('aria-hidden','true');
 expect(mark).toHaveAttribute('data-brand-visible','true');
 expect(mark).toHaveAttribute('data-mark-system','xg-thirteen');
 expect([...mark.querySelectorAll('[data-xg-part]')].map(p=>p.getAttribute('data-xg-part'))).toEqual(['upper','lower','g','cross']);
 expect(mark.querySelector('[data-xg-part="cross"]')).toHaveAttribute('d','M7 52 38 13H50L18 52Z');
 expect(mark.querySelectorAll('.calc-xg-glint path')).toHaveLength(3);
 const shell=container.querySelector('.calculator-shell');
 expect(shell).toHaveAttribute('data-motion','on');
 expect(screen.queryByRole('button',{name:/Background motion/})).not.toBeInTheDocument();
});

test('compact updates open with manual details collapsed and reopen collapsed, preserving accessible status',()=>{
 const show=HTMLDialogElement.prototype.showModal,close=HTMLDialogElement.prototype.close;
 HTMLDialogElement.prototype.showModal=function(){this.setAttribute('open','')};
 HTMLDialogElement.prototype.close=function(){this.removeAttribute('open');this.dispatchEvent(new Event('close'))};
 try{
  render(<App/>);
  click('Updates');
  const box=screen.getByRole('dialog',{name:'App updates'});
  expect(within(box).getByRole('status')).toHaveTextContent('Updates are checked automatically');
  const manual=box.querySelector('details.safe-update-manual');
  expect(manual).not.toHaveAttribute('open');
  expect(manual.querySelector('summary')).toHaveTextContent('Manual update controls');
  manual.open=true;
  expect(within(box).getByRole('button',{name:'Check for updates'})).toBeInTheDocument();
  expect(within(box).getByRole('button',{name:'Reload current app'})).toBeInTheDocument();
  fireEvent.click(within(box).getByRole('button',{name:'Close'}));
  click('Updates');
  expect(manual).not.toHaveAttribute('open');
 }finally{HTMLDialogElement.prototype.showModal=show;HTMLDialogElement.prototype.close=close}
});

 test('accepted physical keys provide truthful and transient keycap feedback without changing history input',async()=>{
 render(<App/>);key('1');expect(screen.getByRole('button',{name:'1',exact:true})).toHaveAttribute('data-key-feedback','true');key('/');expect(screen.getByRole('button',{name:'1',exact:true})).not.toHaveAttribute('data-key-feedback');expect(screen.getByRole('button',{name:'Divide'})).toHaveAttribute('data-key-feedback','true');key('3');key('=');expect(screen.getByRole('button',{name:'Equals'})).toHaveAttribute('data-key-feedback','true');key('*');key('3');key('=');expect(readout()).toHaveTextContent(/^1$/);await new Promise(resolve=>setTimeout(resolve,200));expect(screen.getByRole('button',{name:'Equals'})).not.toHaveAttribute('data-key-feedback');fireEvent.keyDown(screen.getByRole('searchbox'),{key:'7'});expect(screen.getByRole('button',{name:'7',exact:true})).not.toHaveAttribute('data-key-feedback');expect(readout()).toHaveTextContent(/^1$/);
 });
