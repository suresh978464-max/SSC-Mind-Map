(function() {
  if (typeof firebase === 'undefined' || typeof db === 'undefined') return;

  const LIVE_WINDOW_MS = 10 * 60 * 1000; // 10 min ke andar active = Live
  const HEARTBEAT_MS = 4 * 60 * 1000;    // Har 4 min mein lightweight ping (Firebase quota safe)
  const esc = s => String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');

  function todayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function isAdmEmail(mail) {
    return String(mail || '').toLowerCase() === String(typeof ADMIN_EMAIL !== 'undefined' ? ADMIN_EMAIL : 'suresh978464@gmail.com').toLowerCase();
  }

  // ==================== 1. STUDENT ACTIVITY TRACKER (QUOTA-SAFE) ====================
  let lastWriteTs = 0;
  let lastActStr = '';
  let curActivity = '📱 App mein padh raha hai';
  let curActType = 'browse';
  let hbTimer = null;

  function getTodayStudyMins(addMins) {
    const tk = todayKey();
    const savedDay = localStorage.getItem('ssc_study_day');
    let mins = savedDay === tk ? (parseInt(localStorage.getItem('ssc_study_mins') || '0', 10) || 0) : 0;
    if (addMins > 0) mins += addMins;
    localStorage.setItem('ssc_study_day', tk);
    localStorage.setItem('ssc_study_mins', String(mins));
    return mins;
  }

  function pingPresence(activityText, actType, addMins, force) {
    const u = (typeof auth !== 'undefined' && auth.currentUser) ? auth.currentUser : null;
    if (!u || isAdmEmail(u.email)) return;
    if (document.visibilityState === 'hidden' && !force) return;

    const now = Date.now();
    const nextAct = activityText || curActivity;
    const nextType = actType || curActType;
    const actChanged = nextAct !== lastActStr;

    // Extra writes rokne ke liye smart throttle
    if (!force && !actChanged && (now - lastWriteTs) < 180000) return;
    if (!force && actChanged && (now - lastWriteTs) < 15000) return;

    curActivity = nextAct;
    curActType = nextType;
    lastActStr = nextAct;
    lastWriteTs = now;

    const studyMins = getTodayStudyMins(addMins || 0);
    try {
      db.collection('users').doc(u.uid).update({
        lastSeen: now,
        activeDay: todayKey(),
        lastActivity: nextAct.slice(0, 90),
        lastActType: nextType,
        studyMinsToday: studyMins
      }).catch(() => {});
    } catch (_) {}
  }

  function startStudentHeartbeat() {
    if (hbTimer) clearInterval(hbTimer);
    pingPresence('📱 App mein active', 'browse', 1, true);
    hbTimer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        pingPresence(curActivity, curActType, 4, false);
      }
    }, HEARTBEAT_MS);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      pingPresence(curActivity, curActType, 0, false);
    }
  });

  // Hook Video, Test & PDF opens to show exact topic student is studying
  window.addEventListener('load', () => {
    const _origVid = window.openVideo;
    if (typeof _origVid === 'function') {
      window.openVideo = function(id) {
        try {
          const c = (typeof liveClasses !== 'undefined' ? liveClasses : []).find(x => x.id === id);
          if (c) pingPresence(`🎥 Video: ${c.title}${c.subject ? ' (' + c.subject + ')' : ''}`, 'video', 1, true);
        } catch (_) {}
        return _origVid.apply(this, arguments);
      };
    }

    const _origTest = window.startTestById;
    if (typeof _origTest === 'function') {
      window.startTestById = function(id) {
        try {
          const t = (typeof liveTests !== 'undefined' ? liveTests : []).find(x => x.id === id);
          if (t) pingPresence(`📝 Test: ${t.title}`, 'test', 1, true);
        } catch (_) {}
        return _origTest.apply(this, arguments);
      };
    }

    const _origPdf = window.openPdfItem;
    if (typeof _origPdf === 'function') {
      window.openPdfItem = function(isPaid, id) {
        try {
          const list = isPaid ? (typeof livePaidPdfs !== 'undefined' ? livePaidPdfs : []) : (typeof liveFreePdfs !== 'undefined' ? liveFreePdfs : []);
          const m = list.find(x => x.id === id);
          if (m) pingPresence(`📄 PDF: ${m.title}`, 'pdf', 1, true);
        } catch (_) {}
        return _origPdf.apply(this, arguments);
      };
    }

    if (typeof auth !== 'undefined') {
      auth.onAuthStateChanged(u => {
        if (u && !isAdmEmail(u.email)) {
          setTimeout(startStudentHeartbeat, 2000);
        } else if (hbTimer) {
          clearInterval(hbTimer);
          hbTimer = null;
        }
      });
    }
  });

  // ==================== 2. ADMIN PANEL LIVE STUDY MONITOR UI ====================
  let allStudents = [];
  let lsUnsub = null;
  let lsTick = null;
  let lsListOpen = false;
  let lsTab = 'live';
  let lsSearch = '';

  function formatAgo(ts) {
    if (!ts) return 'Kabhi nahi';
    const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
    if (diffSec < 120) return 'Abhi Online';
    const m = Math.floor(diffSec / 60);
    if (m < 60) return `${m} min pehle`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h} hr pehle`;
    const d = Math.floor(h / 24);
    return `${d} din pehle`;
  }

  function isPaidStu(u) {
    return !!(u.isPremium || (Array.isArray(u.purchasedBatches) && u.purchasedBatches.length > 0));
  }

  function ensureMonitorCard() {
    const admScroll = document.getElementById('adm-scroll');
    if (!admScroll || document.getElementById('adm-live-stu-box')) return;

    const cardHtml = `
      <div id="adm-live-stu-box" class="bg-white rounded-2xl border-2 border-indigo-200 shadow-sm p-3.5 space-y-3">
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            <span class="relative flex h-2.5 w-2.5">
              <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span class="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            </span>
            <h4 class="font-extrabold text-xs text-[#1a2e8a]">📊 Live Students & Padhai Monitor</h4>
          </div>
          <button type="button" onclick="lsRefreshUI()" class="text-[10px] font-bold bg-indigo-50 text-[#2740a8] px-2 py-1 rounded-lg border border-indigo-200">🔄 Refresh</button>
        </div>

        <div class="grid grid-cols-4 gap-1.5 text-center">
          <button type="button" onclick="lsOpenTab('live')" class="bg-emerald-50 border border-emerald-200 rounded-xl p-2 active:scale-95 transition">
            <p id="ls-cnt-live" class="font-extrabold text-lg text-emerald-700 leading-none">0</p>
            <p class="text-[9.5px] font-bold text-emerald-800 mt-1">🟢 Live Abhi</p>
          </button>
          <button type="button" onclick="lsOpenTab('today')" class="bg-sky-50 border border-sky-200 rounded-xl p-2 active:scale-95 transition">
            <p id="ls-cnt-today" class="font-extrabold text-lg text-sky-700 leading-none">0</p>
            <p class="text-[9.5px] font-bold text-sky-800 mt-1">📅 Aaj Padhe</p>
          </button>
          <button type="button" onclick="lsOpenTab('all')" class="bg-indigo-50 border border-indigo-200 rounded-xl p-2 active:scale-95 transition">
            <p id="ls-cnt-total" class="font-extrabold text-lg text-[#2740a8] leading-none">0</p>
            <p class="text-[9.5px] font-bold text-indigo-900 mt-1">👥 Total</p>
          </button>
          <button type="button" onclick="lsOpenTab('paid')" class="bg-amber-50 border border-amber-200 rounded-xl p-2 active:scale-95 transition">
            <p id="ls-cnt-paid" class="font-extrabold text-lg text-amber-700 leading-none">0</p>
            <p class="text-[9.5px] font-bold text-amber-900 mt-1">💎 Paid</p>
          </button>
        </div>

        <div id="ls-activity-bar" class="bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 flex flex-wrap items-center justify-between gap-1.5 text-[10.5px] font-bold text-slate-700">
          <span>🎥 Video: <b id="ls-act-vid" class="text-indigo-700">0</b></span>
          <span>📝 Test: <b id="ls-act-test" class="text-emerald-700">0</b></span>
          <span>📄 PDF: <b id="ls-act-pdf" class="text-rose-600">0</b></span>
          <span>📱 App: <b id="ls-act-app" class="text-slate-800">0</b></span>
        </div>

        <button id="ls-toggle-btn" type="button" onclick="lsToggleList()" class="w-full bg-[#2740a8] text-white py-2 rounded-xl text-xs font-extrabold shadow-sm">
          👀 Padhne Wale Bachon Ki List Dekhein ▾
        </button>

        <div id="ls-list-wrap" class="hidden space-y-2 pt-1 border-t">
          <div id="ls-tabs" class="grid grid-cols-4 gap-1"></div>
          <input id="ls-search-in" type="text" oninput="lsSetSearch(this.value)" placeholder="🔍 Naam / Phone / Email search karein..." class="w-full bg-slate-50 border rounded-xl p-2 text-xs">
          <div id="ls-rows" class="space-y-1.5 max-h-72 overflow-y-auto text-xs"></div>
        </div>
      </div>
    `;

    const ghBox = document.getElementById('adm-gh-sync-box');
    if (ghBox) ghBox.insertAdjacentHTML('afterend', cardHtml);
    else admScroll.insertAdjacentHTML('afterbegin', cardHtml);
  }

  window.lsToggleList = function() {
    lsListOpen = !lsListOpen;
    renderMonitorUI();
  };

  window.lsOpenTab = function(t) {
    lsTab = t;
    lsListOpen = true;
    renderMonitorUI();
  };

  window.lsSetSearch = function(val) {
    lsSearch = String(val || '').trim().toLowerCase();
    renderMonitorRows();
  };

  window.lsRefreshUI = function() {
    renderMonitorUI();
  };

  function renderMonitorUI() {
    ensureMonitorCard();
    const now = Date.now();
    const tk = todayKey();
    const students = allStudents.filter(u => !isAdmEmail(u.email));

    const liveList = students.filter(u => u.lastSeen && (now - u.lastSeen) <= LIVE_WINDOW_MS);
    const todayList = students.filter(u => u.activeDay === tk || (u.lastSeen && (now - u.lastSeen) <= LIVE_WINDOW_MS));
    const paidList = students.filter(isPaidStu);

    const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.innerText = v; };
    setTxt('ls-cnt-live', liveList.length);
    setTxt('ls-cnt-today', todayList.length);
    setTxt('ls-cnt-total', students.length);
    setTxt('ls-cnt-paid', paidList.length);

    let vCnt = 0, tCnt = 0, pCnt = 0, aCnt = 0;
    liveList.forEach(u => {
      if (u.lastActType === 'video') vCnt++;
      else if (u.lastActType === 'test') tCnt++;
      else if (u.lastActType === 'pdf') pCnt++;
      else aCnt++;
    });
    setTxt('ls-act-vid', vCnt);
    setTxt('ls-act-test', tCnt);
    setTxt('ls-act-pdf', pCnt);
    setTxt('ls-act-app', aCnt);

    const wrap = document.getElementById('ls-list-wrap');
    const tbtn = document.getElementById('ls-toggle-btn');
    if (wrap) wrap.classList.toggle('hidden', !lsListOpen);
    if (tbtn) tbtn.innerText = lsListOpen ? '▲ List Band Karein' : `👀 Padhne Wale Bachon Ki List Dekhein (${liveList.length} Live • ${todayList.length} Aaj) ▾`;

    if (lsListOpen) {
      const tabsEl = document.getElementById('ls-tabs');
      if (tabsEl) {
        tabsEl.innerHTML = [
          ['live', `🟢 Live (${liveList.length})`],
          ['today', `📅 Aaj (${todayList.length})`],
          ['paid', `💎 Paid (${paidList.length})`],
          ['all', `👥 Sab (${students.length})`]
        ].map(([k, l]) =>
          `<button type="button" onclick="lsOpenTab('${k}')" class="py-1.5 rounded-lg text-[10px] font-extrabold ${lsTab === k ? 'bg-[#2740a8] text-white shadow-sm' : 'bg-slate-100 text-slate-700'}">${l}</button>`
        ).join('');
      }
      renderMonitorRows();
    }
  }

  function renderMonitorRows() {
    const box = document.getElementById('ls-rows');
    if (!box) return;
    const now = Date.now();
    const tk = todayKey();
    let list = allStudents.filter(u => !isAdmEmail(u.email));

    if (lsTab === 'live') list = list.filter(u => u.lastSeen && (now - u.lastSeen) <= LIVE_WINDOW_MS);
    else if (lsTab === 'today') list = list.filter(u => u.activeDay === tk || (u.lastSeen && (now - u.lastSeen) <= LIVE_WINDOW_MS));
    else if (lsTab === 'paid') list = list.filter(isPaidStu);

    if (lsSearch) {
      list = list.filter(u => `${u.name || ''} ${u.phone || ''} ${u.email || ''} ${u.targetExam || ''} ${u.lastActivity || ''}`.toLowerCase().includes(lsSearch));
    }

    list.sort((a, b) => (b.lastSeen || 0) - (a.lastSeen || 0) || (b.createdAt || 0) - (a.createdAt || 0));

    if (!list.length) {
      box.innerHTML = `<div class="p-4 text-center text-slate-400 border border-dashed rounded-xl">Is section mein abhi koi student nahi hai.</div>`;
      return;
    }

    box.innerHTML = list.slice(0, 80).map((u, i) => {
      const isOnline = !!(u.lastSeen && (now - u.lastSeen) <= LIVE_WINDOW_MS);
      const minsToday = (u.activeDay === tk && u.studyMinsToday) ? Number(u.studyMinsToday) : 0;
      const actText = u.lastActivity || (u.lastSeen ? '📱 App mein active' : 'Abhi tak active nahi hua');
      const paidTag = isPaidStu(u) ? `<span class="text-[9px] font-extrabold bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded-full">💎 PAID</span>` : '';
      return `
        <div class="p-2.5 rounded-xl border ${isOnline ? 'bg-emerald-50/50 border-emerald-200' : 'bg-white border-slate-200'} space-y-1">
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-1.5 min-w-0">
              <span class="w-2 h-2 rounded-full shrink-0 ${isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'}"></span>
              <b class="text-slate-900 truncate">${i + 1}. ${esc(u.name || 'Student')}</b>
              ${paidTag}
            </div>
            <span class="text-[10px] font-bold shrink-0 ${isOnline ? 'text-emerald-700' : 'text-slate-400'}">${formatAgo(u.lastSeen)}</span>
          </div>
          <div class="flex items-center justify-between gap-2 text-[10.5px] text-slate-500">
            <span class="truncate">${esc(u.phone || '-')} • ${esc(u.targetExam || 'SSC')}</span>
            ${minsToday > 0 ? `<span class="font-extrabold text-[#2740a8] shrink-0">⏱ ${minsToday} min aaj</span>` : ''}
          </div>
          <p class="text-[11px] font-semibold text-slate-700 bg-white/80 border border-slate-100 rounded-lg px-2 py-1 truncate">${esc(actText)}</p>
        </div>
      `;
    }).join('');
  }

  function startMonitorListener() {
    ensureMonitorCard();
    if (lsUnsub) return;
    lsUnsub = db.collection('users').onSnapshot(s => {
      allStudents = s.docs.map(d => ({ id: d.id, ...d.data() }));
      renderMonitorUI();
    }, () => {});
    if (lsTick) clearInterval(lsTick);
    lsTick = setInterval(() => {
      if (document.getElementById('adminModal') && !document.getElementById('adminModal').classList.contains('hidden')) {
        renderMonitorUI();
      }
    }, 30000);
  }

  const _origStartAdmLs = window.startAdminListeners;
  window.startAdminListeners = function() {
    if (typeof _origStartAdmLs === 'function') _origStartAdmLs();
    startMonitorListener();
  };

  const _origOpenAdmLs = window.openAdminPanel;
  window.openAdminPanel = function() {
    if (typeof _origOpenAdmLs === 'function') _origOpenAdmLs();
    if (typeof currentUser !== 'undefined' && currentUser && isAdmEmail(currentUser.email)) {
      startMonitorListener();
    }
  };
})();
