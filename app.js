'use strict';
/* ====================== أدوات عامة ====================== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const ar = n => Number(n).toLocaleString('ar-EG', { useGrouping: false });
const pad = n => String(n).padStart(3, '0');
const pad2 = n => String(n).padStart(2, '0');
const today = () => { const d = new Date(); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => String(s).normalize('NFKD').replace(/[ً-ٰٟۖ-ۭـ]/g, '').replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').trim().toLowerCase();
const store = {
  get(k, d) { try { const v = localStorage.getItem('noor:' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('noor:' + k, JSON.stringify(v)); } catch (e) { } },
  del(k) { try { localStorage.removeItem('noor:' + k); } catch (e) { } }
};

const S = Object.assign({
  theme: 'auto', qfont: 'Amiri Quran', qsize: 30, asize: 22, trans: 'none', tafsir: false,
  reciter: 'Alafasy_128kbps', fx: true, haptic: true, sound: true, mode: 'flow',
  speed: 1, repeat: 1, autonext: true
}, store.get('settings', {}));
const saveS = () => store.set('settings', S);

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const buzz = p => { if (S.haptic && navigator.vibrate) { try { navigator.vibrate(p); } catch (e) { } } };

let _ac;
function tone(f = 660, d = .09, v = .07, type = 'sine') {
  if (!S.sound) return;
  try {
    _ac = _ac || new (window.AudioContext || window.webkitAudioContext)();
    const o = _ac.createOscillator(), g = _ac.createGain(), t = _ac.currentTime;
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g); g.connect(_ac.destination); o.start(t); o.stop(t + d);
  } catch (e) { }
}
const chime = () => { tone(784, .25, .06); setTimeout(() => tone(1175, .4, .05), 120); };

let _tt;
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(_tt); _tt = setTimeout(() => t.classList.remove('show'), 2400);
}

/* ====================== المظهر ====================== */
function applyTheme() {
  let t = S.theme;
  if (t === 'auto') t = matchMedia('(prefers-color-scheme: light)').matches ? 'dawn' : 'night';
  document.documentElement.dataset.theme = t;
  const r = document.documentElement.style;
  r.setProperty('--qs', S.qsize + 'px');
  r.setProperty('--as', S.asize + 'px');
  r.setProperty('--qf', `'${S.qfont}','Amiri Quran','Amiri',serif`);
  const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
  $('meta[name=theme-color]').content = bg;
  FX.setColor();
}
matchMedia('(prefers-color-scheme: light)').addEventListener?.('change', () => { if (S.theme === 'auto') applyTheme(); });

/* ====================== مؤثرات الخلفية ====================== */
const FX = (() => {
  const c = $('#fx'), x = c.getContext('2d'), c2 = $('#fx2'), x2 = c2.getContext('2d');
  let W = 0, H = 0, d = 1, P = [], B = [], run = false, run2 = false, col = '#e0bb62';
  function size() {
    d = Math.min(devicePixelRatio || 1, 2);
    W = c.width = c2.width = Math.floor(innerWidth * d); H = c.height = c2.height = Math.floor(innerHeight * d);
    const n = innerWidth < 600 ? 26 : 46;
    P = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H, r: (Math.random() * 1.5 + .5) * d, vy: (Math.random() * .2 + .04) * d, ph: Math.random() * 6.28, sp: Math.random() * .02 + .006 }));
  }
  function rgba(a) {
    const h = col.replace('#', ''); const n = parseInt(h.length === 3 ? h.split('').map(z => z + z).join('') : h, 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  }
  function frame() {
    if (!run) return;
    x.clearRect(0, 0, W, H);
    for (const p of P) {
      p.ph += p.sp; p.y -= p.vy; if (p.y < -4) p.y = H + 4;
      x.fillStyle = rgba(.1 + .26 * (.5 + .5 * Math.sin(p.ph)));
      x.beginPath(); x.arc(p.x, p.y, p.r, 0, 6.283); x.fill();
    }
    requestAnimationFrame(frame);
  }
  function frame2() {
    x2.clearRect(0, 0, W, H);
    for (let i = B.length - 1; i >= 0; i--) {
      const b = B[i]; b.life -= .018;
      if (b.life <= 0) { B.splice(i, 1); continue; }
      b.x += b.vx; b.y += b.vy; b.vy += .07 * d;
      x2.fillStyle = rgba(Math.min(1, b.life * 1.4)); x2.beginPath(); x2.arc(b.x, b.y, b.r * (.6 + b.life * .4), 0, 6.283); x2.fill();
    }
    if (B.length) requestAnimationFrame(frame2); else { run2 = false; x2.clearRect(0, 0, W, H); }
  }
  const setColor = () => { col = getComputedStyle(document.documentElement).getPropertyValue('--acc').trim() || col; };
  function start() { setColor(); if (run || !S.fx || reduceMotion || document.hidden) return; run = true; requestAnimationFrame(frame); }
  function stop() { run = false; x.clearRect(0, 0, W, H); }
  function burst(px, py) {
    if (!S.fx || reduceMotion) return;
    setColor();
    for (let i = 0; i < 34; i++) {
      const a = Math.random() * 6.283, v = (Math.random() * 3.2 + 1.2) * d;
      B.push({ x: px * d, y: py * d, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.8 * d, r: (Math.random() * 2.4 + 1.2) * d, life: 1 });
    }
    if (!run2) { run2 = true; requestAnimationFrame(frame2); }
  }
  addEventListener('resize', size);
  document.addEventListener('visibilitychange', () => document.hidden ? stop() : start());
  size();
  return { start, stop, burst, setColor };
})();

/* ====================== النوافذ السفلية ====================== */
function openSheet(html, mount) {
  $('#sheetBody').innerHTML = html;
  $('#sheet').hidden = false; $('#scrim').hidden = false; $('#sheet').scrollTop = 0;
  if (mount) mount($('#sheetBody'));
}
function closeSheet() { $('#sheet').hidden = true; $('#scrim').hidden = true; }
$('#scrim').addEventListener('click', closeSheet);
document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (!$('#sheet').hidden) closeSheet(); } });

/* ====================== التاريخ الهجري ====================== */
function hijriText() {
  try {
    const h = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date());
    const w = new Date().toLocaleDateString('ar', { weekday: 'long' });
    return w + '، ' + h;
  } catch (e) { return ''; }
}

