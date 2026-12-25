(() => {
  'use strict';
  const requested = new URLSearchParams(location.search).get('lang');
  const lang = ['de', 'en'].includes(requested) ? requested :
    (/^de\b/i.test(navigator.language) ? 'de' : 'en');
  document.documentElement.lang = lang;
  if (lang === 'en') document.title = document.querySelector('title').dataset.en;

  document.addEventListener('DOMContentLoaded', () => {
    const one = selector => document.querySelector(selector);
    const many = selector => [...document.querySelectorAll(selector)];
    if (lang === 'en') {
      many('[data-en-href]').forEach(link => link.href = link.dataset.enHref);
      many('[data-alt]').forEach(image => image.alt = image.dataset.alt);
      many('[data-label]').forEach(item => item.setAttribute('aria-label', item.dataset.label));
    }
    one('[hreflang="' + lang + '"]').setAttribute('aria-current', 'true');
    const pagePath = path => location.protocol === 'file:' && path.endsWith('/') ? path + 'index.html' : path;
    // Preserve the old gallery deep link after moving the game off the home page.
    if (one('.studio') && location.hash === '#screens') {
      location.replace(pagePath('skybrik/') + '?lang=' + lang + '#screens');
      return;
    }
    many('a[href]').forEach(link => {
      const [path, fragment] = link.getAttribute('href').split('#');
      if (!path || /^(?:[a-z]+:|\/\/)/i.test(path) || !/(?:\.html|\/)$/.test(path)) return;
      const privacy = /(?:^|\/)skybrik\.html$/.test(path);
      link.setAttribute('href', privacy ? path + '#' + lang :
        pagePath(path) + '?lang=' + lang + (fragment ? '#' + fragment : ''));
    });
    many('.langs a').forEach(link => {
      link.addEventListener('click', event => {
        if (location.hash) link.href = '?lang=' + link.hreflang + location.hash;
      });
    });

    const strip = one('.strip');
    if (!strip) return;
    const pictures = many('.picture');
    const before = one('.slidebuttons .earlier');
    const after = one('.slidebuttons .later');
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    function update() {
      before.disabled = strip.scrollLeft < 2;
      after.disabled = strip.scrollWidth - strip.clientWidth - strip.scrollLeft < 2;
    }
    function step(direction) {
      const stride = pictures[1].getBoundingClientRect().left - pictures[0].getBoundingClientRect().left;
      strip.scrollBy({left: stride * direction, behavior: (motion.matches || document.hidden) ? 'auto' : 'smooth'});
    }
    before.onclick = () => step(-1);
    after.onclick = () => step(1);
    strip.addEventListener('scroll', update, {passive:true});
    window.addEventListener('resize', update);
    window.addEventListener('pageshow', update);
    update();

    const player = one('#cinema');
    const video = one('video');
    const viewer = one('#viewer');
    if (typeof viewer.showModal !== 'function') return;
    for (const modal of [player, viewer]) {
      modal.querySelector('.close').onclick = () => modal.close();
      modal.addEventListener('click', event => {
        if (event.target !== modal) return;
        const box = modal.getBoundingClientRect();
        if (event.clientX < box.left || event.clientX > box.right ||
            event.clientY < box.top || event.clientY > box.bottom) modal.close();
      });
    }
    one('.watch').addEventListener('click', event => {
      event.preventDefault();
      player.showModal();
      video.play().catch(() => { /* Playback may require the native play button. */ });
    });
    player.addEventListener('close', () => {
      video.pause();
      video.currentTime = 0;
    });

    let active = 0;
    const large = one('.large');
    function show(index) {
      active = (index + pictures.length) % pictures.length;
      const link = pictures[active];
      large.replaceChildren(link.firstElementChild.cloneNode(true));
      one('.count').textContent = (active + 1) + ' / ' + pictures.length;
      one('.caption').textContent = link.nextElementSibling.querySelector('strong [lang="' + lang + '"]').textContent;
    }
    pictures.forEach((link, index) => link.addEventListener('click', event => {
      event.preventDefault();
      show(index);
      viewer.showModal();
    }));
    viewer.querySelector('.earlier').onclick = () => show(active - 1);
    viewer.querySelector('.later').onclick = () => show(active + 1);
    viewer.addEventListener('keydown', event => {
      if (event.key === 'ArrowLeft') show(active - 1);
      if (event.key === 'ArrowRight') show(active + 1);
    });
    let origin;
    large.addEventListener('touchstart', event => {
      origin = event.touches.length === 1 ? event.touches[0] : null;
    }, {passive:true});
    large.addEventListener('touchend', event => {
      if (!origin) return;
      const finger = event.changedTouches[0];
      const dx = finger.clientX - origin.clientX;
      if (Math.abs(dx) > Math.max(42, Math.abs(finger.clientY - origin.clientY))) show(active + (dx > 0 ? -1 : 1));
      origin = null;
    }, {passive:true});
  });
})();
