/* ============================================================================
 * ZEN Dashboard — 60FPS Runtime Optimizer & Maintenance Mode Controller
 * ============================================================================ */
(() => {
  'use strict';

  // Atur ke false (normal), 'banner' (strip info atas), atau 'overlay' (layar penuh maintenance)
  if (typeof window.ZEN_MAINTENANCE === 'undefined') {
    window.ZEN_MAINTENANCE = false;
  }

  // 1. Pause animasi saat tab tidak aktif (hemat GPU & baterai)
  const syncVisibility = () => {
    document.documentElement.classList.toggle('zen-paused', document.hidden);
  };
  document.addEventListener('visibilitychange', syncVisibility, { passive: true });
  syncVisibility();

  // 2. Scroll progress bar berbasis requestAnimationFrame (transform scaleX saja)
  function initScrollProgress() {
    if (document.getElementById('zenScrollProgress')) return;
    const bar = document.createElement('div');
    bar.id = 'zenScrollProgress';
    bar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(bar);

    let ticking = false;
    const update = () => {
      const doc = document.documentElement;
      const max = Math.max(1, doc.scrollHeight - window.innerHeight);
      const ratio = Math.min(1, Math.max(0, (window.scrollY || doc.scrollTop || 0) / max));
      bar.style.transform = `scaleX(${ratio.toFixed(4)}) translate3d(0,0,0)`;
      ticking = false;
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    update();
  }

  // 3. Staggered reveal ringan dengan IntersectionObserver (GPU transform + opacity)
  function initReveal() {
    const targets = document.querySelectorAll('.stat-card, .quick-card, .section-card, .feature-row');
    if (!targets.length || !('IntersectionObserver' in window)) return;

    const io = new IntersectionObserver(
      (entries) => {
        let idx = 0;
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const el = entry.target;
            el.style.animationDelay = `${Math.min(idx * 45, 220)}ms`;
            el.classList.add('zen-in');
            io.unobserve(el);
            idx += 1;
          }
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    );

    targets.forEach((el) => {
      if (!el.classList.contains('zen-in')) {
        el.classList.add('zen-reveal');
        io.observe(el);
      }
    });
  }

  // 4. Sedang Maintenance (Banner & Full Overlay)
  function resolveMaintenanceMode() {
    try {
      const q = new URLSearchParams(window.location.search).get('maintenance');
      if (q === '1' || q === 'true' || q === 'overlay') return 'overlay';
      if (q === 'banner') return 'banner';
      if (q === '0' || q === 'false') return false;
      const saved = window.localStorage.getItem('zen_maintenance_mode');
      if (saved === 'overlay' || saved === 'banner') return saved;
    } catch (_) {}
    if (window.ZEN_MAINTENANCE === true) return 'overlay';
    if (window.ZEN_MAINTENANCE === 'banner' || window.ZEN_MAINTENANCE === 'overlay') return window.ZEN_MAINTENANCE;
    return false;
  }

  function ensureMaintenanceUI() {
    if (!document.getElementById('zenMaintBanner')) {
      const banner = document.createElement('div');
      banner.id = 'zenMaintBanner';
      banner.setAttribute('role', 'status');
      banner.innerHTML =
        '<span class="zen-maint-dot"></span>' +
        '<span>Sedang Maintenance — Beberapa fitur sedang diperbarui agar lebih cepat & stabil.</span>' +
        '<button type="button" id="zenMaintBannerClose" aria-label="Tutup">Tutup</button>';
      document.body.appendChild(banner);
      banner.querySelector('#zenMaintBannerClose').addEventListener('click', () => {
        banner.classList.remove('is-visible');
      });
    }

    if (!document.getElementById('zenMaintOverlay')) {
      const overlay = document.createElement('div');
      overlay.id = 'zenMaintOverlay';
      overlay.setAttribute('role', 'dialog');
      overlay.setAttribute('aria-modal', 'true');
      overlay.setAttribute('aria-label', 'Sedang Maintenance');
      overlay.innerHTML =
        '<div class="zen-maint-orb zen-maint-orb-1" aria-hidden="true"></div>' +
        '<div class="zen-maint-orb zen-maint-orb-2" aria-hidden="true"></div>' +
        '<div class="zen-maint-card">' +
          '<div class="zen-maint-gears" aria-hidden="true">' +
            '<svg class="zen-gear-lg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
              '<circle cx="12" cy="12" r="3"></circle>' +
              '<path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c0 .66.26 1.3.73 1.77.47.47 1.11.73 1.77.73H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path>' +
            '</svg>' +
            '<svg class="zen-gear-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
              '<circle cx="12" cy="12" r="3"></circle>' +
              '<path d="M12 2v3M12 19v3M4.93 4.93l2.12 2.12M16.95 16.95l2.12 2.12M2 12h3M19 12h3M4.93 19.07l2.12-2.12M16.95 7.05l2.12-2.12"></path>' +
            '</svg>' +
          '</div>' +
          '<div class="zen-maint-badge"><span class="zen-maint-dot"></span>Sedang Maintenance</div>' +
          '<h2 class="zen-maint-title">Sistem Sedang Diperbarui</h2>' +
          '<p class="zen-maint-desc">Dashboard ZEN sedang dalam perbaikan & optimasi performa 60fps. Silakan kembali beberapa saat lagi atau muat ulang halaman.</p>' +
          '<div class="zen-maint-progress"><div class="zen-maint-progress-bar"></div></div>' +
          '<div class="zen-maint-actions">' +
            '<button type="button" class="zen-maint-btn zen-maint-btn-primary" id="zenMaintReloadBtn">Muat Ulang</button>' +
            '<button type="button" class="zen-maint-btn" id="zenMaintDismissBtn">Lanjutkan Lihat</button>' +
          '</div>' +
          '<div class="zen-maint-footer">POWERED BY BERTDEV</div>' +
        '</div>';
      document.body.appendChild(overlay);
      overlay.querySelector('#zenMaintReloadBtn').addEventListener('click', () => window.location.reload());
      overlay.querySelector('#zenMaintDismissBtn').addEventListener('click', () => {
        overlay.classList.remove('is-visible');
      });
    }
  }

  function applyMaintenance(mode) {
    ensureMaintenanceUI();
    const banner = document.getElementById('zenMaintBanner');
    const overlay = document.getElementById('zenMaintOverlay');
    banner.classList.toggle('is-visible', mode === 'banner');
    overlay.classList.toggle('is-visible', mode === 'overlay');
  }

  window.setZenMaintenance = (mode) => {
    try {
      if (mode === 'banner' || mode === 'overlay') {
        window.localStorage.setItem('zen_maintenance_mode', mode);
      } else {
        window.localStorage.removeItem('zen_maintenance_mode');
      }
    } catch (_) {}
    applyMaintenance(mode === 'banner' || mode === 'overlay' ? mode : false);
  };

  function boot() {
    initScrollProgress();
    initReveal();
    applyMaintenance(resolveMaintenanceMode());
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
