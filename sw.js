/* معهد فتيات الشيخ شبل الاعدادي الثانوي — عامل الخدمة (يفتح فورًا، ويحدّث في الخلفية) */
const CACHE = 'azhar-institute-v8';
const SHELL = './index.html';
const ASSETS = ['./index.html','./manifest.json','./icon-192.png','./icon-512.png','./icon-maskable-512.png','./apple-touch-icon.png'];

self.addEventListener('install', (e) => {
 e.waitUntil((async () => {
 const c = await caches.open(CACHE);
 // كل ملف لوحده: لو واحد فشل مش بيمنع التثبيت
 await Promise.all(ASSETS.map(async (u) => {
 try { const r = await fetch(u, { cache: 'reload' }); if (r && r.ok) await c.put(u, r); } catch (err) {}
 }));
 await self.skipWaiting();
 })());
});

self.addEventListener('activate', (e) => {
 e.waitUntil((async () => {
 const keys = await caches.keys();
 await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
 await self.clients.claim();
 })());
});

function withTimeout(promise, ms) {
 return new Promise((resolve) => {
 let done = false;
 const t = setTimeout(() => { if (!done) { done = true; resolve(null); } }, ms);
 promise.then((v) => { if (!done) { done = true; clearTimeout(t); resolve(v); } })
 .catch(() => { if (!done) { done = true; clearTimeout(t); resolve(null); } });
 });
}

async function refreshShell() {
 try {
 const r = await fetch(SHELL, { cache: 'no-store' });
 if (r && r.ok) { const c = await caches.open(CACHE); await c.put(SHELL, r.clone()); }
 } catch (e) {}
}

self.addEventListener('fetch', (e) => {
 if (e.request.method !== 'GET') return;
 const url = new URL(e.request.url);
 if (url.origin !== location.origin) return;
 if (url.pathname.indexOf('/archive') === 0) return;
 if (e.request.mode === 'navigate') {
 // صفحات تطبيق المعهد فقط. أي صفحة تانية على نفس الدومين (مثل /picalica/)
 // تمرّ للشبكة عادي، عشان الـSW ما يخدمش التطبيق على مسارات مش بتاعته.
 if (url.pathname !== '/' && url.pathname !== '/index.html' && url.pathname !== '/index.htm') return;
 e.respondWith((async () => {
 const c = await caches.open(CACHE);
 const cached = await c.match(SHELL) || await c.match('./');
 if (cached) {
 // افتح فورًا من الكاش، وحدّث في الخلفية
 e.waitUntil(refreshShell());
 return cached;
 }
 // مفيش كاش: نجيب من الشبكة بمهلة، ولو فشلت نرجّع صفحة بسيطة
 const net = await withTimeout(fetch(e.request), 8000);
 if (net && net.ok) {
 const copy = net.clone();
 c.put(SHELL, copy).catch(() => {});
 return net;
 }
 return new Response(
 ' معهد فتيات الشيخ شبل الاعدادي الثانوي ' +
 ' ' +
 ' النت ضعيف دلوقتي افتح التطبيق تاني لما النت يرجع. ' +
 ' إعادة المحاولة ',
 { headers: { 'Content-Type': 'text/html; charset=utf-8' } }
 );
 })());
 return;
 }

 // باقي الملفات: من الكاش فورًا، وتحديث في الخلفية
 e.respondWith((async () => {
 const c = await caches.open(CACHE);
 const hit = await c.match(e.request);
 const netPromise = fetch(e.request).then((r) => {
 if (r && r.ok) c.put(e.request, r.clone()).catch(() => {});
 return r;
 }).catch(() => null);
 if (hit) { e.waitUntil(netPromise); return hit; }
 const net = await withTimeout(netPromise, 8000);
 return net || new Response('', { status: 504 });
 })());
});

