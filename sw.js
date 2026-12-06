/* أذكار مسلم — عامل الخدمة: يعمل التطبيق دون اتصال بعد الزيارة الأولى */
const V = 'noor-v2';
const SHELL = ['./', 'index.html', 'style.css', 'data.js', 'app.js', 'manifest.json', 'icon.svg', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  // الصوت: يُترك للمتصفح (طلبات Range)
  if (u.hostname === 'everyayah.com') return;
  // واجهات البيانات: الشبكة أولًا ثم النسخة المحفوظة
  if (u.hostname === 'api.alquran.cloud' || u.hostname === 'api.aladhan.com') {
    e.respondWith(fetch(r).then(res => { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); return res; }).catch(() => caches.match(r)));
    return;
  }
  // الخطوط: من الذاكرة ثم تحديث في الخلفية
  if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.match(r).then(hit => {
      const net = fetch(r).then(res => { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); return res; }).catch(() => hit);
      return hit || net;
    }));
    return;
  }
  // ملفات التطبيق: الذاكرة أولًا مع تحديث في الخلفية
  if (u.origin === location.origin) {
    e.respondWith(caches.match(r, { ignoreSearch: true }).then(hit => {
      const net = fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); } return res; }).catch(() => hit || caches.match('index.html'));
      return hit || net;
    }));
  }
});
