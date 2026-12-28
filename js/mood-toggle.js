(function () {
  const moods = ['light', 'sunset', 'dark'];
  const labels = { light: 'Terang', sunset: 'Senja', dark: 'Gelap' };
  const icons = {
    light: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l1.41 1.41M19.07 4.93l1.41 1.41"/></svg>',
    sunset: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 10V2M4.93 10.93l1.41 1.41M2 18h2M20 18h2M19.07 10.93l1.41 1.41M22 22H2M16 18a4 4 0 0 0-8 0"/></svg>',
    dark: '<svg viewBox="0 0 24 24" fill="currentColor" stroke="none"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>',
  };

  let audioCtx = null;
  function playSound(mood) {
    try {
      if (localStorage.getItem('zen_mood_sound') === '0') return;
      if (!audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) audioCtx = new AC();
      }
      if (!audioCtx) return;
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      const now = audioCtx.currentTime;
      if (mood === 'light') {
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
          const o = audioCtx.createOscillator(), g = audioCtx.createGain();
          o.type = 'sine'; o.frequency.setValueAtTime(f, now + i * 0.045);
          g.gain.setValueAtTime(0.0001, now + i * 0.045);
          g.gain.exponentialRampToValueAtTime(0.09, now + i * 0.045 + 0.02);
          g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.045 + 0.34);
          o.connect(g); g.connect(audioCtx.destination);
          o.start(now + i * 0.045); o.stop(now + i * 0.045 + 0.36);
        });
      } else if (mood === 'sunset') {
        [349.23, 440, 523.25].forEach((f, i) => {
          const o = audioCtx.createOscillator(), g = audioCtx.createGain();
          o.type = 'triangle';
          o.frequency.setValueAtTime(f * 0.94, now + i * 0.025);
          o.frequency.exponentialRampToValueAtTime(f, now + 0.16 + i * 0.025);
          g.gain.setValueAtTime(0.0001, now + i * 0.025);
          g.gain.exponentialRampToValueAtTime(0.08, now + i * 0.025 + 0.04);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);
          o.connect(g); g.connect(audioCtx.destination);
          o.start(now + i * 0.025); o.stop(now + 0.54);
        });
      } else {
        [220, 164.81].forEach((f, i) => {
          const o = audioCtx.createOscillator(), g = audioCtx.createGain();
          o.type = 'sine';
          o.frequency.setValueAtTime(f * 1.15, now);
          o.frequency.exponentialRampToValueAtTime(f * 0.86, now + 0.36);
          g.gain.setValueAtTime(0.0001, now);
          g.gain.exponentialRampToValueAtTime(i === 0 ? 0.11 : 0.07, now + 0.03);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
          o.connect(g); g.connect(audioCtx.destination);
          o.start(now); o.stop(now + 0.48);
        });
      }
    } catch (_) {}
  }

  function applyMood(mood, play = true) {
    if (!moods.includes(mood)) mood = 'dark';
    document.documentElement.dataset.zenMood = mood;
    const lbl = document.getElementById('sidebarThemeLabel');
    const knob = document.querySelector('#sidebarThemeToggle .theme-knob');
    if (lbl) lbl.textContent = labels[mood];
    if (knob) knob.innerHTML = icons[mood];
    try { localStorage.setItem('zen_mood', mood); } catch (_) {}
    if (play) playSound(mood);
  }

  function init() {
    const btn = document.getElementById('sidebarThemeToggle');
    let saved = 'dark';
    try {
      const m = localStorage.getItem('zen_mood');
      if (moods.includes(m)) saved = m;
    } catch (_) {}
    applyMood(saved, false);

    if (btn) {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const cur = document.documentElement.dataset.zenMood || 'dark';
        const next = moods[(moods.indexOf(cur) + 1) % moods.length];
        applyMood(next, true);
      }, true);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
