import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    ...(mode === 'test' ? [] : [
      VitePWA({
        // Keep serving the existing public/manifest.json and service worker URL.
        manifest: false,
        filename: 'service-worker.js',
        registerType: 'prompt',
        workbox: {
          clientsClaim: true,
          cleanupOutdatedCaches: true,
          globPatterns: ['**/*.{js,css,html,ico,png,json,svg,webmanifest}'],
          navigateFallback: 'index.html',
        },
      }),
    ]),
  ],
  build: { outDir: 'build' },
  test: { environment: 'jsdom' },
}));
