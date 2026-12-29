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


  // ---- Built-in ZEN Knowledge Base (instant, zero-latency answers) ----
  function getLocalZenReply(raw) {
    const q = String(raw || '').toLowerCase().trim();
    if (!q) return null;

    // Developer / Owner / Identity
    if (/(siapa|who).*(dev|developer|pembuat|creator|bikin|buat|owner|pemilik)|^(dev|owner|developer)$|bertdev|bertzen/i.test(q)) {
      return 'ZEN WhatsApp Bot & Dashboard ini dikembangkan oleh BertDev (akun developer: BertZen • ID 000001).\n• WhatsApp: 6288740494525\n• TikTok: @nbert67\n• Instagram: @albertttttt67\n• Email: Bertdevzen@gmail.com\n• Saweria: https://saweria.co/bertzen';
    }
    if (/(siapa kamu|kamu siapa|tentang zen|apa itu zen)/i.test(q)) {
      return 'Aku ZEN AI, asisten bawaan Dashboard ZEN WhatsApp Bot (berbasis Node.js & @whiskeysockets/baileys) yang dibuat oleh BertDev untuk mengelola bot, memantau statistik, dan membantu menjelaskan semua fitur.';
    }

    // Greeting
    if (/^(halo|hai|hello|hi|p|assalamualaikum|selamat (pagi|siang|sore|malam))[\s!?.]*$/i.test(q)) {
      return 'Halo! Aku ZEN AI. Mau tanya cara pakai fitur bot, info developer, atau navigasi dashboard? Silakan ketik aja ya.';
    }

    // Specific Bot Features
    if (/mlsolo/i.test(q)) {
      return 'Fitur .mlsolo1–.mlsolo10 membuat gambar aksi solo hero MLBB lengkap dengan nickname custom tepat di atas HP bar.\nContoh: .mlsolo1 BertDev atau .mlsolo 3 BertDev\nKetik .mlsolo list untuk melihat daftar 10 hero.';
    }
    if (/fakemlcp/i.test(q)) {
      return 'Fitur .fakemlcp membuat banner couple MLBB custom foto, 2 nama, bintang, bendera, dan logo lane.\nFormat: kirim/reply foto lalu ketik .fakemlcp Bert | Zen | 120 | 115 | ID | JUNGLE';
    }
    if (/fakeml/i.test(q)) {
      return 'Fitur .fakeml membuat banner Mythical Immortal MLBB custom foto, nickname, bintang, bendera rounded, dan logo lane asli.\nFormat: kirim/reply foto lalu ketik .fakeml Bert | 1000 | ID | JUNGLE\nPilihan lane: GOLD, EXP, MID, JUNGLE, ROAM.';
    }
    if (/mlcp/i.test(q)) {
      return 'Fitur .mlcp1–.mlcp10 memakai 10 template couple loading screen MLBB asli dengan 2 nickname custom.\nContoh: .mlcp1 Bert | Zen atau .mlcp 1 Bert | Zen\nKetik .mlcp list untuk melihat semua template.';
    }
    if (/fakeffcp|ffcp/i.test(q)) {
      return 'Fitur .fakeffcp membuat lobby couple Free Fire dengan 2 nickname emas di masing-masing bar.\nContoh: .fakeffcp Bert | Zen';
    }
    if (/fakeff/i.test(q)) {
      return 'Fitur .fakeff membuat tampilan lobby Free Fire dengan nickname custom.\nContoh: .fakeff BertDev';
    }
    if (/iqc/i.test(q)) {
      return 'Fitur .iqc membuat stiker quote gaya iPhone dengan jam, persentase baterai, dan pesan custom.\nFormat: .iqc jam|batre|pesan\nContoh: .iqc 21:45|85|Tetap tenang.';
    }
    if (/bratvid|brat/i.test(q)) {
      return 'Fitur .brat membuat stiker teks statis, sedangkan .bratvid1–.bratvid6 membuat stiker video animasi kata demi kata.\nContoh: .bratvid6 halo semuanya selamat datang\n(Teks otomatis menyesuaikan ukuran agar tidak terpotong).';
    }
    if (/caristicker|caristiker/i.test(q)) {
      return 'Fitur .caristicker mencari stiker/meme aman (SafeSearch aktif) lalu mengirimkannya ke WhatsApp.\nContoh: .caristicker kucing lucu';
    }
    if (/spack/i.test(q)) {
      return 'Fitur .spack menggabungkan beberapa gambar atau album menjadi paket stiker WhatsApp otomatis.\nKirim album foto atau reply media lalu ketik .spack.';
    }
    if (/attp/i.test(q)) {
      return 'Fitur .attp membuat stiker teks animasi 6 warna berkedip transparan.\nContoh: .attp ZEN BOT';
    }
    if (/setpp/i.test(q)) {
      return 'Fitur .setpp mengganti foto profil bot langsung lewat FFmpeg 640×640 JPEG (ringan tanpa sharp/jimp).\nReply foto lalu ketik .setpp.';
    }
    if (/hpjadul|nokia/i.test(q)) {
      return 'Fitur .hpjadul membuat gambar SMS Nokia jadul layar biru.\nContoh: .hpjadul Bert | halo apa kabar?';
    }
    if (/(pairing|qr|koneksi|hubungkan|connect)/i.test(q)) {
      return 'Untuk menghubungkan bot WhatsApp, buka menu "QR & Pairing Connect", masukkan nomor bot diawali kode negara (contoh: 628xxx), lalu klik Generate Pairing Code dan masukkan kodenya di WhatsApp > Perangkat Tautan.';
    }
    if (/(dashboard|cara kerja|fitur.*apa|daftar fitur|semua fitur|playground|ctrl\+?k)/i.test(q)) {
      return 'Dashboard ZEN mengatur bot secara real-time:\n• Tekan Ctrl+K (atau tombol Cari di desktop / icon Cari di dock HP) untuk Command Palette & Command Playground.\n• Menu utama: Overview, QR & Pairing, Komunitas, Broadcast, API Key, Plugin, Command Manager, Users, Backup, Logs, Session, Settings & Owner Info.';
    }
    if (/(jam berapa|pukul berapa|waktu sekarang|tanggal berapa)/i.test(q)) {
      const now = new Date();
      const wib = new Date(now.getTime() + now.getTimezoneOffset() * 60000 + 7 * 3600000);
      const hh = String(wib.getHours()).padStart(2, '0');
      const mm = String(wib.getMinutes()).padStart(2, '0');
      return `Sekarang pukul ${hh}:${mm} WIB.`;
    }
    if (/(website|web|link|vercel|arcade|market|trader)/i.test(q)) {
      return 'Ekosistem ZEN:\n• Dashboard: https://zenbert.vercel.app\n• Game Arcade: https://zenarcadee.vercel.app\n• Market Trader: https://zenmarkettt.vercel.app';
    }
    return null;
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
          <span class="zen-ai-dot zen-ai-head-av"><span class="zen-ai-face zen-ai-face-sm" aria-hidden="true"><span class="zen-ai-eye"></span><span class="zen-ai-eye"></span></span></span>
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
      const localAns = getLocalZenReply(prompt);
      if (localAns) {
        appendMsg('bot', localAns);
        return;
      }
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
  function wireGlassyAuthFlip() { return; // Handled cleanly by js/zen-suite.js (prevents conflict)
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
