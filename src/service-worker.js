import { clientsClaim } from 'workbox-core';
import { cleanupOutdatedCaches, precacheAndRoute, PrecacheFallbackPlugin } from 'workbox-precaching';
import { registerRoute } from 'workbox-routing';
import { NetworkOnly } from 'workbox-strategies';

self.skipWaiting();
clientsClaim();

// Register this first, before the precache router can match directory/index URLs.
// New navigations check the origin; offline navigations use the same release's shell.
registerRoute(
  ({ request }) => request.mode === 'navigate',
  new NetworkOnly({
    fetchOptions: { cache: 'no-cache' },
    plugins: [new PrecacheFallbackPlugin({ fallbackURL: 'index.html' })],
  }),
);
precacheAndRoute(self.__WB_MANIFEST);
cleanupOutdatedCaches();
