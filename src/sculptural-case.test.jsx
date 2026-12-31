import React from 'react';
import {render,cleanup} from '@testing-library/react';
import {afterEach,describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {InstrumentCase} from './InstrumentCase';
import {themes} from './themes';
afterEach(cleanup);
describe('original architectural casework',()=>{
 it('keeps the vector decorative, noninteractive and distinct for all worlds',()=>{
  const {container,rerender}=render(<InstrumentCase look="transit"/>);const shapes=new Set();
  for(const {id} of themes){rerender(<InstrumentCase look={id}/>);const svg=container.querySelector('svg');expect(svg.getAttribute('aria-hidden')).toBe('true');expect(svg.getAttribute('focusable')).toBe('false');expect(svg.dataset.caseWorld).toBe(id);expect(svg.querySelectorAll('path').length).toBeGreaterThan(1);shapes.add([...svg.querySelectorAll('path')].map(x=>x.getAttribute('d')).join('|'));}
  expect(shapes.size).toBe(13);
 });
 it('clips only decorative facets and keeps controls and theme selector native',()=>{
  const css=readFileSync('src/SculpturalCase.css','utf8'),app=readFileSync('src/App.jsx','utf8');
  expect(app).toContain('<InstrumentCase look={look}/>');
  expect(app).toContain('onClick={()=>chooseLook(t.id)}');
  expect(css).toContain('pointer-events:none;clip-path:var(--case-key-shape);z-index:-1');
  const clips=[...css.matchAll(/([^{}]*)\{([^}]*clip-path:[^}]*)\}/g)];
  expect(clips).toHaveLength(1);
  expect(clips[0][1]).toContain('.key::after');
  expect(css).toContain('min-height:48px');
  expect(css).toContain('min-height:52px');
  expect(css).toContain('data-mode="basic"] .console-chassis{max-width:68rem}');
  expect(css).toContain('.key:focus-visible');
 });
});
