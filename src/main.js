import './styles.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

const WA_NUMBER = '6285334260914';
const root = document.documentElement;
root.classList.remove('no-js');
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (reduced) root.classList.add('reduced');
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

/* ── Smooth scroll ─────────────────────────── */
let lenis = null;
if (!reduced) {
  lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      if (id.length < 2) return;
      const el = document.querySelector(id);
      if (!el) return;
      e.preventDefault();
      lenis.scrollTo(el, { offset: -90 });
    });
  });
}
window.__lenis = lenis;

/* ── Nav ───────────────────────────────────── */
const nav = document.querySelector('.nav');
if (nav) {
  const here = location.pathname.replace(/index\.html$/, '').replace(/\/$/, '') || '/';
  nav.querySelectorAll('.nav-links a').forEach((a) => {
    const href = a.getAttribute('href').replace(/\/$/, '') || '/';
    if (href === here) a.setAttribute('aria-current', 'page');
  });
  let last = 0;
  window.addEventListener('scroll', () => {
    const y = window.scrollY;
    nav.classList.toggle('hide', y > last && y > 300 && !nav.classList.contains('open'));
    last = y;
  }, { passive: true });
  const toggle = nav.querySelector('.nav-toggle');
  toggle?.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(open));
  });
}

/* ── Theme (dark / light) ──────────────────── */
const themeMeta = document.querySelector('meta[name="theme-color"]');
function applyTheme(t, save) {
  root.dataset.theme = t;
  if (themeMeta) themeMeta.content = t === 'light' ? '#f4f1ea' : '#08080a';
  document.querySelectorAll('[data-theme-toggle]').forEach((b) => {
    b.setAttribute('aria-label', t === 'light' ? b.dataset.labelDark : b.dataset.labelLight);
    b.setAttribute('aria-pressed', String(t === 'light'));
  });
  if (save) { try { localStorage.setItem('vivid-theme', t); } catch { /* private mode */ } }
  window.dispatchEvent(new CustomEvent('vivid:theme', { detail: t }));
}
applyTheme(root.dataset.theme === 'light' ? 'light' : 'dark', false);
document.querySelectorAll('[data-theme-toggle]').forEach((b) => b.addEventListener('click', () => {
  applyTheme(root.dataset.theme === 'light' ? 'dark' : 'light', true);
}));
// follow the system setting until the visitor picks one
window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', (e) => {
  let saved = null; try { saved = localStorage.getItem('vivid-theme'); } catch { /* ignore */ }
  if (!saved) applyTheme(e.matches ? 'light' : 'dark', false);
});

/* ── Cursor + magnetic + spotlight ─────────── */
if (finePointer && !reduced) {
  const cur = document.createElement('div');
  cur.className = 'cursor';
  document.body.appendChild(cur);
  const xTo = gsap.quickTo(cur, 'x', { duration: 0.25, ease: 'power3' });
  const yTo = gsap.quickTo(cur, 'y', { duration: 0.25, ease: 'power3' });
  window.addEventListener('pointermove', (e) => { xTo(e.clientX); yTo(e.clientY); });
  document.addEventListener('pointerover', (e) => {
    cur.classList.toggle('big', !!e.target.closest('a, button, .work, [data-cursor]'));
  });

  document.querySelectorAll('.btn, .pillar .circle').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      gsap.to(el, { x: (e.clientX - r.left - r.width / 2) * 0.25, y: (e.clientY - r.top - r.height / 2) * 0.35, duration: 0.4, ease: 'power3' });
    });
    el.addEventListener('pointerleave', () => gsap.to(el, { x: 0, y: 0, duration: 0.7, ease: 'elastic.out(1, 0.4)' }));
  });
}
document.querySelectorAll('.card').forEach((c) => {
  c.addEventListener('pointermove', (e) => {
    const r = c.getBoundingClientRect();
    c.style.setProperty('--mx', `${e.clientX - r.left}px`);
    c.style.setProperty('--my', `${e.clientY - r.top}px`);
  });
});

/* ── Text + block reveals ──────────────────── */
function splitWords(el) {
  const walk = (node) => {
    [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
          const w = document.createElement('span'); w.className = 'w';
          const i = document.createElement('span'); i.textContent = part;
          w.appendChild(i); frag.appendChild(w);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && n.tagName !== 'BR') {
        if (n.classList.contains('grad') || n.classList.contains('grad-ai')) {
          // keep gradient spans whole so background-clip works
          const w = document.createElement('span'); w.className = 'w';
          n.replaceWith(w); const i = document.createElement('span'); i.appendChild(n); w.appendChild(i);
        } else walk(n);
      }
    });
  };
  walk(el);
  el.classList.add('split');
  return el.querySelectorAll('.w > span');
}

