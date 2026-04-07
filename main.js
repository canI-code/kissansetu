// ═══════════════════════════════════════════════════════
// KISSANSETU — Main Application Controller (with AI)
// ═══════════════════════════════════════════════════════
import { workers, equipment, schemes } from './js/data.js';
import { setLanguage, t, getLang } from './js/i18n.js';
import { fetchImageForKeyword } from './js/unsplash.js';
import { signup, login, logout, getCurrentUser, isLoggedIn } from './js/auth.js';
import { chat, analyzeIntent, matchSchemes, getRecommendation, getFarmingTip } from './js/ai.js';

class KissanSetu {
  constructor() {
    this.currentPage = 'home';
    this.userProfile = null;
    this.chatHistory = [];
    this.init();
  }

  init() {
    this.checkAuth();
    this.bindAuth();
    this.bindNav();
    this.bindVoice();
    this.bindFilters();
    this.bindSchemes();
    this.bindSearch();
    this.bindAIChat();
    this.bindAISearch();

    document.getElementById('lang-select').addEventListener('change', e => {
      setLanguage(e.target.value);
      this.renderAll();
    });
    window.addEventListener('langchange', () => this.renderAll());

    const user = getCurrentUser();
    const lang = user?.language || 'en';
    setLanguage(lang);
    document.getElementById('lang-select').value = lang;

    this.renderAll();
    if (window.lucide) lucide.createIcons();

    if (isLoggedIn()) {
      setTimeout(() => this.toast(t('toast_loc'), 'success'), 1500);
      this.loadAITip();
    }
  }

  // ─── Auth ──────────────────────────────────────────
  checkAuth() {
    const authWrapper = document.getElementById('auth-wrapper');
    const mainEl = document.getElementById('main');
    const topnav = document.getElementById('topnav');
    const bottomnav = document.querySelector('.bottomnav');
    const aiChat = document.getElementById('ai-chat');

    if (isLoggedIn()) {
      authWrapper.classList.add('hidden-auth');
      mainEl.classList.remove('hidden');
      topnav.style.display = '';
      bottomnav.style.display = '';
      if (aiChat) aiChat.style.display = '';
      this.updateProfileView();
      this.updateGreeting();
    } else {
      authWrapper.classList.remove('hidden-auth');
      mainEl.classList.add('hidden');
      topnav.style.display = 'none';
      bottomnav.style.display = 'none';
      if (aiChat) aiChat.style.display = 'none';
    }
    lucide?.createIcons();
  }

  bindAuth() {
    document.getElementById('go-to-signup')?.addEventListener('click', () => {
      document.getElementById('auth-login').classList.remove('active');
      document.getElementById('auth-signup').classList.add('active');
      this.clearAuthErrors();
      lucide?.createIcons();
    });
    document.getElementById('go-to-login')?.addEventListener('click', () => {
      document.getElementById('auth-signup').classList.remove('active');
      document.getElementById('auth-login').classList.add('active');
      this.clearAuthErrors();
      lucide?.createIcons();
    });

    document.getElementById('login-form')?.addEventListener('submit', e => {
      e.preventDefault();
      const phone = document.getElementById('login-phone').value.trim();
      const password = document.getElementById('login-pass').value;
      const result = login(phone, password);
      if (result.success) this.onAuthSuccess(result.user);
      else this.showAuthError('login-error', result.message);
    });

    document.getElementById('signup-form')?.addEventListener('submit', e => {
      e.preventDefault();
      const result = signup({
        name: document.getElementById('signup-name').value.trim(),
        phone: document.getElementById('signup-phone').value.trim(),
        password: document.getElementById('signup-pass').value,
        language: document.getElementById('signup-lang').value,
        state: document.getElementById('signup-state').value
      });
      if (result.success) this.onAuthSuccess(result.user);
      else this.showAuthError('signup-error', result.message);
    });

    document.getElementById('btn-voice-login')?.addEventListener('click', () => {
      this.openVoice();
      setTimeout(() => this.toast('Voice login is a demo feature. Please use phone number.', 'info'), 4000);
    });

    document.getElementById('btn-logout')?.addEventListener('click', () => {
      logout();
      this.checkAuth();
      document.getElementById('auth-signup')?.classList.remove('active');
      document.getElementById('auth-login')?.classList.add('active');
      document.getElementById('login-form')?.reset();
      document.getElementById('signup-form')?.reset();
      this.chatHistory = [];
      lucide?.createIcons();
    });

    document.querySelectorAll('.toggle-pass').forEach(btn => {
      btn.addEventListener('click', () => {
        const wrap = btn.closest('.input-icon-wrap');
        const input = wrap.querySelector('input');
        const icon = btn.querySelector('i');
        if (input.type === 'password') { input.type = 'text'; icon.setAttribute('data-lucide', 'eye-off'); }
        else { input.type = 'password'; icon.setAttribute('data-lucide', 'eye'); }
        lucide?.createIcons();
      });
    });
  }

