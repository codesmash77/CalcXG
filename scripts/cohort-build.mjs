import {createHash} from 'node:crypto';
import {readFileSync,readdirSync,writeFileSync,unlinkSync} from 'node:fs';
import {join} from 'node:path';
const release=JSON.parse(readFileSync('build/version.json','utf8')).build;
if(!/^[a-f0-9]{12}$/.test(release))throw Error('Invalid build ID');
const paths=[];
function walk(dir){
 for(const entry of readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name,'en'))){
  const path=join(dir,entry.name);
  if(entry.isDirectory())walk(path);
  else if(entry.isFile()){
   const rel=path.slice('build'.length);
   if(/^\/workbox-.*\.js$/.test(rel)){unlinkSync(path);continue;}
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
worker=worker.replace(versionLine,`$1"${release}";`).replace('__CALC_SHELL__',JSON.stringify(shellPaths)).replace('__CALC_INTEGRITY__',JSON.stringify(integrity)).replace('__CALC_DEFERRED__',JSON.stringify(deferred)).replace('__CALC_NETLIFY_NOTE__',JSON.stringify(''));
writeFileSync('build/service-worker.js',worker);
console.log('Verified immutable CalcXG shell',release,shellPaths.length,'core assets,',deferredPaths.length,'lazy verified theme plates');
