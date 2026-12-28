(function() {
  if (!document.getElementById('hd-font-link')) {
    const lnk = document.createElement('link');
    lnk.id = 'hd-font-link';
    lnk.rel = 'stylesheet';
    lnk.href = 'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap';
    document.head.appendChild(lnk);
  }

  if (!document.getElementById('hd-dash-css')) {
    const st = document.createElement('style');
    st.id = 'hd-dash-css';
    st.textContent = `
      body { font-family: 'Plus Jakarta Sans', 'Inter', sans-serif !important; background: #f2f5fb !important; }
      .rwa-header { background: linear-gradient(135deg, #2d4ad4 0%, #1d339c 100%) !important; }
      .hd-card {
        background: #ffffff;
        border: 1px solid #eaedf7;
        border-radius: 18px;
        padding: 14px 8px 12px;
        min-height: 106px;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 9px;
        box-shadow: 0 6px 18px rgba(30, 51, 158, 0.06), 0 1px 3px rgba(15, 23, 42, 0.04);
        transition: transform 0.14s ease, box-shadow 0.14s ease;
      }
      .hd-card:active { transform: scale(0.96); box-shadow: 0 2px 8px rgba(30, 51, 158, 0.08); }
      .hd-card-icon { width: 44px; height: 44px; display: flex; align-items: center; justify-content: center; filter: drop-shadow(0 4px 6px rgba(15,23,42,0.12)); }
      .hd-card-title { font-size: 11.5px; font-weight: 700; color: #1e293b; text-align: center; line-height: 1.25; letter-spacing: -0.01em; }
      body.dark-ui .hd-card { background: #1e293b !important; border-color: #334155 !important; box-shadow: 0 6px 18px rgba(0,0,0,0.3); }
      body.dark-ui .hd-card-title { color: #f1f5f9 !important; }
      .hd-banner-card { border-radius: 18px; overflow: hidden; box-shadow: 0 10px 24px rgba(29, 51, 156, 0.14); border: 1px solid rgba(255,255,255,0.8); }
      .hd-dot { height: 6px; width: 6px; border-radius: 99px; background: #cbd5e1; transition: all 0.25s ease; }
      .hd-dot.active { width: 20px; background: #2b46c4; }
      footer.hd-nav-bar {
        background: rgba(255, 255, 255, 0.97) !important;
        border: 1px solid #e6ebf5 !important;
        border-radius: 22px !important;
        box-shadow: 0 10px 30px rgba(15, 23, 42, 0.12) !important;
      }
      body.dark-ui footer.hd-nav-bar { background: rgba(30,41,59,0.97) !important; border-color: #334155 !important; }
      .nav-btn .nav-ic-wrap { padding: 4px 14px; border-radius: 99px; transition: all 0.2s ease; }
      .nav-btn.hd-nav-active .nav-ic-wrap { background: #e8eeff; color: #243db8; }
      .nav-btn.hd-nav-active span { color: #243db8 !important; font-weight: 800 !important; }
    `;
    document.head.appendChild(st);
  }

  const HD_CARDS = [
    { t: "Paid Classes", fn: "openCoursesList(false,'all')", svg: `<svg viewBox="0 0 48 48" class="w-11 h-11"><defs><linearGradient id="g1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#5b73f5"/><stop offset="100%" stop-color="#283ea8"/></linearGradient></defs><rect x="6" y="9" width="36" height="24" rx="5" fill="url(#g1)"/><rect x="10" y="13" width="28" height="16" rx="2.5" fill="#e8eeff"/><polygon points="21,16.5 21,25.5 29.5,21" fill="#f59e0b"/><rect x="3" y="34.5" width="42" height="4.5" rx="2.2" fill="#1e2f80"/><circle cx="38" cy="11" r="4" fill="#fbbf24"/></svg>` },
    { t: "Free Courses", fn: "openCoursesList(true,'all')", svg: `<svg viewBox="0 0 48 48" class="w-11 h-11"><defs><linearGradient id="g2" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ff6b6b"/><stop offset="100%" stop-color="#e11d48"/></linearGradient></defs><rect x="8" y="21" width="32" height="20" rx="4" fill="url(#g2)"/><rect x="5" y="15" width="38" height="7.5" rx="2.5" fill="#fb7185"/><rect x="21" y="15" width="6" height="26" fill="#fde047"/><path d="M24 15c-5.5 0-9.5-4-7-7s7 3.5 7 7zm0 0c5.5 0 9.5-4 7-7s-7 3.5-7 7z" fill="#facc15"/></svg>` },
    { t: "Free Weekly Test", fn: "openWeeklyExamFolders()", svg: `<svg viewBox="0 0 48 48" class="w-11 h-11"><defs><linearGradient id="g3" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#3b82f6"/><stop offset="100%" stop-color="#1d4ed8"/></linearGradient></defs><rect x="7" y="10" width="34" height="31" rx="6" fill="#ffffff" stroke="#dbeafe" stroke-width="2"/><path d="M7 16a6 6 0 0 1 6-6h22a6 6 0 0 1 6 6v4H7v-4z" fill="url(#g3)"/><rect x="14" y="6" width="4" height="8" rx="2" fill="#1e3a8a"/><rect x="30" y="6" width="4" height="8" rx="2" fill="#1e3a8a"/><path d="M16 30l5.5 5.5L33 24" stroke="#10b981" stroke-width="4.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>` },
    { t: "Books", fn: "openBooksPage('All')", svg: `<svg viewBox="0 0 48 48" class="w-11 h-11"><rect x="7" y="28" width="34" height="10" rx="3" fill="#2563eb"/><rect x="10" y="31" width="24" height="4" rx="1.5" fill="#dbeafe"/><rect x="9" y="18" width="30" height="10" rx="3" fill="#f59e0b"/><rect x="13" y="21" width="22" height="4" rx="1.5" fill="#fef3c7"/><rect x="12" y="8" width="24" height="10" rx="3" fill="#10b981"/><rect x="16" y="11" width="16" height="4" rx="1.5" fill="#d1fae5"/></svg>` },
    { t: "Free PDF", fn: "openFreePdfs()", svg: `<svg viewBox="0 0 48 48" class="w-11 h-11"><defs><linearGradient id="g5" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f87171"/><stop offset="100%" stop-color="#dc2626"/></linearGradient></defs><path d="M11 6h18l10 10v24a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3z" fill="url(#g5)"/><path d="M29 6v10h10" fill="#fecaca"/><rect x="11" y="24" width="26" height="11" rx="3" fill="#ffffff"/><text x="24" y="32" font-size="8.5" font-weight="900" text-anchor="middle" fill="#dc2626">PDF</text></svg>` },
    { t: "Paid Test Series", fn: "openTestsByTag('Paid Test Series')", svg: `<svg viewBox="0 0 48 48" class="w-11 h-11"><rect x="8" y="8" width="19" height="32" rx="4" fill="#3b82f6"/><rect x="11" y="12" width="13" height="22" rx="2" fill="#eff6ff"/><rect x="21" y="10" width="20" height="26" rx="4" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.8"/><rect x="25" y="15" width="12" height="3" rx="1.5" fill="#ef4444"/><rect x="25" y="21" width="12" height="2.5" rx="1.2" fill="#94a3b8"/><rect x="25" y="26.5" width="9" height="2.5" rx="1.2" fill="#f59e0b"/><circle cx="37" cy="33" r="5" fill="#f59e0b"/><text x="37" y="35.5" font-size="7" font-weight="900" text-anchor="middle" fill="#fff">★</text></svg>` },
    { t: "Syllabus Previous", fn: "openMaterialCategory('syllabus_pyq','Syllabus & Previous Year')", svg: `<svg viewBox="0 0 48 48" class="w-11 h-11"><defs><linearGradient id="g7" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#84cc16"/><stop offset="100%" stop-color="#4d7c0f"/></linearGradient></defs><rect x="8" y="6" width="26" height="36" rx="5" fill="url(#g7)"/><rect x="13" y="14" width="16" height="3" rx="1.5" fill="#ecfccb"/><rect x="13" y="21" width="16" height="3" rx="1.5" fill="#ecfccb"/><rect x="13" y="28" width="11" height="3" rx="1.5" fill="#ecfccb"/><path d="M36 16l6 6-13 13-6-6z" fill="#f59e0b"/><path d="M23 29l-2 8 8-2z" fill="#fde047"/></svg>` },
    { t: "Premium PDF", fn: "openPremiumPdfs()", svg: `<svg viewBox="0 0 48 48" class="w-11 h-11"><defs><linearGradient id="g8" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#8b5cf6"/><stop offset="100%" stop-color="#5b21b6"/></linearGradient></defs><path d="M11 6h18l10 10v24a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3z" fill="url(#g8)"/><path d="M29 6v10h10" fill="#ddd6fe"/><rect x="15" y="24" width="18" height="12" rx="3" fill="#f59e0b"/><path d="M19 24v-3.5a5 5 0 0 1 10 0V24" stroke="#fef3c7" stroke-width="2.8" fill="none"/><circle cx="24" cy="30" r="2" fill="#4c1d95"/></svg>` },
    { t: "Free Test Series", fn: "openTestsByTag('Free Test Series')", svg: `<svg viewBox="0 0 48 48" class="w-11 h-11"><defs><linearGradient id="g9" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fb923c"/><stop offset="100%" stop-color="#ea580c"/></linearGradient></defs><rect x="9" y="9" width="30" height="33" rx="5" fill="url(#g9)"/><rect x="17" y="5" width="14" height="6" rx="2.5" fill="#fde047"/><path d="M17 25l5 5 10-10" stroke="#ffffff" stroke-width="3.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="15" y="34" width="18" height="3" rx="1.5" fill="#fed7aa"/></svg>` },
    { t: "Saved Question", fn: "openSavedQuestions()", svg: `<svg viewBox="0 0 48 48" class="w-11 h-11"><defs><linearGradient id="g10" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#a855f7"/><stop offset="100%" stop-color="#7e22ce"/></linearGradient></defs><path d="M12 6h24a3 3 0 0 1 3 3v33l-15-8-15 8V9a3 3 0 0 1 3-3z" fill="url(#g10)"/><polygon points="24,13 26.8,18.6 33,19.5 28.5,23.8 29.6,30 24,27 18.4,30 19.5,23.8 15,19.5 21.2,18.6" fill="#fde047"/></svg>` },
    { t: "New Vacancy", fn: "openVacancies()", svg: `<svg viewBox="0 0 48 48" class="w-11 h-11"><defs><linearGradient id="g11" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#b45309"/></linearGradient></defs><rect x="6" y="15" width="36" height="25" rx="5" fill="url(#g11)"/><path d="M17 15v-4a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v4" stroke="#78350f" stroke-width="3.2" fill="none"/><rect x="20" y="24" width="8" height="5" rx="1.5" fill="#fef3c7"/><circle cx="38" cy="13" r="6" fill="#ef4444" stroke="#fff" stroke-width="2"/></svg>` },
    { t: "Join Us", fn: "openJoinUs()", svg: `<svg viewBox="0 0 48 48" class="w-11 h-11"><defs><linearGradient id="g12" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#1d4ed8"/></linearGradient></defs><circle cx="24" cy="24" r="18" fill="url(#g12)"/><ellipse cx="24" cy="24" rx="8.5" ry="18" stroke="#e0f2fe" stroke-width="2.4" fill="none"/><line x1="6" y1="24" x2="42" y2="24" stroke="#e0f2fe" stroke-width="2.4"/><line x1="9" y1="15" x2="39" y2="15" stroke="#bae6fd" stroke-width="1.6"/><line x1="9" y1="33" x2="39" y2="33" stroke="#bae6fd" stroke-width="1.6"/></svg>` }
  ];

  const grid = $('rwa-grid');
  if (grid) {
    grid.className = 'grid grid-cols-3 gap-3';
    grid.innerHTML = HD_CARDS.map(x => `<button type="button" onclick="${x.fn}" class="hd-card"><div class="hd-card-icon">${x.svg}</div><span class="hd-card-title">${x.t}</span></button>`).join('');
  }// CRISP GREETING + PREMIUM FLOATING BOTTOM NAV
  const greet = $('home-greeting-name');
  if (greet) greet.className = 'font-extrabold text-[16px] text-slate-800 px-0.5 tracking-tight';

  const footer = document.querySelector('footer');
  if (footer) {
    footer.classList.add('hd-nav-bar');
    footer.querySelectorAll('.nav-btn').forEach(btn => {
      if (!btn.querySelector('.nav-ic-wrap')) {
        const ic = btn.querySelector('i, svg');
        if (ic) {
          const wrap = document.createElement('div');
          wrap.className = 'nav-ic-wrap';
          ic.parentNode.insertBefore(wrap, ic);
          wrap.appendChild(ic);
        }
      }
    });
  }

  function syncHdNavActive(tab) {
    document.querySelectorAll('.nav-btn').forEach(b => {
      b.classList.toggle('hd-nav-active', b.dataset.tab === tab);
    });
  }
  const _origSwitchHd = window.switchTabRaw;
  if (typeof _origSwitchHd === 'function') {
    window.switchTabRaw = function(t) {
      _origSwitchHd(t);
      syncHdNavActive(t);
    };
  }
  syncHdNavActive(typeof currentMainTab !== 'undefined' ? currentMainTab : 'home');

  // HD AUTO-SLIDING BANNER CAROUSEL WITH ACTIVE PILL DOTS
  let bannerAutoTimer = null, curBannerIdx = 0;

  function updateBannerDots(idx) {
    curBannerIdx = idx;
    const dots = document.querySelectorAll('#top-batches-dots .hd-dot');
    dots.forEach((d, i) => d.classList.toggle('active', i === idx));
  }

  window.renderTopBatches = function() {
    const slider = $('top-batches-slider'), dotsBox = $('top-batches-dots');
    if (!slider || !dotsBox) return;
    const paid = liveBatches.filter(b => !b.isTestSeries && Number(b.price) > 0 && (selectedExam === 'All' || b.exam === selectedExam || b.exam === 'All'));

    if (!paid.length) {
      slider.innerHTML = `<div class="w-full hd-banner-card bg-gradient-to-r from-[#1d339c] to-[#3b5bdb] p-5 text-white text-center space-y-1"><p class="text-[11px] font-bold uppercase tracking-wider text-indigo-200">SSC MIND MAP</p><p class="font-extrabold text-base">Top Target Batches</p><p class="text-xs text-indigo-100">Admin se Paid Batch add karein — yahan Full HD Banner dikhega.</p></div>`;
      dotsBox.innerHTML = '';
      clearInterval(bannerAutoTimer);
      return;
    }

    slider.innerHTML = paid.map(b => `
      <div onclick="openCourseModal('${b.id}')" class="w-full min-w-full snap-center hd-banner-card bg-slate-900 cursor-pointer relative">
        ${b.thumb
          ? `<img src="${b.thumb}" loading="eager" decoding="async" class="w-full aspect-video object-cover block">`
          : `<div class="w-full aspect-video rwa-header flex flex-col items-center justify-center text-white p-5 text-center">
              <span class="text-[10px] font-bold bg-white/20 px-3 py-0.5 rounded-full mb-1.5">${b.exam || 'SSC'}</span>
              <b class="text-lg leading-tight">${b.title}</b>
              <span class="mt-2.5 bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 px-4 py-1 rounded-full text-xs font-extrabold shadow">₹${b.price}/-</span>
            </div>`}
      </div>`).join('');

    dotsBox.className = 'flex justify-center items-center gap-1.5 pt-1';
    dotsBox.innerHTML = paid.map((_, i) => `<span class="hd-dot ${i === 0 ? 'active' : ''}"></span>`).join('');
    curBannerIdx = 0;

    slider.onscroll = () => {
      if (!slider.clientWidth) return;
      const idx = Math.round(slider.scrollLeft / slider.clientWidth);
      if (idx !== curBannerIdx && idx >= 0 && idx < paid.length) updateBannerDots(idx);
    };

    clearInterval(bannerAutoTimer);
    if (paid.length > 1) {
      bannerAutoTimer = setInterval(() => {
        if (!$('tab-home') || $('tab-home').classList.contains('hidden')) return;
        const next = (curBannerIdx + 1) % paid.length;
        slider.scrollTo({ left: next * slider.clientWidth, behavior: 'smooth' });
        updateBannerDots(next);
      }, 4000);
    }
  };

  renderTopBatches();
})();
const wSt = document.createElement('style');
  wSt.textContent = `
    body:not(.dark-ui), #main-scroll, #tab-home, #tab-batches, #tab-tests, #tab-profile, #listModal, #courseModal {
      background: #ffffff !important;
    }
    .hd-card {
      background: #ffffff !important;
      border: 1px solid #eceef2 !important;
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.06), 0 1px 3px rgba(0, 0, 0, 0.04) !important;
    }
    footer.hd-nav-bar {
      background: #ffffff !important;
      border: 1px solid #eceef2 !important;
      box-shadow: 0 6px 24px rgba(0, 0, 0, 0.09) !important;
    }
  `;
  document.head.appendChild(wSt);
