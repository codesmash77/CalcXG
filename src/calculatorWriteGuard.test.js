import {afterEach,beforeEach,expect,test} from 'vitest';
import {calculatorStorageToken,restoreCalculator} from './calculatorStorage';
import {release,saveCalculatorProtected,adoptCalculatorBuild,reserveCalcGeneration,cancelCalcGeneration,calcGenerationKey} from './calculatorWriteGuard';
const next=release==='aaaaaaaaaaaa'?'bbbbbbbbbbbb':'aaaaaaaaaaaa';
const sample={expression:'2+3',result:'5',angle:'RAD'};
let queue;
beforeEach(()=>{localStorage.clear();queue=Promise.resolve();Object.defineProperty(navigator,'locks',{configurable:true,value:{request(_name,fn){const promise=queue.then(fn);queue=promise.catch(()=>{});return promise}}});});
afterEach(()=>{delete navigator.locks;localStorage.clear();});
test('serializes shared writes and rejects obsolete history snapshots',async()=>{
 await adoptCalculatorBuild(release);const token=calculatorStorageToken().raw;
 const [a,b]=await Promise.all([saveCalculatorProtected([sample],'RAD',token),saveCalculatorProtected([],'DEG',token)]);
 expect(a.ok).toBe(true);expect(b).toEqual({ok:false,reason:'stale'});expect(restoreCalculator().history).toHaveLength(1);
});
test('pending force reservation survives racing old startup and blocks old history writes',async()=>{
 await adoptCalculatorBuild(release);const before=calculatorStorageToken().raw;
 expect(await reserveCalcGeneration(next,before)).toBe(true);expect(await adoptCalculatorBuild(release)).toBe(false);
 expect(JSON.parse(localStorage.getItem(calcGenerationKey))).toMatchObject({phase:'pending',build:next,previous:release});
 expect(await saveCalculatorProtected([sample],'RAD',before)).toEqual({ok:false,reason:'stale'});
 expect(await cancelCalcGeneration(next,null)).toBe(false);expect(await cancelCalcGeneration(next,release)).toBe(true);
 expect((await saveCalculatorProtected([sample],'RAD',before)).ok).toBe(true);
});
test('reserve refuses a stale initiating history token',async()=>{
 await adoptCalculatorBuild(release);const before=calculatorStorageToken().raw;
 expect((await saveCalculatorProtected([sample],'RAD',before)).ok).toBe(true);
 expect(await reserveCalcGeneration(next,before)).toBe(false);
 expect(JSON.parse(localStorage.getItem(calcGenerationKey)).phase).toBe('active');
});

test('an older delayed adoption cannot overwrite a newer pending generation from a different predecessor',async()=>{
 const previous=release==='bbbbbbbbbbbb'?'cccccccccccc':'bbbbbbbbbbbb';
 localStorage.setItem(calcGenerationKey,JSON.stringify({phase:'pending',build:next,previous}));
 expect(await adoptCalculatorBuild(release)).toBe(false);
 expect(JSON.parse(localStorage.getItem(calcGenerationKey))).toEqual({phase:'pending',build:next,previous});
 expect((await saveCalculatorProtected([sample],'RAD',calculatorStorageToken().raw)).reason).toBe('stale');
});
