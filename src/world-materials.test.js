import {readFileSync} from 'node:fs';
import {describe,it,expect} from 'vitest';
import {themes} from './themes';
describe('world materials and panoramic picker',()=>{
 const css=readFileSync('src/WorldMaterials.css','utf8');
 it('defines a distinct material treatment for every actual world',()=>{
  const definitions=[...css.matchAll(/\.calculator-shell\[data-look="([^"]+)"\]\[data-theme\]\{([^}]+)\}/g)];
  expect(definitions.map(x=>x[1])).toEqual(themes.map(x=>x.id));
  expect(new Set(definitions.map(x=>x[2])).size).toBe(13);
  for(const [,id,rules] of definitions){expect(rules,id).toContain('--world-key-face:');expect(rules,id).toContain('--world-key-corners:');}
  for(const id of ['eclipse','crystal','scroll'])expect(definitions.find(x=>x[1]===id)[2]).toContain('--world-key-ink:');
 });
 it('preserves real keypad geometry and existing native selector semantics rather than clipping controls',()=>{
  const input=readFileSync('src/App.jsx','utf8');
  expect(input).toContain("import './WorldMaterials.css';");
  expect(input).toContain('aria-pressed={look===t.id}');
  expect(input).toContain('onClick={()=>chooseLook(t.id)}');
  expect(input).toContain('lookPreviewOpen&&<img src={themePreview(t.id,theme)}');
  expect(css).toContain('.look-dialog{');
  expect(css).toContain('grid-template-columns:minmax(0,1fr);gap:.4rem');
  expect(css).toContain('pointer-events:none');
  const keyRules=[...css.matchAll(/([^{}]*\.key[^{}]*)\{([^}]+)\}/g)];
  expect(keyRules.length).toBeGreaterThan(3);
  for(const [,selector,body] of keyRules){expect(body,selector).not.toMatch(/clip-path|(?:min-)?(?:width|height):|font-size:|pointer-events:|transform:|display:none/);}
  expect(css).toContain('.key:focus-visible');
 });
});
