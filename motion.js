// Text animation (GSAP). Words rise out of a hidden line as each section scrolls into view.
// If GSAP can't load, or the visitor has asked for less motion, the text simply shows.
(() => {
  const root = document.documentElement;
  const show = () => root.classList.remove('motion');
  if (!root.classList.contains('motion')) return;
  if (!window.gsap || !window.ScrollTrigger || !window.SplitText) return show();
  gsap.registerPlugin(ScrollTrigger, SplitText);

  const START = 'clamp(top 88%)'; // clamp: text near the page end still gets its turn
  // Positions are measured again once a batch of text has gone back to normal
  const remeasure = gsap.delayedCall(.4, () => ScrollTrigger.refresh()).pause();
  const all = q => [...document.querySelectorAll(q)].filter(e => e.offsetWidth > 1);

  // Split into words, each line hidden behind its own mask. The original text is put back once it has played.
  function rise(el, { by = 'words', delay = 0, stagger = .07, duration = 1, trigger = el } = {}) {
    let played = false;
    const split = SplitText.create(el, {
      type: by === 'words' ? 'words,lines' : 'lines', mask: 'lines', linesClass: 'rise', autoSplit: true,
      onSplit(self) {
        if (played) return;
        return gsap.from(by === 'words' ? self.words : self.lines, {
          yPercent: 120, duration, delay, stagger, ease: 'power4.out',
          scrollTrigger: trigger && { trigger, start: START, once: true },
          onComplete() { played = true; requestAnimationFrame(() => { split.revert(); remeasure.restart(true); }); },
        });
      },
    });
  }
  // Handwriting is uncovered from left to right, as if it were being written
  const write = (el, delay = 0, trigger = el) => gsap.fromTo(el,
    { clipPath: 'inset(-40% 105% -40% -10%)' },
    { clipPath: 'inset(-40% -15% -40% -10%)', duration: 1.3, delay, ease: 'power2.inOut', clearProps: 'clipPath', scrollTrigger: trigger && { trigger, start: START, once: true } });
  // Large faded words and the footer logo come up from below
  const lift = (el, delay = 0, trigger = el) => gsap.fromTo(el,
    { clipPath: 'inset(100% 0% 0% 0%)' },
    { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.2, delay, ease: 'power3.out', clearProps: 'clipPath', scrollTrigger: trigger && { trigger, start: START, once: true } });

  function start() {
    // Hero plays straight away
    rise(document.querySelector('.hero h1'), { delay: .25, stagger: .09, duration: 1.1, trigger: null });
    rise(document.querySelector('.hero-copy p'), { by: 'lines', delay: .75, trigger: null });
    gsap.from('.hero-copy .btn', { autoAlpha: 0, duration: .6, delay: 1, stagger: .12, clearProps: 'all' });
    write(document.querySelector('.hero .script'), .8, null);

    // Section titles share one trigger, so word, handwriting and heading arrive together
    all('.head').forEach(head => {
      head.querySelectorAll('.ghost').forEach(e => lift(e, 0, head));
      head.querySelectorAll('.script').forEach(e => write(e, .35, head));
      head.querySelectorAll('h2:not(.sr)').forEach(e => rise(e, { delay: .3, trigger: head }));
    });
    all('.services > h2, .looks > h2, .journal > h2, .cta h2').forEach(e => rise(e));
    all('.promo h2').forEach(e => rise(e));
    all('.promo .script, .cta .script').forEach(e => write(e));
    all('.cta p').forEach(e => rise(e, { by: 'lines', delay: .25, stagger: .12 }));
    all('.price-grid dt, .price-grid dd').forEach(e => rise(e, { by: 'lines', stagger: .08, duration: .8, trigger: e.parentElement }));
    all('.posts h3').forEach((e, i) => rise(e, { delay: innerWidth > 640 ? i * .12 : 0 }));
    all('.wordmark').forEach(e => lift(e));
    show();
    ScrollTrigger.refresh();
  }
  // Lines can only be measured once the web fonts are in, but never wait long for them
  Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]).then(start).catch(show);
})();
