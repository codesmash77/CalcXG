import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';
const luminance=rgb=>rgb.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((total,v,i)=>total+v*[.2126,.7152,.0722][i],0);
it('preserves Ember gold equals but uses dark ink against the actual observed face',()=>{
 const css=readFileSync('src/SculpturalCase.css','utf8');
 expect(css).toContain('.calculator-shell[data-look="scroll"][data-theme="dark"] .key.key--equals{color:#20140c}');
 for(const bg of [[239,143,58],[240,145,63]])expect((luminance(bg)+.05)/(luminance([32,20,12])+.05)).toBeGreaterThan(4.5);
});
