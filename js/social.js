/**
 * ZEN Dashboard Community Hub: Chat Global, Cek Profil & DM Pribadi
 * Safe HTML escaping, mobile-first, Socket.IO real-time + polling fallback
 * POWERED BY BERTDEV
 */
(() => {
  const API_BASE = 'https://hardening-sanitizer-yearbook.ngrok-free.dev';
  let me = null;
  let activeSub = 'global';
  let activeDmPartner = null;
  let globalMessages = [];
  let dmMessages = [];
  let socialSocket = null;
  let pollTimer = null;

  const $ = (id) => document.getElementById(id);

  function esc(str) {
    return String(str || '').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]));
  }

  function fmtTime(ts) {
    try {
      const d = new Date(ts || Date.now());
      return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    } catch (_) {
      return '';
    }
  }

  async function api(url, opts = {}) {
    const res = await fetch(`${API_BASE}${url}`, {
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'ngrok-skip-browser-warning': 'true',
        ...(opts.headers || {}),
      },
      ...opts,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || `HTTP ${res.status}`);
    return data;
  }

  function showNotice(msg, isError = false) {
    const el = $('socialStatus');
    if (!el) return;
    el.textContent = msg;
    el.style.color = isError ? '#f87171' : '#a78bfa';
    setTimeout(() => { if (el.textContent === msg) el.textContent = ''; }, 3000);
  }

  function isDevUser(u) {
    return u?.role === 'developer' || ['bertzen', 'bertdev'].includes(String(u?.username || '').toLowerCase());
  }

  function renderBadge(tag, role) {
    const dev = role === 'developer' || tag === 'Dev';
    return dev
      ? `<span class="soc-badge dev">Dev</span>`
      : `<span class="soc-badge">Member</span>`;
  }

  // ---- AUTH & SOCKET ----
  async function ensureMe() {
    try {
      const st = await api('/api/auth/status');
      if (st.authenticated && st.user) {
        me = st.user;
        connectSocket();
        return true;
      }
    } catch (_) {}
    return false;
  }

  function connectSocket() {
    if (socialSocket || typeof io !== 'function') return;
    try {
      socialSocket = io(API_BASE, {
        withCredentials: true,
        extraHeaders: { 'ngrok-skip-browser-warning': 'true' },
      });
      socialSocket.on('social:global', (msg) => {
        if (!msg || globalMessages.some((m) => m.id === msg.id)) return;
        globalMessages.push(msg);
        renderGlobal();
      });
      socialSocket.on('social:global:del', ({ id }) => {
        globalMessages = globalMessages.filter((m) => m.id !== id);
        renderGlobal();
      });
      socialSocket.on('social:dm', ({ message }) => {
        if (!message) return;
        if (
          activeDmPartner &&
          (message.fromId === activeDmPartner.id || message.toId === activeDmPartner.id)
        ) {
          if (!dmMessages.some((m) => m.id === message.id)) {
            dmMessages.push(message);
            renderDmChat();
          }
        }
        loadDmThreads();
      });
    } catch (_) {}
  }

  // ---- GLOBAL CHAT ----
  function renderGlobal() {
    const box = $('socialGlobalList');
    if (!box) return;
    if (!globalMessages.length) {
      box.innerHTML = `<div class="soc-empty">Belum ada pesan di Chat Global. Mulai sapa sekarang!</div>`;
      return;
    }
    const iAmDev = isDevUser(me);
    box.innerHTML = globalMessages
      .map((m) => {
        const mine = me && m.userId === me.id;
        return `
          <div class="soc-msg ${mine ? 'mine' : ''}">
            <div class="soc-msg-head">
              <button type="button" class="soc-user-link" data-profile="${esc(m.userId)}">
                <strong>${esc(m.username)}</strong>
                ${renderBadge(m.tag, m.role)}
              </button>
              <span class="soc-time">${fmtTime(m.ts)}</span>
              ${iAmDev ? `<button type="button" class="soc-del-btn" data-del-global="${esc(m.id)}" title="Hapus">×</button>` : ''}
            </div>
            <div class="soc-msg-text">${esc(m.text)}</div>
          </div>
        `;
      })
      .join('');
    box.scrollTop = box.scrollHeight;
  }

  async function loadGlobal() {
    try {
      const res = await api('/api/social/global');
      globalMessages = res.messages || [];
      renderGlobal();
    } catch (e) {
      showNotice(e.message, true);
    }
  }

  async function sendGlobal() {
    const inp = $('socialGlobalInput');
    const text = (inp?.value || '').trim();
    if (!text) return;
    inp.value = '';
    try {
      const res = await api('/api/social/global', {
        method: 'POST',
        body: JSON.stringify({ text }),
      });
      if (res.message && !globalMessages.some((m) => m.id === res.message.id)) {
        globalMessages.push(res.message);
        renderGlobal();
      }
    } catch (e) {
      showNotice(e.message, true);
      inp.value = text;
    }
  }

  // ---- CARI USER / ID ----
  async function loadUsers(q = '') {
    const box = $('socialUsersList');
    if (!box) return;
    const query = String(q || '').trim();
    if (!query) {
      box.innerHTML = `<div class="soc-empty">Ketik username atau ID untuk mencari pengguna.</div>`;
      return;
    }
    try {
      const res = await api(`/api/social/users?q=${encodeURIComponent(query)}`);
      const users = res.users || [];
      if (!users.length) {
        box.innerHTML = `<div class="soc-empty">Pengguna tidak ditemukan.</div>`;
        return;
      }
      box.innerHTML = users
        .map((u) => {
          const self = me && u.id === me.id;
          const initial = esc((u.username || 'Z').charAt(0).toUpperCase());
          return `
            <div class="soc-user-card" data-profile="${esc(u.id)}" role="button" tabindex="0">
              <div class="soc-user-left">
                <div class="soc-mini-av">${initial}</div>
                <div class="soc-user-meta">
                  <div class="soc-user-title">
                    <strong>${esc(u.username)}</strong>
                    ${renderBadge(u.tag, u.role)}
                    ${self ? '<span class="soc-self">Kamu</span>' : ''}
                  </div>
                  <div class="soc-user-sub">ID: ${esc(u.shortId)}${u.bio ? ` • ${esc(u.bio)}` : ''}</div>
                </div>
              </div>
              <div class="soc-user-actions">
                ${!self ? `<button type="button" class="btn btn-primary btn-sm" data-dm-start="${esc(u.id)}">DM</button>` : `<span class="soc-tap-hint">Cek</span>`}
              </div>
            </div>
          `;
        })
        .join('');
    } catch (e) {
      box.innerHTML = `<div class="soc-empty">${esc(e.message)}</div>`;
    }
  }

  async function openProfile(idOrName) {
    try {
      const res = await api(`/api/social/profile/${encodeURIComponent(idOrName)}`);
      const u = res.user;
      if (!u) return;
      if ($('spAvatar')) $('spAvatar').textContent = String(u.username || 'Z').charAt(0).toUpperCase();
      $('spName').textContent = u.username;
      $('spBadge').innerHTML = renderBadge(u.tag, u.role);
      if ($('spHandle')) $('spHandle').textContent = `@${String(u.username || '').toLowerCase()}`;
      $('spId').textContent = `ID: ${u.shortId}`;
      $('spBio').textContent = u.bio ? `“${u.bio}”` : 'Belum ada bio.';
      const copyBtn = $('spCopyIdBtn');
      if (copyBtn) {
        copyBtn.onclick = () => {
          navigator.clipboard?.writeText(String(u.shortId || '')).then(() => {
            showNotice(`ID ${u.shortId} disalin!`);
            copyBtn.textContent = 'Tersalin ✓';
            setTimeout(() => { copyBtn.textContent = 'Salin ID'; }, 1500);
          }).catch(() => showNotice(`ID: ${u.shortId}`));
        };
      }
      const dmBtn = $('spDmBtn');
      if (dmBtn) {
        const isSelf = me && u.id === me.id;
        dmBtn.style.display = isSelf ? 'none' : '';
        dmBtn.onclick = () => {
          $('socialProfileModal').classList.add('hidden');
          openDmWith(u.id);
        };
      }
      $('socialProfileModal').classList.remove('hidden');
    } catch (e) {
      showNotice(e.message, true);
    }
  }

  // ---- DM PRIBADI ----
  async function loadDmThreads() {
    const box = $('socialDmThreads');
    if (!box) return;
    try {
      const res = await api('/api/social/dm/threads');
      const threads = res.threads || [];
      if (!threads.length) {
        box.innerHTML = `<div class="soc-empty">Belum ada DM. Buka tab <b>Cari User/ID</b> lalu klik <b>DM</b>!</div>`;
        return;
      }
      box.innerHTML = threads
        .map(
          (t) => `
            <button type="button" class="soc-thread ${activeDmPartner?.id === t.partner.id ? 'active' : ''}" data-dm-start="${esc(t.partner.id)}">
              <div class="soc-thread-top">
                <strong>${esc(t.partner.username)}</strong>
                ${renderBadge(t.partner.tag, t.partner.role)}
                <span class="soc-time">${fmtTime(t.last?.ts)}</span>
              </div>
              <div class="soc-thread-last">${esc(t.last?.text || '')}</div>
            </button>
          `
        )
        .join('');
    } catch (_) {}
  }

  function renderDmChat() {
    const title = $('socialDmHeader');
    const box = $('socialDmMessages');
    if (!box) return;
    if (!activeDmPartner) {
      if (title) title.textContent = 'Pilih pengguna untuk mulai DM';
      box.innerHTML = `<div class="soc-empty">Belum ada obrolan terpilih.</div>`;
      return;
    }
    if (title) {
      title.innerHTML = `<strong>${esc(activeDmPartner.username)}</strong> ${renderBadge(activeDmPartner.tag, activeDmPartner.role)}`;
    }
    if (!dmMessages.length) {
      box.innerHTML = `<div class="soc-empty">Belum ada pesan dengan ${esc(activeDmPartner.username)}. Sapa dulu!</div>`;
      return;
    }
    box.innerHTML = dmMessages
      .map((m) => {
        const mine = me && m.fromId === me.id;
        return `
          <div class="soc-msg ${mine ? 'mine' : ''}">
            <div class="soc-msg-head">
              <strong>${esc(mine ? 'Kamu' : m.fromUsername)}</strong>
              <span class="soc-time">${fmtTime(m.ts)}</span>
            </div>
            <div class="soc-msg-text">${esc(m.text)}</div>
          </div>
        `;
      })
      .join('');
    box.scrollTop = box.scrollHeight;
  }

  async function openDmWith(partnerId) {
    switchSub('dm');
    try {
      const res = await api(`/api/social/dm/${encodeURIComponent(partnerId)}`);
      activeDmPartner = res.partner;
      dmMessages = res.messages || [];
      renderDmChat();
      loadDmThreads();
    } catch (e) {
      showNotice(e.message, true);
    }
  }

  async function sendDm() {
    if (!activeDmPartner) return showNotice('Pilih pengguna tujuan DM dulu.', true);
    const inp = $('socialDmInput');
    const text = (inp?.value || '').trim();
    if (!text) return;
    inp.value = '';
    try {
      const res = await api(`/api/social/dm/${encodeURIComponent(activeDmPartner.id)}`, {
        method: 'POST',
        body: JSON.stringify({ text }),
      });
      if (res.message && !dmMessages.some((m) => m.id === res.message.id)) {
        dmMessages.push(res.message);
        renderDmChat();
      }
      loadDmThreads();
    } catch (e) {
      showNotice(e.message, true);
      inp.value = text;
    }
  }

  // ---- TAB SWITCHING ----
  function switchSub(name) {
    activeSub = name;
    document.querySelectorAll('.soc-tab-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.socTab === name);
    });
    document.querySelectorAll('.soc-pane').forEach((p) => {
      p.classList.toggle('hidden', p.id !== `soc-pane-${name}`);
    });
    if (name === 'global') loadGlobal();
    if (name === 'users') loadUsers(($('socialUserSearch')?.value || '').trim());
    if (name === 'dm') {
      loadDmThreads();
      renderDmChat();
    }
  }

  async function initWhenOpened() {
    const ok = await ensureMe();
    if (!ok) return;
    switchSub(activeSub);
    if (!pollTimer) {
      pollTimer = setInterval(() => {
        if (document.hidden) return;
        const panel = $('tab-social');
        if (!panel || !panel.classList.contains('active')) return;
        if (activeSub === 'global') loadGlobal();
        if (activeSub === 'dm' && activeDmPartner) {
          api(`/api/social/dm/${encodeURIComponent(activeDmPartner.id)}`)
            .then((r) => {
              if ((r.messages || []).length !== dmMessages.length) {
                dmMessages = r.messages || [];
                renderDmChat();
              }
            })
            .catch(() => {});
        }
      }, 6000);
    }
  }

  // ---- EVENT WIRING ----
  document.addEventListener('click', async (e) => {
    const navSocial = e.target.closest('.nav-item[data-tab="social"]');
    if (navSocial) {
      setTimeout(initWhenOpened, 60);
      return;
    }
    const subBtn = e.target.closest('.soc-tab-btn');
    if (subBtn) {
      switchSub(subBtn.dataset.socTab);
      return;
    }
    const dmBtn = e.target.closest('[data-dm-start]');
    if (dmBtn) {
      e.stopPropagation();
      openDmWith(dmBtn.dataset.dmStart);
      return;
    }
    const profBtn = e.target.closest('[data-profile]');
    if (profBtn) {
      openProfile(profBtn.dataset.profile);
      return;
    }
    const delBtn = e.target.closest('[data-del-global]');
    if (delBtn) {
      try {
        await api(`/api/social/global/${encodeURIComponent(delBtn.dataset.delGlobal)}`, { method: 'DELETE' });
        globalMessages = globalMessages.filter((m) => m.id !== delBtn.dataset.delGlobal);
        renderGlobal();
      } catch (err) {
        showNotice(err.message, true);
      }
      return;
    }
    if (e.target.id === 'socialProfileClose' || e.target.id === 'socialProfileModal') {
      $('socialProfileModal')?.classList.add('hidden');
    }
  });

  $('socialGlobalSend')?.addEventListener('click', sendGlobal);
  $('socialGlobalInput')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); sendGlobal(); }
  });
  $('socialDmSend')?.addEventListener('click', sendDm);
  $('socialDmInput')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); sendDm(); }
  });
  $('socialUserSearch')?.addEventListener('input', (e) => {
    loadUsers((e.target.value || '').trim());
  });
})();
