/* ============================================================
   Generation One 2026 — main.js
   ============================================================ */

// ── Event state + countdown ────────────────────────────────
(function () {
  // Countdown target: when Generation One 2026 starts (Thu Sept 17, 7:00 pm).
  const EVENT_START = new Date('2026-09-17T19:00:00');

  // EVENT END: end of Saturday, Sept 19, 2026, in America/Chicago (midnight as
  // Sept 19 turns into Sept 20, Central Daylight Time, UTC-5).
  // >>> To reuse the site for the next event, change this one line (keep the
  // >>> -05:00 offset for summer/CDT dates, or use -06:00 for winter/CST dates).
  const EVENT_END = new Date('2026-09-20T00:00:00-05:00');

  // QA override: ?event_state=live forces the before/during-event page,
  // ?event_state=over forces the after-event page. Any other value is ignored.
  const override = new URLSearchParams(window.location.search).get('event_state');
  const isOver = override === 'over' ? true
               : override === 'live' ? false
               : Date.now() >= EVENT_END.getTime();

  const root = document.documentElement;
  root.classList.toggle('event-over', isOver);
  root.classList.toggle('event-live', !isOver);

  const countdown = document.getElementById('countdown');
  const daysEl  = document.getElementById('cd-days');
  const hoursEl = document.getElementById('cd-hours');
  const minsEl  = document.getElementById('cd-mins');

  if (!countdown || !daysEl || !hoursEl || !minsEl) return;

  function pad(n) { return String(n).padStart(2, '0'); }

  let timer = null;
  function tick() {
    const diff = EVENT_START - Date.now();
    // Never show negative numbers or 0/00/00: once the start time has passed,
    // hide the countdown block (CSS: html.countdown-done .countdown).
    // (diff < 60000 means under a minute left, which would display as 0/00/00.)
    if (!(diff >= 60000)) {
      root.classList.add('countdown-done');
      if (timer) clearInterval(timer);
      return;
    }
    daysEl.textContent  = Math.floor(diff / 864e5);
    hoursEl.textContent = pad(Math.floor((diff % 864e5) / 36e5));
    minsEl.textContent  = pad(Math.floor((diff % 36e5)  / 6e4));
  }

  if (isOver) return; // countdown is hidden in the after-event state
  tick();
  if (!root.classList.contains('countdown-done')) timer = setInterval(tick, 30000);
})();

// ── Add to Calendar ─────────────────────────────────────────
(function () {
  const btn = document.getElementById('add-to-cal');
  if (!btn) return;

  const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) && !window.MSStream;

  if (isIOS) {
    btn.href = 'generation-one-2026.ics';
  } else {
    btn.href = 'https://calendar.google.com/calendar/render?action=TEMPLATE'
      + '&text=Generation+One+2026'
      + '&dates=20260917T190000/20260919T210000'
      + '&details=A+free+young+adult+conference+by+Temple+Baptist+Church.'
      + '&location=Temple+Baptist+Church,+11801+E+Lincoln+St,+Wichita,+KS+67207';
    btn.target = '_blank';
    btn.rel = 'noopener noreferrer';
  }
})();

// ── Video facade (click-to-load YouTube) ────────────────────
// The page shows a local poster with a play button instead of loading the YouTube
// player up front. Clicking it (or "Watch the 2-Min Story") swaps in the
// youtube-nocookie iframe with autoplay.
(function () {
  const frame = document.querySelector('.video-frame');
  if (!frame) return;

  function play() {
    const facade = frame.querySelector('.video-facade');
    if (!facade) return frame.querySelector('iframe');
    const id = facade.getAttribute('data-video-id');
    const iframe = document.createElement('iframe');
    iframe.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(id) + '?autoplay=1&rel=0';
    iframe.title = 'Generation One 2026 Official Promo';
    iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
    iframe.allowFullscreen = true;
    facade.replaceWith(iframe);
    return iframe;
  }

  frame.addEventListener('click', function (e) {
    const facade = e.target.closest('.video-facade');
    if (!facade) return;
    // Let modified clicks (new tab, etc.) follow the normal YouTube link
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    const iframe = play();
    if (iframe) iframe.focus({ preventScroll: true });
  });

  const btn = document.querySelector('a[href="#video"]');
  if (btn) {
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      frame.scrollIntoView({ behavior: 'smooth', block: 'center' });
      play();
    });
  }
})();

// ── Scroll Reveal ───────────────────────────────────────────
(function () {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (reduced || !('IntersectionObserver' in window)) {
    document.querySelectorAll('.reveal').forEach(el => el.classList.add('in'));
    return;
  }

  const observer = new IntersectionObserver(
    entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );

  document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
})();
