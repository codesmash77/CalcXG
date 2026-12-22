const assert=require('node:assert/strict'), fs=require('node:fs'), {chromium}=require('playwright');
const app=process.env.TEST_APP,A=process.env.RELEASE_A,B=process.env.RELEASE_B,current=process.env.RELEASE_CURRENT,url='http://127.0.0.1:8799/';
const delay=ms=>new Promise(r=>setTimeout(r,ms));
function setRelease(dir){fs.rmSync(current,{force:true});fs.symlinkSync(dir,current,'dir');}
(async()=>{const browser=await chromium.launch({args:['--disable-dev-shm-usage']});try{
 for(const width of [390,1440]){
  setRelease(A);const ctx=await browser.newContext({viewport:{width,height:880},isMobile:width===390,hasTouch:width===390,reducedMotion:'reduce'});const errors=[];
  const newPage=async()=>{let p=await ctx.newPage();p.setDefaultTimeout(30000);p.on('pageerror',e=>errors.push(e.message));await p.goto(url);return p;};
  const first=await newPage();await first.evaluate(()=>navigator.serviceWorker.ready);if(!await first.evaluate(()=>Boolean(navigator.serviceWorker.controller)))await first.reload();await first.waitForFunction(()=>!!navigator.serviceWorker.controller);
  const button=(p,name)=>p.getByRole('button',{name,exact:true});
  const updates=p=>p.getByRole('button',{name:/^Updates(?: available)?$/});
  const dialog=p=>p.getByRole('dialog',{name:'App updates'});
  const version=async p=>{await updates(p).click();return (await dialog(p).locator('.safe-update-version').textContent()).trim();};
  const v1=await version(first);await dialog(first).getByRole('button',{name:'Close'}).click();
  assert.match(v1,/^Build [a-f0-9]{12}$/);
  if(app==='vault'){
    await button(first,'Accounts').click();await button(first,'Add Account').click();await first.getByLabel('Account Name').fill('Synthetic first balance');await button(first,'Create Account').click();await first.getByText('Synthetic first balance',{exact:true}).waitFor();
  }else{
    for(const k of ['2','Add','3','Equals'])await button(first,k).click();
    assert.match(await first.getByTestId('calculator-readout').textContent(),/^5$/);
  }
  const second=await newPage();await second.waitForFunction(()=>!!navigator.serviceWorker.controller);
  if(app==='vault'){
    await button(second,'Accounts').click();await button(second,'Add Account').click();await second.getByLabel('Account Name').fill('Synthetic unsaved second');
  }else{
    for(const k of ['9','Add'])await button(second,k).click();
    assert.match(await second.getByTestId('calculator-readout').textContent(),/^9\+$/);
    await first.bringToFront();await button(first,'Clear all').click();for(const k of ['7','Add'])await button(first,k).click();
  }
  setRelease(B);await first.bringToFront();
  const openCheck=async p=>{await updates(p).click();await dialog(p).getByRole('button',{name:'Check for updates'}).click();await dialog(p).getByText(/newer version is downloaded and waiting/).waitFor();};
  await openCheck(first);
  if(app==='calc'){
   await dialog(first).getByRole('button',{name:'Install update'}).click();await dialog(first).getByText(/Finish the expression or clear it/).waitFor();assert.match(await first.getByTestId('calculator-readout').textContent(),/^7\+$/);await dialog(first).getByRole('button',{name:'Close'}).click();await button(first,'Clear all').click();await openCheck(first);
  }
  await dialog(first).getByRole('button',{name:'Install update'}).click();await dialog(first).getByText(/Close every app tab and installed window/).waitFor();
  // The install action is guidance only. Older tabs and files remain coherent.
  assert.equal(await first.evaluate(async()=>Boolean((await navigator.serviceWorker.getRegistration()).waiting)),true);
  if(app==='vault'){assert.equal(await second.getByLabel('Account Name').inputValue(),'Synthetic unsaved second');}
  else assert.match(await second.getByTestId('calculator-readout').textContent(),/^9\+$/);
  await first.close();
  const third=await newPage();assert.equal(await version(third),v1);await dialog(third).getByRole('button',{name:'Close'}).click();await third.close();
  await second.bringToFront();
  if(app==='vault'){
    await button(second,'Create Account').click();await second.getByText('Synthetic unsaved second',{exact:true}).waitFor();
  }else{
    await button(second,'1').click();await button(second,'Equals').click();assert.match(await second.getByTestId('calculator-readout').textContent(),/^10$/);
  }
  await second.close();await delay(1500);
  const next=await newPage();await next.evaluate(()=>navigator.serviceWorker.ready);if(!await next.evaluate(()=>Boolean(navigator.serviceWorker.controller)))await next.reload();
  const v2=await version(next);assert.notEqual(v2,v1,'natural activation should supply a different exact release');
  await dialog(next).getByText(/Update installed\. You’re using the new build/).waitFor();
  await dialog(next).getByRole('button',{name:'Close'}).click();
  if(app==='vault'){
   await button(next,'Accounts').click();await next.getByText('Synthetic first balance',{exact:true}).waitFor();await next.getByText('Synthetic unsaved second',{exact:true}).waitFor();
  }else{
   await next.getByRole('button',{name:/Recall result 5/}).waitFor();await next.getByRole('button',{name:/Recall result 10/}).waitFor();
   const stale=await newPage();for(const k of ['6','Add','7','Equals'])await button(next,k).click();await stale.getByText(/Another window changed saved history/).waitFor();
   for(const k of ['4','Add','5','Equals'])await button(stale,k).click();await stale.getByText(/cannot overwrite it/).waitFor();
   await stale.close();await next.reload();await next.getByRole('button',{name:/Recall result 13/}).waitFor();assert.equal(await next.getByRole('button',{name:/Recall result 9 for 4\+5/}).count(),0);
  }
  await ctx.setOffline(true);await next.reload();const offlineVersion=await version(next);assert.equal(offlineVersion,v2);
  await dialog(next).getByRole('button',{name:'Check for updates'}).click();await dialog(next).locator('.safe-update-status').getByText(/You’re offline/).waitFor();
  await dialog(next).getByRole('button',{name:'Reload current app'}).click();await next.waitForFunction(()=>document.readyState==='complete');
  if(app==='vault'){await button(next,'Accounts').click();await next.getByText('Synthetic first balance',{exact:true}).waitFor();await next.getByText('Synthetic unsaved second',{exact:true}).waitFor();}
  else{await next.getByRole('button',{name:/Recall result 13/}).waitFor();await next.getByRole('button',{name:/Recall result 5/}).waitFor();}
  assert(await next.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[]);
  console.log('PASS '+app+' '+width+'px: check, draft-safe staging without force, old controlled tab retained, changed version only after all windows close, saved data and offline reload retained.');
  await ctx.close();
 }
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});