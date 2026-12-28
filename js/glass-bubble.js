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

    // 1. Remove any stray floating arrow button; use topbar ☰ (#openSidebarBtn) on laptop
    document.getElementById('zenSideCollapseBtn')?.remove();
    if (localStorage.getItem('zen_sidebar_collapsed') === '1' && window.innerWidth >= 769) {
      sidebar.classList.add('zen-collapsed');
    }
    const topToggle = document.getElementById('openSidebarBtn');
    if (topToggle && !topToggle.dataset.zenBound) {
      topToggle.dataset.zenBound = '1';
      topToggle.addEventListener('click', (e) => {
        if (window.innerWidth >= 769) {
          e.preventDefault();
          e.stopPropagation();
          sidebar.classList.remove('open');
          const collapsed = sidebar.classList.toggle('zen-collapsed');
          localStorage.setItem('zen_sidebar_collapsed', collapsed ? '1' : '0');
          setTimeout(moveSidePill, 40);
          setTimeout(moveSidePill, 350);
        }
      }, true);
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
      const activeGroups = [];
      groups.forEach((g) => {
        if (g.closest('.hidden')) return;
        g.classList.remove('zen-hop');
        activeGroups.push(g);
      });
      requestAnimationFrame(() => {
        activeGroups.forEach((g, idx) => {
          g.style.animationDelay = `${idx * 45}ms`;
          g.classList.add('zen-hop');
        });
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


  function initLiquidThemeToggle() {
    const btn = document.getElementById('sidebarThemeToggle');
    const knob = document.querySelector('#sidebarThemeSwitch .theme-knob');
    if (!btn || !knob) return;

    const MOON = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
    const SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2" fill="currentColor"/><path d="M12 2.5v2.2M12 19.3v2.2M4.93 4.93l1.55 1.55M17.52 17.52l1.55 1.55M2.5 12h2.2M19.3 12h2.2M4.93 19.07l1.55-1.55M17.52 6.48l1.55-1.55"/></svg>';

    function syncIcon() {
      if (document.documentElement.dataset.zenMood) return;
      const isLight = document.documentElement.getAttribute('data-theme') === 'light';
      knob.innerHTML = isLight ? SUN : MOON;
    }

    syncIcon();
    btn.addEventListener('click', () => {
      knob.classList.remove('zen-squish');
      requestAnimationFrame(() => knob.classList.add('zen-squish'));
      setTimeout(syncIcon, 30);
    });

    const obs = new MutationObserver(syncIcon);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  }

  function initHeroLightning() {
    const hero = document.querySelector('#tab-overview .hero-card');
    if (!hero || document.getElementById('zenHeroLightning')) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const wrap = document.createElement('div');
    wrap.id = 'zenHeroLightning';
    wrap.setAttribute('aria-hidden', 'true');
    wrap.innerHTML = `
      <div class="zen-bolt-flash"></div>
      <svg class="zen-bolt-a" viewBox="0 0 120 320" fill="none">
        <path d="M68 0 L42 112 L74 126 L28 240 L60 248 L36 320" stroke="rgba(56,189,248,0.55)" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M68 0 L42 112 L74 126 L28 240 L60 248 L36 320" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
      <svg class="zen-bolt-b" viewBox="0 0 120 320" fill="none">
        <path d="M54 0 L78 88 L46 106 L82 212 L52 224 L74 320" stroke="rgba(168,85,247,0.52)" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M54 0 L78 88 L46 106 L82 212 L52 224 L74 320" stroke="#e0f2fe" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    `;
    hero.appendChild(wrap);

    function strike(isDouble) {
      if (document.hidden) return;
      wrap.classList.remove('is-striking', 'is-double');
      requestAnimationFrame(() => {
        wrap.classList.add('is-striking');
        if (isDouble) wrap.classList.add('is-double');
      });
    }

    // Dramatic lightning strike right when dashboard opens
    setTimeout(() => strike(true), 520);
    setTimeout(() => strike(false), 1850);

    // Subtle periodic lightning every ~5.8s when tab is visible
    setInterval(() => {
      const ov = document.getElementById('tab-overview');
      if (ov && ov.classList.contains('active') && !document.hidden) {
        strike(Math.random() > 0.45);
      }
    }, 5800);
  }

  function initCursorWave() {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let lastT = 0;
    let lastX = -999;
    let lastY = -999;
    let activeCount = 0;
    const MAX_WAVES = 6;

    function spawnWave(x, y, isClick) {
      if (activeCount >= MAX_WAVES && !isClick) return;
      const el = document.createElement('span');
      el.className = isClick ? 'zen-cursor-wave is-click' : 'zen-cursor-wave';
      el.style.left = x + 'px';
      el.style.top = y + 'px';
      activeCount += 1;
      document.body.appendChild(el);
      const cleanup = () => {
        if (el.parentNode) el.remove();
        activeCount = Math.max(0, activeCount - 1);
      };
      el.addEventListener('animationend', cleanup, { once: true });
      setTimeout(cleanup, 800);
    }

    document.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const now = performance.now();
      if (now - lastT < 70) return;
      const dist = Math.hypot(e.clientX - lastX, e.clientY - lastY);
      if (dist < 18) return;
      lastT = now;
      lastX = e.clientX;
      lastY = e.clientY;
      spawnWave(e.clientX, e.clientY, false);
    }, { passive: true });

    document.addEventListener('pointerdown', (e) => {
      spawnWave(e.clientX, e.clientY, true);
    }, { passive: true });
  }

  function initNotifBell() {
    const btn = document.getElementById('zenBellBtn');
    const badge = document.getElementById('zenBellBadge');
    const panel = document.getElementById('zenNotifPanel');
    const listEl = document.getElementById('zenNotifList');
    const readBtn = document.getElementById('zenNotifReadBtn');
    if (!btn || !panel || !listEl) return;

    const statusText = document.getElementById('topbarStatusText');
    let unread = 1;

    function getTimeStr() {
      try {
        return new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
      } catch (_) {
        return '';
      }
    }

    function renderItems(items) {
      listEl.innerHTML = '';
      if (!items.length) {
        const empty = document.createElement('li');
        empty.className = 'zen-notif-empty';
        empty.textContent = 'Belum ada notifikasi baru.';
        listEl.appendChild(empty);
        return;
      }
      items.forEach((it) => {
        const li = document.createElement('li');
        li.className = 'zen-notif-item';
        const strong = document.createElement('strong');
        strong.textContent = it.title;
        const p = document.createElement('span');
        p.textContent = it.body;
        const tm = document.createElement('small');
        tm.textContent = it.time;
        li.appendChild(strong);
        li.appendChild(p);
        li.appendChild(tm);
        listEl.appendChild(li);
      });
    }

    function syncBellState() {
      if (badge) {
        badge.textContent = String(unread);
        badge.classList.toggle('hidden', unread <= 0);
      }
      btn.classList.toggle('has-unread', unread > 0);
    }

    const items = [
      {
        title: 'ZEN Dashboard aktif',
        body: 'Status server: ' + ((statusText && statusText.textContent) || 'Terhubung') + '. Semua panel siap dipakai.',
        time: getTimeStr(),
      },
    ];
    renderItems(items);
    syncBellState();

    // Update notification feed if server status text changes live
    if (statusText && typeof MutationObserver !== 'undefined') {
      let lastSt = statusText.textContent;
      const obs = new MutationObserver(() => {
        const cur = (statusText.textContent || '').trim();
        if (!cur || cur === lastSt) return;
        lastSt = cur;
        items.unshift({
          title: 'Status Server Diperbarui',
          body: 'Koneksi bot berubah menjadi: ' + cur,
          time: getTimeStr(),
        });
        if (items.length > 6) items.pop();
        unread += 1;
        renderItems(items);
        syncBellState();
      });
      obs.observe(statusText, { childList: true, characterData: true, subtree: true });
    }

    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = panel.classList.contains('hidden');
      panel.classList.toggle('hidden', !willOpen);
      btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
    });

    if (readBtn) {
      readBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        unread = 0;
        syncBellState();
      });
    }

    panel.addEventListener('click', (e) => e.stopPropagation());
    document.addEventListener('click', () => {
      if (!panel.classList.contains('hidden')) {
        panel.classList.add('hidden');
        btn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  function boot() {
    initSideBarBubble();
    initAuthBounce();
    initBottomBubbleDock();
    initLiquidThemeToggle();
    initHeroLightning();
    initCursorWave();
    initNotifBell();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
