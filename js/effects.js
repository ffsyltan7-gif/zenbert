// ZEN_LITE_FX: disabled heavy background rAF canvas loop for silky 60fps
(function(){ return; })();
/* Original preserved in backup if needed:
/**
 * ZEN Dashboard Interactive UI Effects
 * 10 modern effects (desktop-safe, mobile-friendly, lightweight)
 * POWERED BY BERTDEV
 * /
(() => {
  const isTouchDevice = window.matchMedia && window.matchMedia('(hover: none), (pointer: coarse)').matches;
  const isTouch = window.matchMedia('(hover: none), (pointer: coarse)').matches;

  // 1. Sticky Header Shrinking on Scroll
  const topbar = document.querySelector('.topbar');
  const backToTop = document.getElementById('zenBackToTop');

  function onScroll() {
    const y = window.scrollY || document.documentElement.scrollTop || 0;
    if (topbar) {
      topbar.classList.toggle('topbar-scrolled', y > 24);
    }
    if (backToTop) {
      backToTop.classList.toggle('visible', y > 220);
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // 2. Back to Top Button
  if (backToTop) {
    backToTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // 3. Scroll Reveal (IntersectionObserver, once: true)
  const revealTargets = Array.from(
    document.querySelectorAll('.card, .stat-card, .kpi-card, .panel, .mini-card')
  );
  if ('IntersectionObserver' in window && revealTargets.length) {
    const io = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('zen-reveal-in');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    );
    revealTargets.forEach((el, idx) => {
      el.classList.add('zen-reveal');
      el.style.transitionDelay = `${Math.min((idx % 6) * 45, 225)}ms`;
      io.observe(el);
    });
  } else {
    revealTargets.forEach((el) => el.classList.add('zen-reveal-in'));
  }

  // Skip pointer-only effects on touch devices (Android / iPhone / tablet)
  if (isTouch) return;

  // 4. Subtle Custom Cursor Glow (desktop only)
  const glow = document.createElement('div');
  glow.className = 'zen-cursor-glow';
  glow.setAttribute('aria-hidden', 'true');
  document.body.appendChild(glow);

  let gx = -300, gy = -300, tx = -300, ty = -300;
  let rafId = null;

  function animateGlow() {
    gx += (tx - gx) * 0.14;
    gy += (ty - gy) * 0.14;
    glow.style.transform = `translate3d(${gx}px, ${gy}px, 0)`;
    if (Math.abs(tx - gx) > 0.2 || Math.abs(ty - gy) > 0.2) {
      rafId = requestAnimationFrame(animateGlow);
    } else {
      rafId = null;
    }
  }

  document.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType !== 'mouse') return;
      tx = e.clientX;
      ty = e.clientY;
      glow.classList.add('active');
      if (!rafId) rafId = requestAnimationFrame(animateGlow);
    },
    { passive: true }
  );

  document.addEventListener('pointerleave', () => {
    glow.classList.remove('active');
  });

  // 5. Spotlight Card + Subtle 3D Tilt Card
  const cardSelector = '.card, .stat-card, .kpi-card, .panel';
  document.querySelectorAll(cardSelector).forEach((card) => {
    card.classList.add('zen-fx-card');
    card.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      card.style.setProperty('--spot-x', `${x}px`);
      card.style.setProperty('--spot-y', `${y}px`);

      // Subtle tilt (max ~3.2 deg)
      const cx = rect.width / 2;
      const cy = rect.height / 2;
      const rx = ((y - cy) / cy) * -3.2;
      const ry = ((x - cx) / cx) * 3.2;
      card.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateZ(0)`;
    });
    card.addEventListener('pointerleave', () => {
      card.style.transform = '';
      card.style.removeProperty('--spot-x');
      card.style.removeProperty('--spot-y');
    });
  });

  // 6. Magnetic Buttons
  document.querySelectorAll('.btn, .icon-btn').forEach((btn) => {
    if (btn.id === 'openSidebarBtn') return;
    btn.classList.add('zen-magnetic');
    btn.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || btn.disabled) return;
      const rect = btn.getBoundingClientRect();
      const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.16;
      const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.16;
      btn.style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0)`;
    });
    btn.addEventListener('pointerleave', () => {
      btn.style.transform = '';
    });
  });
})();

// ============================================================
// ZEN Scroll Progress Bar + Hanging Swinging Notification Bell
// ============================================================
(() => {
  const scrollBar = document.getElementById('zenScrollBar');
  if (scrollBar) {
    const updateBar = () => {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      const pct = h > 0 ? Math.min(100, Math.max(0, (window.scrollY / h) * 100)) : 0;
      scrollBar.style.width = `${pct.toFixed(1)}%`;
    };
    window.addEventListener('scroll', updateBar, { passive: true });
    window.addEventListener('resize', updateBar, { passive: true });
    updateBar();
  }

  const bellBtn = document.getElementById('zenBellBtn');
  const bellBadge = document.getElementById('zenBellBadge');
  const panel = document.getElementById('zenNotifPanel');
  const listEl = document.getElementById('zenNotifList');
  const readBtn = document.getElementById('zenNotifReadBtn');
  if (!bellBtn || !panel || !listEl) return;

  const items = [
    {
      text: '✦ Dashboard ZEN aktif — semua efek interaktif & fitur PP/Banner siap dipakai.',
      time: 'Baru saja',
    },
  ];
  let unread = 1;

  function renderNotifs() {
    listEl.innerHTML = items
      .slice(0, 12)
      .map(
        (it) =>
          `<li class="zen-notif-item">${it.text}<span class="meta">${it.time}</span></li>`
      )
      .join('');
    if (bellBadge) {
      bellBadge.textContent = unread > 9 ? '9+' : String(unread);
      bellBadge.classList.toggle('hidden', unread <= 0);
    }
    bellBtn.classList.toggle('ringing', unread > 0);
  }

  window.zenPushNotif = function (text) {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    items.unshift({ text: String(text || ''), time: `${hh}:${mm} WIB` });
    unread += 1;
    renderNotifs();
  };

  bellBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const willOpen = panel.classList.contains('hidden');
    panel.classList.toggle('hidden', !willOpen);
    if (willOpen && unread > 0) {
      unread = 0;
      renderNotifs();
    }
  });

  if (readBtn) {
    readBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      unread = 0;
      renderNotifs();
    });
  }

  document.addEventListener('click', (e) => {
    if (!panel.classList.contains('hidden') && !panel.contains(e.target) && !bellBtn.contains(e.target)) {
      panel.classList.add('hidden');
    }
  });

  // Auto-pantau perubahan status bot di topbar
  const statusEl = document.getElementById('topbarStatusText');
  if (statusEl && 'MutationObserver' in window) {
    let lastStatus = (statusEl.textContent || '').trim();
    const mo = new MutationObserver(() => {
      const cur = (statusEl.textContent || '').trim();
      if (cur && cur !== lastStatus) {
        lastStatus = cur;
        window.zenPushNotif(`◉ Status Gateway berubah: <b>${cur}</b>`);
      }
    });
    mo.observe(statusEl, { childList: true, characterData: true, subtree: true });
  }

  renderNotifs();
})();


*/
