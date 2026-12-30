(function () {
  const moods = ['light', 'sunset', 'dark'];
  const labels = { light: 'Terang', sunset: 'Senja', dark: 'Gelap' };
  const themeColors = { light: '#f4f6fa', sunset: '#231224', dark: '#07070c' };

  const icons = {
    light: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4" fill="currentColor" fill-opacity="0.22"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l1.41-1.41M19.07 4.93l1.41-1.41"/></svg>',
    sunset: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 9V3M5.2 10.6l1.4 1.4M18.8 10.6l-1.4 1.4M2 18h20M16.5 18a4.5 4.5 0 0 0-9 0"/><path d="M8.5 18a3.5 3.5 0 0 1 7 0" fill="currentColor" fill-opacity="0.28"/></svg>',
    dark: '<svg viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>',
  };

  let audioCtx = null;
  let compNode = null;
  function getAudio() {
    try {
      if (!audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        audioCtx = new AC();
        compNode = audioCtx.createDynamicsCompressor();
        compNode.threshold.setValueAtTime(-16, audioCtx.currentTime);
        compNode.knee.setValueAtTime(12, audioCtx.currentTime);
        compNode.ratio.setValueAtTime(6, audioCtx.currentTime);
        compNode.attack.setValueAtTime(0.003, audioCtx.currentTime);
        compNode.release.setValueAtTime(0.12, audioCtx.currentTime);
        compNode.connect(audioCtx.destination);
      }
      if (audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
      return { ctx: audioCtx, out: compNode || audioCtx.destination };
    } catch (_) {
      return null;
    }
  }

  function playTone(ctx, out, freq, startOffset, duration, peakGain, type, slideTo) {
    const t0 = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type || 'triangle';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + duration * 0.72);
    }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peakGain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(g);
    g.connect(out);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  // Tuned to 490 Hz - 1800 Hz so every chime sounds crisp & loud on phone speakers
  function playSound(mood) {
    try {
      if (localStorage.getItem('zen_mood_sound') === '0') return;
      const a = getAudio();
      if (!a) return;
      const { ctx, out } = a;

      if (mood === 'light') {
        // Bright sunrise ding-ding (A5 -> E6 + crisp sparkle harmonic)
        playTone(ctx, out, 880, 0.0, 0.24, 0.34, 'triangle');
        playTone(ctx, out, 1318.5, 0.06, 0.34, 0.38, 'sine');
        playTone(ctx, out, 1760, 0.09, 0.26, 0.16, 'sine');
      } else if (mood === 'sunset') {
        // Clear warm sunset marimba cadence (E5 -> G5 -> B5, zero muddying filter)
        playTone(ctx, out, 659.25, 0.0, 0.26, 0.36, 'triangle');
        playTone(ctx, out, 783.99, 0.07, 0.28, 0.34, 'triangle');
        playTone(ctx, out, 987.77, 0.14, 0.38, 0.30, 'sine');
      } else {
        // Distinct smooth night bell drop (G5 -> D5 -> B4)
        playTone(ctx, out, 783.99, 0.0, 0.22, 0.34, 'sine', 659.25);
        playTone(ctx, out, 587.33, 0.07, 0.30, 0.34, 'triangle');
        playTone(ctx, out, 493.88, 0.13, 0.36, 0.26, 'sine');
      }
    } catch (_) {}
  }

  let switchTimer = null;
  function applyMood(mood, play = true) {
    if (!moods.includes(mood)) mood = 'dark';
    const baseTheme = mood === 'light' ? 'light' : 'dark';
    const html = document.documentElement;

    // Freeze all card/pill transitions during swap so repaint is instant & zero-lag
    html.classList.add('zen-theme-switching');
    html.dataset.zenMood = mood;
    html.setAttribute('data-theme', baseTheme);

    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', themeColors[mood]);

    const lbl = document.getElementById('sidebarThemeLabel');
    if (lbl) lbl.textContent = labels[mood];

    const knob = document.querySelector('#sidebarThemeToggle .theme-knob');
    if (knob) knob.innerHTML = icons[mood];

    const topBtn = document.getElementById('topbarThemeBtn');
    if (topBtn) {
      topBtn.setAttribute('title', `Mode: ${labels[mood]} (klik untuk ganti)`);
      topBtn.innerHTML = icons[mood];
    }

    try {
      localStorage.setItem('zen_mood', mood);
      localStorage.setItem('zen_theme', baseTheme);
    } catch (_) {}

    if (switchTimer) clearTimeout(switchTimer);
    requestAnimationFrame(() => {
      switchTimer = setTimeout(() => {
        html.classList.remove('zen-theme-switching');
        switchTimer = null;
      }, 32);
    });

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

    ['sidebarThemeToggle', 'topbarThemeBtn'].forEach((id) => {
      const btn = document.getElementById(id);
      if (btn) btn.addEventListener('click', cycleMood, true);
    });
  }

  window.zenMood = {
    set: (m) => applyMood(m, true),
    get: () => document.documentElement.dataset.zenMood || 'dark',
    playSound,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
