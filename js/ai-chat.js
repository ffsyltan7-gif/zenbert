/**
 * ZEN Dashboard — Floating AI Chat Orb & Glassy Auth Flip
 * Connects to /api/ai/chat (gratis tanpa API key) + Glassy Login/Register morph
 * Monochrome symbols only, dark/light mode aware, XSS-safe
 * POWERED BY BERTDEV
 */
(() => {
  const API_BASE = 'https://hardening-sanitizer-yearbook.ngrok-free.dev';
  let isOpen = false;
  let sending = false;

  function esc(str) {
    return String(str || '').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]));
  }

  function appendMsg(role, text) {
    const list = document.getElementById('zenAiMsgs');
    if (!list) return null;
    const row = document.createElement('div');
    row.className = `zen-ai-msg ${role === 'user' ? 'user' : 'bot'}`;
    row.innerHTML = `<div class="zen-ai-bubble">${esc(text)}</div>`;
    list.appendChild(row);
    list.scrollTop = list.scrollHeight;
    return row;
  }

  function buildWidget() {
    if (document.getElementById('zenAiFab')) return;

    const fab = document.createElement('button');
    fab.id = 'zenAiFab';
    fab.type = 'button';
    fab.setAttribute('aria-label', 'Buka Chat AI ZEN');
    fab.innerHTML = '<span class="zen-ai-face" aria-hidden="true"><span class="zen-ai-eye"></span><span class="zen-ai-eye"></span></span>';

    const panel = document.createElement('div');
    panel.id = 'zenAiPanel';
    panel.className = 'zen-ai-panel hidden';
    panel.innerHTML = `
      <div class="zen-ai-head">
        <div class="zen-ai-title-wrap">
          <span class="zen-ai-dot">✦</span>
          <div>
            <strong>ZEN AI</strong>
            <span class="zen-ai-sub">Asisten Gratis • Online</span>
          </div>
        </div>
        <div class="zen-ai-head-actions">
          <button type="button" id="zenAiClear" class="zen-ai-icon" title="Bersihkan">↻</button>
          <button type="button" id="zenAiClose" class="zen-ai-icon" title="Tutup">✕</button>
        </div>
      </div>
      <div id="zenAiMsgs" class="zen-ai-msgs">
        <div class="zen-ai-msg bot">
          <div class="zen-ai-bubble">Halo! Aku ZEN AI. Jika ingin bertanya atau butuh bantuan apa saja, silakan ya.</div>
        </div>
      </div>
      <form id="zenAiForm" class="zen-ai-form">
        <input id="zenAiInput" type="text" maxlength="400" autocomplete="off" placeholder="Tulis pertanyaan..." />
        <button type="submit" id="zenAiSend" class="zen-ai-send">↗</button>
      </form>
    `;

    document.body.appendChild(fab);
    document.body.appendChild(panel);

    const toggle = (force) => {
      isOpen = typeof force === 'boolean' ? force : !isOpen;
      panel.classList.toggle('hidden', !isOpen);
      fab.classList.toggle('open', isOpen);
      if (isOpen) {
        setTimeout(() => document.getElementById('zenAiInput')?.focus(), 120);
      }
    };

    fab.addEventListener('click', () => toggle());
    panel.querySelector('#zenAiClose').addEventListener('click', () => toggle(false));
    panel.querySelector('#zenAiClear').addEventListener('click', () => {
      const list = document.getElementById('zenAiMsgs');
      if (list) {
        list.innerHTML = '<div class="zen-ai-msg bot"><div class="zen-ai-bubble">Obrolan dibersihkan. Ada yang ingin ditanyakan?</div></div>';
      }
    });

    panel.querySelector('#zenAiForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (sending) return;
      const inp = document.getElementById('zenAiInput');
      const prompt = (inp?.value || '').trim();
      if (!prompt) return;
      inp.value = '';
      appendMsg('user', prompt);
      const typing = appendMsg('bot', '...');
      sending = true;
      try {
        const res = await fetch(`${API_BASE}/api/ai/chat`, {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            'ngrok-skip-browser-warning': 'true',
          },
          body: JSON.stringify({ prompt }),
        });
        const data = await res.json().catch(() => ({}));
        if (typing) typing.remove();
        if (!res.ok) throw new Error(data.message || `HTTP ${res.status}`);
        appendMsg('bot', data.reply || 'Maaf, belum ada jawaban.');
      } catch (err) {
        if (typing) typing.remove();
        appendMsg('bot', `Tidak dapat terhubung ke server AI (${err.message || 'offline'}).`);
      } finally {
        sending = false;
      }
    });
  }

  // ---- Glassy Login / Register Flip Morph ----
  function wireGlassyAuthFlip() {
    const gate = document.getElementById('authGate');
    if (!gate) return;
    const card = gate.querySelector('.auth-card');
    if (!card) return;
    card.classList.add('zen-glass-auth');

    gate.addEventListener('click', (e) => {
      const btn = e.target.closest('button, a');
      if (!btn) return;
      const txt = (btn.textContent || '').toLowerCase();
      if (/(masuk|login|daftar|register|sign\s?in|sign\s?up|buat akun)/i.test(txt) && btn.type !== 'submit') {
        card.classList.remove('zen-glass-flip');
        void card.offsetWidth;
        card.classList.add('zen-glass-flip');
      }
    });
  }

  function syncAiVisibility() {
    const fab = document.getElementById('zenAiFab');
    const panel = document.getElementById('zenAiPanel');
    const gate = document.getElementById('authGate');
    const shell = document.getElementById('appShell');
    const loggedIn = (!gate || gate.classList.contains('hidden')) && (!shell || !shell.classList.contains('hidden'));
    if (fab) fab.classList.toggle('hidden', !loggedIn);
    if (!loggedIn && panel) {
      isOpen = false;
      panel.classList.add('hidden');
      if (fab) fab.classList.remove('open');
    }
  }

  function watchAuthState() {
    const targets = [document.getElementById('authGate'), document.getElementById('appShell')].filter(Boolean);
    if (targets.length && typeof MutationObserver !== 'undefined') {
      const obs = new MutationObserver(syncAiVisibility);
      targets.forEach((el) => obs.observe(el, { attributes: true, attributeFilter: ['class', 'style'] }));
    }
    syncAiVisibility();
    window.addEventListener('pageshow', syncAiVisibility);
  }

  function init() {
    buildWidget();
    wireGlassyAuthFlip();
    watchAuthState();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
