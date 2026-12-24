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

  // ---- Entry Orb Splash (inspired by modern AI dashboard transition) ----
  function playEntryOrb() {
    if (document.getElementById('zenEntryOrb')) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el = document.createElement('div');
    el.id = 'zenEntryOrb';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<div class="zen-orb-core"></div><span class="zen-orb-label">ZEN</span>';
    document.body.appendChild(el);
    setTimeout(() => el.classList.add('zen-orb-out'), 300);
    setTimeout(() => el.remove(), 580);
  }

  // ---- Staggered Card Reveal on Tab Switch ----
  function staggerActiveTab(panel) {
    if (!panel) return;
    panel.style.animation = 'none';
    void panel.offsetWidth;
    panel.style.animation = 'zenPanelEnter 0.28s cubic-bezier(0.22, 1, 0.36, 1) both';

    const cards = panel.querySelectorAll('.card, .social-card, .soc-card, .soc-wrap, .zen-studio-card, .stat-card, .hero-card');
    cards.forEach((c, i) => {
      c.style.animation = 'none';
      void c.offsetWidth;
      c.style.animation = `zenCardStagger 0.26s cubic-bezier(0.22, 1, 0.36, 1) ${Math.min(i * 32, 130)}ms both`;
    });
  }

  document.addEventListener('click', (e) => {
    const nav = e.target.closest('.nav-item[data-tab]');
    if (nav) {
      const tabId = `tab-${nav.dataset.tab}`;
      setTimeout(() => staggerActiveTab(document.getElementById(tabId)), 16);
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
        pane.style.animation = 'zenSubPaneIn 0.24s cubic-bezier(0.22, 1, 0.36, 1) both';
      }, 16);
    }
  });

  // Trigger orb splash & stagger right after page load (or login form submit)
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      playEntryOrb();
      staggerActiveTab(document.querySelector('.tab-panel.active'));
    });
  } else {
    playEntryOrb();
    staggerActiveTab(document.querySelector('.tab-panel.active'));
  }

  document.addEventListener('submit', (e) => {
    if (e.target && e.target.closest('#authGate')) {
      playEntryOrb();
    }
  });
})();