/* ====================== التنقل ====================== */
let curView = 'home';
function go(v) {
  curView = v;
  $$('.view').forEach(s => s.classList.toggle('active', s.id === 'v-' + v));
  $$('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.go === v));
  window.scrollTo(0, 0);
  if (v === 'home') renderHome();
  if (v === 'quran') renderQuran();
  if (v === 'adhkar') renderAdhkar();
  if (v === 'tasbih') renderTasbih();
  if (v === 'prayer') renderPrayer();
}
$$('.tabs button').forEach(b => b.addEventListener('click', () => { buzz(8); go(b.dataset.go); }));

/* ====================== القرآن: القوائم ====================== */
let qTab = 'surah';
const getMarks = () => store.get('marks', []);
const getLast = () => store.get('last', null);

function renderQuran() {
  $$('#qSeg button').forEach(b => b.classList.toggle('on', b.dataset.q === qTab));
  $('.search').hidden = qTab === 'marks';
  const list = $('#qList'), q = norm($('#qSearch').value);
  const last = getLast();
  if (qTab === 'surah') {
    const ql = $('#qSearch').value.toLowerCase().replace(/[^a-z]/g, '');
    const rows = SURAHS.map((s, i) => ({ s, n: i + 1 })).filter(({ s, n }) => {
      if (!q) return true;
      return norm(s.ar).includes(q) || String(n) === q || (ql && s.la.toLowerCase().replace(/[^a-z]/g, '').includes(ql));
    });
    list.innerHTML = rows.length ? rows.map(({ s, n }) => `
      <button class="srow" data-s="${n}">
        <span class="star"><span>${ar(n)}</span></span>
        <span class="nm"><b>${s.ar}</b><small>${ar(s.c)} آية${last && last.s === n ? ` <span class="mark">● وصلتَ إلى الآية ${ar(last.a)}</span>` : ''}</small></span>
        <span class="la">${s.la}</span>
      </button>`).join('') : '<div class="empty">لا توجد نتائج</div>';
  } else if (qTab === 'juz') {
    list.innerHTML = JUZ.map(([s, a], i) => `
      <button class="srow" data-s="${s}" data-a="${a}">
        <span class="star"><span>${ar(i + 1)}</span></span>
        <span class="nm"><b>الجزء ${ar(i + 1)}</b><small>يبدأ من سورة ${SURAHS[s - 1].ar} — آية ${ar(a)}</small></span>
      </button>`).join('');
  } else {
    const m = getMarks();
    list.innerHTML = m.length ? m.map((x, i) => `
      <div class="srow">
        <button class="nm" style="flex:1;text-align:start" data-s="${x.s}" data-a="${x.a}"><b>سورة ${SURAHS[x.s - 1].ar} — آية ${ar(x.a)}</b><small>${esc(x.t || '')}</small></button>
        <button class="icon-btn sm" data-del="${i}" aria-label="حذف العلامة">✕</button>
      </div>`).join('') : '<div class="empty">لا توجد علامات بعد.<br>اضغط على أي آية أثناء القراءة ثم «حفظ علامة».</div>';
  }
}
$('#qSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; qTab = b.dataset.q; renderQuran(); });
$('#qSearch').addEventListener('input', renderQuran);
$('#qList').addEventListener('click', e => {
  const del = e.target.closest('[data-del]');
  if (del) { const m = getMarks(); m.splice(+del.dataset.del, 1); store.set('marks', m); renderQuran(); return; }
  const b = e.target.closest('[data-s]');
  if (b) openReader(+b.dataset.s, +(b.dataset.a || 1));
});

/* ====================== جلب النص القرآني ====================== */
const idb = (() => {
  let db;
  const open = () => db || (db = new Promise((res, rej) => {
    const r = indexedDB.open('noor', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  }));
  return {
    async get(k) { try { const d = await open(); return await new Promise(res => { const q = d.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => res(q.result); q.onerror = () => res(); }); } catch (e) { } },
    async set(k, v) { try { const d = await open(); d.transaction('kv', 'readwrite').objectStore('kv').put(v, k); } catch (e) { } }
  };
})();

async function getEdition(n, ed) {
  const k = `s${n}:${ed}`;
  let v = await idb.get(k);
  if (v) return v;
  const r = await fetch(`https://api.alquran.cloud/v1/surah/${n}/${ed}`);
  if (!r.ok) throw new Error('http ' + r.status);
  const j = await r.json();
  if (j.code !== 200) throw new Error('api');
  v = j.data; idb.set(k, v); return v;
}
function stripBismillah(s, n, t) {
  if (n !== 1 || s === 1 || s === 9) return t;
  const w = t.trim().split(/\s+/);
  return norm(w[0]) === 'بسم' ? w.slice(4).join(' ') : t;
}
async function loadSurah(n) {
  const eds = ['quran-uthmani'];
  if (S.trans !== 'none') eds.push(S.trans);
  if (S.tafsir) eds.push('ar.muyassar');
  const res = await Promise.all(eds.map(e => getEdition(n, e)));
  let i = 1; const tr = S.trans !== 'none' ? res[i++] : null; const tf = S.tafsir ? res[i] : null;
  return res[0].ayahs.map((a, k) => ({
    n: a.numberInSurah, g: a.number, juz: a.juz,
    t: stripBismillah(n, a.numberInSurah, a.text),
    tr: tr ? tr.ayahs[k].text : null, tf: tf ? tf.ayahs[k].text : null
  }));
}

/* ====================== شاشة القراءة ====================== */
const R = { s: 0, ayahs: [], open: false, token: 0, cur: 1, pushed: false };
const useList = () => S.trans !== 'none' || S.tafsir || S.mode === 'list';
const isMarked = (s, a) => getMarks().some(m => m.s === s && m.a === a);

async function openReader(s, a = 1, push = true) {
  R.open = true; R.s = s; R.cur = a; const tok = ++R.token;
  const sr = SURAHS[s - 1];
  $('#reader').hidden = false; document.body.style.overflow = 'hidden';
  $('#rName').textContent = 'سورة ' + sr.ar;
  $('#rInfo').textContent = ar(s) + ' · ' + ar(sr.c) + ' آية';
  $('#rBody').innerHTML = '<div class="r-wrap"><div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div></div>';
  if (push && !R.pushed) { history.pushState({ reader: 1 }, ''); R.pushed = true; }
  syncPlayerUI();
  try {
    const ayahs = await loadSurah(s);
    if (tok !== R.token) return;
    R.ayahs = ayahs; renderReader(a);
  } catch (e) {
    if (tok !== R.token) return;
    $('#rBody').innerHTML = `<div class="r-wrap empty"><p>تعذّر تحميل السورة.<br>تأكد من اتصالك بالإنترنت (تُحفظ السور التي قرأتها للقراءة دون اتصال لاحقًا).</p><button class="btn" id="rRetry">إعادة المحاولة</button></div>`;
    $('#rRetry').onclick = () => openReader(s, a, false);
  }
}

function renderReader(startAyah) {
  const s = R.s, sr = SURAHS[s - 1], list = useList();
  const rtl = S.trans.startsWith('ur');
  let h = `<div class="r-wrap${list ? ' list' : ''}"><div class="sura-banner">سورة ${sr.ar}</div>`;
  if (s !== 1 && s !== 9) h += '<div class="bism">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>';
  if (!list) {
    h += '<div class="flow">' + R.ayahs.map(a => `<span class="ay${isMarked(s, a.n) ? ' marked' : ''}" data-a="${a.n}">${esc(a.t)}<span class="end">${ar(a.n)}</span></span> `).join('') + '</div>';
  } else {
    h += R.ayahs.map(a => `
      <article class="ay ay-card" data-a="${a.n}">
        <p class="arab">${esc(a.t)}</p>
        ${a.tr ? `<p class="tr" dir="${rtl ? 'rtl' : 'ltr'}">${esc(a.tr)}</p>` : ''}
        ${a.tf ? `<p class="tf"><b>التفسير الميسر:</b> ${esc(a.tf)}</p>` : ''}
        <div class="bar2"><span class="no">﴿${ar(a.n)}﴾</span>
          <span class="acts"><button data-act="play" aria-label="استماع">▶</button><button data-act="mark" class="${isMarked(s, a.n) ? 'on' : ''}" aria-label="علامة">🔖</button><button data-act="more" aria-label="المزيد">⋯</button></span></div>
      </article>`).join('');
  }
  h += `<div class="r-end">${s < 114 ? `<button class="btn" id="rNextS">سورة ${SURAHS[s].ar} ←</button>` : '<p class="muted">صدق الله العظيم</p>'}</div></div>`;
  const body = $('#rBody');
  body.innerHTML = h;
  const nb = $('#rNextS'); if (nb) nb.onclick = () => openReader(s + 1, 1, false);
  body.style.scrollBehavior = 'auto';
  if (startAyah > 1) { const el = body.querySelector(`[data-a="${startAyah}"]`); if (el) el.scrollIntoView({ block: 'center' }); } else body.scrollTop = 0;
  requestAnimationFrame(() => { body.style.scrollBehavior = ''; });
  markPlaying(false);
}

$('#rBody').addEventListener('click', e => {
  const act = e.target.closest('[data-act]');
  const el = e.target.closest('[data-a]');
  if (!el) return;
  const a = +el.dataset.a;
  if (act) {
    if (act.dataset.act === 'play') playAt(R.s, a, a !== 1);
    if (act.dataset.act === 'mark') { toggleMark(R.s, a); act.classList.toggle('on', isMarked(R.s, a)); }
    if (act.dataset.act === 'more') ayahSheet(R.s, a);
    return;
  }
  if (!el.classList.contains('ay-card')) ayahSheet(R.s, a);
});

let _scrollT;
$('#rBody').addEventListener('scroll', () => {
  clearTimeout(_scrollT);
  _scrollT = setTimeout(() => {
    const els = $$('#rBody [data-a]'); if (!els.length) return;
    const top = $('#rBody').getBoundingClientRect().top + 40;
    const f = els.find(el => el.getBoundingClientRect().bottom > top);
    if (f) { R.cur = +f.dataset.a; store.set('last', { s: R.s, a: R.cur }); }
  }, 400);
}, { passive: true });

function toggleMark(s, a) {
  const m = getMarks(), i = m.findIndex(x => x.s === s && x.a === a);
  if (i >= 0) { m.splice(i, 1); toast('أُزيلت العلامة'); }
  else {
    const ay = R.ayahs.find(x => x.n === a);
    m.unshift({ s, a, t: ay ? ay.t.split(/\s+/).slice(0, 8).join(' ') + '…' : '' });
    toast('حُفظت العلامة 🔖'); buzz(12);
  }
  store.set('marks', m);
  const el = $(`#rBody .ay[data-a="${a}"]`); if (el) el.classList.toggle('marked', i < 0);
}

function ayahSheet(s, a) {
  const ay = R.ayahs.find(x => x.n === a); if (!ay) return;
  const mk = isMarked(s, a);
  openSheet(`
    <h3>سورة ${SURAHS[s - 1].ar} — آية ${ar(a)}</h3>
    <p class="q-in">${esc(ay.t)}</p>
    <button class="opt" data-x="play"><i>▶</i>استماع من هذه الآية</button>
    <button class="opt" data-x="mark"><i>🔖</i>${mk ? 'إزالة العلامة' : 'حفظ علامة'}</button>
    <button class="opt" data-x="tafsir"><i>📜</i>التفسير الميسر</button>
    <button class="opt" data-x="copy"><i>⧉</i>نسخ الآية</button>
    <button class="opt" data-x="share"><i>↗</i>مشاركة</button>`, root => {
    root.onclick = async e => {
      const b = e.target.closest('[data-x]'); if (!b) return;
      const x = b.dataset.x;
      const txt = `${ay.t} ﴿${ar(a)}﴾\n[سورة ${SURAHS[s - 1].ar}]`;
      if (x === 'play') { closeSheet(); playAt(s, a, a !== 1); }
      if (x === 'mark') { toggleMark(s, a); closeSheet(); }
      if (x === 'copy') { try { await navigator.clipboard.writeText(txt); toast('تم النسخ'); } catch (err) { toast('تعذّر النسخ'); } closeSheet(); }
      if (x === 'share') { try { if (navigator.share) await navigator.share({ text: txt }); else { await navigator.clipboard.writeText(txt); toast('تم النسخ'); } } catch (err) { } closeSheet(); }
      if (x === 'tafsir') {
        root.innerHTML = '<h3>التفسير الميسر</h3><div class="skeleton"></div>';
        try {
          const t = await getEdition(s, 'ar.muyassar');
          root.innerHTML = `<h3>سورة ${SURAHS[s - 1].ar} — آية ${ar(a)}</h3><p class="q-in">${esc(ay.t)}</p><p class="tafsir-txt">${esc(t.ayahs[a - 1].text)}</p>`;
        } catch (err) { root.innerHTML = '<h3>التفسير الميسر</h3><p class="empty">تعذّر تحميل التفسير. تحقق من الاتصال.</p>'; }
      }
    };
  });
}

function closeReaderUI() {
  R.open = false; R.token++; R.pushed = false;
  $('#reader').hidden = true; document.body.style.overflow = '';
  closeSheet(); syncPlayerUI();
  if (curView === 'home') renderHome(); if (curView === 'quran') renderQuran();
}
$('#rBack').addEventListener('click', () => { if (R.pushed) history.back(); else closeReaderUI(); });
addEventListener('popstate', () => { if (R.open) closeReaderUI(); });
$('#rMode').addEventListener('click', () => {
  if (S.trans !== 'none' || S.tafsir) { toast('العرض بالآيات مفعّل مع الترجمة أو التفسير'); return; }
  S.mode = S.mode === 'flow' ? 'list' : 'flow'; saveS();
  toast(S.mode === 'flow' ? 'عرض متصل كالمصحف' : 'عرض آية بآية');
  renderReader(R.cur);
});
$('#rSet').addEventListener('click', () => openSettings());

/* ====================== المشغّل الصوتي ====================== */
const AU = { el: new Audio(), s: 0, a: 0, bas: false, active: false, rep: 0 };
AU.el.preload = 'auto';
const ayURL = (s, a) => `https://everyayah.com/data/${S.reciter}/${pad(s)}${pad(a)}.mp3`;
const reciterName = () => (RECITERS.find(r => r.id === S.reciter) || RECITERS[0]).n;

function playAt(s, a, skipBas) {
  AU.s = s; AU.a = a; AU.rep = 0; AU.active = true;
  AU.bas = !skipBas && a === 1 && s !== 1 && s !== 9;
  AU.el.src = AU.bas ? ayURL(1, 1) : ayURL(s, a);
  AU.el.playbackRate = S.speed;
  const p = AU.el.play(); if (p && p.catch) p.catch(() => { });
  if (R.open && R.s !== s) openReader(s, a, false);
  markPlaying(true); syncPlayerUI(); setMedia();
  const nx = a < SURAHS[s - 1].c ? [s, a + 1] : (s < 114 ? [s + 1, 1] : null);
  if (nx) { const pre = new Audio(); pre.preload = 'auto'; pre.src = ayURL(nx[0], nx[1]); }
}
AU.el.addEventListener('ended', () => {
  if (AU.bas) { AU.bas = false; AU.el.src = ayURL(AU.s, AU.a); AU.el.play().catch(() => { }); return; }
  AU.rep++;
  if (S.repeat === 0 || AU.rep < S.repeat) { AU.el.currentTime = 0; AU.el.play().catch(() => { }); return; }
  const c = SURAHS[AU.s - 1].c;
  if (AU.a < c) playAt(AU.s, AU.a + 1, true);
  else if (S.autonext && AU.s < 114) playAt(AU.s + 1, 1, false);
  else { AU.el.pause(); syncPlayerUI(); }
});
AU.el.addEventListener('play', syncPlayerUI);
AU.el.addEventListener('pause', syncPlayerUI);
AU.el.addEventListener('error', () => { if (AU.active) { toast('تعذّر تشغيل الصوت — تحقق من الاتصال'); syncPlayerUI(); } });

function markPlaying(scroll) {
  $$('#rBody .playing').forEach(e => e.classList.remove('playing'));
  if (!R.open || !AU.active || R.s !== AU.s) return;
  const el = $(`#rBody [data-a="${AU.a}"]`);
  if (el) { el.classList.add('playing'); if (scroll) el.scrollIntoView({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' }); R.cur = AU.a; }
}
function syncPlayerUI() {
  const playing = AU.active && !AU.el.paused;
  $('#pPlay').textContent = playing ? '⏸' : '▶';
  $('#pRep').textContent = '↻ ' + (S.repeat === 0 ? '∞' : ar(S.repeat));
  $('#pRep').classList.toggle('on', S.repeat !== 1);
  $('#pSpd').textContent = ar(S.speed) + '×';
  $('#pSpd').classList.toggle('on', S.speed !== 1);
  const showMini = AU.active && !R.open;
  $('#mini').hidden = !showMini;
  if (showMini) {
    $('#miniTitle').textContent = 'سورة ' + SURAHS[AU.s - 1].ar + ' — آية ' + ar(AU.a);
    $('#miniSub').textContent = reciterName();
    $('#miniPlay').textContent = playing ? '⏸' : '▶';
  }
  markPlaying(false);
}
function setMedia() {
  if (!('mediaSession' in navigator)) return;
  try {
    navigator.mediaSession.metadata = new MediaMetadata({ title: `سورة ${SURAHS[AU.s - 1].ar} — آية ${AU.a}`, artist: reciterName(), album: 'أذكار مسلم' });
    navigator.mediaSession.setActionHandler('play', () => AU.el.play());
    navigator.mediaSession.setActionHandler('pause', () => AU.el.pause());
    navigator.mediaSession.setActionHandler('nexttrack', () => stepAyah(1));
    navigator.mediaSession.setActionHandler('previoustrack', () => stepAyah(-1));
  } catch (e) { }
}
function stepAyah(d) {
  if (!AU.active) { playAt(R.s, R.cur, R.cur !== 1); return; }
  const c = SURAHS[AU.s - 1].c; let a = AU.a + d, s = AU.s;
  if (a > c) { if (s < 114) { s++; a = 1; } else return; }
  if (a < 1) { if (d < 0 && s > 1 && AU.a === 1) { s--; a = SURAHS[s - 1].c; } else a = 1; }
  playAt(s, a, a !== 1 || false);
}
function togglePlay() {
  if (!AU.active || (R.open && R.s !== AU.s)) { playAt(R.s, R.cur, R.cur !== 1); return; }
  if (AU.el.paused) AU.el.play().catch(() => { }); else AU.el.pause();
}
$('#pPlay').addEventListener('click', togglePlay);
$('#pNext').addEventListener('click', () => stepAyah(1));
$('#pPrev').addEventListener('click', () => stepAyah(-1));
$('#pSurahNext').addEventListener('click', () => { if (R.s < 114) { const n = R.s + 1; openReader(n, 1, false); if (AU.active) playAt(n, 1, false); } });
$('#pRep').addEventListener('click', () => { const o = [1, 2, 3, 5, 0]; S.repeat = o[(o.indexOf(S.repeat) + 1) % o.length]; saveS(); syncPlayerUI(); toast(S.repeat === 0 ? 'تكرار الآية بلا نهاية' : S.repeat === 1 ? 'بدون تكرار' : 'تكرار الآية ' + ar(S.repeat) + ' مرات'); });
$('#pSpd').addEventListener('click', () => { const o = [1, 1.25, 1.5, .75]; S.speed = o[(o.indexOf(S.speed) + 1) % o.length]; AU.el.playbackRate = S.speed; saveS(); syncPlayerUI(); });
$('#pRec').addEventListener('click', reciterSheet);
$('#miniPlay').addEventListener('click', () => { if (AU.el.paused) AU.el.play().catch(() => { }); else AU.el.pause(); });
$('#miniClose').addEventListener('click', () => { AU.el.pause(); AU.active = false; syncPlayerUI(); });
$('#miniOpen').addEventListener('click', () => openReader(AU.s, AU.a));

function reciterSheet() {
  openSheet('<h3>اختر القارئ</h3>' + RECITERS.map(r => `<button class="opt${r.id === S.reciter ? ' sel' : ''}" data-id="${r.id}"><i>${r.id === S.reciter ? '●' : '○'}</i>${r.n}</button>`).join(''), root => {
    root.onclick = e => {
      const b = e.target.closest('[data-id]'); if (!b) return;
      S.reciter = b.dataset.id; saveS(); closeSheet();
      if (AU.active) playAt(AU.s, AU.a, true); else syncPlayerUI();
      toast('تم تغيير القارئ');
    };
  });
}

/* ====================== الأذكار ====================== */
let curCat = store.get('adcat', null);
let AD = store.get('ad:' + today(), {});
const saveAD = () => store.set('ad:' + today(), AD);
(function cleanOld() {
  try {
    const t = 'noor:ad:' + today();
    Object.keys(localStorage).filter(k => k.startsWith('noor:ad:') && k !== t).forEach(k => localStorage.removeItem(k));
    Object.keys(localStorage).filter(k => k.startsWith('noor:tday:') && k !== 'noor:tday:' + today()).forEach(k => localStorage.removeItem(k));
  } catch (e) { }
})();
const suggestedCat = () => (new Date().getHours() < 15 ? 'morning' : 'evening');
function openAdhkar(id) { curCat = id; store.set('adcat', id); go('adhkar'); }

function renderAdhkar() {
  if (!curCat || !CATEGORIES.some(c => c.id === curCat)) curCat = suggestedCat();
  $('#adChips').innerHTML = CATEGORIES.map(c => `<button data-c="${c.id}" class="${c.id === curCat ? 'on' : ''}" role="tab"><span>${c.ic}</span>${c.n}</button>`).join('');
  const on = $('#adChips .on'); if (on) on.scrollIntoView({ inline: 'center', block: 'nearest' });
  renderAdList();
}
function catItems(cat) { return cat.items.map((it, i) => ({ it, i })).filter(({ it }) => !it.only || it.only === cat.mode); }
function renderAdList() {
  const cat = CATEGORIES.find(c => c.id === curCat), body = $('#adBody');
  if (cat.kind === 'names') {
    body.innerHTML = `<div class="ad-head"><p>${cat.hint} — ${ar(99)} اسمًا</p></div><div class="names">${cat.items.map((n, i) => `<button class="name"><small>${ar(i + 1)}</small>${n}</button>`).join('')}</div>`;
    return;
  }
  const st = AD[cat.id] || (AD[cat.id] = {});
  const items = catItems(cat);
  body.innerHTML = `
    <div class="ad-head"><p>${cat.hint}</p><button class="btn ghost sm" id="adReset">إعادة</button></div>
    <div class="bar"><i id="adBar"></i></div>
    ${items.map(({ it, i }) => {
    const rem = st[i] ?? it.c, txt = typeof it.t === 'string' ? it.t : it.t[cat.mode];
    return `<button class="dhikr${rem <= 0 ? ' done' : ''}" data-i="${i}">
        ${it.h ? `<span class="h">${esc(it.h)}</span>` : ''}
        <span class="tx">${esc(txt).replace(/۝/g, '<span class="sep"></span>')}</span>
        <span class="ft"><span>${esc(it.s || '')}</span><span class="cnt">${ar(Math.max(rem, 0))}</span></span></button>`;
  }).join('')}`;
  updAdBar();
}
function updAdBar() {
  const cat = CATEGORIES.find(c => c.id === curCat); if (cat.kind === 'names') return;
  const st = AD[cat.id] || {}, items = catItems(cat);
  const done = items.filter(({ it, i }) => (st[i] ?? it.c) <= 0).length;
  const bar = $('#adBar'); if (bar) bar.style.width = (done / items.length * 100) + '%';
}
$('#adChips').addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (!b) return; curCat = b.dataset.c; store.set('adcat', curCat); buzz(8); renderAdhkar(); });
$('#adBody').addEventListener('click', e => {
  if (e.target.closest('#adReset')) { AD[curCat] = {}; saveAD(); renderAdList(); toast('أُعيد العدّاد'); return; }
  const nm = e.target.closest('.name');
  if (nm) { nm.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.08)' }, { transform: 'scale(1)' }], { duration: 300 }); tone(520, .06, .04); buzz(8); return; }
  const d = e.target.closest('.dhikr'); if (!d) return;
  const cat = CATEGORIES.find(c => c.id === curCat), i = +d.dataset.i, it = cat.items[i];
  const st = AD[cat.id] || (AD[cat.id] = {});
  const rem = st[i] ?? it.c; if (rem <= 0) return;
  st[i] = rem - 1; saveAD();
  d.querySelector('.cnt').textContent = ar(Math.max(st[i], 0));
  d.classList.remove('pop'); void d.offsetWidth; d.classList.add('pop');
  if (st[i] <= 0) {
    d.classList.add('done'); buzz([25, 40, 25]); chime();
    const r = d.getBoundingClientRect(); FX.burst(r.left + r.width / 2, r.top + r.height / 2);
    const nxt = $$('#adBody .dhikr:not(.done)').find(x => x.compareDocumentPosition(d) & Node.DOCUMENT_POSITION_PRECEDING);
    if (nxt) setTimeout(() => nxt.scrollIntoView({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' }), 420);
    else if (!$('#adBody .dhikr:not(.done)')) setTimeout(() => toast('أتممتَ الأذكار، تقبّل الله منك 🤲'), 500);
  } else { buzz(10); tone(600 + Math.min(rem, 40) * 4, .05, .035); }
  updAdBar();
});

/* ====================== المسبحة ====================== */
let T = Object.assign({ i: 0, text: '', target: 33, count: 0, rounds: 0, tot: {} }, store.get('tasbih', {}));
const saveT = () => store.set('tasbih', T);
const tDay = () => store.get('tday:' + today(), 0);
const dhName = () => (T.i === PRESET_DHIKR.length - 1 ? (T.text || 'ذكر حرّ') : PRESET_DHIKR[T.i][0]);
const CIRC = 289.027;

function renderTasbih() {
  const v = $('#v-tasbih');
  v.innerHTML = `
    <div class="tz">
      <div class="dh-sel">
        <select id="tzSel" aria-label="الذكر">${PRESET_DHIKR.map((d, i) => `<option value="${i}"${i === T.i ? ' selected' : ''}>${d[0]}</option>`).join('')}</select>
        <button class="btn ghost sm" id="tzTarget"></button>
      </div>
      <div class="ring" id="tzRing">
        <svg viewBox="0 0 100 100" aria-hidden="true"><circle class="bgc" cx="50" cy="50" r="46"/><circle class="fg" id="tzFg" cx="50" cy="50" r="46" stroke-dasharray="${CIRC}" stroke-dashoffset="${CIRC}"/></svg>
        <div class="tap" id="tzTap" role="button" tabindex="0" aria-label="اضغط للتسبيح"><div class="dz" id="tzDz"></div><div class="num" id="tzNum">٠</div><div class="of" id="tzOf"></div></div>
      </div>
      <div class="row"><button class="btn ghost sm" id="tzUndo">تراجع</button><button class="btn ghost sm" id="tzReset">تصفير</button></div>
      <div class="stats">
        <div class="stat"><b id="stDay">٠</b><small>اليوم</small></div>
        <div class="stat"><b id="stRounds">٠</b><small>الجولات</small></div>
        <div class="stat"><b id="stTot">٠</b><small>إجمالي الذكر</small></div>
      </div>
      <p class="muted" style="text-align:center;margin:0;font-size:13px">اضغط في أي موضع داخل الدائرة — يعمل الاهتزاز والصوت حسب الإعدادات</p>
    </div>`;
  const tap = $('#tzTap');
  tap.addEventListener('pointerdown', e => { e.preventDefault(); const r = tap.getBoundingClientRect(); ripple(tap, e.clientX - r.left, e.clientY - r.top); hit(); });
  tap.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); hit(); } });
  $('#tzSel').onchange = e => {
    T.i = +e.target.value; T.count = 0; T.rounds = 0; T.target = PRESET_DHIKR[T.i][1]; saveT(); updTasbih();
    if (T.i === PRESET_DHIKR.length - 1) freeDhikrSheet();
  };
  $('#tzTarget').onclick = targetSheet;
  $('#tzUndo').onclick = () => { if (T.count > 0) { T.count--; T.tot[dhName()] = Math.max((T.tot[dhName()] || 0) - 1, 0); store.set('tday:' + today(), Math.max(tDay() - 1, 0)); saveT(); updTasbih(); buzz(8); } };
  $('#tzReset').onclick = () => { T.count = 0; T.rounds = 0; saveT(); updTasbih(); toast('تم التصفير'); };
  updTasbih();
}
function ripple(el, x, y) {
  const r = document.createElement('span'); r.className = 'rip';
  const s = Math.max(el.clientWidth, el.clientHeight) * 1.4;
  r.style.cssText = `width:${s}px;height:${s}px;left:${x - s / 2}px;top:${y - s / 2}px`;
  el.appendChild(r); setTimeout(() => r.remove(), 650);
}
let _lock = false;
function hit() {
  if (_lock) return;
  T.count++;
  const n = dhName(); T.tot[n] = (T.tot[n] || 0) + 1;
  store.set('tday:' + today(), tDay() + 1);
  if (T.target && T.count >= T.target) {
    _lock = true; T.rounds++; buzz([30, 50, 30, 50, 60]); chime();
    const r = $('#tzRing').getBoundingClientRect(); FX.burst(r.left + r.width / 2, r.top + r.height / 2);
    updTasbih(true);
    setTimeout(() => { T.count = 0; _lock = false; saveT(); updTasbih(); }, 650);
  } else { buzz(10); tone(540 + (T.count % 10) * 18, .05, .04); updTasbih(); }
  saveT();
}
function updTasbih(full) {
  if (!$('#tzNum')) return;
  $('#tzNum').textContent = ar(T.count);
  $('#tzDz').textContent = dhName();
  $('#tzOf').textContent = T.target ? 'من ' + ar(T.target) : 'بلا حد';
  $('#tzTarget').textContent = T.target ? 'الهدف ' + ar(T.target) : 'بلا هدف';
  const p = T.target ? Math.min(T.count / T.target, 1) : (T.count % 100) / 100;
  $('#tzFg').style.strokeDashoffset = CIRC * (1 - (full ? 1 : p));
  $('#stDay').textContent = ar(tDay()); $('#stRounds').textContent = ar(T.rounds); $('#stTot').textContent = ar(T.tot[dhName()] || 0);
}
function targetSheet() {
  openSheet(`<h3>الهدف</h3>${[33, 99, 100, 500, 1000, 0].map(n => `<button class="opt${T.target === n ? ' sel' : ''}" data-n="${n}"><i>${T.target === n ? '●' : '○'}</i>${n ? ar(n) : 'بلا هدف'}</button>`).join('')}
    <h4>أو أدخل رقمًا</h4><div class="row"><input id="tgIn" type="number" min="1" inputmode="numeric" style="flex:1;height:46px;border-radius:14px;border:1px solid var(--line);background:var(--bg2);padding:0 14px"><button class="btn" id="tgOk">تم</button></div>`, root => {
    root.onclick = e => {
      const b = e.target.closest('[data-n]');
      if (b) { T.target = +b.dataset.n; T.count = 0; saveT(); updTasbih(); closeSheet(); }
      if (e.target.closest('#tgOk')) { const v = parseInt($('#tgIn').value, 10); if (v > 0) { T.target = v; T.count = 0; saveT(); updTasbih(); closeSheet(); } }
    };
  });
}
function freeDhikrSheet() {
  openSheet(`<h3>اكتب الذكر</h3><div class="field"><input id="fdIn" value="${esc(T.text)}" placeholder="مثال: سبحان الله وبحمده"></div><button class="btn" id="fdOk">حفظ</button>`, root => {
    $('#fdIn').focus();
    $('#fdOk').onclick = () => { T.text = $('#fdIn').value.trim(); T.count = 0; saveT(); updTasbih(); closeSheet(); };
  });
}

/* ====================== المواقيت والقبلة ====================== */
let TM = store.get('timings', null);
const getLoc = () => store.get('loc', null);

async function fetchTimings(force) {
  const loc = getLoc(); if (!loc) return null;
  const key = today() + '|' + [loc.lat, loc.lng, loc.city, loc.country, loc.method].join(',');
  const c = store.get('timings', null);
  if (!force && c && c.key === key) { TM = c; return c; }
  const d = new Date(), ds = `${pad2(d.getDate())}-${pad2(d.getMonth() + 1)}-${d.getFullYear()}`;
  const m = loc.method ? `&method=${loc.method}` : '';
  const url = loc.lat != null
    ? `https://api.aladhan.com/v1/timings/${ds}?latitude=${loc.lat}&longitude=${loc.lng}${m}`
    : `https://api.aladhan.com/v1/timingsByCity/${ds}?city=${encodeURIComponent(loc.city)}&country=${encodeURIComponent(loc.country)}${m}`;
  try {
    const r = await fetch(url), j = await r.json();
    if (j.code !== 200) throw new Error('api');
    const out = { key, t: {}, lat: j.data.meta.latitude, lng: j.data.meta.longitude };
    PRAYERS.forEach(([k]) => { out.t[k] = String(j.data.timings[k]).slice(0, 5); });
    store.set('timings', out); TM = out; return out;
  } catch (e) {
    if (c) { TM = Object.assign({}, c, { stale: true }); return TM; }
    throw e;
  }
}
function atToday(hhmm, add = 0) {
  const [h, m] = hhmm.split(':').map(Number), d = new Date();
  d.setHours(h, m, 0, 0); d.setDate(d.getDate() + add); return d;
}
function nextPrayer() {
  if (!TM) return null;
  const now = new Date(), main = PRAYERS.filter(([k]) => k !== 'Sunrise');
  for (const [k, n] of main) { const at = atToday(TM.t[k]); if (at > now) return { k, n, at }; }
  return { k: 'Fajr', n: 'الفجر', at: atToday(TM.t.Fajr, 1) };
}
const fmtCd = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return pad2(Math.floor(s / 3600)) + ':' + pad2(Math.floor(s % 3600 / 60)) + ':' + pad2(s % 60); };
setInterval(() => {
  const np = nextPrayer(); if (!np) return;
  $$('.js-cd').forEach(e => { e.textContent = fmtCd(np.at - new Date()); });
}, 1000);

function locForm(loc) {
  loc = loc || {};
  return `
    <div class="field"><label>طريقة الحساب</label><select id="lcMethod">${CALC_METHODS.map(([v, n]) => `<option value="${v}"${String(loc.method || '') === v ? ' selected' : ''}>${n}</option>`).join('')}</select></div>
    <button class="btn" id="lcGeo" style="width:100%;margin-bottom:14px">📍 استخدم موقعي الحالي</button>
    <p class="muted" style="text-align:center;margin:0 0 10px">أو أدخل المدينة يدويًا</p>
    <div class="field"><label>المدينة</label><input id="lcCity" value="${esc(loc.lat == null && loc.city ? loc.city : '')}" placeholder="مثال: Algiers"></div>
    <div class="field"><label>الدولة</label><input id="lcCountry" value="${esc(loc.lat == null && loc.country ? loc.country : '')}" placeholder="مثال: Algeria"></div>
    <button class="btn ghost" id="lcSave" style="width:100%">حفظ المدينة</button>`;
}
function bindLocForm(root, after) {
  const done = async loc => {
    store.set('loc', loc); store.del('timings'); TM = null;
    try { await fetchTimings(true); toast('تم تحديث المواقيت'); } catch (e) { toast('تعذّر جلب المواقيت — تحقق من الاتصال'); }
    after();
  };
  root.querySelector('#lcGeo').onclick = () => {
    if (!navigator.geolocation) { toast('المتصفح لا يدعم تحديد الموقع'); return; }
    toast('جارٍ تحديد الموقع…');
    navigator.geolocation.getCurrentPosition(
      p => done({ lat: +p.coords.latitude.toFixed(4), lng: +p.coords.longitude.toFixed(4), method: root.querySelector('#lcMethod').value }),
      () => toast('لم يُسمح بتحديد الموقع، أدخل المدينة يدويًا'), { timeout: 12000, maximumAge: 600000 });
  };
  root.querySelector('#lcSave').onclick = () => {
    const city = root.querySelector('#lcCity').value.trim(), country = root.querySelector('#lcCountry').value.trim();
    if (!city || !country) { toast('أدخل المدينة والدولة'); return; }
    done({ city, country, method: root.querySelector('#lcMethod').value });
  };
}

async function renderPrayer() {
  const v = $('#v-prayer'), loc = getLoc();
  if (!loc) {
    v.innerHTML = `<div class="card"><h2 style="margin-bottom:6px">مواقيت الصلاة</h2><p class="muted" style="margin-top:0">حدّد موقعك لعرض أوقات الصلاة والقبلة.</p>${locForm()}</div>`;
    bindLocForm(v, renderPrayer); return;
  }
  v.innerHTML = '<div class="skeleton"></div><div class="skeleton"></div>';
  try { await fetchTimings(false); } catch (e) {
    v.innerHTML = `<div class="card empty"><p>تعذّر جلب المواقيت.<br>تحقق من الاتصال.</p><button class="btn" id="prRetry">إعادة المحاولة</button> <button class="btn ghost" id="prLoc">تغيير الموقع</button></div>`;
    $('#prRetry').onclick = renderPrayer; $('#prLoc').onclick = locSheet; return;
  }
  drawPrayer();
}
function drawPrayer() {
  const v = $('#v-prayer'), np = nextPrayer(), now = new Date();
  const qd = qiblaDeg();
  v.innerHTML = `
    <div class="hero" style="margin-bottom:14px">
      <p class="greet">الصلاة القادمة</p>
      <div class="next" style="margin-top:6px;padding-top:0;border:0"><b>${np.n}</b><span class="cd js-cd">${fmtCd(np.at - now)}</span></div>
      ${TM.stale ? '<p class="muted" style="margin:8px 0 0;font-size:13px">⚠ أوقات محفوظة سابقًا — لا يوجد اتصال</p>' : ''}
    </div>
    <div class="ptimes">${PRAYERS.map(([k, n]) => {
    const at = atToday(TM.t[k]), isNx = np.k === k && k !== 'Sunrise';
    return `<div class="prow${isNx ? ' nx' : ''}${!isNx && at < now ? ' past' : ''}"><b>${n}</b><span>${TM.t[k]}</span></div>`;
  }).join('')}</div>
    <div class="row" style="margin:14px 0"><button class="btn ghost sm" id="prLoc">تغيير الموقع / الطريقة</button></div>
    ${qd != null ? `<div class="card" style="text-align:center"><h2 style="font-size:19px">اتجاه القبلة</h2><p class="muted" style="margin:4px 0 0">${ar(Math.round(qd))}° من الشمال باتجاه عقارب الساعة</p>
      <div class="compass"><div class="dial" id="cpDial"><i>ش</i></div><div class="needle" id="cpNeedle" style="transform:rotate(${qd}deg)"></div><div class="pivot"></div></div>
      <button class="btn sm" id="cpOn">تفعيل البوصلة</button></div>` : ''}`;
  $('#prLoc').onclick = locSheet;
  const cp = $('#cpOn'); if (cp) cp.onclick = startCompass;
}
function locSheet() {
  openSheet('<h3>الموقع وطريقة الحساب</h3>' + locForm(getLoc()), root => bindLocForm(root, () => { closeSheet(); if (curView === 'prayer') renderPrayer(); if (curView === 'home') renderHome(); }));
}
function qiblaDeg() {
  const loc = getLoc();
  const lat = loc && loc.lat != null ? loc.lat : TM && TM.lat, lng = loc && loc.lat != null ? loc.lng : TM && TM.lng;
  if (lat == null || lng == null) return null;
  const rad = x => x * Math.PI / 180, p1 = rad(+lat), p2 = rad(21.4225), dl = rad(39.8262 - +lng);
  const y = Math.sin(dl) * Math.cos(p2), x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl);
  return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
}
let _compass = false;
async function startCompass() {
  if (_compass) return;
  try {
    if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === 'function') {
      const r = await DeviceOrientationEvent.requestPermission(); if (r !== 'granted') { toast('لم يُسمح باستخدام المستشعر'); return; }
    }
  } catch (e) { toast('تعذّر تفعيل البوصلة'); return; }
  const qd = qiblaDeg();
  const handler = e => {
    let h = null;
    if (typeof e.webkitCompassHeading === 'number') h = e.webkitCompassHeading;
    else if (e.alpha != null) h = 360 - e.alpha;
    if (h == null) return;
    const dial = $('#cpDial'), nd = $('#cpNeedle'); if (!dial || !nd) return;
    dial.style.transform = `rotate(${-h}deg)`;
    nd.style.transform = `rotate(${qd - h}deg)`;
  };
  addEventListener('deviceorientationabsolute', handler, true);
  addEventListener('deviceorientation', e => { if (!('ondeviceorientationabsolute' in window)) handler(e); }, true);
  _compass = true; $('#cpOn').textContent = 'البوصلة تعمل — أدِر هاتفك'; $('#cpOn').disabled = true;
}

