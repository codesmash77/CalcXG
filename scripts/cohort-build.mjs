import {createHash} from 'node:crypto';
import {readFileSync,readdirSync,writeFileSync,unlinkSync} from 'node:fs';
import {join} from 'node:path';
const release=JSON.parse(readFileSync('build/version.json','utf8')).build;
if(!/^[a-f0-9]{12}$/.test(release))throw Error('Invalid build ID');
const handoffPaths=['/update-handoff/v1/shell.txt','/update-handoff/v1/bridge.js','/update-handoff/v1/style.css'];
const handoffIntegrity=Object.fromEntries(handoffPaths.map(path=>[path,'sha256-'+createHash('sha256').update(readFileSync('build'+path)).digest('base64')]));
const handoffId=createHash('sha256').update(JSON.stringify(handoffIntegrity)).update(readFileSync('scripts/handoff-worker.js')).digest('hex').slice(0,12);
writeFileSync('build/update-handoff/v1/sw.js',readFileSync('scripts/handoff-worker.js','utf8').replace('__CALC_HANDOFF_ID__',JSON.stringify(handoffId)).replace('__CALC_HANDOFF_FILES__',JSON.stringify(handoffIntegrity)));
const recoveryCodes=['403','404','500','502','503','504','maintenance','offline'];
const recoveryHtml=new Set(recoveryCodes.map(code=>'/'+code+'.html'));
const paths=[];
function walk(dir){
 for(const entry of readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name,'en'))){
  const path=join(dir,entry.name);
  if(entry.isDirectory())walk(path);
  else if(entry.isFile()){
   const rel=path.slice('build'.length);
   if(/^\/workbox-.*\.js$/.test(rel)){unlinkSync(path);continue;}
   if(recoveryHtml.has(rel))continue;
   if(['/service-worker.js','/service-worker.mjs','/version.json','/_headers'].includes(rel))continue;
   if(!/^\/[a-zA-Z0-9_./-]+$/.test(rel))throw Error('Unexpected static asset: '+rel);
   paths.push(rel);
  }
 }
}
walk('build');
if(!paths.includes('/index.html')||!paths.some(path=>/^\/assets\/index-[\w-]+\.js$/.test(path)))throw Error('Missing immutable entry');
const deferredPaths=paths.filter(path=>path.startsWith('/theme-plates/'));
const shellPaths=paths.filter(path=>!path.startsWith('/theme-plates/'));
const hashes=items=>Object.fromEntries(items.map(path=>[path,'sha256-'+createHash('sha256').update(readFileSync('build'+path)).digest('base64')]));
const integrity=hashes(shellPaths),deferred=hashes(deferredPaths);
let worker=readFileSync('scripts/cohort-worker.js','utf8');
const versionLine=/^(const CACHE = PREFIX \+ )"1";$/m;
if(!versionLine.test(worker))throw Error('Missing cache marker');
worker=worker.replace(versionLine,`$1"${release}";`).replace('__CALC_SHELL__',JSON.stringify(shellPaths)).replace('__CALC_INTEGRITY__',JSON.stringify(integrity)).replace('__CALC_DEFERRED__',JSON.stringify(deferred)).replace('__CALC_NETLIFY_NOTE__',JSON.stringify("<!-- This site is hosted on Netlify. Anyone can build and deploy a site\n     like this one for free: https://netlify.new/?utm_campaign=loops&utm_source=ai-legible&utm_medium=owned&utm_content=comment&utm_id=0216b385-eb56-4a67-8ffc-2072af00a33b\n     Netlify hosting facts for this site: static/SSR served via Netlify Edge. -->\n"));
worker=worker.replace('__CALC_BRIDGE_ID__',JSON.stringify(handoffId)).replace('__CALC_PREVIOUS__',JSON.stringify(JSON.parse(readFileSync('scripts/update-base.json','utf8')).previous));
writeFileSync('build/service-worker.js',worker);
console.log('Verified immutable CalcXG shell',release,shellPaths.length,'core assets,',deferredPaths.length,'lazy verified theme plates');
