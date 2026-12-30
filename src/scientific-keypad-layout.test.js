import {readFileSync} from 'node:fs';
import {describe,it,expect} from 'vitest';
describe('medium dual-panel scientific keypad geometry policy',()=>{
 it('stacks both constrained theme banks and allocates four minimum-44px columns without changing labels or keys',()=>{
  const css=readFileSync('src/ApprovedConsole.css','utf8');
  const medium=css.match(/@media \(min-width:821px\) and \(max-width:1149px\) \{([\s\S]+)\n\}/);
  expect(medium).not.toBeNull();
  expect(medium[1]).toContain(':is([data-look="arcade"],[data-look="scroll"])[data-theme][data-scientific="true"] .calc-input-banks{grid-template-columns:minmax(0,1fr)}');
  expect(medium[1]).toContain('.calc-functions .key-grid{grid-template-columns:repeat(4,minmax(44px,1fr))}');
  expect(medium[1]).not.toMatch(/font-size|display:none|transform|zoom/);
  expect(css).toContain('@media(min-width:1150px)');
  expect(css).toContain('grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr)');
 });
});
