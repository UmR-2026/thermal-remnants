/**
 * THERMAL REMNANTS (余温纪) — Scroll Choreography, Thermodynamic Telemetry & Ledger
 */
(function () {
  const sharedState = {
    scrollProgress: 0,
    warmth: 0,
    kelvin: 2.725,
    mouseX: 0.5,
    mouseY: 0.5
  };

  const kelvinEl = document.getElementById('kelvin-readout');
  const celsiusEl = document.getElementById('celsius-readout');
  const soundBtn = document.getElementById('sound-toggle');
  const soundLabel = document.getElementById('sound-label');
  const heroStartBtn = document.getElementById('hero-start-btn');
  const railNodes = Array.from(document.querySelectorAll('.rail-node'));
  const chapters = Array.from(document.querySelectorAll('.chapter'));

  // Piecewise physical temperature waypoints matching our 6 chapters
  const waypoints = [
    { p: 0.0, k: 2.725, label: '宇宙微波背景' },
    { p: 0.2, k: 89.0, label: '星际尘埃与银盐底片' },
    { p: 0.42, k: 273.15, label: '冰水相变潜热临界' },
    { p: 0.64, k: 291.0, label: '窑火余烬与铁釉指纹' },
    { p: 0.82, k: 295.4, label: '声波耗散与室温微增' },
    { p: 1.0, k: 310.15, label: '隔着玻璃的人类体温' }
  ];

  function interpolateTemperature(progress) {
    const clamped = Math.max(0, Math.min(1, progress));
    for (let i = 0; i < waypoints.length - 1; i++) {
      const a = waypoints[i];
      const b = waypoints[i + 1];
      if (clamped >= a.p && clamped <= b.p) {
        const t = (clamped - a.p) / Math.max(0.0001, b.p - a.p);
        // Smoothstep easing so phase plateaus (like 273.15 K) linger perceptibly
        const s = t * t * (3 - 2 * t);
        return {
          kelvin: a.k + (b.k - a.k) * s,
          label: t < 0.5 ? a.label : b.label
        };
      }
    }
    return { kelvin: 310.15, label: '隔着玻璃的人类体温' };
  }

  function lerpColor(t) {
    // Cool slate-silver (#9cb4cc) -> Warm 37°C amber (#de9b58)
    const r = Math.round(156 + (222 - 156) * t);
    const g = Math.round(180 + (155 - 180) * t);
    const b = Math.round(204 + (88 - 204) * t);
    return `rgb(${r}, ${g}, ${b})`;
  }

  function updateScrollTelemetry() {
    const docEl = document.documentElement;
    const maxScroll = Math.max(1, docEl.scrollHeight - window.innerHeight);
    const progress = Math.max(0, Math.min(1, window.scrollY / maxScroll));

    sharedState.scrollProgress = progress;
    sharedState.warmth = Math.pow(progress, 0.92);

    const { kelvin, label } = interpolateTemperature(progress);
    sharedState.kelvin = kelvin;
    const celsius = kelvin - 273.15;

    docEl.style.setProperty('--scroll-progress', progress.toFixed(4));
    docEl.style.setProperty('--warmth', sharedState.warmth.toFixed(4));
    docEl.style.setProperty('--accent-current', lerpColor(sharedState.warmth));

    if (kelvinEl) {
      kelvinEl.textContent = kelvin < 10 ? `${kelvin.toFixed(3)} K` : `${kelvin.toFixed(2)} K`;
    }
    if (celsiusEl) {
      const sign = celsius >= 0 ? '+' : '';
      celsiusEl.textContent = `${sign}${celsius.toFixed(2)} °C · ${label}`;
    }

    if (window.thermalSound) {
      window.thermalSound.setWarmth(sharedState.warmth);
    }

    // Highlight active rail marker
    let activeIdx = 0;
    const midY = window.innerHeight * 0.48;
    chapters.forEach((sec, idx) => {
      const r = sec.getBoundingClientRect();
      if (r.top <= midY) activeIdx = idx;
    });
    railNodes.forEach((btn, idx) => {
      btn.classList.toggle('is-active', idx === activeIdx);
    });
  }

  // Focal plane scroll reveal observer
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
        }
      });
    },
    { threshold: 0.14, rootMargin: '0px 0px -8% 0px' }
  );

  document.querySelectorAll('.reveal-focal').forEach((el) => revealObserver.observe(el));

  // Rail navigation smooth scroll
  railNodes.forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-target');
      const target = document.getElementById(id);
      if (target) target.scrollIntoView({ behavior: 'smooth' });
    });
  });

  // Audio controls
  async function toggleAudioUI(forceOn = false) {
    if (!window.thermalSound) return;
    if (forceOn && window.thermalSound.isPlaying) return;
    const playing = await window.thermalSound.toggle();
    window.thermalSound.setWarmth(sharedState.warmth);
    if (soundBtn) soundBtn.setAttribute('aria-pressed', playing ? 'true' : 'false');
    if (soundLabel) {
      soundLabel.textContent = playing ? '声场运行中 · AUDIO ON' : '开启声场 · AUDIO OFF';
    }
  }

  if (soundBtn) {
    soundBtn.addEventListener('click', () => toggleAudioUI(false));
  }

  if (heroStartBtn) {
    heroStartBtn.addEventListener('click', async () => {
      await toggleAudioUI(true);
      const ch1 = document.getElementById('chapter-01');
      if (ch1) ch1.scrollIntoView({ behavior: 'smooth' });
    });
  }

  // Pointer tracking for subtle background parallax & gravity
  window.addEventListener(
    'pointermove',
    (e) => {
      sharedState.mouseX = e.clientX / Math.max(1, window.innerWidth);
      sharedState.mouseY = e.clientY / Math.max(1, window.innerHeight);
    },
    { passive: true }
  );

  window.addEventListener('scroll', updateScrollTelemetry, { passive: true });
  window.addEventListener('resize', updateScrollTelemetry, { passive: true });
  updateScrollTelemetry();

  // Initialize all 6 WebGL shaders & physical simulations
  if (window.ThermalVisuals) {
    window.ThermalVisuals.initAll(sharedState);
  }

  /* =========================================================================
   * Remnant Ledger (余温标本匣 — Persistent Local Archive + Curated Seeds)
   * ========================================================================= */
  const STORAGE_KEY = 'thermal_remnants_ledger_v1';
  const defaultSeeds = [
    {
      meta: '310.15 K · 标本 #001',
      text: '公元前 1980 年，美索不达米亚泥坯边缘一枚未抹平的陶工拇指印。'
    },
    {
      meta: '273.15 K · 标本 #002',
      text: '九世纪爱尔兰修道院抄本页边小字：「今夜风急，我的手指快握不住鹅毛笔了。」'
    },
    {
      meta: '295.40 K · 标本 #003',
      text: '琴弦静止之后，大提琴箱体与空气分子共同分担的那十亿分之一度温升。'
    }
  ];

  const ledgerEl = document.getElementById('remnant-ledger');
  const formEl = document.getElementById('remnant-form');
  const inputEl = document.getElementById('remnant-input');

  function loadEntries() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [...defaultSeeds];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) && parsed.length ? parsed : [...defaultSeeds];
    } catch (_) {
      return [...defaultSeeds];
    }
  }

  function saveEntries(list) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, 9)));
    } catch (_) {
      // ignore storage quota errors
    }
  }

  function renderLedger(entries) {
    if (!ledgerEl) return;
    ledgerEl.innerHTML = '';
    entries.slice(0, 6).forEach((item) => {
      const card = document.createElement('article');
      card.className = 'remnant-card';
      const meta = document.createElement('div');
      meta.className = 'remnant-card-meta';
      meta.textContent = item.meta;
      const body = document.createElement('p');
      body.className = 'remnant-card-text';
      body.textContent = item.text;
      card.appendChild(meta);
      card.appendChild(body);
      ledgerEl.appendChild(card);
    });
  }

  let entries = loadEntries();
  renderLedger(entries);

  if (formEl) {
    formEl.addEventListener('submit', (e) => {
      e.preventDefault();
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      const ss = String(now.getSeconds()).padStart(2, '0');
      const customText = inputEl && inputEl.value.trim();
      const entry = {
        meta: `310.15 K (37.0°C) · ${hh}:${mm}:${ss}`,
        text:
          customText ||
          '有人隔着屏幕在此停驻片刻，留下了一道未曾署名的三十七度余温。'
      };
      entries = [entry, ...entries].slice(0, 9);
      saveEntries(entries);
      renderLedger(entries);
      if (inputEl) inputEl.value = '';
      if (window.thermalSound && window.thermalSound.isPlaying) {
        window.thermalSound.playFeltNote(293.66, 0.2, 4.2);
        setTimeout(() => window.thermalSound.playFeltNote(369.99, 0.16, 4.5), 260);
      }
    });
  }
})();
