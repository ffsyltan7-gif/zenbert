/* ==========================================================================
   ZEN Dashboard — Glassy Bubble UI Controller
   1. Desktop Glassy Sidebar collapse toggle + sliding pill indicator
   2. Bouncy "lompat-lompat" stagger wave on Login / Daftar tabs & fields
   3. Mobile floating Glassy Bubble Bottom Homebar with gliding orb
   Zero heavy listeners, pure GPU transform, 60fps smooth.
   ========================================================================== */
(function () {
  'use strict';

  function initSideBarBubble() {
    const sidebar = document.getElementById('sidebar');
    const nav = sidebar?.querySelector('.sidebar-nav');
    if (!sidebar || !nav) return;

    // 1. Add floating circular collapse/expand button
    if (!document.getElementById('zenSideCollapseBtn')) {
      const btn = document.createElement('button');
      btn.id = 'zenSideCollapseBtn';
      btn.type = 'button';
      btn.title = 'Perkecil / Perluas Sidebar';
      btn.setAttribute('aria-label', 'Perkecil atau perluas sidebar');
      btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>';
      sidebar.appendChild(btn);

      if (localStorage.getItem('zen_sidebar_collapsed') === '1' && window.innerWidth >= 769) {
        sidebar.classList.add('zen-collapsed');
      }

      btn.addEventListener('click', () => {
        const collapsed = sidebar.classList.toggle('zen-collapsed');
        localStorage.setItem('zen_sidebar_collapsed', collapsed ? '1' : '0');
        setTimeout(moveSidePill, 40);
      });
    }

    // 2. Populate tooltip data-label for collapsed rail
    nav.querySelectorAll('.nav-item').forEach((item) => {
      const label = (item.textContent || '').replace(/\s+/g, ' ').trim();
      if (label) item.setAttribute('data-label', label);
    });

    // 3. Create sliding frosted-glass active pill
    let pill = document.getElementById('zenSidePill');
    if (!pill) {
      pill = document.createElement('div');
      pill.id = 'zenSidePill';
      nav.prepend(pill);
    }

    function moveSidePill() {
      const active = nav.querySelector('.nav-item.active');
      if (!active) {
        pill.style.opacity = '0';
        return;
      }
      const navRect = nav.getBoundingClientRect();
      const actRect = active.getBoundingClientRect();
      if (navRect.height === 0 || actRect.height === 0) return;
      const top = Math.round(actRect.top - navRect.top + nav.scrollTop);
      const h = Math.round(actRect.height);
      pill.style.height = `${h}px`;
      pill.style.transform = `translate3d(0, ${top}px, 0)`;
      pill.style.opacity = '1';
    }

    nav.addEventListener('click', (e) => {
      const btn = e.target.closest('.nav-item');
      if (btn) setTimeout(moveSidePill, 16);
    });

    window.addEventListener('resize', moveSidePill, { passive: true });
    setTimeout(moveSidePill, 80);
    document.getElementById('openSidebarBtn')?.addEventListener('click', () => setTimeout(moveSidePill, 60));

    // Keep pill synced if app.js switches tabs programmatically
    const obs = new MutationObserver(() => requestAnimationFrame(moveSidePill));
    obs.observe(nav, { subtree: true, attributes: true, attributeFilter: ['class'] });
  }

  function initAuthBounce() {
    const authCard = document.querySelector('.auth-card');
    if (!authCard) return;

    function triggerWaveBounce() {
      const groups = authCard.querySelectorAll('#authForm .form-group');
      let visibleIdx = 0;
      groups.forEach((g) => {
        if (g.closest('.hidden')) return;
        g.classList.remove('zen-hop');
        // Force reflow once per node so animation replays smoothly
        void g.offsetWidth;
        g.style.animationDelay = `${visibleIdx * 48}ms`;
        g.classList.add('zen-hop');
        visibleIdx += 1;
      });
    }

    authCard.querySelectorAll('.auth-tabs button').forEach((tab) => {
      tab.addEventListener('click', () => setTimeout(triggerWaveBounce, 30));
    });

    // Subtle initial hop when login gate becomes visible
    setTimeout(triggerWaveBounce, 180);
  }

  function initBottomBubbleDock() {
    if (document.getElementById('zenBottomDock')) return;

    const TABS = [
      {
        tab: 'overview',
        label: 'Home',
        svg: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5"/>',
      },
      {
        tab: 'connection',
        label: 'Connect',
        svg: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><path d="M14 14h6v6h-6z"/>',
      },
      {
        tab: 'social',
        label: 'Chat',
        svg: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
      },
      {
        tab: 'commands',
        label: 'Fitur',
        svg: '<polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/>',
      },
      {
        tab: 'settings',
        label: 'Akun',
        svg: '<circle cx="12" cy="8" r="4"/><path d="M4 20a8 8 0 0 1 16 0"/>',
      },
    ];

    const dock = document.createElement('nav');
    dock.id = 'zenBottomDock';
    dock.setAttribute('aria-label', 'Navigasi cepat bawah');

    const bubble = document.createElement('div');
    bubble.id = 'zenDockBubble';
    dock.appendChild(bubble);

    TABS.forEach((item, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'zen-dock-btn' + (idx === 0 ? ' active' : '');
      btn.dataset.tab = item.tab;
      btn.setAttribute('aria-label', item.label);
      btn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${item.svg}</svg><span>${item.label}</span>`;
      btn.addEventListener('click', () => {
        setActiveDock(item.tab);
        const navBtn = document.querySelector(`#sidebar .nav-item[data-tab="${item.tab}"]`);
        if (navBtn) navBtn.click();
      });
      dock.appendChild(btn);
    });

    document.body.appendChild(dock);

    function positionBubble() {
      const active = dock.querySelector('.zen-dock-btn.active') || dock.querySelector('.zen-dock-btn');
      if (!active || dock.offsetWidth === 0) return;
      const dRect = dock.getBoundingClientRect();
      const bRect = active.getBoundingClientRect();
      const targetX = bRect.left - dRect.left + (bRect.width - 48) / 2 - 6;
      bubble.style.transform = `translate3d(${Math.round(targetX)}px, 0, 0)`;
    }

    function setActiveDock(tabName) {
      let matched = false;
      dock.querySelectorAll('.zen-dock-btn').forEach((b) => {
        const isAct = b.dataset.tab === tabName;
        if (isAct) matched = true;
        b.classList.toggle('active', isAct);
      });
      if (!matched) {
        dock.querySelector('.zen-dock-btn')?.classList.add('active');
      }
      requestAnimationFrame(positionBubble);
    }

    // Sync whenever sidebar nav changes tab
    const sidebarNav = document.querySelector('#sidebar .sidebar-nav');
    if (sidebarNav) {
      sidebarNav.addEventListener('click', (e) => {
        const btn = e.target.closest('.nav-item');
        if (btn?.dataset?.tab) setActiveDock(btn.dataset.tab);
      });
      const obs = new MutationObserver(() => {
        const act = sidebarNav.querySelector('.nav-item.active');
        if (act?.dataset?.tab) setActiveDock(act.dataset.tab);
      });
      obs.observe(sidebarNav, { subtree: true, attributes: true, attributeFilter: ['class'] });
    }

    window.addEventListener('resize', positionBubble, { passive: true });
    setTimeout(positionBubble, 120);
  }

  function boot() {
    initSideBarBubble();
    initAuthBounce();
    initBottomBubbleDock();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
