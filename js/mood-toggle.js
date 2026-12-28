(function () {
  const moods = ['light', 'sunset', 'dark'];
  const labels = { light: 'Terang', sunset: 'Senja', dark: 'Gelap' };
  const themeColors = { light: '#f4f6fa', sunset: '#241428', dark: '#07070c' };

  const icons = {
    light: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4" fill="currentColor" fill-opacity="0.22"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l1.41-1.41M19.07 4.93l1.41-1.41"/></svg>',
    sunset: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 9V3M5.2 10.6l1.4 1.4M18.8 10.6l-1.4 1.4M2 18h20M16.5 18a4.5 4.5 0 0 0-9 0" /><path d="M8.5 18a3.5 3.5 0 0 1 7 0" fill="currentColor" fill-opacity="0.28"/></svg>',
    dark: '<svg viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>',
  };

  let audioCtx = null;
  function ensureAudio() {
    try {
      if (!audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) audioCtx = new AC();
      }
      if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
    } catch (_) {}
    return audioCtx;
  }

  function playSound(mood) {
    try {
      if (localStorage.getItem('zen_mood_sound') === '0') return;
      const ctx = ensureAudio();
      if (!ctx) return;
      const now = ctx.currentTime;

      const master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, now);
      master.gain.exponentialRampToValueAtTime(0.95, now + 0.015);
      master.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);
      master.connect(ctx.destination);

      if (mood === 'light') {
        // Sparkling bright morning chime (C5 - E5 - G5 - B5 - C6)
        [523.25, 659.25, 783.99, 987.77, 1046.5].forEach((freq, i) => {
          const t = now + i * 0.042;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = i === 4 ? 'triangle' : 'sine';
          osc.frequency.setValueAtTime(freq, t);
          gain.gain.setValueAtTime(0.0001, t);
          gain.gain.exponentialRampToValueAtTime(i === 4 ? 0.075 : 0.095, t + 0.018);
          gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
          osc.connect(gain);
          gain.connect(master);
          osc.start(t);
          osc.stop(t + 0.45);
        });
      } else if (mood === 'sunset') {
        // Warm dusk Fmaj7 chord swell through a gentle lowpass filter
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1400, now);
        filter.frequency.exponentialRampToValueAtTime(520, now + 0.62);
        filter.connect(master);

        [261.63, 329.63, 392.0, 493.88].forEach((freq, i) => {
          const t = now + i * 0.028;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq * 0.96, t);
          osc.frequency.exponentialRampToValueAtTime(freq, t + 0.14);
          gain.gain.setValueAtTime(0.0001, t);
          gain.gain.exponentialRampToValueAtTime(i === 0 ? 0.09 : 0.065, t + 0.06);
          gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.64);
          osc.connect(gain);
          gain.connect(filter);
          osc.start(t);
          osc.stop(t + 0.68);
        });
      } else {
        // Calm deep night tone (soft A3 -> D3 slide + gentle E4 shimmer)
        const sub = ctx.createOscillator();
        const subGain = ctx.createGain();
        sub.type = 'sine';
        sub.frequency.setValueAtTime(220, now);
        sub.frequency.exponentialRampToValueAtTime(146.83, now + 0.34);
        subGain.gain.setValueAtTime(0.0001, now);
        subGain.gain.exponentialRampToValueAtTime(0.14, now + 0.03);
        subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.56);
        sub.connect(subGain);
        subGain.connect(master);
        sub.start(now);
        sub.stop(now + 0.60);

        const shimmer = ctx.createOscillator();
        const shimGain = ctx.createGain();
        shimmer.type = 'sine';
        shimmer.frequency.setValueAtTime(329.63, now + 0.04);
        shimmer.frequency.exponentialRampToValueAtTime(293.66, now + 0.42);
        shimGain.gain.setValueAtTime(0.0001, now + 0.04);
        shimGain.gain.exponentialRampToValueAtTime(0.045, now + 0.09);
        shimGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.50);
        shimmer.connect(shimGain);
        shimGain.connect(master);
        shimmer.start(now + 0.04);
        shimmer.stop(now + 0.54);
      }
    } catch (_) {}
  }

  function applyMood(mood, play = true) {
    if (!moods.includes(mood)) mood = 'dark';
    const baseTheme = mood === 'light' ? 'light' : 'dark';

    // Sync BOTH data-zen-mood (3-state) AND data-theme (legacy light/dark CSS rules)
    document.documentElement.dataset.zenMood = mood;
    document.documentElement.setAttribute('data-theme', baseTheme);

    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', themeColors[mood]);

    const lbl = document.getElementById('sidebarThemeLabel');
    if (lbl) lbl.textContent = labels[mood];

    const knob = document.querySelector('#sidebarThemeToggle .theme-knob');
    if (knob) {
      knob.innerHTML = icons[mood];
      if (play) {
        knob.classList.remove('zen-squish');
        void knob.offsetWidth;
        knob.classList.add('zen-squish');
      }
    }

    const topBtn = document.getElementById('topbarThemeBtn');
    if (topBtn) {
      topBtn.setAttribute('title', `Mode: ${labels[mood]} (klik untuk ganti)`);
      topBtn.innerHTML = icons[mood];
    }

    try {
      localStorage.setItem('zen_mood', mood);
      localStorage.setItem('zen_theme', baseTheme);
    } catch (_) {}

    if (play) playSound(mood);
  }

  function cycleMood(e) {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
      if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
    }
    const cur = document.documentElement.dataset.zenMood || 'dark';
    const next = moods[(moods.indexOf(cur) + 1) % moods.length];
    applyMood(next, true);
  }

  function init() {
    let saved = 'dark';
    try {
      const m = localStorage.getItem('zen_mood');
      const t = localStorage.getItem('zen_theme');
      if (moods.includes(m)) saved = m;
      else if (t === 'light') saved = 'light';
    } catch (_) {}

    applyMood(saved, false);

    // Capture phase stops legacy 2-state handler in app.js from fighting this 3-state toggle
    ['sidebarThemeToggle', 'topbarThemeBtn'].forEach((id) => {
      const btn = document.getElementById(id);
      if (btn) btn.addEventListener('click', cycleMood, true);
    });
  }

  // Expose helper for manual testing or UI controls
  window.zenMood = { set: (m) => applyMood(m, true), get: () => document.documentElement.dataset.zenMood || 'dark', playSound };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