/* ====================== الرئيسية ====================== */
function greeting() { const h = new Date().getHours(); return h < 5 ? 'طاب ليلك' : h < 12 ? 'صباح الخير' : h < 18 ? 'نهارك سعيد' : 'مساء الخير'; }
function brandFooter() {
  return `<div class="brand-ft">
    <p class="sp">برعاية <b>القالي</b></p>
    <p class="dv">برمجة وتطوير <b dir="ltr">TOUFIK ELKALI</b></p>
    <a class="wa-btn" href="https://whatsapp.com/channel/0029Vb8OnDzEKyZ88thHXS19" target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M20.5 3.5A11.8 11.8 0 0 0 12 0C5.4 0 .1 5.3.1 11.9c0 2.1.5 4.1 1.6 5.9L0 24l6.4-1.7a11.9 11.9 0 0 0 5.6 1.4C18.6 23.7 24 18.4 24 11.8c0-3.200-1.200-6.200-3.500-8.300zM12 21.700c-1.800 0-3.500-.5-5-1.400l-.4-.2-3.800 1 1-3.700-.2-.4a9.800 9.800 0 0 1-1.500-5.200C2.100 6.400 6.500 2 12 2c2.600 0 5.100 1 6.900 2.900a9.700 9.700 0 0 1 2.900 6.900c0 5.400-4.400 9.900-9.800 9.900zm5.400-7.400c-.3-.1-1.800-.9-2-1s-.5-.1-.7.100-.8 1-1 1.200-.4.200-.7.100a8 8 0 0 1-2.400-1.500 8.900 8.900 0 0 1-1.600-2c-.2-.3 0-.5.100-.6l.5-.5.300-.5c.1-.2 0-.4 0-.5s-.7-1.700-.9-2.300c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.100-.8.400s-1 1-1 2.500 1.100 2.900 1.200 3.100 2.100 3.300 5.200 4.600c.7.300 1.300.5 1.700.6.700.2 1.400.2 1.900.1.600-.1 1.800-.7 2-1.400.3-.7.300-1.300.2-1.400-.1-.1-.3-.2-.6-.3z"/></svg>تابع قناتنا على واتساب</a>
  </div>`;
}
function renderHome() {
  const last = getLast(), np = nextPrayer(), sug = suggestedCat(), sugName = sug === 'morning' ? 'أذكار الصباح' : 'أذكار المساء';
  $('#v-home').innerHTML = `
  <div class="stack">
    <div class="hero">
      <p class="greet">${greeting()}</p>
      <p class="big">﴿أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ﴾</p>
      ${np ? `<div class="next"><div><small class="muted">الصلاة القادمة</small><br><b>${np.n}</b></div><span class="cd js-cd">${fmtCd(np.at - new Date())}</span></div>`
      : `<div class="next"><span class="muted">فعّل مواقيت الصلاة وبوصلة القبلة</span><button class="btn sm" data-go2="prayer">تفعيل</button></div>`}
    </div>
    ${last ? `<button class="card resume" id="hResume"><span class="star"><span>${ar(last.s)}</span></span><span style="flex:1"><b style="font-family:var(--head);font-size:19px">تابع القراءة</b><br><small class="muted">سورة ${SURAHS[last.s - 1].ar} — آية ${ar(last.a)}</small></span><span class="muted">←</span></button>` : `<button class="card resume" id="hStart"><span class="star"><span>١</span></span><span style="flex:1"><b style="font-family:var(--head);font-size:19px">ابدأ القراءة</b><br><small class="muted">من سورة الفاتحة</small></span><span class="muted">←</span></button>`}
    <div class="card ayah-day" id="aod"><div class="sec-title" style="margin:0 0 6px"><h2>آية اليوم</h2></div><div class="skeleton" style="height:90px;margin:0"></div></div>
    <div class="grid2">
      <button class="tile" data-ad="${sug}"><i>${sug === 'morning' ? '☀' : '☾'}</i><b>${sugName}</b><small>الآن وقتها</small></button>
      <button class="tile" data-ad="prayer"><i>◈</i><b>بعد الصلاة</b><small>أذكار ما بعد السلام</small></button>
      <button class="tile" data-ad="sleep"><i>✦</i><b>أذكار النوم</b><small>قبل أن تنام</small></button>
      <button class="tile" data-go2="tasbih"><i>◎</i><b>المسبحة</b><small>اليوم: ${ar(tDay())}</small></button>
      <button class="tile" data-ad="quranic"><i>﴿﴾</i><b>أدعية قرآنية</b><small>من كتاب الله</small></button>
      <button class="tile" data-ad="names"><i>❁</i><b>أسماء الله الحسنى</b><small>تسعة وتسعون اسمًا</small></button>
      <button class="tile" data-go2="quran"><i>📖</i><b>المصحف</b><small>١١٤ سورة بالصوت</small></button>
      <button class="tile" data-ad="distress"><i>✧</i><b>الكرب والهم</b><small>أدعية الفرج</small></button>
    </div>
    ${brandFooter()}
  </div>`;
  loadAyahOfDay();
}
$('#v-home').addEventListener('click', e => {
  const t = e.target.closest('[data-ad]'); if (t) { buzz(8); openAdhkar(t.dataset.ad); return; }
  const g = e.target.closest('[data-go2]'); if (g) { buzz(8); go(g.dataset.go2); return; }
  if (e.target.closest('#hResume')) { const l = getLast(); openReader(l.s, l.a); }
  if (e.target.closest('#hStart')) openReader(1, 1);
  const ao = e.target.closest('[data-aod]');
  if (ao) { const [s, a] = ao.dataset.aod.split(':').map(Number); openReader(s, a); if (ao.dataset.do === 'play') playAt(s, a, a !== 1); }
});
async function loadAyahOfDay() {
  const box = $('#aod'); if (!box) return;
  try {
    let c = store.get('aod', null);
    if (!c || c.date !== today()) {
      const d = new Date(), doy = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5);
      const n = ((doy * 131 + d.getFullYear()) % 6236) + 1;
      const r = await fetch(`https://api.alquran.cloud/v1/ayah/${n}/editions/quran-uthmani,ar.muyassar`), j = await r.json();
      if (j.code !== 200) throw new Error('api');
      const [q, t] = j.data;
      c = { date: today(), s: q.surah.number, a: q.numberInSurah, t: stripBismillah(q.surah.number, q.numberInSurah, q.text), tf: t.text };
      store.set('aod', c);
    }
    const b = $('#aod'); if (!b) return;
    b.innerHTML = `<div class="sec-title" style="margin:0 0 6px"><h2>آية اليوم</h2></div>
      <p class="q">${esc(c.t)} <span class="end">${ar(c.a)}</span></p>
      <span class="ref">سورة ${SURAHS[c.s - 1].ar} — آية ${ar(c.a)}</span>
      <p class="tf">${esc(c.tf)}</p>
      <div class="row" style="justify-content:center"><button class="btn sm" data-aod="${c.s}:${c.a}" data-do="play">▶ استماع</button><button class="btn ghost sm" data-aod="${c.s}:${c.a}" data-do="open">فتح السورة</button></div>`;
  } catch (e) {
    const b = $('#aod'); if (b) b.innerHTML = '<div class="sec-title" style="margin:0"><h2>آية اليوم</h2></div><p class="muted" style="margin:6px 0 0">تظهر عند توفّر الاتصال بالإنترنت.</p>';
  }
}

