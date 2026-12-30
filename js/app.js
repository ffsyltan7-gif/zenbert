(() => {
  const $ = (id) => document.getElementById(id);

  // THEME TOGGLE (DARK / LIGHT)
  function applyTheme(theme) {
    const t = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', t);
    try { localStorage.setItem('zen_theme', t); } catch (_) {}
    const lbl = $('sidebarThemeLabel');
    if (lbl) lbl.textContent = t === 'light' ? 'Terang' : 'Gelap';
    const topBtn = $('topbarThemeBtn');
    if (topBtn) {
      topBtn.innerHTML = t === 'light'
        ? '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>'
        : '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>';
    }
  }
  applyTheme((() => { try { return localStorage.getItem('zen_theme') || 'dark'; } catch (_) { return 'dark'; } })());
  let themeFlipTimer = null;
  let themeEndTimer = null;
  let themeCleanupTimer = null;
  let themeWaveEl = null;

  function getThemeWaveEl() {
    if (themeWaveEl && themeWaveEl.isConnected) return themeWaveEl;
    const el = document.createElement('div');
    el.id = 'zenThemeWave';
    el.setAttribute('aria-hidden', 'true');
    document.body.appendChild(el);
    themeWaveEl = el;
    return el;
  }

  function applyThemeInstant(next) {
    const html = document.documentElement;
    html.classList.add('zen-theme-switching');
    applyTheme(next);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', next === 'light' ? '#f5f6fa' : '#07070c');
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        html.classList.remove('zen-theme-switching');
      });
    });
  }

  function toggleThemeAnimated(sourceEl, ev) {
    const curr = document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
    const next = curr === 'light' ? 'dark' : 'light';

    const topBtn = $('topbarThemeBtn');
    if (topBtn) {
      topBtn.classList.remove('zen-theme-spin');
      if (window.innerWidth > 900) requestAnimationFrame(() => topBtn.classList.add('zen-theme-spin'));
    }

    const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      applyThemeInstant(next);
      return;
    }

    // Clear any in-flight wave timers cleanly so rapid taps never glitch
    if (themeFlipTimer) { clearTimeout(themeFlipTimer); themeFlipTimer = null; }
    if (themeEndTimer) { clearTimeout(themeEndTimer); themeEndTimer = null; }
    if (themeCleanupTimer) { clearTimeout(themeCleanupTimer); themeCleanupTimer = null; }

    // Origin point: exact tap/click coordinates, else button center
    let x = window.innerWidth * 0.5;
    let y = window.innerHeight * 0.5;
    if (ev && typeof ev.clientX === 'number' && typeof ev.clientY === 'number' && (ev.clientX !== 0 || ev.clientY !== 0)) {
      x = ev.clientX;
      y = ev.clientY;
    } else if (sourceEl && sourceEl.getBoundingClientRect) {
      const r = sourceEl.getBoundingClientRect();
      x = r.left + r.width * 0.5;
      y = r.top + r.height * 0.5;
    }

    const maxR = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y)) + 12;
    const size = Math.ceil(maxR * 2);

    const wave = getThemeWaveEl();
    wave.className = next === 'light' ? 'to-light' : 'to-dark';
    wave.style.width = size + 'px';
    wave.style.height = size + 'px';
    wave.style.left = x + 'px';
    wave.style.top = y + 'px';
    wave.style.display = 'block';
    wave.style.opacity = '1';
    wave.style.transition = 'none';
    wave.style.transform = 'translate3d(-50%, -50%, 0) scale(0)';

    requestAnimationFrame(() => {
      // Pure GPU compositor animation: transform + opacity only (60fps on mobile & PC)
      wave.style.transition = 'transform 0.36s cubic-bezier(0.22, 1, 0.36, 1)';
      wave.style.transform = 'translate3d(-50%, -50%, 0) scale(1)';

      // Flip DOM theme instantaneously right as the expanding wave covers the screen
      themeFlipTimer = setTimeout(() => {
        applyThemeInstant(next);
        themeFlipTimer = null;
      }, 165);

      // Fade out wave smoothly to reveal the crisp new theme underneath
      themeEndTimer = setTimeout(() => {
        wave.style.transition = 'opacity 0.18s ease-out';
        wave.style.opacity = '0';
        themeEndTimer = null;
      }, 335);

      themeCleanupTimer = setTimeout(() => {
        wave.style.display = 'none';
        wave.style.transform = 'translate3d(-50%, -50%, 0) scale(0)';
        wave.style.transition = 'none';
        themeCleanupTimer = null;
      }, 530);
    });
  }

  ['sidebarThemeToggle', 'topbarThemeBtn'].forEach((id) => {
    const el = $(id);
    if (el) el.addEventListener('click', (ev) => toggleThemeAnimated(el, ev));
  });

  // Dismiss Signature Z -> ZEN slide-out -> Z zoom splash smoothly into Login/Daftar
  window.addEventListener('DOMContentLoaded', () => {
    const sp = $('zenSplashLoader');
    if (!sp) return;
    // Let the full smooth choreography play (~2.0s), then cleanly remove GPU layer
    setTimeout(() => sp.classList.add('fade-out'), 3180);
    setTimeout(() => { if (sp.parentNode) sp.remove(); }, 3680);
  });

  let authMode = 'login';
  let currentUser = null;
  let socket = null;
  let topChart = null;
  let allCommandsCache = [];
  let overviewTimer = null;

  const API_BASE = 'https://hardening-sanitizer-yearbook.ngrok-free.dev';

  function getStoredAuthToken() {
    try { return localStorage.getItem('zen_auth_token') || ''; } catch (_) { return ''; }
  }
  function saveSessionUser(user, token) {
    try {
      if (user) localStorage.setItem('zen_session_user', JSON.stringify(user));
      if (user?.username) localStorage.setItem('zen_last_username', user.username);
      if (token) localStorage.setItem('zen_auth_token', String(token));
      localStorage.removeItem('zen_logged_out');
    } catch (_) {}
  }
  function readCachedSessionUser() {
    try {
      if (localStorage.getItem('zen_logged_out') === '1') return null;
      const raw = localStorage.getItem('zen_session_user');
      return raw ? JSON.parse(raw) : null;
    } catch (_) { return null; }
  }
  function clearSessionUser() {
    try {
      localStorage.removeItem('zen_session_user');
      localStorage.removeItem('zen_auth_token');
      localStorage.removeItem('zen_last_username');
      localStorage.setItem('zen_logged_out', '1');
    } catch (_) {}
  }

  async function api(url, opts = {}) {
    const fullUrl = /^https?:\/\//i.test(url) ? url : `${API_BASE}${url}`;
    const token = getStoredAuthToken();
    const res = await fetch(fullUrl, {
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'ngrok-skip-browser-warning': 'true',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(opts.headers || {}),
      },
      ...opts,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || `HTTP ${res.status}`);
    return data;
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // LIVE CLOCKS
  function updateClocks() {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const t1 = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
    const t2 = `${pad(now.getHours())} : ${pad(now.getMinutes())} : ${pad(now.getSeconds())}`;
    if ($('topbarClock')) $('topbarClock').textContent = t1;
    if ($('heroClockPill')) $('heroClockPill').textContent = t2;
  }
  setInterval(updateClocks, 1000);
  updateClocks();

  // AUTH FLOW
  function setAuthMode(mode) {
    authMode = mode;
    $('tabLogin').classList.toggle('active', mode === 'login');
    $('tabRegister').classList.toggle('active', mode === 'register');
    $('registerExtra').classList.toggle('hidden', mode !== 'register');
    $('authConfirmPassword').required = mode === 'register';
    if ($('authUserLabel')) $('authUserLabel').textContent = mode === 'register' ? 'Username' : 'Username';
    if ($('authUsername')) $('authUsername').placeholder = mode === 'register' ? 'Minimal 3 karakter (contoh: zen)' : 'Masukkan username';
    if ($('authEmail')) $('authEmail').required = mode === 'register';
    if ($('authEmailCode')) $('authEmailCode').required = false;
    if ($('authPassword')) {
      $('authPassword').setAttribute('autocomplete', mode === 'register' ? 'new-password' : 'current-password');
    }
    $('authSubmitBtn').textContent = mode === 'register' ? 'Daftar & Masuk →' : 'Masuk ke Dashboard →';
    $('authError').classList.add('hidden');
  }

  let _authSpinBusy = false;
  function spinSwitchAuthMode(targetMode) {
    if (authMode === targetMode || _authSpinBusy) return;
    const card = document.querySelector('#authGate .auth-card');
    if (!card || typeof card.animate !== 'function') {
      setAuthMode(targetMode);
      return;
    }
    _authSpinBusy = true;
    // Cancel any leftover CSS/WAAPI animation to prevent flicker
    try { card.getAnimations().forEach((a) => a.cancel()); } catch (_) {}
    card.classList.remove('zen-spin-enter', 'zen-spin-out-r', 'zen-spin-in-r', 'zen-spin-out-l', 'zen-spin-in-l', 'zen-glass-flip', 'zen-auth-flip-r', 'zen-auth-flip-l');

    const dir = targetMode === 'register' ? 1 : -1;
    const glow = dir === 1 ? 'rgba(56,189,248,0.42)' : 'rgba(168,85,247,0.42)';
    const prevBorder = card.style.borderColor;
    card.style.borderColor = glow;

    // Gentle opacity dip (0.68, NOT 0.2) so it never blinks/flashes against the dark backdrop
    const animOut = card.animate(
      [
        { transform: 'perspective(1200px) rotateY(0deg) scale(1)', opacity: 1 },
        { transform: `perspective(1200px) rotateY(${dir * 86}deg) scale(0.94)`, opacity: 0.68 }
      ],
      { duration: 220, easing: 'cubic-bezier(0.4, 0, 0.9, 0.45)', fill: 'forwards' }
    );

    animOut.onfinish = () => {
      setAuthMode(targetMode);
      // Immediately clear animOut before starting animIn (zero 1-frame snap!)
      card.style.transform = `perspective(1200px) rotateY(${-dir * 86}deg) scale(0.94)`;
      card.style.opacity = '0.68';
      animOut.cancel();

      const animIn = card.animate(
        [
          { transform: `perspective(1200px) rotateY(${-dir * 86}deg) scale(0.94)`, opacity: 0.68 },
          { transform: 'perspective(1200px) rotateY(0deg) scale(1)', opacity: 1 }
        ],
        { duration: 300, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }
      );
      card.style.transform = '';
      card.style.opacity = '';
      animIn.onfinish = () => {
        card.style.borderColor = prevBorder;
        _authSpinBusy = false;
      };
      animIn.oncancel = () => {
        card.style.borderColor = prevBorder;
        _authSpinBusy = false;
      };
    };
  }

  $('tabLogin').addEventListener('click', () => spinSwitchAuthMode('login'));
  $('tabRegister').addEventListener('click', () => spinSwitchAuthMode('register'));

  let humanVerifiedToken = null;
  let hvBusy = false;
  let googleClientId = '';

  function resetHumanVerify() {
    humanVerifiedToken = null;
    const box = $('humanVerifyBox');
    const lbl = $('hvLabel');
    if (box) box.classList.remove('verified', 'verifying');
    if (lbl) lbl.textContent = 'Saya bukan robot';
  }

  async function triggerHumanVerify() {
    if (hvBusy || humanVerifiedToken) return;
    hvBusy = true;
    const box = $('humanVerifyBox');
    const lbl = $('hvLabel');
    if (box) box.classList.add('verifying');
    if (lbl) lbl.textContent = 'Memverifikasi...';
    try {
      await new Promise((r) => setTimeout(r, 200));
      const res = await api('/api/auth/challenge');
      if (res && res.token) {
        humanVerifiedToken = res.token;
        if (box) {
          box.classList.remove('verifying');
          box.classList.add('verified');
        }
        if (lbl) lbl.textContent = 'Terverifikasi manusia';
      } else {
        throw new Error('Gagal verifikasi');
      }
    } catch (_) {
      resetHumanVerify();
    } finally {
      hvBusy = false;
    }
  }

  if ($('humanVerifyBox')) {
    $('humanVerifyBox').addEventListener('click', triggerHumanVerify);
    $('humanVerifyBox').addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        triggerHumanVerify();
      }
    });
  }

  function initGoogleSignIn(clientId) {
    googleClientId = String(clientId || '').trim();
    const wrap = $('googleBtnWrap');
    const fallback = $('googleSignInFallback');
    if (fallback) {
      fallback.onclick = () => {
        if (!googleClientId) {
          $('authError').textContent = 'Login Google belum dikonfigurasi. Tambahkan GOOGLE_CLIENT_ID di file .env lalu restart bot.';
          $('authError').classList.remove('hidden');
          return;
        }
        if (window.google?.accounts?.id) {
          window.google.accounts.id.prompt();
        }
      };
    }
    if (!googleClientId || !wrap) return;
    const setup = () => {
      if (!window.google?.accounts?.id) return false;
      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: async (response) => {
          try {
            $('authError').classList.add('hidden');
            const res = await api('/api/auth/google', {
              method: 'POST',
              body: JSON.stringify({ credential: response.credential }),
            });
            currentUser = res.user;
            saveSessionUser(currentUser, res.token || '');
            try { if (currentUser?.username) localStorage.setItem('zen_last_username', currentUser.username); } catch (_) {}
            if (res.avatarUrl) refreshAllImages('avatar', res.avatarUrl);
            if (res.bannerUrl) refreshAllImages('banner', res.bannerUrl);
            enterDashboard();
          } catch (err) {
            $('authError').textContent = err.message || 'Login Google gagal.';
            $('authError').classList.remove('hidden');
          }
        },
      });
      wrap.innerHTML = '';
      const authForm = $('authForm');
      const targetW = Math.min(340, Math.max(230, Math.round((authForm?.clientWidth || wrap.clientWidth || 310) - 8)));
      const isLight = document.documentElement.getAttribute('data-theme') === 'light';
      window.google.accounts.id.renderButton(wrap, {
        theme: isLight ? 'outline' : 'filled_black',
        size: 'large',
        width: targetW,
        text: 'continue_with',
        shape: 'pill',
        logo_alignment: 'left',
      });
      return true;
    };
    if (!setup()) {
      let tries = 0;
      const iv = setInterval(() => {
        tries += 1;
        if (setup() || tries > 20) clearInterval(iv);
      }, 300);
    }
  }

  $('authForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    $('authError').classList.add('hidden');
    const username = $('authUsername').value.trim();
    const password = $('authPassword').value;
    const confirmPassword = $('authConfirmPassword').value;
    const bio = $('authBio').value.trim();

    if (authMode === 'register' && !(password.length >= 6 && /[a-z]/.test(password) && /[A-Z]/.test(password) && /[^A-Za-z0-9]/.test(password))) {
      $('authError').textContent = 'Password minimal 6 karakter dan wajib mengandung huruf kecil, huruf besar, serta simbol.';
      return;
    }
    if (authMode === 'register' && password !== confirmPassword) {
      $('authError').textContent = 'Konfirmasi password tidak cocok.';
      $('authError').classList.remove('hidden');
      return;
    }

    if (!humanVerifiedToken) {
      $('authError').textContent = 'Centang verifikasi "Saya bukan robot" terlebih dahulu.';
      $('authError').classList.remove('hidden');
      return;
    }

    try {
      const endpoint = authMode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const payload = authMode === 'register'
        ? { username, password, confirmPassword, bio, humanToken: humanVerifiedToken }
        : { username, password, humanToken: humanVerifiedToken };
      const res = await api(endpoint, { method: 'POST', body: JSON.stringify(payload) });
      currentUser = res.user;
      saveSessionUser(currentUser, res.token || '');
      if (res.avatarUrl) refreshAllImages('avatar', res.avatarUrl);
      if (res.bannerUrl) refreshAllImages('banner', res.bannerUrl);
      enterDashboard();
    } catch (err) {
      resetHumanVerify();
      $('authError').textContent = err.message;
      $('authError').classList.remove('hidden');
    }
  });

  async function checkAuth() {
    const cached = readCachedSessionUser();
    // Instant seamless restore so refresh doesn't flash login screen or log you out!
    if (cached && cached.username) {
      currentUser = cached;
      enterDashboard();
    }
    try {
      const st = await api('/api/auth/status');
      initGoogleSignIn(st.googleClientId || '');
      if (st.avatarUrl) refreshAllImages('avatar', st.avatarUrl);
      if (st.bannerUrl) refreshAllImages('banner', st.bannerUrl);
      if (st.authenticated && st.user) {
        currentUser = st.user;
        saveSessionUser(currentUser, st.token || '');
        enterDashboard();
      } else if (cached && cached.username) {
        // Keep user logged in across cross-origin cookie/ngrok hiccups until explicit Logout
        currentUser = cached;
        enterDashboard();
      } else {
        $('authGate').classList.remove('hidden');
        if ($('appShell')) $('appShell').classList.add('hidden');
        if (!st.hasUsers) {
          setAuthMode('register');
          $('authHint').textContent = 'Belum ada akun terdaftar. Silakan buat akun Owner pertama Anda.';
        } else {
          setAuthMode('login');
          try {
            const savedUser = localStorage.getItem('zen_last_username');
            if (savedUser && $('authUsername') && !$('authUsername').value) {
              $('authUsername').value = savedUser;
            }
          } catch (_) {}
          $('authHint').textContent = 'Masuk dengan akun Anda (sesi tersimpan di perangkat/browser).';
        }
      }
    } catch (_) {
      if (cached && cached.username) {
        // Backend/ngrok briefly unreachable — stay smoothly inside dashboard!
        currentUser = cached;
        enterDashboard();
      } else {
        $('authGate').classList.remove('hidden');
        if ($('appShell')) $('appShell').classList.add('hidden');
      }
    }
  }

  let _loggingOut = false;
  async function performLogout(ev) {
    if (ev && typeof ev.preventDefault === 'function') ev.preventDefault();
    if (_loggingOut) return;
    _loggingOut = true;

    const btnIds = ['topbarLogoutBtn', 'logoutWebBtn'];
    btnIds.forEach((id) => {
      const el = $(id);
      if (el) {
        el.disabled = true;
        el.style.opacity = '0.6';
      }
    });

    try {
      const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = ctrl ? setTimeout(() => ctrl.abort(), 3000) : null;
      await api('/api/auth/logout', {
        method: 'POST',
        ...(ctrl ? { signal: ctrl.signal } : {}),
      });
      if (timer) clearTimeout(timer);
    } catch (_) {
      // Tetap lanjut logout lokal meskipun jaringan HP / ngrok lambat atau offline
    }

    try {
      if (socket) {
        socket.disconnect();
        socket = null;
      }
    } catch (_) {}

    clearSessionUser();
    try { sessionStorage.clear(); } catch (_) {}
    try {
      document.cookie.split(';').forEach((c) => {
        const eq = c.indexOf('=');
        const name = (eq > -1 ? c.slice(0, eq) : c).trim();
        if (name) {
          document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/`;
        }
      });
    } catch (_) {}

    try {
      const gate = $('authGate');
      if (gate) gate.classList.remove('hidden');
      const shell = $('appShell');
      if (shell) shell.classList.add('hidden');
      const sidebar = $('sidebar');
      if (sidebar) sidebar.classList.remove('open');
      const backdrop = $('sidebarBackdrop');
      if (backdrop) backdrop.classList.remove('show');
    } catch (_) {}

    try {
      location.replace(location.pathname + '?loggedout=' + Date.now());
    } catch (_) {
      location.reload();
    }
  }

  if ($('topbarLogoutBtn')) {
    $('topbarLogoutBtn').addEventListener('click', performLogout);
  }
  if ($('logoutWebBtn')) {
    $('logoutWebBtn').addEventListener('click', performLogout);
  }

  // NAVIGATION
  function switchTab(tabId) {
    document.querySelectorAll('.nav-item').forEach((b) => {
      b.classList.toggle('active', b.dataset.tab === tabId);
    });
    document.querySelectorAll('.tab-panel').forEach((p) => {
      p.classList.toggle('active', p.id === `tab-${tabId}`);
    });
    $('sidebar').classList.remove('open');

    if (tabId === 'apikeys') loadApiKeys();
    if (tabId === 'plugins') loadPlugins();
    if (tabId === 'commands') loadCommands();
    if (tabId === 'users') loadUsers();
    if (tabId === 'logs') loadLogs();
    if (tabId === 'errors') loadErrors();
    if (tabId === 'sessions') loadSessions();
    if (tabId === 'settings') loadSettings();
  }

  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  document.querySelectorAll('[data-goto]').forEach((el) => {
    el.addEventListener('click', () => switchTab(el.dataset.goto));
  });

  $('openSidebarBtn').addEventListener('click', () => $('sidebar').classList.add('open'));
  $('closeSidebarBtn').addEventListener('click', () => $('sidebar').classList.remove('open'));
  $('openProfileModalBtn').addEventListener('click', () => switchTab('settings'));
  $('topbarProfileBtn').addEventListener('click', () => switchTab('settings'));

  // PROFILE UI
  function renderProfile() {
    if (!currentUser) return;
    $('profileRoleTag').textContent = (currentUser.role === 'developer' || ['bertzen', 'bertdev'].includes(String(currentUser.username || '').toLowerCase())) ? 'Dev' : `@${currentUser.username.toLowerCase()}`;
    $('profileDisplayName').textContent = currentUser.username;
    $('profileHandlePill').textContent = `@${currentUser.username.toLowerCase()}`;
    $('profileIdBadge').innerHTML = `<svg class="ui-svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="8" width="18" height="12" rx="3"/><path d="M12 2v6"/><circle cx="12" cy="2" r="1"/><circle cx="8.5" cy="14" r="1"/><circle cx="15.5" cy="14" r="1"/></svg> ID: ${escapeHtml(currentUser.shortId || '753681')}`;
    $('profileBioText').textContent = currentUser.bio
      ? `“${currentUser.bio}”`
      : '“Belum ada bio. Klik Edit Profile untuk menambahkan.”';

    if ($('accNewUsername')) $('accNewUsername').value = currentUser.username;
    if ($('accBio')) $('accBio').value = currentUser.bio || '';
  }

  function applyBotIdentity(bot) {
    if (!bot) return;
    const botName = bot.name || 'ZEN';
    const ownerName = bot.developer || 'Bert';
    const ownerNum = bot.ownerNumber || '6288740494525';
    const botNum = bot.botNumber || '-';

    $('sidebarBotName').textContent = 'ZEN';
    $('sidebarOwnerSub').textContent = `v${bot.version || '1.0.0'} • by Bert`;
    $('topbarBotName').textContent = botName;
    $('heroServerPillText').textContent = `#${botName} Server 1 • ${ownerName}`;
    $('profileOwnerBadge').innerHTML = `<svg class="ui-svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M2 20h20"/><path d="M4 17l2-11 6 5 6-5 2 11z"/></svg> Owner: ${escapeHtml(ownerName)}`;

    $('ownerBotNameTitle').textContent = botName;
    $('ownerDevSubtitle').textContent = ownerName;
    $('ownerDevVal').textContent = ownerName;
    $('ownerNumVal').textContent = ownerNum;
    const ownerBtn = $('ownerNumBtn');
    if (ownerBtn) { ownerBtn.href = `https://wa.me/${String(ownerNum).replace(/[^0-9]/g, '')}`; ownerBtn.title = `WhatsApp: ${ownerNum}`; }
    if ($('ownerBotNumVal')) $('ownerBotNumVal').textContent = botNum;
    if (bot.avatarUrl) refreshAllImages('avatar', bot.avatarUrl);
    if (bot.bannerUrl) refreshAllImages('banner', bot.bannerUrl);
  }

  // WHATSAPP CONNECTION UI
  let isRequestingPairing = false;
  let pairingPollTimer = null;

  const countdownTimers = { qr: null, pairing: null };

  function stopCountdown(kind) {
    if (countdownTimers[kind]) {
      clearInterval(countdownTimers[kind]);
      countdownTimers[kind] = null;
    }
  }

  function startCountdown(kind, seconds = 120) {
    stopCountdown(kind);
    let rem = seconds;
    const update = () => {
      document.querySelectorAll(`[data-cd-label="${kind}"]`).forEach((el) => { el.textContent = `${rem}s`; });
      const pct = Math.max(0, (rem / seconds) * 100);
      document.querySelectorAll(`[data-cd-bar="${kind}"]`).forEach((el) => { el.style.width = `${pct}%`; });
    };
    update();
    countdownTimers[kind] = setInterval(() => {
      rem -= 1;
      if (rem <= 0) {
        rem = 0;
        update();
        stopCountdown(kind);
        return;
      }
      update();
    }, 1000);
  }

  function buildQrProHtml(qrDataUrl) {
    return `
      <div class="connect-pro-wrap">
        <div class="connect-pro-head">
          <span class="connect-pro-title">Pindai Kode QR Ini</span>
          <span class="countdown-pill">◷ <span data-cd-label="qr">120s</span></span>
        </div>
        <div class="countdown-track"><div class="countdown-fill" data-cd-bar="qr"></div></div>
        <div class="qr-frame-pro"><img src="${qrDataUrl}" alt="WhatsApp QR Code" /></div>
        <p class="connect-pro-hint">Buka WhatsApp di ponsel Anda &gt; Perangkat Tertaut &gt; Tautkan Perangkat.</p>
        <div class="connect-pro-status">Scan the QR code.</div>
      </div>`;
  }

  function buildPairingProHtml(code) {
    const clean = String(code || '').trim();
    const tiles = clean.split('').map((ch) =>
      ch === '-' ? '<span class="pair-dash">-</span>' : `<span class="pair-char">${escapeHtml(ch)}</span>`
    ).join('');
    return `
      <div class="connect-pro-wrap">
        <div class="connect-pro-head">
          <span class="connect-pro-title">Masukkan Kode di WhatsApp</span>
          <span class="countdown-pill">◷ <span data-cd-label="pairing">120s</span></span>
        </div>
        <div class="countdown-track"><div class="countdown-fill" data-cd-bar="pairing"></div></div>
        <div class="pair-tiles">${tiles}</div>
        <button type="button" class="btn btn-gray btn-sm js-copy-pair" data-code="${escapeHtml(clean)}">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
          Salin Kode
        </button>
        <p class="connect-pro-hint">Buka WhatsApp di ponsel Anda &gt; Perangkat Tertaut &gt; Tautkan dengan nomor telepon.</p>
        <div class="connect-pro-status">Enter the code on your device.</div>
      </div>`;
  }

  function bindCopyButtons() {
    document.querySelectorAll('.js-copy-pair').forEach((btn) => {
      btn.onclick = async () => {
        const raw = btn.getAttribute('data-code') || '';
        try {
          await navigator.clipboard.writeText(raw.replace(/-/g, ''));
          const orig = btn.innerHTML;
          btn.textContent = '✓ Tersalin!';
          setTimeout(() => { btn.innerHTML = orig; }, 1600);
        } catch (_) {
          alert(`Kode Pairing: ${raw}`);
        }
      };
    });
  }

  function renderConnectionState(conn) {
    if (!conn) return;
    const statusMap = {
      connected: { label: 'Terhubung', dot: 'online' },
      qr_ready: { label: 'Menunggu Scan QR', dot: 'warn' },
      pairing_ready: { label: 'Menunggu Pairing', dot: 'warn' },
      connecting: { label: 'Menghubungkan...', dot: 'warn' },
      disconnected: { label: 'Terputus', dot: 'offline' },
      error: { label: 'Error Koneksi', dot: 'offline' },
    };
    const info = statusMap[conn.status] || statusMap.disconnected;

    $('sidebarWaText').textContent = info.label;
    $('sidebarWaPill').querySelector('.dot').className = `dot ${info.dot}`;

    $('topbarStatusText').textContent = info.label;
    $('topbarStatusChip').querySelector('.dot').className = `dot ${info.dot}`;

    $('instansStatusBadge').textContent = `● ${info.label}`;
    $('instansStatusBadge').className = `status-badge ${conn.status === 'connected' ? 'active' : ''}`;
    $('instansPhone').textContent = conn.user?.id ? conn.user.id.split(':')[0] : (conn.pairingPhone || '-');

    $('ovConnectionBanner').classList.toggle('hidden', conn.status !== 'connected');

    if (conn.qrDataUrl) {
      const qrHtml = buildQrProHtml(conn.qrDataUrl);
      $('ovQrBox').innerHTML = qrHtml;
      $('connQrBox').innerHTML = qrHtml;
      startCountdown('qr', 120);
    } else if (conn.status === 'connected') {
      stopCountdown('qr');
      const okHtml = `<span style="color:#4ade80;font-weight:600;">✓ WhatsApp Terhubung (${escapeHtml(conn.user?.name || 'ZEN')})</span>`;
      $('ovQrBox').innerHTML = okHtml;
      $('connQrBox').innerHTML = okHtml;
    }

    if (conn.pairingCode) {
      isRequestingPairing = false;
      if (pairingPollTimer) { clearInterval(pairingPollTimer); pairingPollTimer = null; }
      const pHtml = buildPairingProHtml(conn.pairingCode);
      $('ovPairingCodeBox').innerHTML = pHtml;
      $('ovPairingCodeBox').classList.remove('hidden');
      $('connPairingResult').innerHTML = pHtml;
      $('connPairingResult').classList.remove('hidden');
      bindCopyButtons();
      startCountdown('pairing', 120);
    } else if (!isRequestingPairing && conn.status !== 'pairing_ready') {
      stopCountdown('pairing');
      $('ovPairingCodeBox').classList.add('hidden');
      $('connPairingResult').classList.add('hidden');
    }
  }

  async function triggerQr() {
    try {
      $('ovQrBox').innerHTML = '<span class="muted">Membuat QR Code...</span>';
      $('connQrBox').innerHTML = '<span class="muted">Membuat QR Code...</span>';
      const res = await api('/api/connection/qr', { method: 'POST' });
      renderConnectionState(res.state);
    } catch (err) {
      alert(err.message);
    }
  }

  async function triggerPairing(phone) {
    if (!phone) return alert('Masukkan nomor WhatsApp terlebih dahulu (contoh: 6288740494525).');
    isRequestingPairing = true;
    if (pairingPollTimer) clearInterval(pairingPollTimer);
    $('ovPairingCodeBox').textContent = 'MEMBUAT KODE...';
    $('ovPairingCodeBox').classList.remove('hidden');
    $('connPairingResult').textContent = 'MEMBUAT KODE...';
    $('connPairingResult').classList.remove('hidden');

    pairingPollTimer = setInterval(async () => {
      try {
        const ov = await api('/api/overview');
        if (ov?.connection?.pairingCode) {
          renderConnectionState(ov.connection);
        }
      } catch (_) {}
    }, 1200);

    try {
      const res = await api('/api/connection/pairing', {
        method: 'POST',
        body: JSON.stringify({ phoneNumber: phone }),
      });
      const code = res.pairingCode || res.state?.pairingCode;
      if (!code) {
        throw new Error('Kode pairing belum diterima dari server. Silakan klik Buat Kode lagi.');
      }
      renderConnectionState({ ...(res.state || {}), status: 'pairing_ready', pairingCode: code });
    } catch (err) {
      isRequestingPairing = false;
      if (pairingPollTimer) { clearInterval(pairingPollTimer); pairingPollTimer = null; }
      $('ovPairingCodeBox').classList.add('hidden');
      $('connPairingResult').classList.add('hidden');
      alert(err.message);
    }
  }

  $('ovStartQrBtn').addEventListener('click', triggerQr);
  $('connQrBtn').addEventListener('click', triggerQr);

  $('ovPairingBtn').addEventListener('click', () => triggerPairing($('ovPairingPhone').value.trim()));
  $('connPairingBtn').addEventListener('click', () => triggerPairing($('connPairingPhone').value.trim()));

  $('ovStopBtn').addEventListener('click', async () => {
    const res = await api('/api/connection/stop', { method: 'POST' });
    renderConnectionState(res.state);
  });

  if ($('ovRestartBtn')) {
    $('ovRestartBtn').addEventListener('click', async () => {
      const btn = $('ovRestartBtn');
      const prevText = btn.textContent;
      btn.disabled = true;
      btn.textContent = '↻ Restarting...';
      try {
        const res = await api('/api/connection/reconnect', { method: 'POST' });
        renderConnectionState(res.state);
      } catch (err) {
        alert('Gagal restart bot: ' + err.message);
      } finally {
        btn.disabled = false;
        btn.textContent = prevText;
      }
    });
  }

  $('connReconnectBtn').addEventListener('click', async () => {
    const res = await api('/api/connection/reconnect', { method: 'POST' });
    renderConnectionState(res.state);
  });

  const handleLogoutWa = async () => {
    if (!confirm('Putuskan & hapus sesi WhatsApp saat ini?')) return;
    const res = await api('/api/connection/logout', { method: 'POST' });
    renderConnectionState(res.state);
  };
  $('ovLogoutBtn').addEventListener('click', handleLogoutWa);
  $('connLogoutBtn').addEventListener('click', handleLogoutWa);

  // OVERVIEW DATA
  async function loadOverview() {
    try {
      const data = await api('/api/overview');
      applyBotIdentity(data.bot);
      renderConnectionState(data.connection);

      if (!data.connection?.user?.id && data.bot?.botNumber) {
        $('instansPhone').textContent = data.bot.botNumber;
      }

      $('statCmdExec').textContent = data.summary.totalCommandsExecuted || 0;
      $('statCmdSub').textContent = `${data.summary.totalPlugins || 0} plugin aktif`;
      $('statMsgRecv').textContent = data.summary.totalMessagesReceived || 0;
      $('statUptimeSub').textContent = `Uptime: ${data.runtime.uptime}`;
      $('statTotalUsers').textContent = data.summary.totalUsers || 0;
      $('statPremUsers').textContent = `${data.summary.premiumUsers || 0} Premium →`;
      $('statTotalGroups').textContent = data.summary.totalGroups || 0;
      $('statTotalChats').textContent = `${data.summary.totalChats || 0} Total Chat →`;
      $('statTotalCmds').textContent = data.summary.totalCommands || 0;
      $('statTotalCats').textContent = `${data.summary.totalCategories || 0} Kategori →`;
      $('statActiveApis').textContent = data.summary.activeApis || 0;

      $('instansMsgCount').textContent = data.summary.totalMessagesReceived || 0;
      $('instansUptime').textContent = data.runtime.uptime;
      $('instansMode').textContent = String(data.bot.mode || 'public').toUpperCase();

      // Leaderboards
      $('topUsersList').innerHTML = (data.topUsers || []).length
        ? data.topUsers
            .map(
              (u, i) => `
          <div class="lb-row">
            <div class="lb-left">
              <span class="lb-rank">${String(i + 1).padStart(2, '0')}</span>
              <div><strong>${escapeHtml(u.name)}</strong><div class="muted">${escapeHtml(u.id)}</div></div>
            </div>
            <span class="pill-tag">${u.commandCount} cmd</span>
          </div>`
            )
            .join('')
        : '<p class="muted">Belum ada aktivitas pengguna.</p>';

      $('topRanksList').innerHTML = (data.topRanks || []).length
        ? data.topRanks
            .map(
              (u, i) => `
          <div class="lb-row">
            <div class="lb-left">
              <span class="lb-rank">${String(i + 1).padStart(2, '0')}</span>
              <div><strong>${escapeHtml(u.name)}</strong><div class="muted">Level ${u.level}</div></div>
            </div>
            <span class="pill-tag">${u.points} poin</span>
          </div>`
            )
            .join('')
        : '<p class="muted">Belum ada data peringkat.</p>';

      // Connection History
      $('connHistoryList').innerHTML = (data.connectionHistory || [])
        .slice(0, 10)
        .map(
          (h) =>
            `<div class="console-line">[${escapeHtml(h.timestamp.slice(11, 19))}] <strong>${escapeHtml(h.status)}</strong> ${escapeHtml(h.detail)}</div>`
        )
        .join('');

      // Chart + fallback bars when Chart.js belum termuat / belum ada data
      const topList = Array.isArray(data.topCommands) ? data.topCommands : [];
      const canvasEl = $('topCommandsChart');
      const wrapEl = canvasEl ? canvasEl.parentElement : null;
      if (wrapEl) {
        let fb = wrapEl.querySelector('.zen-topcmd-fallback');
        if (typeof Chart === 'undefined' || !topList.length) {
          if (canvasEl) canvasEl.style.display = 'none';
          if (!fb) {
            fb = document.createElement('div');
            fb.className = 'zen-topcmd-fallback';
            wrapEl.appendChild(fb);
          }
          if (!topList.length) {
            fb.innerHTML = '<p class="muted" style="text-align:center;padding:28px 12px;">Belum ada statistik command. Hubungkan bot untuk melihat grafik aktivitas real-time.</p>';
          } else {
            const maxV = Math.max(...topList.map((c) => c.count || 0), 1);
            fb.innerHTML = topList.slice(0, 8).map((c) => {
              const pct = Math.max(6, Math.round(((c.count || 0) / maxV) * 100));
              return `<div class="zen-bar-row"><span class="zen-bar-lbl">.${escapeHtml(c.name)}</span><div class="zen-bar-track"><div class="zen-bar-fill" style="width:${pct}%"></div></div><span class="zen-bar-val">${c.count || 0}</span></div>`;
            }).join('');
          }
        } else {
          if (fb) fb.remove();
          if (canvasEl) canvasEl.style.display = '';
          const labels = topList.map((c) => `.${c.name}`);
          const values = topList.map((c) => c.count);
          const ctx = canvasEl.getContext('2d');
          if (topChart) topChart.destroy();
          const isLight = document.documentElement.dataset.zenMood === 'light';
          topChart = new Chart(ctx, {
            type: 'bar',
            data: {
              labels,
              datasets: [
                {
                  label: 'Jumlah Eksekusi',
                  data: values,
                  backgroundColor: isLight ? 'rgba(37, 99, 235, 0.82)' : 'rgba(96, 165, 250, 0.88)',
                  borderRadius: 6,
                },
              ],
            },
            options: {
              responsive: true,
              maintainAspectRatio: false,
              plugins: { legend: { display: false } },
              scales: {
                x: { ticks: { color: isLight ? '#334155' : '#9ca3af' }, grid: { display: false } },
                y: { ticks: { color: isLight ? '#334155' : '#9ca3af' }, grid: { color: isLight ? 'rgba(15,23,42,0.08)' : 'rgba(255,255,255,0.06)' } },
              },
            },
          });
        }
      }
    } catch (_) {}
  }

  // API KEYS
  async function loadApiKeys() {
    const data = await api('/api/apikeys');
    $('apiKeysList').innerHTML = data.providers
      .map(
        (p) => `
      <div class="api-item">
        <div class="api-item-head">
          <strong>${escapeHtml(p.name)}</strong>
          <span class="status-badge ${p.active ? 'active' : ''}">${p.active ? 'Aktif' : 'Belum Diisi'}</span>
        </div>
        <div class="muted">${escapeHtml(p.howToGet || p.description || '')}</div>
        <input type="password" id="api-input-${p.id}" placeholder="${p.active ? `Terpasang (${escapeHtml(p.maskedKey)}) — isi baru untuk mengganti` : `Masukkan API Key ${escapeHtml(p.name)}...`}" value="" />
        <div class="control-btn-row" style="margin:0;">
          <button class="btn btn-primary btn-xs" onclick="window.__saveApiKey('${p.id}')">Simpan</button>
          <button class="btn btn-outline btn-xs" onclick="window.__validateApiKey('${p.id}')">Cek Validitas</button>
        </div>
      </div>`
      )
      .join('');
  }

  window.__saveApiKey = async (id) => {
    const val = $(`api-input-${id}`).value.trim();
    if (!val) {
      alert('Masukkan API Key terlebih dahulu sebelum klik Simpan.');
      return;
    }
    await api('/api/apikeys', { method: 'POST', body: JSON.stringify({ id, value: val }) });
    alert('API Key berhasil disimpan!');
    loadApiKeys();
  };

  window.__validateApiKey = async (id) => {
    const val = $(`api-input-${id}`).value.trim();
    if (val) {
      await api('/api/apikeys', { method: 'POST', body: JSON.stringify({ id, value: val }) });
    }
    const res = await api('/api/apikeys/validate', { method: 'POST', body: JSON.stringify({ id }) });
    alert(res.message || (res.ok ? 'API Key Valid!' : 'API Key Tidak Valid'));
    if (val) loadApiKeys();
  };

  // PLUGINS
  async function loadPlugins() {
    const data = await api('/api/plugins');
    $('pluginsList').innerHTML = `
      <table>
        <thead><tr><th>Plugin</th><th>Kategori</th><th>Fitur</th><th>Status</th><th>Aksi</th></tr></thead>
        <tbody>
          ${data.plugins
            .map(
              (p) => `
            <tr>
              <td><strong>${escapeHtml(p.name)}</strong><div class="muted">${escapeHtml(p.description)}</div></td>
              <td>${escapeHtml(p.category)}</td>
              <td>${p.commandCount || 0}</td>
              <td><span class="status-badge ${p.enabled ? 'active' : ''}">${p.enabled ? 'Aktif' : 'Nonaktif'}</span></td>
              <td><button class="btn btn-outline btn-xs" onclick="window.__togglePlugin('${p.id}', ${!p.enabled})">${p.enabled ? 'Nonaktifkan' : 'Aktifkan'}</button></td>
            </tr>`
            )
            .join('')}
        </tbody>
      </table>`;
  }

  window.__togglePlugin = async (pluginId, enabled) => {
    await api('/api/plugins/toggle', { method: 'POST', body: JSON.stringify({ pluginId, enabled }) });
    loadPlugins();
  };

  $('reloadPluginsBtn').addEventListener('click', async () => {
    await api('/api/plugins/reload', { method: 'POST' });
    loadPlugins();
  });

  // COMMANDS
  async function loadCommands() {
    const [cmdData, plugData] = await Promise.all([api('/api/commands'), api('/api/plugins')]);
    allCommandsCache = cmdData.commands || [];
    $('cmdTotalBadge').textContent = `${allCommandsCache.length} Commands`;

    const sel = $('cmdCategorySelect');
    const prev = sel.value;
    sel.innerHTML = '<option value="">Semua Kategori</option>' +
      (plugData.categories || [])
        .map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)} (${c.count})</option>`)
        .join('');
    sel.value = prev;
    renderCommandsTable();
  }

  function renderCommandsTable() {
    const q = $('cmdSearchInput').value.toLowerCase();
    const cat = $('cmdCategorySelect').value;
    const filtered = allCommandsCache.filter(
      (c) => (!cat || c.category === cat) && (!q || c.name.includes(q) || c.description.toLowerCase().includes(q))
    );
    $('commandsList').innerHTML = `
      <table>
        <thead><tr><th>Command</th><th>Kategori</th><th>Penggunaan</th><th>Status</th><th>Aksi</th></tr></thead>
        <tbody>
          ${filtered
            .slice(0, 150)
            .map(
              (c) => `
            <tr>
              <td><code>.${escapeHtml(c.name)}</code><div class="muted">${escapeHtml(c.description)}</div></td>
              <td>${escapeHtml(c.category)}</td>
              <td>${c.usageCount || 0}x</td>
              <td><span class="status-badge ${c.enabled ? 'active' : ''}">${c.enabled ? 'Aktif' : 'Mati'}</span></td>
              <td><button class="btn btn-outline btn-xs" onclick="window.__toggleCmd('${c.name}', ${!c.enabled})">${c.enabled ? 'Matikan' : 'Aktifkan'}</button></td>
            </tr>`
            )
            .join('')}
        </tbody>
      </table>`;
  }

  $('cmdSearchInput').addEventListener('input', renderCommandsTable);
  $('cmdCategorySelect').addEventListener('change', renderCommandsTable);

  window.__toggleCmd = async (name, enabled) => {
    await api('/api/commands/toggle', { method: 'POST', body: JSON.stringify({ name, enabled }) });
    loadCommands();
  };

  // USERS
  async function loadUsers() {
    const data = await api('/api/users');
    $('usersTableWrap').innerHTML = `
      <table>
        <thead><tr><th>Nama</th><th>Nomor/ID</th><th>Level</th><th>Poin</th><th>Command</th><th>Status</th></tr></thead>
        <tbody>
          ${(data.users || [])
            .map(
              (u) => `
            <tr>
              <td><strong>${escapeHtml(u.name)}</strong></td>
              <td><code>${escapeHtml(u.id)}</code></td>
              <td>Lv.${u.level || 1}</td>
              <td>${u.points || 0}</td>
              <td>${u.commandCount || 0}</td>
              <td>${u.isPremium ? '<span class="status-badge active">Premium</span>' : 'Reguler'}</td>
            </tr>`
            )
            .join('')}
        </tbody>
      </table>`;
  }

  // LOGS
  function appendConsoleLine(containerId, entry, isErr = false) {
    const box = $(containerId);
    if (!box) return;
    const div = document.createElement('div');
    div.className = `console-line ${isErr || entry.level === 'ERROR' ? 'err' : entry.level === 'WARN' ? 'warn' : ''}`;
    div.textContent = `[${entry.timestamp?.slice(11, 19) || '--:--:--'}] [${entry.scope || 'BOT'}] ${entry.message || ''}`;
    box.appendChild(div);
    if (box.children.length > 200) box.removeChild(box.firstChild);
    box.scrollTop = box.scrollHeight;
  }

  async function loadLogs() {
    const data = await api('/api/logs');
    $('ovConsoleBody').innerHTML = '<div class="console-line console-welcome">Welcome to ZenBot Console!</div>';
    $('fullLogsBox').innerHTML = '<div class="console-line console-welcome">Welcome to ZenBot Console!</div>';
    for (const l of (data.logs || []).slice(-80)) {
      appendConsoleLine('ovConsoleBody', l);
      appendConsoleLine('fullLogsBox', l);
    }
  }

  async function loadErrors() {
    const data = await api('/api/errors');
    $('errorLogsBox').innerHTML = '';
    for (const l of data.errors || []) {
      appendConsoleLine('errorLogsBox', l, true);
    }
  }

  $('clearLogsBtn').addEventListener('click', async () => {
    await api('/api/logs/clear', { method: 'POST' });
    $('ovConsoleBody').innerHTML = '<div class="console-line console-welcome">Welcome to ZenBot Console!</div>';
    $('fullLogsBox').innerHTML = '<div class="console-line console-welcome">Welcome to ZenBot Console!</div>';
  });

  // SESSIONS
  async function loadSessions() {
    const data = await api('/api/sessions');
    $('sessionsList').innerHTML = data.files?.length
      ? `<table><thead><tr><th>Nama File</th><th>Ukuran</th><th>Diubah</th></tr></thead><tbody>
          ${data.files.map((f) => `<tr><td><code>${escapeHtml(f.name)}</code></td><td>${f.size} B</td><td>${escapeHtml(f.modified)}</td></tr>`).join('')}
        </tbody></table>`
      : '<p class="muted">Belum ada file sesi tersimpan.</p>';
  }

  $('clearSessionBtn').addEventListener('click', async () => {
    if (!confirm('Hapus semua file sesi WhatsApp?')) return;
    await api('/api/sessions/clear', { method: 'POST' });
    loadSessions();
    loadOverview();
  });

  // BACKUP & RESTORE
  $('downloadBackupBtn').addEventListener('click', () => {
    window.location.href = '/api/backup';
  });

  $('restoreBackupBtn').addEventListener('click', async () => {
    const file = $('restoreFileInput').files[0];
    if (!file) return alert('Pilih file JSON backup terlebih dahulu.');
    try {
      const text = await file.text();
      const json = JSON.parse(text);
      const res = await api('/api/restore', { method: 'POST', body: JSON.stringify(json) });
      $('restoreStatus').textContent = `✓ ${res.message}`;
      loadOverview();
    } catch (err) {
      $('restoreStatus').textContent = `✖ Gagal restore: ${err.message}`;
    }
  });

  // BROADCAST / JPM
  $('bcSendBtn').addEventListener('click', async () => {
    const message = $('bcMessage').value.trim();
    const target = $('bcTarget').value;
    if (!message) return alert('Isi pesan broadcast wajib diisi.');
    try {
      $('bcStatus').textContent = 'Mengirim broadcast...';
      const res = await api('/api/broadcast', { method: 'POST', body: JSON.stringify({ message, target }) });
      $('bcStatus').textContent = `✓ Terkirim ke ${res.sent} dari ${res.total} target.`;
    } catch (err) {
      $('bcStatus').textContent = `✖ ${err.message}`;
    }
  });

  // SETTINGS & ACCOUNT
  async function loadSettings() {
    const data = await api('/api/settings');
    const s = data.settings || {};
    $('setBotName').value = s.botName || 'ZEN';
    $('setOwnerName').value = s.ownerName || 'Bert';
    $('setBotNumber').value = s.botNumber || '';
    $('setOwnerNumber').value = s.ownerNumber || '6288740494525';
    $('setPrefix').value = s.prefix || '.';
    $('setMode').value = s.mode || 'public';
    $('setAutoRead').checked = Boolean(s.autoRead);
    $('setAutoReconnect').checked = Boolean(s.autoReconnect);
    renderProfile();
  }

  $('botSettingsForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('/api/settings', {
        method: 'POST',
        body: JSON.stringify({
          botName: $('setBotName').value.trim() || 'ZEN',
          ownerName: $('setOwnerName').value.trim() || 'Bert',
          botNumber: $('setBotNumber').value.trim(),
          ownerNumber: $('setOwnerNumber').value.trim(),
          prefix: $('setPrefix').value.trim() || '.',
          mode: $('setMode').value,
          autoRead: $('setAutoRead').checked,
          autoReconnect: $('setAutoReconnect').checked,
        }),
      });
      $('settingsStatus').textContent = '✓ Pengaturan bot & identitas owner berhasil disimpan.';
      loadOverview();
    } catch (err) {
      $('settingsStatus').textContent = `✖ ${err.message}`;
    }
  });

  $('accountUpdateForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const _npw = $('accNewPassword').value;
    if (_npw && !(_npw.length >= 6 && /[a-z]/.test(_npw) && /[A-Z]/.test(_npw) && /[^A-Za-z0-9]/.test(_npw))) {
      $('accountStatus').textContent = '✖ Password baru minimal 6 karakter dan wajib mengandung huruf kecil, huruf besar, serta simbol.';
      return;
    }
    try {
      const res = await api('/api/auth/update', {
        method: 'POST',
        body: JSON.stringify({
          newUsername: $('accNewUsername').value.trim(),
          bio: $('accBio').value.trim(),
          newPassword: $('accNewPassword').value,
          currentPassword: $('accCurrentPassword').value,
        }),
      });
      currentUser = res.user;
      try {
        if (currentUser?.username) localStorage.setItem('zen_last_username', currentUser.username);
      } catch (_) {}
      renderProfile();
      $('accNewPassword').value = '';
      $('accCurrentPassword').value = '';
      $('accountStatus').textContent = '✓ Akun & profil berhasil diperbarui.';
    } catch (err) {
      $('accountStatus').textContent = `✖ ${err.message}`;
    }
  });

  // SOCKET.IO REAL-TIME
  function initSocket() {
    socket = io(API_BASE, { withCredentials: true, extraHeaders: { 'ngrok-skip-browser-warning': 'true' } });
    socket.on('wa:status', (st) => renderConnectionState(st));
    socket.on('wa:qr', (qrDataUrl) => renderConnectionState({ status: 'qr_ready', qrDataUrl }));
    socket.on('wa:pairing', (payload) =>
      renderConnectionState({ status: 'pairing_ready', pairingCode: payload.code, pairingPhone: payload.phone })
    );
    socket.on('bot:log', (entry) => {
      appendConsoleLine('ovConsoleBody', entry);
      appendConsoleLine('fullLogsBox', entry);
    });
    socket.on('bot:error', (entry) => appendConsoleLine('errorLogsBox', entry, true));
    let _cmdOverviewTimer = null;
    socket.on('bot:command', () => {
      if (document.hidden || _cmdOverviewTimer) return;
      _cmdOverviewTimer = setTimeout(() => {
        _cmdOverviewTimer = null;
        if (!document.hidden) loadOverview();
      }, 1500);
    });
  }

  function enterDashboard() {
    $('authGate').classList.add('hidden');
    $('appShell').classList.remove('hidden');
    renderProfile();
    loadOverview();
    loadLogs();
    initSocket();
    if (overviewTimer) clearInterval(overviewTimer);
    overviewTimer = setInterval(() => { if (!document.hidden) loadOverview(); }, 15000);
  }


  // TOAST NOTIFICATION HELPER (fix ReferenceError on reset/upload)
  let _toastTimer = null;
  function toast(msg, isError = false) {
    let el = document.getElementById('zenToast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'zenToast';
      el.className = 'zen-toast';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.toggle('error', !!isError);
    el.classList.add('show');
    if (_toastTimer) clearTimeout(_toastTimer);
    _toastTimer = setTimeout(() => el.classList.remove('show'), 3200);
  }

  // UPLOAD / GANTI FOTO AVATAR & BANNER (ngrok-safe + Vercel relative fallback)
  const _blobCache = { avatar: null, banner: null };
  const _lastAssetUrl = { avatar: '', banner: '' };

  function resolveAssetUrl(url, fallbackLocal) {
    const raw = String(url || '').trim();
    if (!raw) return fallbackLocal;
    if (/^(data:|blob:|https?:\/\/)/i.test(raw)) return raw;
    if (raw.startsWith('/default-avatar.jpg')) return raw;
    if (raw.startsWith('/assets/zen-banner.png')) {
      return '/assets/zen-banner.png';
    }
    if (raw.startsWith('/assets/dashboard-avatar.png')) {
      return `${API_BASE}${raw}`;
    }
    return raw.startsWith('/') ? `${API_BASE}${raw}` : raw;
  }

  function applyImgSrc(type, src, fallbackLocal) {
    const selector = type === 'avatar'
      ? 'img[data-zen-img="avatar"], img[src*="/default-avatar.jpg"], img[src*="/assets/dashboard-avatar.png"]'
      : 'img[data-zen-img="banner"], img[src*="/assets/zen-banner.png"]';
    document.querySelectorAll(selector).forEach((img) => {
      img.onerror = () => {
        img.onerror = null;
        img.src = fallbackLocal;
      };
      img.src = src;
    });
  }

  async function refreshAllImages(type, newUrl) {
    const fallbackLocal = type === 'avatar' ? '/default-avatar.jpg' : '/assets/zen-banner.png';
    const targetUrl = resolveAssetUrl(newUrl, fallbackLocal);
    if (!targetUrl || targetUrl === _lastAssetUrl[type]) return;
    _lastAssetUrl[type] = targetUrl;

    // Langsung pakai untuk data:, blob:, atau file lokal Vercel
    if (/^(data:|blob:)/i.test(targetUrl) || targetUrl.startsWith('/')) {
      applyImgSrc(type, targetUrl, fallbackLocal);
      return;
    }

    // Jika URL berasal dari backend ngrok, fetch dengan header skip-warning agar tidak muncul gambar pecah
    if (targetUrl.startsWith(API_BASE)) {
      try {
        const res = await fetch(targetUrl, {
          credentials: 'include',
          headers: { 'ngrok-skip-browser-warning': 'true' },
        });
        const ct = (res.headers.get('content-type') || '').toLowerCase();
        if (!res.ok || !ct.startsWith('image/')) {
          throw new Error(`HTTP ${res.status} / ${ct}`);
        }
        const blob = await res.blob();
        const objUrl = URL.createObjectURL(blob);
        if (_blobCache[type]) {
          try { URL.revokeObjectURL(_blobCache[type]); } catch (_) {}
        }
        _blobCache[type] = objUrl;
        applyImgSrc(type, objUrl, fallbackLocal);
      } catch (_) {
        // Fallback aman ke gambar lokal yang pasti ada di Vercel
        applyImgSrc(type, fallbackLocal, fallbackLocal);
      }
      return;
    }

    applyImgSrc(type, targetUrl, fallbackLocal);
  }

  function compressImageIfNeeded(file, maxDim = 1080, quality = 0.88) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
      reader.onload = () => {
        const rawDataUrl = String(reader.result || '');
        // Jika ukuran <= 1.2 MB, langsung kirim asli agar super cepat & tajam
        if (file.size <= 1.2 * 1024 * 1024) return resolve(rawDataUrl);
        const img = new Image();
        img.onerror = () => resolve(rawDataUrl);
        img.onload = () => {
          const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', quality));
        };
        img.src = rawDataUrl;
      };
      reader.readAsDataURL(file);
    });
  }

  async function handleAssetUpload(type, inputId) {
    const file = $(inputId)?.files?.[0];
    if (!file) return alert('Pilih file gambar (.png, .jpg, .webp) terlebih dahulu.');
    if (file.size > 12 * 1024 * 1024) {
      return toast('Ukuran gambar terlalu besar (maks 12 MB).', true);
    }
    const statusEl = $('photoUploadStatus');
    try {
      if (statusEl) statusEl.textContent = 'Memproses & mengunggah foto...';
      const dataUrl = await compressImageIfNeeded(file, type === 'avatar' ? 960 : 1440, 0.88);
      const res = await api('/api/assets/upload', {
        method: 'POST',
        body: JSON.stringify({ type, dataUrl }),
      });
      // Tampilkan preview langsung dari dataUrl agar instan & bebas bug ngrok
      _lastAssetUrl[type] = '';
      applyImgSrc(type, dataUrl, type === 'avatar' ? '/default-avatar.jpg' : '/assets/zen-banner.png');
      if (res?.url) _lastAssetUrl[type] = resolveAssetUrl(res.url, '');
      if (statusEl) statusEl.textContent = `✓ Foto ${type === 'avatar' ? 'profil bot' : 'banner'} berhasil diganti!`;
      toast(`Foto ${type === 'avatar' ? 'profil bot' : 'banner'} berhasil diganti!`);
    } catch (err) {
      if (statusEl) statusEl.textContent = `✖ ${err.message || 'Gagal mengunggah foto.'}`;
      toast(err.message || 'Gagal mengunggah foto.', true);
    }
  }

  if ($('uploadAvatarBtn')) {
    $('uploadAvatarBtn').addEventListener('click', () => handleAssetUpload('avatar', 'uploadAvatarInput'));
  }
  if ($('resetAvatarBtn')) {
    $('resetAvatarBtn').addEventListener('click', async () => {
      try {
        const res = await api('/api/owner/reset-avatar', { method: 'POST' });
        refreshAllImages('avatar', res.url || '/default-avatar.jpg');
        if ($('photoUploadStatus')) $('photoUploadStatus').textContent = '✓ Foto profil dikembalikan ke PP default!';
        toast('Foto profil dikembalikan ke PP default');
      } catch (err) {
        toast(err.message || 'Gagal mereset foto profil', true);
      }
    });
  }
  if ($('uploadBannerBtn')) {
    $('uploadBannerBtn').addEventListener('click', () => handleAssetUpload('banner', 'uploadBannerInput'));
  }
  if ($('resetBannerBtn')) {
    $('resetBannerBtn').addEventListener('click', async () => {
      try {
        await api('/api/owner/reset-banner', { method: 'POST' });
        _lastAssetUrl.banner = '';
        applyImgSrc('banner', '/assets/zen-banner.png?v=' + Date.now(), '/assets/zen-banner.png');
        if ($('photoUploadStatus')) $('photoUploadStatus').textContent = '✓ Banner dikembalikan ke bawaan default!';
        toast('Banner dikembalikan ke bawaan default!');
      } catch (err) {
        toast(err.message || 'Gagal mereset banner', true);
      }
    });
  }

  checkAuth();
})();

// Ensure Top Commands & Leaderboard never appear blank when backend is Offline / initial load
(function ensureOverviewEmptyStates() {
  function fill() {
    const tu = document.getElementById('topUsersList');
    if (tu && !tu.innerHTML.trim()) tu.innerHTML = '<p class="muted" style="padding:8px 0;">Belum ada aktivitas pengguna (hubungkan bot).</p>';
    const tr = document.getElementById('topRanksList');
    if (tr && !tr.innerHTML.trim()) tr.innerHTML = '<p class="muted" style="padding:8px 0;">Belum ada data peringkat (hubungkan bot).</p>';
    const cv = document.getElementById('topCommandsChart');
    if (cv && cv.parentElement && !cv.parentElement.querySelector('.zen-topcmd-fallback') && !cv._zenHasChart) {
      if (typeof Chart === 'undefined' || (!window.__zenTopChartReady)) {
        cv.style.display = 'none';
        const fb = document.createElement('div');
        fb.className = 'zen-topcmd-fallback';
        fb.innerHTML = '<p class="muted" style="text-align:center;padding:24px 12px;">Belum ada statistik command (menunggu bot online).</p>';
        cv.parentElement.appendChild(fb);
      }
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(fill, 400));
  else setTimeout(fill, 400);
})();
