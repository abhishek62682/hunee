// Mobile menu
const menu = document.getElementById('menu');
const menuBtn = document.querySelector('.menu-btn');
const setMenu = open => { menu.classList.toggle('open', open); menuBtn.setAttribute('aria-expanded', open); };
menuBtn.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); menuBtn.focus(); }
});

// Testimonials: endless slider that opens on the second card.
// The cards sit in the track three times. After each move we jump back to the middle set, which looks identical.
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const sliders = [...document.querySelectorAll('.loop')].map(track => {
  const originals = [...track.children];
  const count = originals.length;
  const copies = () => originals.map(li => { const copy = li.cloneNode(true); copy.setAttribute('aria-hidden', 'true'); return copy; });
  track.prepend(...copies());
  track.append(...copies());

  let current = Math.min(1, count - 1);
  let timer;
  let target = null; // where a dot click is heading
  const step = () => track.children[1].offsetLeft - track.children[0].offsetLeft;
  const jump = (card, behavior) => track.scrollTo({ left: card * step(), behavior });
  const dots = originals.map((_, i) => {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.setAttribute('aria-label', `Show ${i + 1} of ${count}`);
    dot.addEventListener('click', () => {
      target = null;
      settle();
      const at = Math.round(track.scrollLeft / step());
      const nearest = [i, i + count, i + 2 * count].sort((a, b) => Math.abs(a - at) - Math.abs(b - at))[0];
      target = nearest;
      jump(nearest, calm.matches ? 'instant' : 'smooth');
    });
    return dot;
  });
  track.parentElement.querySelector('.dots').replaceChildren(...dots);
  const mark = () => dots.forEach((dot, i) => i === current ? dot.setAttribute('aria-current', 'true') : dot.removeAttribute('aria-current'));
  const settle = () => {
    if (target !== null && Math.abs(track.scrollLeft - target * step()) > 4) return;
    target = null;
    const at = Math.round(track.scrollLeft / step());
    if (at < count || at >= 2 * count) track.scrollTo({ left: track.scrollLeft + (at < count ? 1 : -1) * count * step(), behavior: 'instant' });
  };
  track.addEventListener('scroll', () => {
    if (!step()) return;
    current = Math.round(track.scrollLeft / step()) % count;
    mark();
    if (!('onscrollend' in window)) { clearTimeout(timer); timer = setTimeout(settle, 200); }
  }, { passive: true });
  track.addEventListener('scrollend', settle);
  ['pointerdown', 'wheel', 'touchstart', 'keydown'].forEach(type => track.addEventListener(type, () => { target = null; }, { passive: true }));
  const place = () => { if (track.offsetWidth) { target = null; jump(count + current, 'instant'); } mark(); };
  place();
  return place;
});

// Endless strips (brand logos and portfolio): repeat the items until one list fills the screen,
// then add a twin so the loop never shows a gap. speed = pixels a second.
const strips = [...document.querySelectorAll('.marquee')].map(marquee => {
  const list = marquee.querySelector('ul');
  const originals = [...list.children];
  const speed = marquee.closest('.looks') ? 45 : 50;
  return () => {
    list.style.animation = 'none'; // both copies must start together, or a gap opens between them
    marquee.querySelectorAll('[aria-hidden]').forEach(e => e.remove());
    for (let i = 0; i < 12 && list.offsetWidth < marquee.offsetWidth; i++) {
      originals.forEach(li => { const copy = li.cloneNode(true); copy.setAttribute('aria-hidden', 'true'); list.append(copy); });
    }
    const twin = list.cloneNode(true);
    twin.setAttribute('aria-hidden', 'true');
    marquee.append(twin);
    marquee.style.setProperty('--time', list.offsetWidth / speed + 's');
    list.style.animation = twin.style.animation = '';
  };
});
strips.forEach(fill => fill());
// Load every portfolio photo shortly before the strip is reached, so none appears blank as it slides in
new IntersectionObserver((seen, watcher) => {
  if (!seen.some(e => e.isIntersecting)) return;
  watcher.disconnect();
  document.querySelectorAll('.looks img').forEach(img => { img.loading = 'eager'; });
}, { rootMargin: '1000px' }).observe(document.querySelector('.looks'));
let lastWidth = innerWidth;
addEventListener('resize', () => { if (innerWidth !== lastWidth) { lastWidth = innerWidth; strips.forEach(fill => fill()); sliders.forEach(place => place()); } });

const $ = id => document.getElementById(id);

// Search: looks through the services and prices already on the page
const entries = [
  ...[...document.querySelectorAll('.svc-name')].map(e => [e.textContent, 'Service', '#services']),
  ...[...document.querySelectorAll('.price-grid dl div')].map(e => [e.querySelector('dt').firstChild.textContent, e.querySelector('dd').textContent, '#prices']),
];
function drawResults() {
  const q = $('q').value.trim().toLowerCase();
  const hits = q ? entries.filter(e => e[0].toLowerCase().includes(q)) : [];
  $('results').replaceChildren(...hits.map(([name, info, href]) => {
    const li = document.createElement('li'), a = document.createElement('a');
    const n = document.createElement('span'), i = document.createElement('span');
    a.href = href; n.textContent = name; i.textContent = info;
    a.append(n, i); a.addEventListener('click', () => $('search').close());
    li.append(a); return li;
  }));
  $('no-results').hidden = !q || hits.length > 0;
}
$('q').addEventListener('input', drawResults);
$('open-search').addEventListener('click', () => { $('q').value = ''; drawResults(); $('search').showModal(); $('q').focus(); });
$('close-search').addEventListener('click', () => $('search').close());
$('search').addEventListener('click', e => { if (e.target === $('search')) $('search').close(); });

// Newsletter: connect this to a mailing service before launch
$('news').addEventListener('submit', e => {
  e.preventDefault();
  $('news-msg').textContent = "Sign-up isn't connected yet. Message us on Instagram instead.";
});
