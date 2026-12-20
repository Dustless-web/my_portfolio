// ==========================================================================
// STALE-WHILE-REVALIDATE SERVICE WORKER — INSTANT LOADS & OFFLINE SUPPORT
// ==========================================================================

const CACHE_NAME = 'avinash-portfolio-v18';
const APP_SHELL = [
    './',
    './index.html',
    './style.css?v=18',
    './avatar.png',
    './manifest.webmanifest',
    './js/main.js?v=18',
    './js/config.js?v=18',
    './js/utils.js',
    './js/ascii.js?v=15',
    './js/github.js?v=18',
    './js/readme.js?v=18',
    './js/drawers.js?v=18',
    './js/sound.js?v=16',
    './js/cursor.js?v=18'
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
    if (url.origin !== self.location.origin) return;

    // Network-first for PDFs so resume updates always appear immediately
    if (url.pathname.endsWith('.pdf')) {
        event.respondWith(
            fetch(req).then((res) => {
                if (res && res.status === 200) {
                    const copy = res.clone();
                    caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
                }
                return res;
            }).catch(() => caches.match(req))
        );
        return;
    }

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