  onAuthSuccess(user) {
    if (user.language) {
      setLanguage(user.language);
      document.getElementById('lang-select').value = user.language;
    }
    this.checkAuth();
    this.renderAll();
    this.loadAITip();
    this.toast(`🎉 Welcome, ${user.name}!`, 'success');
  }

  showAuthError(elementId, message) {
    const el = document.getElementById(elementId);
    if (el) { el.textContent = message; el.classList.remove('hidden'); setTimeout(() => el.classList.add('hidden'), 5000); }
  }
  clearAuthErrors() {
    document.getElementById('login-error')?.classList.add('hidden');
    document.getElementById('signup-error')?.classList.add('hidden');
  }

  updateProfileView() {
    const user = getCurrentUser();
    if (!user) return;
    const pvName = document.getElementById('pv-name');
    const pvLocText = document.getElementById('pv-loc-text');
    const pvPhoneText = document.getElementById('pv-phone-text');
    const pvJoinedText = document.getElementById('pv-joined-text');
    if (pvName) pvName.textContent = user.name || 'Farmer';
    if (pvLocText) pvLocText.textContent = user.state || 'Delhi NCR';
    if (pvPhoneText) pvPhoneText.textContent = `+91 ${user.phone}`;
    if (pvJoinedText) {
      const date = new Date(user.createdAt);
      pvJoinedText.textContent = `Joined ${date.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}`;
    }
  }

  updateGreeting() {
    const user = getCurrentUser();
    const greet = document.getElementById('hero-greeting');
    if (!greet || !user) return;
    const hour = new Date().getHours();
    let timeGreet = hour < 12 ? '🌅 Good Morning' : hour < 17 ? '☀️ Good Afternoon' : '🌇 Good Evening';
    const firstName = user.name?.split(' ')[0] || 'Farmer';
    greet.textContent = `${timeGreet}, ${firstName}!`;
  }

  // ─── AI Daily Tip ──────────────────────────────────
  async loadAITip() {
    const tipEl = document.getElementById('ai-tip-text');
    if (!tipEl) return;
    tipEl.textContent = '✨ Loading AI farming tip…';
    try {
      const tip = await getFarmingTip('wheat', 'Rabi season', 'clear weather');
      tipEl.textContent = tip;
    } catch {
      tipEl.textContent = '🌾 Water your crops early morning to reduce evaporation and save water.';
    }

    document.getElementById('btn-refresh-tip')?.addEventListener('click', async () => {
      tipEl.textContent = '✨ Loading fresh tip…';
      const crops = ['rice', 'sugarcane', 'cotton', 'mustard', 'maize', 'soybean', 'vegetables'];
      const randomCrop = crops[Math.floor(Math.random() * crops.length)];
      try {
        const tip = await getFarmingTip(randomCrop, 'current season', 'warm weather');
        tipEl.textContent = tip;
      } catch {
        tipEl.textContent = '🌾 Rotate your crops each season to maintain soil health and reduce pest buildup.';
      }
    });
  }