if (!reduced) {
  document.querySelectorAll('[data-split]').forEach((el) => {
    const words = splitWords(el);
    const inHero = el.closest('.hero');
    gsap.from(words, {
      yPercent: 110, rotate: 4, duration: 1.1, ease: 'expo.out', stagger: 0.05, delay: inHero ? 0.2 : 0,
      scrollTrigger: inHero ? undefined : { trigger: el, start: 'top 85%' },
    });
  });
  gsap.utils.toArray('.reveal').forEach((el) => {
    gsap.to(el, { opacity: 1, y: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 88%' } });
  });
  gsap.utils.toArray('[data-stagger]').forEach((group) => {
    gsap.from(group.children, { opacity: 0, y: 50, duration: 1, ease: 'expo.out', stagger: 0.09, scrollTrigger: { trigger: group, start: 'top 85%' } });
  });
  gsap.utils.toArray('[data-count]').forEach((el) => {
    const end = parseFloat(el.dataset.count);
    const obj = { v: 0 };
    gsap.to(obj, { v: end, duration: 1.8, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%' },
      onUpdate: () => { el.textContent = Math.round(obj.v) + (el.dataset.suffix || ''); } });
  });
  gsap.utils.toArray('.footer-big').forEach((el) => {
    gsap.from(el, { yPercent: 40, opacity: 0, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 95%' } });
  });
}

/* ── 360 tours (click to load) ─────────────── */
document.querySelectorAll('[data-tour]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const f = document.createElement('iframe');
    f.src = btn.dataset.tour;
    f.title = btn.dataset.title || 'Virtual tour 360°';
    f.allow = 'fullscreen; gyroscope; accelerometer; xr-spatial-tracking';
    f.allowFullscreen = true;
    btn.replaceWith(f);
  });
});

/* ── Portfolio filter ──────────────────────── */
const filterBar = document.querySelector('.filters');
filterBar?.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  filterBar.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  const f = b.dataset.filter;
  const shown = [];
  document.querySelectorAll('[data-cat]').forEach((card) => {
    const on = f === 'all' || card.dataset.cat.split(' ').includes(f);
    card.hidden = !on;
    if (on) shown.push(card);
  });
  if (!reduced) gsap.fromTo(shown, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.7, ease: 'expo.out', stagger: 0.06 });
  ScrollTrigger.refresh();
});

/* ── Contact form → WhatsApp ───────────────── */
const form = document.querySelector('#contact-form');
if (form) {
  const pre = new URLSearchParams(location.search).get('layanan');
  if (pre) { const r = form.querySelector(`input[name=layanan][value="${CSS.escape(pre)}"]`); if (r) r.checked = true; }
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const d = new FormData(form);
    const en = root.lang === 'en';
    const text = (en ? [
      'Hi, I found your portfolio on vivid.my.id.', '',
      `Name: ${d.get('nama') || '-'}`, `Company: ${d.get('bisnis') || '-'}`, `Topic: ${d.get('layanan') || '-'}`, '',
      d.get('pesan') || '-',
    ] : [
      'Halo Vivid, saya ingin konsultasi.', '',
      `Nama: ${d.get('nama') || '-'}`, `Bisnis / perusahaan: ${d.get('bisnis') || '-'}`,
      `Layanan: ${d.get('layanan') || '-'}`, `Kota: ${d.get('kota') || '-'}`, '',
      'Kebutuhan:', d.get('pesan') || '-',
    ]).join('\n');
    window.open(`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  });
}

document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });

/* ── 3D scenes (lazy-loaded per page) ──────── */
const scenes = {
  morph: () => import('./scenes/morph.js'),
  network: () => import('./scenes/network.js'),
  room: () => import('./scenes/room.js'),
  field: () => import('./scenes/field.js'),
};

function webglOK() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch { return false; }
}
const hasGL = webglOK();

document.querySelectorAll('[data-scene]').forEach((el) => {
  const load = scenes[el.dataset.scene];
  if (!load) return;
  if (!hasGL) { el.classList.add('no-gl'); return; }
  const start = () => load().then((m) => m.default(el, { reduced, gsap, ScrollTrigger })).catch((err) => console.error('[vivid] scene', err));
  // Hero scenes start at once; the rest when close to the viewport
  if (el.dataset.eager !== undefined) start();
  else {
    const io = new IntersectionObserver((ents) => {
      if (ents.some((e) => e.isIntersecting)) { io.disconnect(); start(); }
    }, { rootMargin: '400px' });
    io.observe(el);
  }
});

// keep trigger positions right when fonts, images or layout change the page height
window.addEventListener('load', () => ScrollTrigger.refresh());
document.fonts?.ready.then(() => ScrollTrigger.refresh());
let lastH = 0, rt;
new ResizeObserver(() => {
  const h = document.body.scrollHeight;
  if (Math.abs(h - lastH) < 2) return;
  lastH = h; clearTimeout(rt); rt = setTimeout(() => ScrollTrigger.refresh(), 150);
}).observe(document.body);
