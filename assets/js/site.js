// Progressive enhancement only: the page works without this file.
(() => {
  const D = JSON.parse(document.getElementById('site-data').textContent);
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- open now (America/New_York) ---------- */
  const fmt = (m) => { const h = Math.floor(m / 60) % 24, mm = m % 60; return `${h % 12 || 12}${mm ? ':' + String(mm).padStart(2, '0') : ''} ${h >= 12 ? 'pm' : 'am'}`; };
  const toMin = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  function nowNY() {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' })
      .formatToParts(new Date()).map((x) => [x.type, x.value]));
    return { d: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday), m: (+p.hour % 24) * 60 + +p.minute };
  }
  function status() {
    const { d, m } = nowNY();
    const h = D.hours[d], open = toMin(h.open), close = toMin(h.close);
    if (m >= open && m < close - 30) return ['open', 'Open now', `until ${fmt(close)} today`];
    if (m >= close - 30 && m < close) return ['closing', 'Closing soon', `doors close at ${fmt(close)}`];
    if (m < open) return ['closed', 'Closed now', `opens today at ${fmt(open)}`];
    const t = D.hours[(d + 1) % 7];
    return ['closed', 'Closed now', `opens tomorrow at ${fmt(toMin(t.open))}`];
  }
  function paint() {
    const [state, main, sub] = status();
    $$('[data-status]').forEach((el) => { el.dataset.state = state; $('.s-main', el).textContent = main; $('.s-sub', el).textContent = sub; });
    const d = nowNY().d;
    $$('.hours tr').forEach((tr) => tr.classList.toggle('today', +tr.dataset.day === d));
  }
  paint(); setInterval(paint, 60000);

  /* ---------- header: border once scrolled; on phones it hides on scroll down, returns on scroll up ---------- */
  const root = document.documentElement;
  let lastY = scrollY, ticking = false;
  const sc = () => {
    const y = scrollY, d = y - lastY;
    root.classList.toggle('scrolled', y > 8);
    if (y < 240 || d < -6) root.classList.remove('head-hidden');
    else if (d > 6 && !document.activeElement?.matches('#menu-q')) root.classList.add('head-hidden');
    if (Math.abs(d) > 6) lastY = y;
    ticking = false;
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(sc); } }, { passive: true }); sc();
  const menuSec = $('#menu');
  if (menuSec) new IntersectionObserver(([e]) => root.classList.toggle('in-menu', e.isIntersecting), { rootMargin: '0px 0px -40% 0px' }).observe(menuSec);

  /* ---------- scroll reveals + rail entrance ---------- */
  const rv = $$('[data-reveal]');
  if (calm || !('IntersectionObserver' in window)) rv.forEach((el) => el.classList.add('in'));
  else {
    const ro = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); ro.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    rv.forEach((el) => ro.observe(el));
  }

  /* ---------- pitch notes (?notes=1) ---------- */
  if (document.documentElement.classList.contains('notes-on')) {
    let pop;
    document.addEventListener('click', (e) => {
      const b = e.target.closest('.pn');
      if (!b) { pop?.remove(); pop = null; return; }
      if (pop && pop.dataset.for === b.dataset.note) { pop.remove(); pop = null; return; }
      e.preventDefault();
      const n = D.notes[b.dataset.note];
      if (pop) pop.remove();
      pop = document.createElement('div'); pop.className = 'note-pop'; pop.setAttribute('role', 'status'); pop.dataset.for = b.dataset.note;
      pop.innerHTML = '<b></b><span></span>'; pop.firstChild.textContent = `${n.n}. ${n.title}`; pop.lastChild.textContent = n.text;
      document.body.append(pop);
    });
    $('.notes-off')?.addEventListener('click', () => { document.documentElement.classList.remove('notes-on'); pop?.remove(); });
  }

  /* ---------- menu: search + chips + collapse ---------- */
  const menu = $('#menu-body');
  if (menu) {
    const q = $('#menu-q'), rows = $$('.mi', menu), cats = $$('.mcat', menu), out = $('#menu-result'), empty = $('#menu-empty');
    const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, '').replace(/[^a-z0-9&$. ]/g, ' ');
    const run = () => {
      const terms = norm(q.value).split(/\s+/).filter(Boolean);
      let n = 0;
      rows.forEach((r) => { const ok = terms.every((w) => r.dataset.s.includes(w)); r.hidden = !ok; if (ok) n++; });
      cats.forEach((c) => { c.hidden = !$$('.mi', c).some((r) => !r.hidden); });
      menu.classList.toggle('filtering', terms.length > 0);
      out.textContent = terms.length ? `${n} of ${rows.length} dishes match “${q.value.trim()}”` : '';
      empty.classList.toggle('show', n === 0);
      $$('.mpart', menu).forEach((p) => { p.hidden = !$$('.mcat', p).some((c) => !c.hidden); });
    };
    let t; q.addEventListener('input', () => { clearTimeout(t); t = setTimeout(run, 120); });
    q.addEventListener('focus', () => {
      if (innerWidth >= 860) return;
      const y = $('#menu .tool').getBoundingClientRect().top + scrollY - 64;
      if (Math.abs(y - scrollY) > 40) window.scrollTo({ top: y, behavior: calm ? 'auto' : 'smooth' });
    });
    const tog = $('.s-toggle'), tool = $('#menu .tool');
    tog?.addEventListener('click', () => {
      const open = !tool.classList.contains('searching');
      tool.classList.toggle('searching', open); tog.setAttribute('aria-expanded', open);
      if (open) q.focus(); else if (q.value) { q.value = ''; run(); }
    });
    q.closest('form').addEventListener('submit', (e) => { e.preventDefault(); run(); q.blur(); });
    $('#menu-reset')?.addEventListener('click', () => { q.value = ''; run(); q.focus(); });
    $$('.more', menu).forEach((b) => b.addEventListener('click', () => {
      const c = b.closest('.mcat'); c.classList.add('open'); b.setAttribute('aria-expanded', 'true');
      const r = $$('.mi', c)[3]; if (r) { r.tabIndex = -1; r.focus({ preventScroll: true }); }
    }));
    const chips = $$('.chip'), rail = $('.chips');
    chips.forEach((a) => a.addEventListener('click', () => {
      if (q.value) { q.value = ''; run(); }
      document.getElementById(a.hash.slice(1))?.classList.add('open');
    }));
    const mark = (id) => chips.forEach((c) => {
      const hit = c.hash === '#' + id;
      c.classList.toggle('on', hit);
      if (hit) { c.setAttribute('aria-current', 'true'); rail.scrollTo({ left: c.offsetLeft - rail.clientWidth / 2 + c.clientWidth / 2, behavior: calm ? 'auto' : 'smooth' }); } else c.removeAttribute('aria-current');
    });
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && mark(e.target.id)), { rootMargin: '-35% 0px -55% 0px' });
    cats.forEach((c) => io.observe(c));
  }

  /* ---------- click-to-load map ---------- */
  $('[data-map-load]')?.addEventListener('click', (e) => {
    e.preventDefault();
    const card = $('[data-map]');
    const f = document.createElement('iframe');
    f.src = D.mapEmbed; f.title = "Map of McLean Family Restaurant, 1321 Chain Bridge Rd, McLean, VA"; f.loading = 'lazy'; f.referrerPolicy = 'no-referrer-when-downgrade';
    card.classList.add('loaded'); card.append(f);
  });
})();
