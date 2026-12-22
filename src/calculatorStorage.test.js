import { afterEach, expect, test } from 'vitest';
import { restoreCalculator, saveCalculator } from './calculatorStorage';
const entry = {expression:'1/3', result:'0.33333333333333', angle:'RAD'};
afterEach(() => localStorage.clear());
test('restores verified full precision and accepts old formatted-only entries', () => {
  saveCalculator([{...entry,precise:1/3},entry,{...entry,precise:123}], 'RAD');
  expect(restoreCalculator().history).toEqual([{...entry,precise:1/3},entry,entry]);
});
