/* ZEN Dashboard — Modern Minimal Suite (Command Palette, Dynamic Island Toast,
 * WIB Smart Greeting, Live Pulse Telemetry, Interactive Playground, Mobile Floating Dock)
 * Lightweight 60fps vanilla JS — Dark & Light Mode native.
 */
(function () {
  'use strict';

  const MENUS = [
    { id: 'overview',   label: 'Dashboard Overview',    hint: 'Ringkasan & statistik' },
    { id: 'connection', label: 'QR & Pairing Connect',  hint: 'Hubungkan WhatsApp' },
    { id: 'social',     label: 'Komunitas',             hint: 'Info & diskusi' },
    { id: 'broadcast',  label: 'JPM / Broadcast',       hint: 'Kirim pesan massal' },
    { id: 'apikeys',    label: 'API Key Manager',       hint: 'Kelola kunci API' },
    { id: 'plugins',    label: 'Plugin Manager',        hint: 'Aktif/nonaktif plugin' },
    { id: 'commands',   label: 'Command Manager',       hint: 'Atur perintah bot' },
    { id: 'users',      label: 'Pengguna & Ranking',    hint: 'Daftar user & level' },
    { id: 'backup',     label: 'Backup & Restore',      hint: 'Cadangan data' },
    { id: 'logs',       label: 'Konsol & Bot Logs',     hint: 'Aktivitas real-time' },
    { id: 'errors',     label: 'Error Logs',            hint: 'Catatan gangguan' },
    { id: 'sessions',   label: 'Session Manager',       hint: 'Manajemen sesi' },
    { id: 'settings',   label: 'Settings & Akun',       hint: 'Konfigurasi & profil' },
    { id: 'owner',      label: 'Owner Information',     hint: 'Profil developer' },
  ];

  const PLAYGROUND_TEMPLATES = [
    {
      id: 'fakeml',
      title: 'Fake ML Banner',
      badge: 'MLBB',
      fields: [
        { key: 'name',  label: 'Nickname', val: 'BertDev' },
        { key: 'stars', label: 'Bintang',  val: '1000' },
        { key: 'flag',  label: 'Bendera',  val: 'ID' },
        { key: 'lane',  label: 'Lane',     val: 'JUNGLE' },
      ],
      build: (v) => `.fakeml ${v.name || 'BertDev'} | ${v.stars || '100'} | ${(v.flag || 'ID').toUpperCase()} | ${(v.lane || 'JUNGLE').toUpperCase()}`,
    },
    {
      id: 'mlsolo',
      title: 'ML Solo 1–10',
      badge: 'HERO',
      fields: [
        { key: 'num',  label: 'Nomor (1–10)', val: '1' },
        { key: 'name', label: 'Nickname',     val: 'BertDev' },
      ],
      build: (v) => `.mlsolo${Math.min(10, Math.max(1, parseInt(v.num, 10) || 1))} ${v.name || 'BertDev'}`,
    },
    {
      id: 'mlcp',
      title: 'ML Couple 1–10',
      badge: 'COUPLE',
      fields: [
        { key: 'num',   label: 'Nomor (1–10)', val: '1' },
        { key: 'name1', label: 'Nama 1',       val: 'Bert' },
        { key: 'name2', label: 'Nama 2',       val: 'Zen' },
      ],
      build: (v) => `.mlcp${Math.min(10, Math.max(1, parseInt(v.num, 10) || 1))} ${v.name1 || 'Bert'} | ${v.name2 || 'Zen'}`,
    },
    {
      id: 'fakeffcp',
      title: 'Fake FF Couple',
      badge: 'FF',
      fields: [
        { key: 'name1', label: 'Nama 1', val: 'Bert' },
        { key: 'name2', label: 'Nama 2', val: 'Zen' },
      ],
      build: (v) => `.fakeffcp ${v.name1 || 'Bert'} | ${v.name2 || 'Zen'}`,
    },
    {
      id: 'iqc',
      title: 'iPhone Quote (.iqc)',
      badge: 'QUOTE',
      fields: [
        { key: 'jam',   label: 'Jam',   val: '21:45' },
        { key: 'batre', label: 'Batre', val: '85' },
        { key: 'pesan', label: 'Pesan', val: 'Tetap tenang dan lanjutkan.' },
      ],
      build: (v) => `.iqc ${v.jam || '21:45'}|${v.batre || '85'}|${v.pesan || 'Halo!'}`,
    },
    {
      id: 'bratvid6',
      title: 'Brat Video Clean',
      badge: 'STICKER',
      fields: [
        { key: 'text', label: 'Teks', val: 'halo semuanya selamat datang' },
      ],
      build: (v) => `.bratvid6 ${v.text || 'halo semuanya'}`,
    },
  ];

  const QUICK_CMDS = [
    '.fakeml Bert | 1000 | ID | JUNGLE',
    '.fakeff BertDev',
    '.fakeffcp Bert | Zen',
    '.mlsolo1 BertDev',
    '.mlcp1 Bert | Zen',
    '.iqc 21:45|85|Halo ZEN!',
    '.bratvid6 halo semuanya',
    '.caristicker kucing lucu',
    '.spack',
    '.attp ZEN BOT',
    '.menu',
  ];

  function isLoggedIn() {
    const gate = document.getElementById('authGate');
    const shell = document.getElementById('appShell');
    return (!gate || gate.classList.contains('hidden')) && (!shell || !shell.classList.contains('hidden'));
  }

  function clickTab(tabId) {
    const btn = document.querySelector(`.nav-item[data-tab="${tabId}"]`);
    if (btn) btn.click();
  }

  // ---------- 1. Dynamic Island Toast ----------
  let toastTimer = null;
  function showToast(message, kind = 'info') {
    let el = document.getElementById('zenIslandToast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'zenIslandToast';
      el.className = 'zen-island-toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    const dotClass = kind === 'ok' ? 'ok' : kind === 'warn' ? 'warn' : 'info';
    el.innerHTML = `<span class="zen-it-dot ${dotClass}"></span><span class="zen-it-txt"></span>`;
    el.querySelector('.zen-it-txt').textContent = String(message || '');
    el.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
  }
  window.__zenToast = showToast;

  function copyCmd(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => showToast(`Disalin: ${text}`, 'ok')).catch(() => fallbackCopy(text));
    } else {
      fallbackCopy(text);
    }
  }
  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); showToast(`Disalin: ${text}`, 'ok'); } catch (_) { showToast('Gagal menyalin', 'warn'); }
    ta.remove();
  }

  // ---------- 2. Smart WIB Greeting & Live Pulse Chip ----------
  function getWibParts() {
    const now = new Date();
    const utcMs = now.getTime() + now.getTimezoneOffset() * 60000;
    const wib = new Date(utcMs + 7 * 3600000);
    const h = wib.getHours();
    const m = String(wib.getMinutes()).padStart(2, '0');
    const greet = h < 11 ? 'Selamat Pagi' : h < 15 ? 'Selamat Siang' : h < 18 ? 'Selamat Sore' : 'Selamat Malam';
    return { time: `${String(h).padStart(2, '0')}:${m}`, greet };
  }

  function updateGreetingAndPulse() {
    const { time, greet } = getWibParts();
    const pulseTime = document.getElementById('zenPulseTime');
    if (pulseTime) pulseTime.textContent = `${time} WIB`;

    const greetingSlot = document.getElementById('zenSmartGreeting');
    if (greetingSlot) {
      const nameEl = document.querySelector('#profileCardName, .welcome-name');
      const nameTxt = (nameEl && nameEl.textContent.trim()) || 'BertZen';
      greetingSlot.textContent = `${greet}, ${nameTxt}`;
    }
  }

  function mountTopbarPulseAndSearch() {
    // Inject clean centered smart greeting right inside the hero content flow (above server badge)
    const heroCard = document.querySelector('#tab-overview .hero-card, .hero-card');
    if (heroCard && !document.getElementById('zenSmartGreeting')) {
      const g = document.createElement('div');
      g.id = 'zenSmartGreeting';
      g.className = 'zen-smart-greeting';
      const anchor = heroCard.querySelector('.hero-badge, .server-pill, h1, h2');
      if (anchor && anchor.parentNode) {
        anchor.parentNode.insertBefore(g, anchor);
      } else {
        heroCard.prepend(g);
      }
    }

    // Mount subtle twinkling starfield on login/register gate
    const gate = document.getElementById('authGate');
    if (gate && !document.getElementById('zenAuthStars')) {
      const stars = document.createElement('div');
      stars.id = 'zenAuthStars';
      stars.className = 'zen-auth-stars';
      stars.setAttribute('aria-hidden', 'true');
      const dots = [];
      for (let i = 0; i < 28; i++) {
        const left = (i * 37 + 11) % 100;
        const top = (i * 53 + 7) % 100;
        const sz = (i % 3 === 0) ? 2.5 : (i % 2 === 0 ? 1.8 : 1.3);
        const del = ((i * 0.37) % 4).toFixed(2);
        const dur = (2.8 + (i % 4) * 0.7).toFixed(2);
        dots.push(`<span class="zen-star" style="left:${left}%;top:${top}%;width:${sz}px;height:${sz}px;animation-delay:${del}s;animation-duration:${dur}s"></span>`);
      }
      // Add 5 sleek diagonal shooting stars (bintang jatuh)
      const meteors = [
        { top: '6%',  left: '72%', delay: '0.4s', dur: '3.8s', len: '110px' },
        { top: '18%', left: '92%', delay: '2.1s', dur: '4.4s', len: '130px' },
        { top: '3%',  left: '44%', delay: '3.7s', dur: '4.0s', len: '96px'  },
        { top: '32%', left: '98%', delay: '5.2s', dur: '4.8s', len: '118px' },
        { top: '12%', left: '58%', delay: '6.8s', dur: '4.2s', len: '104px' },
      ];
      for (const m of meteors) {
        dots.push(`<span class="zen-shooting-star" style="top:${m.top};left:${m.left};width:${m.len};animation-delay:${m.delay};animation-duration:${m.dur}"></span>`);
      }
      stars.innerHTML = dots.join('');
      gate.insertBefore(stars, gate.firstChild);
    }

    // Glassy Circular Iris Buka-Tutup (197837.mp4 style)
    const authCard = document.querySelector('#authGate .auth-card');
    if (authCard && !authCard.dataset.zenIrisWired) {
      authCard.dataset.zenIrisWired = '1';

      // Move existing card children into .zen-auth-content so iris clip-path reveals .zen-iris-base underneath
      const contentWrap = document.createElement('div');
      contentWrap.className = 'zen-auth-content';
      while (authCard.firstChild) {
        contentWrap.appendChild(authCard.firstChild);
      }

      const irisBase = document.createElement('div');
      irisBase.className = 'zen-iris-base';
      irisBase.setAttribute('aria-hidden', 'true');
      irisBase.innerHTML =
        '<div class="zen-iris-logo-wrap">' +
          '<img src="/zen-logo.png" alt="ZEN" class="zen-iris-logo" />' +
        '</div>';

      const irisRing = document.createElement('div');
      irisRing.className = 'zen-iris-ring';
      irisRing.setAttribute('aria-hidden', 'true');

      authCard.appendChild(irisBase);
      authCard.appendChild(irisRing);
      authCard.appendChild(contentWrap);

      let irisBusy = false;

      const playIrisOpenInit = () => {
        authCard.classList.remove('zen-iris-closing', 'zen-iris-closed', 'zen-iris-opening');
        void authCard.offsetWidth;
        authCard.classList.add('zen-iris-opening');
        setTimeout(() => {
          authCard.classList.remove('zen-iris-opening');
        }, 560);
      };

      // Smooth iris open when authGate first becomes visible
      const gateEl = document.getElementById('authGate');
      if (gateEl && !gateEl.classList.contains('hidden')) {
        playIrisOpenInit();
      }
      if (gateEl) {
        let wasHidden = gateEl.classList.contains('hidden');
        const gateObs = new MutationObserver(() => {
          const isHidden = gateEl.classList.contains('hidden');
          if (wasHidden && !isHidden) {
            playIrisOpenInit();
          }
          wasHidden = isHidden;
        });
        gateObs.observe(gateEl, { attributes: true, attributeFilter: ['class'] });
      }

      window.zenSwitchAuthMode = (targetMode, applyFn) => {
        if (irisBusy) {
          if (typeof applyFn === 'function') applyFn(targetMode);
          return;
        }
        irisBusy = true;

        // Phase 1: TUTUP — circular shutter closes inward revealing glowing ZEN Z glass cover
        authCard.classList.remove('zen-iris-opening', 'zen-iris-closed');
        void authCard.offsetWidth;
        authCard.classList.add('zen-iris-closing');

        setTimeout(() => {
          // Completely closed: swap form content invisibly behind the logo cover
          authCard.classList.remove('zen-iris-closing');
          authCard.classList.add('zen-iris-closed');
          if (typeof applyFn === 'function') applyFn(targetMode);

          // Hold crisp beat on the dark glass ZEN logo cover, then Phase 2: BUKA
          setTimeout(() => {
            authCard.classList.remove('zen-iris-closed');
            void authCard.offsetWidth;
            authCard.classList.add('zen-iris-opening');
            setTimeout(() => {
              authCard.classList.remove('zen-iris-opening');
              irisBusy = false;
            }, 520);
          }, 130);
        }, 290);
      };
    }

    const topbar = document.querySelector('.topbar');
    if (topbar && !document.getElementById('zenDesktopSearchBtn')) {
      const sBtn = document.createElement('button');
      sBtn.id = 'zenDesktopSearchBtn';
      sBtn.type = 'button';
      sBtn.className = 'zen-desktop-search-btn';
      sBtn.title = 'Cari menu / command (Ctrl+K)';
      sBtn.setAttribute('aria-label', 'Buka Command Palette');
      sBtn.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16.2" y2="16.2"/></svg><span>Cari</span><kbd>Ctrl+K</kbd>';
      sBtn.addEventListener('click', openPalette);
      const right = topbar.querySelector('.topbar-right') || topbar.lastElementChild;
      if (right && right.parentNode === topbar) topbar.insertBefore(sBtn, right);
      else topbar.appendChild(sBtn);
    }

    updateGreetingAndPulse();
    setInterval(updateGreetingAndPulse, 60000);
  }

  // Smooth AI orb center -> resting corner glide + card cascade on login open (198261.mp4 inspired)
  let orbGlidePlayed = false;
  function playAiOrbIntroGlide() {
    if (orbGlidePlayed || !isLoggedIn()) return;
    orbGlidePlayed = true;
    const fab = document.getElementById('zenAiFab');
    if (fab) {
      // Compute exact center offset for ANY viewport (mobile, laptop 1366px, PC 1920px, ultrawide)
      const rect = fab.getBoundingClientRect();
      const dx = Math.round(window.innerWidth / 2 - (rect.left + rect.width / 2));
      const dy = Math.round(window.innerHeight / 2 - (rect.top + rect.height / 2));
      fab.style.setProperty('--zen-gx', `${dx}px`);
      fab.style.setProperty('--zen-gy', `${dy}px`);
      fab.classList.remove('zen-ai-glide-in');
      void fab.offsetWidth;
      fab.classList.add('zen-ai-glide-in');
      setTimeout(() => fab.classList.remove('zen-ai-glide-in'), 1450);
    }
    const panel = document.querySelector('#tab-overview.active, .tab-panel.active');
    if (panel) {
      const cards = panel.querySelectorAll('.hero-card, .profile-card, .card, .stat-card, .bento-card');
      cards.forEach((c, i) => {
        c.classList.remove('zen-cascade-in');
        void c.offsetWidth;
        c.style.animationDelay = `${Math.min(180 + i * 70, 720)}ms`;
        c.classList.add('zen-cascade-in');
      });
    }
  }

  // ---------- 3. Command Palette (Ctrl + K) ----------
  let paletteEl = null;
  let activeIdx = 0;

  function buildPalette() {
    if (paletteEl) return paletteEl;
    const ov = document.createElement('div');
    ov.id = 'zenCmdPalette';
    ov.className = 'zen-cp-overlay hidden';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-label', 'Command Palette');
    ov.innerHTML = `
      <div class="zen-cp-box">
        <div class="zen-cp-search-row">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16.2" y2="16.2"/></svg>
          <input id="zenCpInput" type="text" placeholder="Cari menu, command, atau buka Playground..." autocomplete="off" />
          <button id="zenCpClose" type="button" class="zen-cp-esc">ESC</button>
        </div>
        <div id="zenCpList" class="zen-cp-list"></div>
      </div>
    `;
    document.body.appendChild(ov);

    ov.addEventListener('click', (e) => {
      if (e.target === ov) closePalette();
    });
    ov.querySelector('#zenCpClose').addEventListener('click', closePalette);
    const input = ov.querySelector('#zenCpInput');
    input.addEventListener('input', () => { activeIdx = 0; renderPaletteList(input.value); });
    input.addEventListener('keydown', (e) => {
      const items = ov.querySelectorAll('.zen-cp-item');
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        activeIdx = Math.min(items.length - 1, activeIdx + 1);
        highlightPaletteItem(items);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        activeIdx = Math.max(0, activeIdx - 1);
        highlightPaletteItem(items);
      } else if (e.key === 'Enter' && items[activeIdx]) {
        e.preventDefault();
        items[activeIdx].click();
      } else if (e.key === 'Escape') {
        closePalette();
      }
    });
    paletteEl = ov;
    return ov;
  }

  function highlightPaletteItem(items) {
    items.forEach((el, i) => el.classList.toggle('is-active', i === activeIdx));
    if (items[activeIdx]) items[activeIdx].scrollIntoView({ block: 'nearest' });
  }

  function renderPaletteList(rawQuery) {
    const list = paletteEl.querySelector('#zenCpList');
    const q = String(rawQuery || '').trim().toLowerCase();
    const entries = [];

    // Action: Playground
    if (!q || 'playground generator command builder'.includes(q)) {
      entries.push({
        type: 'ACTION',
        title: 'Command Playground',
        hint: 'Racik command .fakeml, .mlsolo, .mlcp, .iqc & copy 1 klik',
        onRun: () => { closePalette(); openPlayground(); },
      });
    }
    // Menus
    for (const m of MENUS) {
      if (!q || m.label.toLowerCase().includes(q) || m.hint.toLowerCase().includes(q) || m.id.includes(q)) {
        entries.push({
          type: 'MENU',
          title: m.label,
          hint: m.hint,
          onRun: () => { closePalette(); clickTab(m.id); showToast(`Membuka ${m.label}`, 'info'); },
        });
      }
    }
    // Quick commands
    for (const cmd of QUICK_CMDS) {
      if (!q || cmd.toLowerCase().includes(q)) {
        entries.push({
          type: 'COPY',
          title: cmd,
          hint: 'Klik untuk menyalin ke WhatsApp',
          onRun: () => { closePalette(); copyCmd(cmd); },
        });
      }
    }

    if (!entries.length) {
      list.innerHTML = '<div class="zen-cp-empty">Tidak ditemukan. Coba kata kunci lain.</div>';
      return;
    }

    list.innerHTML = '';
    entries.forEach((ent, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'zen-cp-item' + (i === activeIdx ? ' is-active' : '');
      btn.innerHTML = `
        <span class="zen-cp-item-main">
          <span class="zen-cp-title"></span>
          <span class="zen-cp-hint"></span>
        </span>
        <span class="zen-cp-tag"></span>
      `;
      btn.querySelector('.zen-cp-title').textContent = ent.title;
      btn.querySelector('.zen-cp-hint').textContent = ent.hint;
      btn.querySelector('.zen-cp-tag').textContent = ent.type;
      btn.addEventListener('click', ent.onRun);
      list.appendChild(btn);
    });
  }

  function openPalette() {
    if (!isLoggedIn()) return;
    const ov = buildPalette();
    ov.classList.remove('hidden');
    requestAnimationFrame(() => ov.classList.add('open'));
    const input = ov.querySelector('#zenCpInput');
    input.value = '';
    activeIdx = 0;
    renderPaletteList('');
    setTimeout(() => input.focus(), 40);
  }

  function closePalette() {
    if (!paletteEl) return;
    paletteEl.classList.remove('open');
    setTimeout(() => paletteEl.classList.add('hidden'), 180);
  }

  // ---------- 4. Interactive Command Playground ----------
  let pgEl = null;
  let pgCurrentId = PLAYGROUND_TEMPLATES[0].id;

  function buildPlayground() {
    if (pgEl) return pgEl;
    const ov = document.createElement('div');
    ov.id = 'zenPgModal';
    ov.className = 'zen-cp-overlay hidden';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-label', 'Command Playground');
    ov.innerHTML = `
      <div class="zen-pg-box">
        <div class="zen-pg-head">
          <div>
            <div class="zen-pg-title">Command Playground</div>
            <div class="zen-pg-sub">Susun perintah WhatsApp lalu salin dalam 1 klik</div>
          </div>
          <button id="zenPgClose" type="button" class="zen-cp-esc">Tutup</button>
        </div>
        <div id="zenPgTabs" class="zen-pg-tabs"></div>
        <div id="zenPgForm" class="zen-pg-form"></div>
        <div class="zen-pg-out-wrap">
          <code id="zenPgOut" class="zen-pg-out"></code>
          <button id="zenPgCopy" type="button" class="zen-pg-copy">Salin</button>
        </div>
      </div>
    `;
    document.body.appendChild(ov);
    ov.addEventListener('click', (e) => { if (e.target === ov) closePlayground(); });
    ov.querySelector('#zenPgClose').addEventListener('click', closePlayground);
    ov.querySelector('#zenPgCopy').addEventListener('click', () => {
      copyCmd(ov.querySelector('#zenPgOut').textContent);
    });
    pgEl = ov;
    return ov;
  }

  function renderPlayground() {
    const tabs = pgEl.querySelector('#zenPgTabs');
    const form = pgEl.querySelector('#zenPgForm');
    const out = pgEl.querySelector('#zenPgOut');
    const tpl = PLAYGROUND_TEMPLATES.find((t) => t.id === pgCurrentId) || PLAYGROUND_TEMPLATES[0];

    tabs.innerHTML = '';
    PLAYGROUND_TEMPLATES.forEach((t) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'zen-pg-tab' + (t.id === tpl.id ? ' active' : '');
      b.textContent = t.title;
      b.addEventListener('click', () => { pgCurrentId = t.id; renderPlayground(); });
      tabs.appendChild(b);
    });

    const values = {};
    form.innerHTML = '';
    tpl.fields.forEach((f) => {
      values[f.key] = f.val;
      const lbl = document.createElement('label');
      lbl.className = 'zen-pg-field';
      const span = document.createElement('span');
      span.textContent = f.label;
      const inp = document.createElement('input');
      inp.type = 'text';
      inp.value = f.val;
      inp.addEventListener('input', () => {
        values[f.key] = inp.value;
        out.textContent = tpl.build(values);
      });
      lbl.appendChild(span);
      lbl.appendChild(inp);
      form.appendChild(lbl);
    });
    out.textContent = tpl.build(values);
  }

  function openPlayground() {
    if (!isLoggedIn()) return;
    const ov = buildPlayground();
    renderPlayground();
    ov.classList.remove('hidden');
    requestAnimationFrame(() => ov.classList.add('open'));
  }

  function closePlayground() {
    if (!pgEl) return;
    pgEl.classList.remove('open');
    setTimeout(() => pgEl.classList.add('hidden'), 180);
  }

  // ---------- 5. Minimal Mobile Quick-Action Floating Dock ----------
  function mountMobileDock() {
    if (document.getElementById('zenMobileDock')) return;
    const dock = document.createElement('nav');
    dock.id = 'zenMobileDock';
    dock.className = 'zen-mobile-dock hidden';
    dock.setAttribute('aria-label', 'Navigasi Cepat');
    dock.innerHTML = `
      <button type="button" class="zen-md-btn active" data-dock-tab="overview" aria-label="Home">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>
        <span>Home</span>
      </button>
      <button type="button" class="zen-md-btn" data-dock-tab="connection" aria-label="Koneksi">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 7V4h3M20 7V4h-3M4 17v3h3M20 17v3h-3"/><rect x="8" y="8" width="8" height="8" rx="1"/></svg>
        <span>Connect</span>
      </button>
      <button type="button" class="zen-md-btn" data-dock-tab="commands" aria-label="Commands">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>
        <span>Cmds</span>
      </button>
      <button type="button" class="zen-md-btn" data-dock-action="search" aria-label="Cari Cepat">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16.2" y2="16.2"/></svg>
        <span>Cari</span>
      </button>
    `;
    document.body.appendChild(dock);

    dock.addEventListener('click', (e) => {
      const btn = e.target.closest('.zen-md-btn');
      if (!btn) return;
      if (btn.dataset.dockAction === 'search') {
        openPalette();
        return;
      }
      if (btn.dataset.dockTab) {
        clickTab(btn.dataset.dockTab);
      }
    });

    // Keep dock active highlight synced with sidebar clicks
    document.addEventListener('click', (e) => {
      const nav = e.target.closest('.nav-item[data-tab]');
      if (!nav) return;
      const tab = nav.dataset.tab;
      dock.querySelectorAll('.zen-md-btn').forEach((b) => {
        b.classList.toggle('active', b.dataset.dockTab === tab);
      });
    });
  }

  function syncSuiteVisibility() {
    const ok = isLoggedIn();
    const dock = document.getElementById('zenMobileDock');
    const pill = document.getElementById('zenPulsePill');
    if (dock) dock.classList.toggle('hidden', !ok);
    if (pill) pill.classList.toggle('hidden', !ok);
    const dBtn = document.getElementById('zenDesktopSearchBtn');
    if (dBtn) dBtn.classList.toggle('hidden', !ok);
    if (ok) {
      updateGreetingAndPulse();
      setTimeout(playAiOrbIntroGlide, 120);
    } else {
      orbGlidePlayed = false;
    }
  }

  function init() {
    mountTopbarPulseAndSearch();
    mountMobileDock();
    syncSuiteVisibility();

    // Watch auth state transitions
    const targets = [document.getElementById('authGate'), document.getElementById('appShell')].filter(Boolean);
    if (targets.length && typeof MutationObserver !== 'undefined') {
      const obs = new MutationObserver(syncSuiteVisibility);
      targets.forEach((t) => obs.observe(t, { attributes: true, attributeFilter: ['class'] }));
    }

    // Keyboard shortcut: Ctrl+K / Cmd+K
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (paletteEl && !paletteEl.classList.contains('hidden')) closePalette();
        else openPalette();
      }
    });

    // Expose helpers
    window.__zenOpenPalette = openPalette;
    window.__zenOpenPlayground = openPlayground;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
