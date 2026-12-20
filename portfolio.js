(() => {
  'use strict';

  const header = document.querySelector('.masthead');
  const toggle = header.querySelector('.nav-toggle');
  const nav = header.querySelector('nav');
  const mobile = matchMedia('(max-width: 960px)');
  function menu(open) {
    header.classList.toggle('expanded', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    if (open) nav.querySelector('a').focus({preventScroll:true});
  }
  toggle.addEventListener('click', () => menu(!header.classList.contains('expanded')));
  document.addEventListener('click', event => {
    if (header.classList.contains('expanded') &&
        (!header.contains(event.target) || event.target.closest('a'))) menu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && header.classList.contains('expanded')) {
      menu(false);
      toggle.focus();
    }
  });
  document.addEventListener('focusin', event => {
    if (!header.contains(event.target) && header.classList.contains('expanded')) menu(false);
  });
  mobile.addEventListener('change', () => menu(false));
  function updateBar() { header.classList.toggle('opaque', scrollY > 12); }
  updateBar();
  addEventListener('scroll', updateBar, {passive:true});
  document.getElementById('year').textContent = new Date().getFullYear();

  // Reveal the right example when following a shared URL or a link within a page.
  function fragment() {
    const section = document.getElementById(location.hash.slice(1));
    if (!section) return;
    let disclosure = section.closest('details');
    if (!disclosure) return;
    while (disclosure) {
      disclosure.open = true;
      disclosure = disclosure.parentElement.closest('details');
    }
    requestAnimationFrame(() => section.scrollIntoView({behavior:'instant'}));
  }
  addEventListener('hashchange', fragment);
  addEventListener('pageshow', fragment);
  fragment();

  // Pause media as soon as a presentation is folded away.
  document.querySelectorAll('details').forEach(panel => {
    panel.addEventListener('toggle', () => {
      if (!panel.open) panel.querySelectorAll('video').forEach(v => v.pause());
    });
  });
  const video = document.getElementById('homepage-background-video');
  if (!video) return;
  const button = document.getElementById('motion-toggle');
  const progress = document.querySelector('.track div');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let desired = !reduced.matches && !navigator.connection?.saveData;
  let visible = video.getBoundingClientRect().bottom > 0;
  let pending = 0;
  function display() {
    const playing = !video.paused;
    button.classList.toggle('playing', playing);
    button.title = (playing ? 'Pause' : 'Play') + ' background video';
    button.setAttribute('aria-label', button.title);
  }
  function sync() {
    const ticket = ++pending;
    if (!desired || document.hidden || !visible) {
      video.pause();
    } else {
      video.muted = true;
      video.play().catch(() => {
        if (ticket !== pending) return;
        desired = false;
        display();
      });
    }
    display();
  }
  video.addEventListener('timeupdate', () => {
    if (video.duration) progress.style.transform = 'scaleX(' + video.currentTime / video.duration + ')';
  });
  video.addEventListener('play', display);
  video.addEventListener('pause', display);
  video.addEventListener('error', () => { button.parentElement.hidden = true; });
  video.querySelector('source').addEventListener('error', () => { button.parentElement.hidden = true; });
  button.parentElement.hidden = false;
  button.addEventListener('click', () => { desired = video.paused; sync(); });
  reduced.addEventListener('change', () => { desired = !reduced.matches; sync(); });
  document.addEventListener('visibilitychange', sync);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      if (visible !== entry.isIntersecting) { visible = entry.isIntersecting; sync(); }
    }).observe(video);
  }
  sync();
})();
