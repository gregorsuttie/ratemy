// RateMy site behaviour: hero grade climb, product carousel, copy buttons.
(() => {
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ── Hero: a sample WAF climbs from D to A as fixes are applied ───── */
  const bands = document.querySelector('[data-bands]');
  if (bands) {
    const rows = [...bands.querySelectorAll('.band')];
    const fixes = [...bands.querySelectorAll('.fix')];
    const score = bands.querySelector('[data-score]');
    const status = bands.querySelector('[data-status]');
    const replay = bands.querySelector('[data-replay]');
    // row index: A=0 … F=5
    const states = [
      { row: 3, score: 52, grade: 'D' },
      { row: 2, score: 64, grade: 'C' },
      { row: 1, score: 84, grade: 'B' },
      { row: 0, score: 99, grade: 'A' },
    ];
    let timers = [];

    const show = (i) => {
      const s = states[i];
      bands.style.setProperty('--row', s.row);
      rows.forEach((r, n) => r.classList.toggle('is-current', n === s.row));
      fixes.forEach((f, n) => f.classList.toggle('is-done', n < i));
      score.textContent = s.score;
      status.textContent = `Score ${s.score}, grade ${s.grade}`;
    };
    const play = () => {
      timers.forEach(clearTimeout);
      show(0);
      timers = [1, 2, 3].map((i) => setTimeout(() => show(i), 900 + i * 1500));
    };

    if (reduceMotion) show(3); else play();
    replay.addEventListener('click', play);
  }

  /* ── Carousel ─────────────────────────────────────────────────────── */
  const car = document.querySelector('[data-carousel]');
  if (car) {
    const track = car.querySelector('.car__track');
    const slides = [...track.children];
    const tabs = [...car.querySelectorAll('.car__tab')];
    const count = car.querySelector('[data-count]');
    const pauseBtn = car.querySelector('[data-pause]');
    let index = 0;
    let paused = reduceMotion;
    let hovering = false;
    let timer = null;

    const setActive = (i) => {
      index = i;
      tabs.forEach((t, n) => {
        const on = n === i;
        t.setAttribute('aria-selected', on);
        t.tabIndex = on ? 0 : -1;
        if (on) {
          const bar = t.parentElement;
          bar.scrollTo({ left: t.offsetLeft - bar.offsetLeft - 16, behavior: reduceMotion ? 'auto' : 'smooth' });
        }
      });
      slides.forEach((s, n) => { s.inert = n !== i; });
      count.textContent = `${i + 1} of ${slides.length}`;
    };
    const go = (i) => {
      const n = (i + slides.length) % slides.length;
      track.scrollTo({ left: n * track.clientWidth, behavior: reduceMotion ? 'auto' : 'smooth' });
      setActive(n);
    };

    let scrollEnd;
    track.addEventListener('scroll', () => {
      clearTimeout(scrollEnd);
      scrollEnd = setTimeout(() => {
        const n = Math.round(track.scrollLeft / track.clientWidth);
        if (n !== index) setActive(n);
      }, 90);
    });

    tabs.forEach((t, n) => {
      t.addEventListener('click', () => { go(n); stop(true); });
      t.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        e.preventDefault();
        const next = (n + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
        go(next); stop(true); tabs[next].focus();
      });
    });
    car.querySelector('[data-prev]').addEventListener('click', () => { go(index - 1); stop(true); });
    car.querySelector('[data-next]').addEventListener('click', () => { go(index + 1); stop(true); });

    const tick = () => { if (!paused && !hovering && !document.hidden) go(index + 1); };
    const renderPause = () => {
      pauseBtn.setAttribute('aria-label', paused ? 'Play the carousel' : 'Pause the carousel');
      pauseBtn.querySelector('.i-pause').hidden = paused;
      pauseBtn.querySelector('.i-play').hidden = !paused;
    };
    function stop(user) { if (user) { paused = true; renderPause(); } }
    pauseBtn.addEventListener('click', () => { paused = !paused; renderPause(); });
    car.addEventListener('mouseenter', () => { hovering = true; });
    car.addEventListener('mouseleave', () => { hovering = false; });
    car.addEventListener('focusin', () => { hovering = true; });
    car.addEventListener('focusout', () => { hovering = false; });
    addEventListener('resize', () => track.scrollTo({ left: index * track.clientWidth }));

    setActive(0);
    renderPause();
    timer = setInterval(tick, 6000);
  }

  /* ── Copy buttons on code blocks ──────────────────────────────────── */
  document.querySelectorAll('.code__copy').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const text = btn.parentElement.querySelector('pre').innerText;
      try {
        await navigator.clipboard.writeText(text);
        btn.textContent = 'Copied';
      } catch {
        btn.textContent = 'Select and copy';
      }
      setTimeout(() => { btn.textContent = 'Copy'; }, 1800);
    });
  });
})();
