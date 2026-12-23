import { afterEach, expect, test } from 'vitest';
import { restoreCalculator, saveCalculator, calculatorStorageToken } from './calculatorStorage';
const entry = {expression:'1/3', result:'0.33333333333333', angle:'RAD'};
afterEach(() => localStorage.clear());
test('restores verified full precision and accepts old formatted-only entries', () => {
  saveCalculator([{...entry,precise:1/3},entry,{...entry,precise:123}], 'RAD');
  expect(restoreCalculator().history).toEqual([{...entry,precise:1/3},entry,entry]);
});

test('migrates old scientific displays without losing verified chain precision', () => {
  saveCalculator([
    {expression:'10^9',result:'1e+9',angle:'RAD'},
    {expression:'10^9/3',result:'3.3333333333333e+8',angle:'RAD',precise:1e9/3},
    {expression:'1/10^10',result:'1e-10',angle:'RAD'}
  ], 'RAD');
  expect(restoreCalculator().history).toEqual([
    {expression:'10^9',result:'1000000000',angle:'RAD'},
    {expression:'10^9/3',result:'333333333.33333',angle:'RAD',precise:1e9/3},
    {expression:'1/10^10',result:'1e-10',angle:'RAD'}
  ]);
});

test('stale history cannot overwrite newer saved state',()=>{const before=calculatorStorageToken();expect(saveCalculator([entry],'RAD',before.raw).ok).toBe(true);expect(saveCalculator([],'DEG',before.raw)).toEqual({ok:false,reason:'stale'});expect(restoreCalculator().history).toHaveLength(1);expect(restoreCalculator().angle).toBe('RAD');});

test('excludes malformed or injected saved history, retains valid legacy Ans syntax',()=>{
 saveCalculator([
  {expression:'2++3',result:'5',angle:'RAD'},
  {expression:'2+',result:'3',angle:'RAD'},
  {expression:'foo(1)',result:'1',angle:'RAD'},
  {expression:'Ans^2',result:'4',angle:'RAD'},
  {expression:'2*-3',result:'-6',angle:'RAD'}
 ],'RAD');
 expect(restoreCalculator().history.map(x=>x.expression)).toEqual(['Ans^2','2*-3']);
});

test('memory migration and stale protection retain exact saved value',()=>{
  const old=calculatorStorageToken();
  expect(saveCalculator([entry],'RAD',old.raw,1/3).ok).toBe(true);
  expect(restoreCalculator().memory).toBe(1/3);
  expect(saveCalculator([],'DEG',old.raw,19).ok).toBe(false);
  expect(restoreCalculator().memory).toBe(1/3);
  const latest=calculatorStorageToken();
  expect(saveCalculator([entry],'RAD',latest.raw,null).ok).toBe(true);
  expect(restoreCalculator().memory).toBe(null);
});
