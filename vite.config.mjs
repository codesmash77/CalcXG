import { createHash } from 'node:crypto';
import { readdirSync,readFileSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';


const hash=createHash('sha256');
const hashFile=(file)=>{hash.update(file);hash.update(readFileSync(file));};
const hashDir=(dir)=>{for(const entry of readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name))){const file=join(dir,entry.name);if(entry.isDirectory())hashDir(file);else if(entry.isFile())hashFile(file);}};
hashDir('src');hashDir('public');hashDir('scripts');hashFile('package.json');hashFile('index.html');hashFile('vite.config.mjs');hashFile('netlify.toml');
const release=hash.digest('hex').slice(0,12),descriptor=JSON.parse(readFileSync('scripts/update-base.json','utf8'));if(!/^[a-f0-9]{12}$/.test(descriptor.previous)||descriptor.schema!==1)throw Error('Invalid exact updater predecessor');

export default defineConfig(({ mode }) => ({
  define:{__PERSONAL_RELEASE__:JSON.stringify(release)},
  plugins: [
    react(),
    {name:'calcxg-version',transformIndexHtml(){return [{tag:'meta',attrs:{name:'calcxg-build',content:release},injectTo:'head'}];},generateBundle(){this.emitFile({type:'asset',fileName:'version.json',source:JSON.stringify({build:release,...descriptor})+'\n'});}},
    ...(mode === 'test' ? [] : [
      VitePWA({
        // Keep serving the existing public/manifest.json and service worker URL.
        manifest: false,
        strategies: 'injectManifest',
        srcDir: 'src',
        filename: 'service-worker.js',
        registerType: 'prompt',
        injectRegister: null,
        injectManifest: {
          globPatterns: ['**/*.{js,css,html,ico,png,json,svg,webmanifest,woff2}'],
        },
      }),
    ]),
  ],
  build: { outDir: 'build' },
  test: { environment: 'jsdom' },
}));