/* ====================== الإعدادات ====================== */
let deferredInstall = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredInstall = e; $('#btnInstall').hidden = false; });
addEventListener('appinstalled', () => { deferredInstall = null; $('#btnInstall').hidden = true; toast('تم تثبيت التطبيق'); });
$('#btnInstall').addEventListener('click', async () => { if (!deferredInstall) return; deferredInstall.prompt(); try { await deferredInstall.userChoice; } catch (e) { } deferredInstall = null; $('#btnInstall').hidden = true; });

const tgRow = (k, label) => `<div class="tg"><span>${label}</span><button class="sw-t${S[k] ? ' on' : ''}" data-tg="${k}" role="switch" aria-checked="${!!S[k]}" aria-label="${label}"></button></div>`;
let _clr = false;
function openSettings() {
  _clr = false;
  openSheet(`
    <h3>الإعدادات</h3>
    <h4>الثيم</h4>
    <div class="sw">${THEMES.map(([id, n, bg, ac]) => `<button data-th="${id}" class="${S.theme === id ? 'on' : ''}"><span class="dot" style="background:${bg};border-color:${ac}"></span>${n}</button>`).join('')}</div>
    <h4>خط المصحف</h4>
    <div class="sw" style="grid-template-columns:repeat(2,1fr)">${QFONTS.map(([f, n]) => `<button data-font="${f}" class="${S.qfont === f ? 'on' : ''}" style="font-family:'${f}',serif;font-size:18px">${n}</button>`).join('')}</div>
    <h4>حجم خط القرآن</h4>
    <input type="range" id="rgQ" min="22" max="56" value="${S.qsize}">
    <div class="preview-q">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</div>
    <h4>حجم خط الأذكار</h4>
    <input type="range" id="rgA" min="18" max="40" value="${S.asize}">
    <h4>الترجمة</h4>
    <div class="field"><select id="selTr">${TRANSLATIONS.map(([v, n]) => `<option value="${v}"${S.trans === v ? ' selected' : ''}>${n}</option>`).join('')}</select></div>
    ${tgRow('tafsir', 'إظهار التفسير الميسر تحت كل آية')}
    ${tgRow('autonext', 'الانتقال التلقائي إلى السورة التالية عند الاستماع')}
    <h4>القارئ</h4>
    <div class="field"><select id="selRec">${RECITERS.map(r => `<option value="${r.id}"${S.reciter === r.id ? ' selected' : ''}>${r.n}</option>`).join('')}</select></div>
    <h4>المؤثرات</h4>
    ${tgRow('fx', 'خلفية متلألئة وتأثيرات الإنجاز')}
    ${tgRow('haptic', 'الاهتزاز عند اللمس')}
    ${tgRow('sound', 'أصوات المسبحة والأذكار')}
    <h4>البيانات</h4>
    <div class="row"><button class="btn ghost sm" id="stClear">مسح العلامات والتقدّم</button>${deferredInstall ? '<button class="btn sm" id="stInstall">تثبيت التطبيق</button>' : ''}</div>
    <p class="muted" style="font-size:12.5px;line-height:1.8;margin-top:18px">النص القرآني والتفسير الميسر والترجمات من alquran.cloud، التلاوات من everyayah.com، المواقيت من aladhan.com. راجع الأذكار دائمًا مع مصدر موثوق مثل «حصن المسلم».</p>
    ${brandFooter()}`, root => {
    root.onclick = e => {
      const th = e.target.closest('[data-th]');
      if (th) { S.theme = th.dataset.th; saveS(); applyTheme(); $$('[data-th]', root).forEach(b => b.classList.toggle('on', b === th)); return; }
      const ft = e.target.closest('[data-font]');
      if (ft) { S.qfont = ft.dataset.font; saveS(); applyTheme(); $$('[data-font]', root).forEach(b => b.classList.toggle('on', b === ft)); return; }
      const tg = e.target.closest('[data-tg]');
      if (tg) {
        const k = tg.dataset.tg; S[k] = !S[k]; saveS(); tg.classList.toggle('on', S[k]); tg.setAttribute('aria-checked', S[k]);
        if (k === 'fx') S.fx ? FX.start() : FX.stop();
        if (k === 'tafsir') reloadReader();
        if (k === 'haptic' && S.haptic) buzz(20);
        if (k === 'sound' && S.sound) tone(700, .1);
        return;
      }
      if (e.target.closest('#stInstall')) { $('#btnInstall').click(); closeSheet(); return; }
      if (e.target.closest('#stClear')) {
        const b = e.target.closest('#stClear');
        if (!_clr) { _clr = true; b.textContent = 'اضغط مرة أخرى للتأكيد'; return; }
        ['marks', 'last', 'tasbih', 'tday:' + today(), 'ad:' + today()].forEach(k => store.del(k));
        T = { i: 0, text: '', target: 33, count: 0, rounds: 0, tot: {} }; AD = {};
        toast('تم المسح'); closeSheet(); go(curView);
      }
    };
    $('#rgQ').oninput = e => { S.qsize = +e.target.value; applyTheme(); };
    $('#rgQ').onchange = () => saveS();
    $('#rgA').oninput = e => { S.asize = +e.target.value; applyTheme(); };
    $('#rgA').onchange = () => saveS();
    $('#selTr').onchange = e => { S.trans = e.target.value; saveS(); reloadReader(); };
    $('#selRec').onchange = e => { S.reciter = e.target.value; saveS(); if (AU.active) playAt(AU.s, AU.a, true); else syncPlayerUI(); };
  });
}
function reloadReader() { if (R.open) openReader(R.s, R.cur, false); }
$('#btnSettings').addEventListener('click', openSettings);

/* ====================== التشغيل ====================== */
applyTheme();
$('#hijri').textContent = hijriText();
FX.start();
renderHome();
syncPlayerUI();
if (getLoc()) fetchTimings(false).then(() => { if (curView === 'home') renderHome(); }).catch(() => { });
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => { });
