import React from 'react';
import {render,cleanup} from '@testing-library/react';
import {afterEach,describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {ThemeInstrument} from './ThemeInstrument';
import {ThemeSeal} from './ThemeSeal';
import {themes} from './themes';
afterEach(cleanup);
describe('refined original physical instrument',()=>{
 it('has one independent decorative history engraving and no duplicate scenic plate for every existing world',()=>{
  const {container,rerender}=render(<ThemeInstrument look="transit" tone="dark"/>);
  for(const {id} of themes){
   rerender(<ThemeInstrument look={id} tone="dark"/>);const f=container.querySelector('figure');
   expect(f.getAttribute('aria-hidden')).toBe('true');expect(f.dataset.instrumentEngraving).toBe('true');
   expect(f.querySelectorAll('svg')).toHaveLength(1);expect(f.querySelectorAll('img,.instrument-scenic-fallback,button,input,a')).toHaveLength(0);
   expect(f.querySelector('.scene-motion')).not.toBeNull();
  }
 });
 it('adds thirteen original small distinct decorative picker marks without changing native selection or accessible names',()=>{
  const {container,rerender}=render(<ThemeSeal look="transit"/>),shapes=[];
  for(const {id} of themes){rerender(<ThemeSeal look={id}/>);const svg=container.querySelector('svg');
   expect(svg.getAttribute('aria-hidden')).toBe('true');expect(svg.getAttribute('focusable')).toBe('false');expect(svg.dataset.worldSeal).toBe(id);shapes.push(svg.innerHTML);
  }expect(new Set(shapes).size).toBe(13);
  const app=readFileSync('src/App.jsx','utf8');expect(app).toContain('aria-pressed={look===t.id} onClick={()=>chooseLook(t.id)}><ThemeSeal look={t.id}/>');expect(app).toContain('lookPreviewOpen&&<img src={themePreview(t.id,theme)}');
 });
 it('adds only real edge/glint paint and compact engraving; never shrinks key hit geometry or changes proven Ember dark ink',()=>{
  const css=readFileSync('src/SculpturalCase.css','utf8').split('/* Instruments refinement:')[1];
  expect(css).toContain('case-material-reflection 7.8s ease-in-out infinite alternate');
  expect(css).toContain('[data-motion-visible="false"] .case-material-glint{animation-play-state:paused}');
  expect(css).toContain('[data-instrument-engraving="true"]');
  const keyRules=[...css.matchAll(/([^{}]*\.key[^{}]*)\{([^}]+)\}/g)];
  expect(keyRules.length).toBe(2);
  for(const [,selector,body] of keyRules){expect(selector).toMatch(/::(?:after|before)/);expect(body).not.toMatch(/(?:min-)?(?:width|height):|font-size:|pointer-events:|transform:|clip-path:|\bcolor:|background:/);}
  expect(readFileSync('src/SculpturalCase.css','utf8')).toContain('.calculator-shell[data-look="scroll"][data-theme="dark"] .key.key--equals{color:#20140c}');
 });
});
