import React from 'react';
import {render,cleanup} from '@testing-library/react';
import {afterEach,expect,test} from 'vitest';
import {readFileSync} from 'node:fs';
import {InstrumentCase} from './InstrumentCase';
import {BrandMark,XG_PATHS} from './BrandMark';
afterEach(cleanup);
test('Ember dark parchment has no stripe, only decorative bevel reduced; all ink values and equals rule retained',()=>{
 const css=readFileSync('src/SculpturalCase.css','utf8');
 const body=css.match(/\.calculator-shell\[data-look="scroll"\]\[data-theme="dark"\]\{([^}]+)\}/)[1];
 expect(body).toContain('--case-key-face:linear-gradient(180deg,#fbe3b1,#e5c38d 62%,#c89d64)');
 expect(body).not.toContain('repeating-linear-gradient');
 expect(body).toContain('--case-key-ink:#382815');
 expect(css).toContain('.calculator-shell[data-look="scroll"][data-theme="dark"] .key.key--equals{color:#20140c}');
 expect(css).toContain('.calculator-shell[data-look="scroll"][data-theme] .key::after{inset:2px 2px 3px}');
});
test('actual Ember instrument uses narrow decorative clasp geometry rather than full wide rods',()=>{
 const {container}=render(<InstrumentCase look="scroll"/>);
 const art=container.querySelector('svg');expect(art.dataset.caseWorld).toBe('scroll');
 expect(art.getAttribute('aria-hidden')).toBe('true');
 expect([...art.querySelectorAll('rect')].map(r=>Number(r.getAttribute('width')))).toEqual([19,19,19,19]);
 expect([...art.querySelectorAll('rect')].map(r=>Number(r.getAttribute('height')))).toEqual([20,20,20,20]);
});
test('unboxed enlarged in-app silhouette has exactly the same four existing path values',()=>{
 const {container}=render(<BrandMark/>);
 for(const [part,d] of Object.entries(XG_PATHS))expect(container.querySelector('[data-xg-part="'+part+'"]').getAttribute('d')).toBe(d);
 const css=readFileSync('src/BrandMark.css','utf8');expect(css).toContain('width:clamp(3rem,13.6vw,3.5rem)');
 expect(css).toContain('.calculator-mark .calc-xg-plate{opacity:0}');
 expect(css).toContain('animation:calc-xg-reflection');
});