  // ─── AI Chat Widget ────────────────────────────────
  bindAIChat() {
    const fab = document.getElementById('ai-chat-fab');
    const panel = document.getElementById('ai-chat-panel');
    const close = document.getElementById('ai-chat-close');
    const input = document.getElementById('ai-chat-input');
    const send = document.getElementById('ai-chat-send');

    fab?.addEventListener('click', () => {
      panel.classList.toggle('open');
      if (panel.classList.contains('open') && this.chatHistory.length === 0) {
        const user = getCurrentUser();
        const name = user?.name?.split(' ')[0] || 'Farmer';
        this.addBotMessage(`Namaste ${name}! 🙏 I'm KissanSetu AI. I can help you with:\n\n🌾 Crop & farming advice\n👷 Worker recommendations\n🚜 Equipment guidance\n🏛️ Government schemes\n\nAsk me anything in Hindi, English, or any language!`);
      }
      lucide?.createIcons();
    });

    close?.addEventListener('click', () => panel.classList.remove('open'));

    const sendMsg = () => {
      const msg = input.value.trim();
      if (!msg) return;
      input.value = '';
      this.sendAIMessage(msg);
    };

    send?.addEventListener('click', sendMsg);
    input?.addEventListener('keydown', e => { if (e.key === 'Enter') sendMsg(); });

    // Quick chips
    document.querySelectorAll('.ai-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        const msg = chip.dataset.msg;
        if (msg) this.sendAIMessage(msg);
      });
    });
  }

  async sendAIMessage(userMsg) {
    this.addUserMessage(userMsg);
    this.showTyping();

    this.chatHistory.push({ role: 'user', content: userMsg });

    try {
      const response = await chat(this.chatHistory);
      this.chatHistory.push({ role: 'assistant', content: response });
      this.removeTyping();
      this.addBotMessage(response);
    } catch {
      this.removeTyping();
      this.addBotMessage('Sorry, I couldn\'t process that. Please try again.');
    }
  }

  addUserMessage(text) {
    const container = document.getElementById('ai-messages');
    const div = document.createElement('div');
    div.className = 'ai-msg user';
    div.textContent = text;
    container.appendChild(div);
    container.scrollTop = container.scrollHeight;

    // Hide chips after first message
    const chips = document.getElementById('ai-chips');
    if (chips) chips.style.display = 'none';
  }

  addBotMessage(text) {
    const container = document.getElementById('ai-messages');
    const div = document.createElement('div');
    div.className = 'ai-msg bot';
    div.textContent = text;
    container.appendChild(div);
    container.scrollTop = container.scrollHeight;
  }

  showTyping() {
    const container = document.getElementById('ai-messages');
    const div = document.createElement('div');
    div.className = 'ai-msg typing';
    div.id = 'ai-typing';
    div.innerHTML = '<div class="typing-dots"><span></span><span></span><span></span></div>';
    container.appendChild(div);
    container.scrollTop = container.scrollHeight;
  }

  removeTyping() {
    document.getElementById('ai-typing')?.remove();
  }

  // ─── AI Search (Workers/Equipment) ─────────────────
  bindAISearch() {
    // Worker AI search
    const wInput = document.getElementById('ai-worker-search');
    const wBtn = document.getElementById('btn-ai-worker-search');
    const wRec = document.getElementById('ai-worker-rec');

    const searchWorker = async () => {
      const q = wInput?.value?.trim();
      if (!q) return;
      wRec.classList.remove('hidden');
      wRec.classList.add('loading');
      wRec.textContent = '✨ AI is analyzing your request…';
      try {
        const rec = await getRecommendation('worker', q);
        wRec.classList.remove('loading');
        wRec.innerHTML = `<div class="ai-rec-header"><i data-lucide="sparkles"></i> <strong>AI Recommendation</strong></div>${rec}`;
        lucide?.createIcons();
      } catch {
        wRec.classList.remove('loading');
        wRec.textContent = 'Could not get AI recommendation. Showing all workers.';
      }
    };

    wBtn?.addEventListener('click', searchWorker);
    wInput?.addEventListener('keydown', e => { if (e.key === 'Enter') searchWorker(); });

    // Equipment AI search
    const eInput = document.getElementById('ai-equip-search');
    const eBtn = document.getElementById('btn-ai-equip-search');
    const eRec = document.getElementById('ai-equip-rec');

    const searchEquip = async () => {
      const q = eInput?.value?.trim();
      if (!q) return;
      eRec.classList.remove('hidden');
      eRec.classList.add('loading');
      eRec.textContent = '✨ AI is analyzing your request…';
      try {
        const rec = await getRecommendation('equipment', q);
        eRec.classList.remove('loading');
        eRec.innerHTML = `<div class="ai-rec-header"><i data-lucide="sparkles"></i> <strong>AI Recommendation</strong></div>${rec}`;
        lucide?.createIcons();
      } catch {
        eRec.classList.remove('loading');
        eRec.textContent = 'Could not get AI recommendation. Showing all equipment.';
      }
    };

    eBtn?.addEventListener('click', searchEquip);
    eInput?.addEventListener('keydown', e => { if (e.key === 'Enter') searchEquip(); });
  }

  // ─── Navigation ────────────────────────────────────
  bindNav() {
    document.querySelectorAll('.bnav-item').forEach(btn => {
      btn.addEventListener('click', () => this.navigate(btn.dataset.page));
    });
    document.querySelector('.topnav-left')?.addEventListener('click', () => this.navigate('home'));
  }

  navigate(page) {
    if (!isLoggedIn() && page !== 'home') { this.toast('Please login first.', 'info'); return; }
    this.currentPage = page;
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    const target = document.getElementById(`page-${page}`);
    if (target) { target.classList.add('active'); target.style.animation = 'none'; target.offsetHeight; target.style.animation = ''; }
    document.querySelectorAll('.bnav-item').forEach(b => b.classList.toggle('active', b.dataset.page === page));
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (page === 'profile') this.updateProfileView();
    setTimeout(() => lucide?.createIcons(), 50);
  }

  // ─── Search (AI-powered) ───────────────────────────
  bindSearch() {
    const input = document.getElementById('hero-search-input');
    input?.addEventListener('keydown', async e => {
      if (e.key === 'Enter') {
        const q = input.value.trim();
        if (!q) return;
        this.toast('🤖 AI is processing your request…', 'info');
        try {
          const result = await analyzeIntent(q, getLang());
          if (result.response) this.toast(result.response, 'success');
          // Navigate based on AI-detected intent
          const intentMap = {
            find_workers: 'workers', find_equipment: 'equipment',
            find_schemes: 'schemes', weather: 'home',
            mandi_prices: 'home', farming_advice: 'home',
            general_chat: 'home'
          };
          const page = intentMap[result.intent] || 'workers';
          this.navigate(page);
        } catch {
          this.handleSearchFallback(q);
        }
      }
    });
    document.getElementById('hero-search-voice')?.addEventListener('click', () => this.openVoice());
  }

  handleSearchFallback(query) {
    const q = query.toLowerCase();
    const workerKeywords = ['worker', 'mazdoor', 'labor', 'kaam', 'मज़दूर'];
    const equipKeywords = ['tractor', 'harvester', 'pump', 'spray', 'equipment', 'ट्रैक्टर'];
    const schemeKeywords = ['scheme', 'yojana', 'subsidy', 'योजना'];
    if (workerKeywords.some(k => q.includes(k))) this.navigate('workers');
    else if (equipKeywords.some(k => q.includes(k))) this.navigate('equipment');
    else if (schemeKeywords.some(k => q.includes(k))) this.navigate('schemes');
    else this.navigate('workers');
  }

  // ─── Voice ─────────────────────────────────────────
  bindVoice() {
    document.getElementById('btn-voice-global')?.addEventListener('click', () => this.openVoice());
    document.getElementById('voice-cancel')?.addEventListener('click', () => this.closeVoice());
  }

  openVoice() {
    const overlay = document.getElementById('voice-overlay');
    const transcript = document.getElementById('voice-transcript');
    overlay.classList.add('open');
    transcript.classList.remove('show');
    transcript.textContent = '';
    const mockInputs = [
      "मुझे 2 मज़दूरों की ज़रूरत है मेरे खेत में काम करने के लिए",
      "I need a tractor for 3 days",
      "sarkari yojana dikhao",
      "harvester chahiye wheat ke liye",
      "मुझे पंप किराए पर चाहिए"
    ];
    const mockInput = mockInputs[Math.floor(Math.random() * mockInputs.length)];
    setTimeout(() => {
      transcript.classList.add('show');
      let i = 0;
      const typeInterval = setInterval(() => {
        transcript.textContent = mockInput.slice(0, i + 1);
        i++;
        if (i >= mockInput.length) {
          clearInterval(typeInterval);
          setTimeout(() => {
            this.closeVoice();
            if (isLoggedIn()) {
              // Use AI to process the voice command
              document.getElementById('hero-search-input').value = mockInput;
              this.toast('🤖 AI is processing your voice command…', 'info');
              analyzeIntent(mockInput, getLang()).then(result => {
                if (result.response) this.toast(result.response, 'success');
                const intentMap = {
                  find_workers: 'workers', find_equipment: 'equipment',
                  find_schemes: 'schemes'
                };
                this.navigate(intentMap[result.intent] || 'workers');
              }).catch(() => this.handleSearchFallback(mockInput));
            }
          }, 800);
        }
      }, 50);
    }, 1200);
  }

  closeVoice() { document.getElementById('voice-overlay').classList.remove('open'); }

  // ─── Filters ───────────────────────────────────────
  bindFilters() {
    document.querySelectorAll('.filter-bar').forEach(bar => {
      bar.addEventListener('click', e => {
        const chip = e.target.closest('.filter-chip');
        if (!chip) return;
        bar.querySelectorAll('.filter-chip').forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        const filter = chip.dataset.filter;
        const page = bar.closest('.page')?.id;
        if (page === 'page-workers') this.renderWorkers(filter);
        if (page === 'page-equipment') this.renderEquipment(filter);
      });
    });
  }

  // ─── Schemes (with AI matching) ────────────────────
  bindSchemes() {
    document.getElementById('btn-manual-profile')?.addEventListener('click', () => {
      document.getElementById('scheme-profile-prompt').classList.add('hidden');
      document.getElementById('profile-form').classList.remove('hidden');
      document.getElementById('voice-profile-box').classList.add('hidden');
      const user = getCurrentUser();
      if (user) {
        const pfName = document.getElementById('pf-name');
        if (pfName && !pfName.value) pfName.value = user.name;
        const pfState = document.getElementById('pf-state');
        if (pfState && user.state) pfState.value = user.state;
      }
    });

    document.getElementById('btn-voice-profile')?.addEventListener('click', () => {
      document.getElementById('scheme-profile-prompt').classList.add('hidden');
      document.getElementById('profile-form').classList.add('hidden');
      const box = document.getElementById('voice-profile-box');
      box.classList.remove('hidden');
      document.getElementById('vp-result').classList.add('hidden');
      document.getElementById('vp-status').textContent = t('vp_listening');
      setTimeout(() => {
        document.getElementById('vp-status').textContent = '✅ Profile extracted!';
        const user = getCurrentUser();
        const extracted = {
          name: user?.name || "Ram Kishan Yadav", age: 42,
          state: user?.state || "Uttar Pradesh", district: "Lucknow",
          landSize: "5 acres", crops: ["Wheat", "Rice", "Mustard"],
          income: "₹1.5 Lakh", category: "Small Farmer"
        };
        document.getElementById('vp-json').textContent = JSON.stringify(extracted, null, 2);
        document.getElementById('vp-result').classList.remove('hidden');
        this.userProfile = extracted;
        lucide?.createIcons();
      }, 3500);
    });

    document.getElementById('vp-confirm')?.addEventListener('click', () => this.showSchemeResults());

    document.getElementById('profile-form')?.addEventListener('submit', e => {
      e.preventDefault();
      this.userProfile = {
        name: document.getElementById('pf-name').value,
        age: document.getElementById('pf-age').value,
        state: document.getElementById('pf-state').value,
        district: document.getElementById('pf-district').value,
        landSize: document.getElementById('pf-land').value,
        income: document.getElementById('pf-income').value,
        crops: document.getElementById('pf-crops').value.split(',').map(c => c.trim()),
        category: document.getElementById('pf-category').value
      };
      this.showSchemeResults();
    });
  }

  async showSchemeResults() {
    const container = document.getElementById('schemes-results');
    const grid = document.getElementById('schemes-grid');
    const count = document.getElementById('schemes-count');
    container.classList.remove('hidden');
    count.textContent = schemes.length;
    grid.innerHTML = '';

    schemes.forEach(sc => {
      const tagsHtml = sc.tags.map(tg => `<span class="stag">${tg}</span>`).join('');
      const card = document.createElement('div');
      card.className = 'scheme-card';
      card.innerHTML = `
        <h4>${sc.title}</h4>
        <div class="scheme-amount">${sc.amount}</div>
        <p>${sc.description}</p>
        <div class="scheme-tags">${tagsHtml}</div>
        <p style="font-size:.82rem;color:var(--slate-600);margin-bottom:.75rem;"><strong>${t('eligibility')}:</strong> ${sc.eligibility}</p>
        <a href="${sc.link}" target="_blank" class="btn-scheme"><i data-lucide="external-link"></i> ${t('view_details')}</a>
      `;
      grid.appendChild(card);
    });

    lucide?.createIcons();
    container.scrollIntoView({ behavior: 'smooth' });

    // AI Scheme Analysis
    if (this.userProfile) {
      const analysisBox = document.getElementById('ai-scheme-analysis');
      const analysisText = document.getElementById('ai-scheme-text');
      analysisBox.classList.remove('hidden');
      analysisBox.classList.add('loading');
      analysisText.textContent = '✨ AI is analyzing the best schemes for your profile…';
      try {
        const analysis = await matchSchemes(this.userProfile, schemes);
        analysisBox.classList.remove('loading');
        analysisText.textContent = analysis;
      } catch {
        analysisBox.classList.remove('loading');
        analysisText.textContent = 'AI analysis unavailable. All matching schemes are shown above.';
      }
    }
  }

  // ─── Rendering ─────────────────────────────────────
  renderAll() {
    this.renderWorkers('all');
    this.renderEquipment('all');
    this.renderHomePreview();
    this.updateGreeting();
    lucide?.createIcons();
    this.resolveUnsplashImages();
  }

  async resolveUnsplashImages() {
    const imgs = document.querySelectorAll('img[data-unsplash]');
    const promises = Array.from(imgs).map(async (img) => {
      const query = img.getAttribute('data-unsplash');
      const fallback = img.getAttribute('data-fallback') || img.src;
      if (!query) return;
      const url = await fetchImageForKeyword(query, fallback);
      if (url && url !== img.src) img.src = url;
    });
    await Promise.all(promises);
  }

  renderHomePreview() {
    const wp = document.getElementById('home-workers-preview');
    if (wp) { wp.innerHTML = ''; workers.slice(0, 4).forEach(w => wp.appendChild(this.createWorkerCard(w))); }
    const ep = document.getElementById('home-equip-preview');
    if (ep) { ep.innerHTML = ''; equipment.slice(0, 4).forEach(eq => ep.appendChild(this.createEquipCard(eq))); }
    lucide?.createIcons();
  }

  renderWorkers(filter = 'all') {
    const grid = document.getElementById('workers-grid');
    if (!grid) return;
    grid.innerHTML = '';
    const filtered = filter === 'all' ? workers : workers.filter(w => w.skills.includes(filter));
    filtered.forEach(w => grid.appendChild(this.createWorkerCard(w)));
    lucide?.createIcons();
  }

  renderEquipment(filter = 'all') {
    const grid = document.getElementById('equip-grid');
    if (!grid) return;
    grid.innerHTML = '';
    const filtered = filter === 'all' ? equipment : equipment.filter(e => e.category === filter);
    filtered.forEach(eq => grid.appendChild(this.createEquipCard(eq)));
    lucide?.createIcons();
  }

  createWorkerCard(w) {
    const card = document.createElement('div');
    card.className = 'item-card';
    const skillTags = w.skills.map(s => `<span class="ctag">${s}</span>`).join('');
    card.innerHTML = `
      <div class="card-img">
        <img src="${w.image}" alt="${w.name}" loading="lazy" data-unsplash="${w.unsplashQuery}" data-fallback="${w.image}" onerror="this.src='https://placehold.co/600x400/e2e8f0/64748b?text=Photo'" />
        <div class="card-badge-row">
          <span class="cbadge rating"><i data-lucide="star"></i> ${w.rating}</span>
          <span class="cbadge dist"><i data-lucide="map-pin"></i> ${w.distance}</span>
        </div>
      </div>
      <div class="card-body">
        <div class="card-name">${w.name}</div>
        <div class="card-meta">
          <span><i data-lucide="calendar"></i> Age: ${w.age}</span>
          <span><i data-lucide="briefcase"></i> ${t('card_exp')} ${w.experience}</span>
          <span><i data-lucide="message-square"></i> ${w.reviews} ${t('card_reviews')}</span>
        </div>
        <div class="card-tags">${skillTags}</div>
        <div class="ai-box"><i data-lucide="sparkles"></i><span>${w.aiSummary}</span></div>
        <div class="card-pricing">
          <div class="price-tag"><span class="amount">₹${w.dailyRate}</span><span class="label">${t('per_day')}</span></div>
          <div class="price-tag"><span class="amount">₹${w.hourlyRate}</span><span class="label">${t('per_hour')}</span></div>
        </div>
        <div class="card-location">
          <i data-lucide="map-pin"></i> ${w.location}
          <a href="${w.mapsLink}" target="_blank"><i data-lucide="external-link"></i> ${t('card_maps')}</a>
        </div>
        <div class="card-actions">
          <a href="https://wa.me/${w.whatsapp}" target="_blank" class="btn-wa"><i data-lucide="message-circle"></i> WhatsApp</a>
          <a href="tel:${w.contact.replace(/\s/g,'')}" class="btn-icon" title="Call"><i data-lucide="phone"></i></a>
          <button class="btn-icon report" title="${t('card_report')}" onclick="window.KS.toast('Report submitted!','success')"><i data-lucide="flag"></i></button>
        </div>
      </div>
    `;
    return card;
  }

  createEquipCard(eq) {
    const card = document.createElement('div');
    card.className = 'item-card';
    card.innerHTML = `
      <div class="card-img">
        <img src="${eq.image}" alt="${eq.name}" loading="lazy" data-unsplash="${eq.unsplashQuery}" data-fallback="${eq.image}" onerror="this.src='https://placehold.co/600x400/e2e8f0/64748b?text=Photo'" />
        <div class="card-badge-row">
          <span class="cbadge rating"><i data-lucide="star"></i> ${eq.rating}</span>
          <span class="cbadge dist"><i data-lucide="map-pin"></i> ${eq.distance}</span>
        </div>
      </div>
      <div class="card-body">
        <div class="card-name">${eq.name}</div>
        <div class="card-meta">
          <span><i data-lucide="user"></i> ${t('owner_label')}: ${eq.owner}</span>
          <span><i data-lucide="package"></i> +${eq.ownerEquipCount} ${t('other_equip')}</span>
          <span><i data-lucide="message-square"></i> ${eq.reviews} ${t('card_reviews')}</span>
        </div>
        <div class="ai-box"><i data-lucide="sparkles"></i><span>${eq.aiSummary}</span></div>
        <div class="card-pricing">
          <div class="price-tag"><span class="amount">₹${eq.dailyRate.toLocaleString()}</span><span class="label">${t('per_day')}</span></div>
          <div class="price-tag"><span class="amount">₹${eq.hourlyRate}</span><span class="label">${t('per_hour')}</span></div>
        </div>
        <div class="card-location">
          <i data-lucide="map-pin"></i> ${eq.location}
          <a href="${eq.mapsLink}" target="_blank"><i data-lucide="external-link"></i> ${t('card_maps')}</a>
        </div>
        <div class="card-actions">
          <a href="https://wa.me/${eq.whatsapp}" target="_blank" class="btn-wa"><i data-lucide="message-circle"></i> WhatsApp</a>
          <a href="tel:${eq.contact.replace(/\s/g,'')}" class="btn-icon" title="Call"><i data-lucide="phone"></i></a>
          <button class="btn-icon report" title="${t('card_report')}" onclick="window.KS.toast('Report submitted!','success')"><i data-lucide="flag"></i></button>
        </div>
      </div>
    `;
    return card;
  }

  // ─── Toast ─────────────────────────────────────────
  toast(msg, type = 'info') {
    const wrap = document.getElementById('toasts');
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.innerHTML = `<i data-lucide="info"></i><span>${msg}</span>`;
    wrap.appendChild(el);
    lucide?.createIcons();
    setTimeout(() => {
      el.style.opacity = '0'; el.style.transform = 'translateX(100%)'; el.style.transition = '.3s';
      setTimeout(() => el.remove(), 300);
    }, 3000);
  }
}

window.KS = new KissanSetu();
