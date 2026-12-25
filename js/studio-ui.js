/**
 * ZEN Dashboard Studio UI — Style Switcher & Live Insights Widgets
 * Pure DOM + SVG (zero external libs, mobile-first, monochrome symbols)
 * POWERED BY BERTDEV
 */
(() => {
  const STYLE_KEY = 'zen_ui_style';
  const STYLES = [
    { id: 'obsidian', label: '◈ Obsidian' },
    { id: 'glass',    label: '◇ Glass' },
    { id: 'cyber',    label: '◉ Cyber Blue' },
    { id: 'mono',     label: '▣ Mono' },
  ];

  function applyUiStyle(styleId) {
    const valid = STYLES.some((s) => s.id === styleId) ? styleId : 'obsidian';
    document.documentElement.setAttribute('data-ui-style', valid);
    try { localStorage.setItem(STYLE_KEY, valid); } catch (_) {}
    document.querySelectorAll('.zen-style-chip').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.uiStyle === valid);
    });
  }

  function injectInsightsCard() {
    if (document.getElementById('zenStudioInsights')) return;
    // Place cleanly inside the overview/home tab after the first two cards (hero + profile)
    const homePanel = document.querySelector('#tab-overview, #tab-home, .tab-panel.active');
    if (!homePanel) return;

    const card = document.createElement('section');
    card.id = 'zenStudioInsights';
    card.className = 'card zen-studio-card';
    card.innerHTML = `
      <div class="zen-studio-head">
        <div>
          <h3 class="zen-studio-title">✦ ZEN Live Studio</h3>
          <p class="zen-studio-sub">Ringkasan visual & gaya antarmuka real-time</p>
        </div>
        <span class="zen-studio-pill" id="zenLivePingLabel">◉ Live</span>
      </div>

      <div class="zen-insights-grid">
        <!-- Radial Ring -->
        <div class="zen-metric-box">
          <svg class="zen-ring-svg" viewBox="0 0 80 80" aria-hidden="true">
            <defs>
              <linearGradient id="zenRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#a855f7"/>
                <stop offset="100%" stop-color="#38bdf8"/>
              </linearGradient>
            </defs>
            <circle cx="40" cy="40" r="32" class="zen-ring-bg"/>
            <circle cx="40" cy="40" r="32" class="zen-ring-fg" id="zenRingArc"/>
          </svg>
          <div class="zen-metric-meta">
            <strong id="zenRingVal">99%</strong>
            <span>Stabilitas</span>
          </div>
        </div>

        <!-- 7-Bar Activity Chart -->
        <div class="zen-metric-box zen-bars-box">
          <div class="zen-mini-bars" id="zenMiniBars">
            <span style="--h:42%" title="Sen"></span>
            <span style="--h:68%" title="Sel"></span>
            <span style="--h:55%" title="Rab"></span>
            <span style="--h:84%" title="Kam"></span>
            <span style="--h:62%" title="Jum"></span>
            <span style="--h:92%" title="Sab"></span>
            <span style="--h:76%" title="Min"></span>
          </div>
          <div class="zen-metric-meta">
            <strong>Aktivitas</strong>
            <span>7 hari terakhir</span>
          </div>
        </div>

        <!-- Smooth Sparkline -->
        <div class="zen-metric-box zen-spark-box">
          <svg class="zen-spark-svg" viewBox="0 0 180 48" preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <linearGradient id="zenSparkFill" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stop-color="#a855f7" stop-opacity="0.34"/>
                <stop offset="100%" stop-color="#38bdf8" stop-opacity="0.02"/>
              </linearGradient>
            </defs>
            <path class="zen-spark-area" d="M0,36 C25,30 35,14 60,18 C85,22 100,8 125,14 C148,19 162,6 180,10 L180,48 L0,48 Z"/>
            <path class="zen-spark-line" d="M0,36 C25,30 35,14 60,18 C85,22 100,8 125,14 C148,19 162,6 180,10"/>
          </svg>
          <div class="zen-metric-meta">
            <strong>Respon</strong>
            <span>Smooth flow</span>
          </div>
        </div>
      </div>

      <div class="zen-style-row">
        <span class="zen-style-label">Gaya UI</span>
        <div class="zen-style-chips">
          ${STYLES.map((s) => `<button type="button" class="zen-style-chip" data-ui-style="${s.id}">${s.label}</button>`).join('')}
        </div>
      </div>
    `;

    homePanel.appendChild(card);

    card.querySelectorAll('.zen-style-chip').forEach((btn) => {
      btn.addEventListener('click', () => applyUiStyle(btn.dataset.uiStyle));
    });

    // Subtle live bar pulse interaction on click
    card.querySelectorAll('.zen-mini-bars span').forEach((bar) => {
      bar.addEventListener('click', () => {
        const next = 32 + Math.floor(Math.random() * 64);
        bar.style.setProperty('--h', `${next}%`);
      });
    });

    // Sync ring status text with live topbar pill
    const syncStatus = () => {
      const pill = document.querySelector('.status-pill, #statusPill');
      const ok = pill && /terhubung|online|connected/i.test(pill.textContent || '');
      const valEl = document.getElementById('zenRingVal');
      const arcEl = document.getElementById('zenRingArc');
      const liveEl = document.getElementById('zenLivePingLabel');
      if (valEl) valEl.textContent = ok ? '99%' : '--';
      if (arcEl) arcEl.style.strokeDashoffset = ok ? '20' : '150';
      if (liveEl) liveEl.textContent = ok ? '◉ Live' : '◎ Idle';
    };
    setTimeout(syncStatus, 400);
    setInterval(syncStatus, 5000);
  }

  function init() {
    let saved = 'obsidian';
    try { saved = localStorage.getItem(STYLE_KEY) || 'obsidian'; } catch (_) {}
    applyUiStyle(saved);
    injectInsightsCard();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // ---- Smooth "Z" Morph Burst Transition (entry & every menu switch) ----
  let zBurstTimerA = null;
  let zBurstTimerB = null;
  function buildZBurstMarkup() {
    const rays = [];
    for (let i = 0; i < 12; i++) {
      const deg = i * 30;
      rays.push(`<span class="zen-zb-ray" style="--deg:${deg}deg"></span>`);
    }
    return `
      <div class="zen-zb-stage">
        <div class="zen-zb-rays">${rays.join('')}</div>
        <div class="zen-zb-square"></div>
        <svg class="zen-zb-outline" viewBox="0 0 120 120" aria-hidden="true">
          <path d="M22 20H98V39L50 81H98V100H22V81L70 39H22Z"
                fill="none" stroke="currentColor" stroke-width="3.2" stroke-linejoin="round"/>
        </svg>
        <svg class="zen-zb-solid" viewBox="0 0 120 120" aria-hidden="true">
          <path d="M28 24H92V40L52 80H92V96H28V80L68 40H28Z" fill="currentColor"/>
        </svg>
        <div class="zen-zb-dash"><span></span></div>
      </div>
    `;
  }

  function playZBurst(mode = 'entry') {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const prev = document.getElementById('zenEntryOrb');
    if (prev) prev.remove();
    if (zBurstTimerA) clearTimeout(zBurstTimerA);
    if (zBurstTimerB) clearTimeout(zBurstTimerB);

    const isFast = mode === 'fast';
    const el = document.createElement('div');
    el.id = 'zenEntryOrb';
    el.className = isFast ? 'zen-zb-overlay zen-zb-fast' : 'zen-zb-overlay';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = buildZBurstMarkup();
    document.body.appendChild(el);

    const outDelay = isFast ? 380 : 660;
    const rmDelay = isFast ? 620 : 940;
    zBurstTimerA = setTimeout(() => el.classList.add('zen-zb-out'), outDelay);
    zBurstTimerB = setTimeout(() => {
      if (el.parentNode) el.remove();
    }, rmDelay);
  }
  function playEntryOrb() { playZBurst('entry'); }
  window.__zenPlayZBurst = playZBurst;

  // ---- Staggered Card Reveal on Tab Switch ----
  function staggerActiveTab(panel) {
    if (!panel) return;
    panel.style.animation = 'none';
    void panel.offsetWidth;
    panel.style.animation = 'zenPanelEnter 0.26s cubic-bezier(0.22, 1, 0.36, 1) both';

    const cards = panel.querySelectorAll('.card, .social-card, .soc-card, .soc-wrap, .zen-studio-card, .stat-card, .hero-card');
    cards.forEach((c, i) => {
      c.style.animation = 'none';
      void c.offsetWidth;
      c.style.animation = `zenCardStagger 0.24s cubic-bezier(0.22, 1, 0.36, 1) ${Math.min(i * 28, 120)}ms both`;
    });
  }

  // ---- Staggered All-Menu Entrance After Login ----
  let shellAnimated = false;
  function animateShellMenuEntrance() {
    if (shellAnimated) return;
    shellAnimated = true;

    const topbar = document.querySelector('.topbar');
    if (topbar) {
      topbar.classList.remove('zen-topbar-in');
      void topbar.offsetWidth;
      topbar.classList.add('zen-topbar-in');
    }

    const navItems = document.querySelectorAll('.sidebar .nav-item');
    navItems.forEach((item, i) => {
      item.style.animation = 'none';
      void item.offsetWidth;
      item.style.animation = `zenNavSlideIn 0.28s cubic-bezier(0.22, 1, 0.36, 1) ${Math.min(i * 26, 280)}ms both`;
    });

    const activePanel = document.querySelector('.tab-panel.active');
    if (activePanel) staggerActiveTab(activePanel);
  }

  function watchDashboardLogin() {
    const shell = document.getElementById('appShell');
    if (!shell) return;
    if (!shell.classList.contains('hidden')) {
      animateShellMenuEntrance();
      return;
    }
    if (typeof MutationObserver !== 'undefined') {
      const obs = new MutationObserver(() => {
        if (!shell.classList.contains('hidden')) {
          playEntryOrb();
          setTimeout(animateShellMenuEntrance, 60);
        } else {
          shellAnimated = false;
        }
      });
      obs.observe(shell, { attributes: true, attributeFilter: ['class'] });
    }
  }

  document.addEventListener('click', (e) => {
    const nav = e.target.closest('.nav-item[data-tab], [data-goto]');
    if (nav) {
      const targetTab = nav.dataset.tab || nav.dataset.goto;
      const tabId = `tab-${targetTab}`;
      playZBurst('fast');
      setTimeout(() => staggerActiveTab(document.getElementById(tabId)), 180);
      return;
    }
    const socBtn = e.target.closest('[data-soc-tab]');
    if (socBtn) {
      const paneId = `soc-pane-${socBtn.dataset.socTab}`;
      setTimeout(() => {
        const pane = document.getElementById(paneId);
        if (!pane) return;
        pane.style.animation = 'none';
        void pane.offsetWidth;
        pane.style.animation = 'zenSubPaneIn 0.22s cubic-bezier(0.22, 1, 0.36, 1) both';
      }, 16);
    }
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      // Removed duplicate square-Z burst on Login/Daftar load (single Z -> ZEN splash only)
      watchDashboardLogin();
    });
  } else {
      // Removed duplicate square-Z burst on Login/Daftar load (single Z -> ZEN splash only)
    watchDashboardLogin();
  }
})();
