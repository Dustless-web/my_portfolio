// ==========================================================================
// STALE-WHILE-REVALIDATE SERVICE WORKER — INSTANT LOADS & OFFLINE SUPPORT
// ==========================================================================

const CACHE_NAME = 'avinash-portfolio-v11';
const APP_SHELL = [
    './',
    './index.html',
    './style.css?v=11',
    './avatar.png',
    './js/main.js?v=11',
    './js/config.js',
    './js/utils.js',
    './js/ascii.js',
    './js/github.js',
    './js/readme.js',
    './js/sound.js',
    './js/cursor.js'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => cache.addAll(APP_SHELL))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET') return;

    const url = new URL(req.url);
    // Only cache same-origin static assets; let GitHub API requests use localStorage SWR
    if (url.origin !== self.location.origin) return;

    event.respondWith(
        caches.match(req).then((cached) => {
            const networkFetch = fetch(req).then((res) => {
                if (res && res.status === 200 && res.type === 'basic') {
                    const copy = res.clone();
                    caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
                }
                return res;
            }).catch(() => cached);

            return cached || networkFetch;
        })
    );
});
