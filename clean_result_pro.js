(function() {
  const byId = id => document.getElementById(id);
  const esc = s => String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const escJs = s => String(s || '').replace(/\\/g,'\\\\').replace(/'/g,"\\'");

  function fmtHMS(sec) {
    sec = Math.max(0, Math.floor(sec || 0));
    return `${String(Math.floor(sec/3600)).padStart(2,'0')}:${String(Math.floor((sec%3600)/60)).padStart(2,'0')}:${String(sec%60).padStart(2,'0')}`;
  }

  function sanitizeRichHtml(raw) {
    let s = String(raw || '').trim();
    if (!s) return '';
    if (!/<(?:br|b|strong|i|em|u|sup|sub|p|div|span|ul|ol|li|img|svg)\b/i.test(s)) {
      return esc(s).replace(/\r?\n/g, '<br>');
    }
    s = s.replace(/<\s*(script|iframe|object|embed|style|link)[^>]*>[\s\S]*?<\/\s*\1\s*>/gi, '');
    s = s.replace(/\son\w+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
    s = s.replace(/javascript\s*:/gi, '');
    return s.replace(/\r?\n/g, '<br>');
  }

  function formatTeacherText(raw) {
    const clean = sanitizeRichHtml(raw);
    if (!clean) return '';
    return clean
      .replace(/(?:^|<br>)\s*((?:Step\s*\d+|स्टेप\s*\d+|Trick|Formula|Shortcut|Note|Important|Concept|Rule|उत्तर|हल|नियम|सूत्र|ट्रिक|शॉर्टकट|स्मार्ट\s*ट्रिक|टीचर\s*फॉर्मूला|उदाहरण|तुलना|ध्यान\s*दें)\s*[^:<]{0,25}:)/gi, '<br><b class="text-slate-900">$1</b>')
      .replace(/^<br>/, '');
  }

  function getShiftText(q) {
    if (!q) return '';
    return String(q.shiftPattern ?? q.shift_pattern ?? q.shift ?? q.pattern ?? q.exam_shift ?? q.examShift ?? q.asked_in ?? q.askedIn ?? q.pyq ?? q.source ?? '').trim();
  }

  function getRepeatText(q) {
    if (!q) return '';
    const v = q.repeatCount ?? q.repeat_count ?? q.repeat ?? q.repeats ?? q.repeated ?? q.repeat_shifts ?? q.repeatShifts ?? q.shift_count ?? q.shiftCount ?? q.frequency ?? q.freq ?? '';
    const s = String(v).trim();
    if (!s || s === '0' || s === 'false' || s === 'null' || s === 'undefined') return '';
    return /^\d+$/.test(s) ? `${s} Shifts mein repeated` : s;
  }

  if (!byId('rfp-pro-css')) {
    document.head.insertAdjacentHTML('beforeend', `<style id="rfp-pro-css">
      #sscCleanResultOverlay .rfp-rich svg { max-width: 100%; height: auto; display: block; margin: 8px auto; background: #fff; border-radius: 10px; padding: 6px; border: 1px solid #e2e8f0; }
      #sscCleanResultOverlay .rfp-rich img { max-width: 100%; max-height: 240px; border-radius: 10px; margin: 6px 0; object-fit: contain; background: #fff; }
      #sscCleanResultOverlay .rfp-rich { font-size: 14.5px; font-weight: 700; line-height: 1.65; color: #0f172a; }
    </style>`);
  }

  function ensureCleanOverlay() {
    if (byId('sscCleanResultOverlay')) return;
    document.body.insertAdjacentHTML('beforeend', `
      <div id="sscCleanResultOverlay" style="display:none;position:fixed;inset:0;z-index:99999;background:#f4f6fb;flex-direction:column;">
        <div id="rfp-hdr" class="rwa-header text-white px-4 py-3.5 flex items-center gap-3 shrink-0 shadow"></div>
        <div id="rfp-tabs" class="bg-white border-b px-3 py-2.5 flex gap-2 overflow-x-auto no-scrollbar shrink-0"></div>
        <div id="rfp-body" class="flex-1 overflow-y-auto p-3.5 pb-20 space-y-3.5"></div>
        <div id="rfp-foot" class="p-3 bg-white border-t shrink-0"></div>
      </div>
    `);
  }
  ensureCleanOverlay();

  let rfpTest = null, rfpElapsed = 0, rfpLastFirstQ = '', rfpPos = 2, rfpNeg = 0.25;
  let rfpRank = { rank: 1, total: 1, percentile: 100 };
  let rfpMode = 'closed'; // 'closed' | 'result' | 'solutions'
  let rfpSolFilter = 'all', rfpSolSec = 'All';
  const rfpBoardCache = {};

  // Track real elapsed seconds during active quiz
  setInterval(() => {
    const qm = byId('quizModal');
    if (qm && !qm.classList.contains('hidden') && (typeof quizSubmitted === 'undefined' || !quizSubmitted) &&
        typeof activeQuestions !== 'undefined' && activeQuestions.length) {
      const fq = (activeQuestions[0] && activeQuestions[0].q_en) || '';
      if (fq !== rfpLastFirstQ) { rfpLastFirstQ = fq; rfpElapsed = 0; }
      rfpElapsed++;
    }
  }, 1000);

  function uidOf() { return (typeof currentUser !== 'undefined' && currentUser && currentUser.uid) ? currentUser.uid : 'guest'; }
  function locKey(tid) { return `ssc_att_${tid}_${uidOf()}`; }
  function getLocalAtt(tid) { try { return JSON.parse(localStorage.getItem(locKey(tid)) || 'null'); } catch (_) { return null; } }
  function setLocalAtt(tid, d) { try { localStorage.setItem(locKey(tid), JSON.stringify(d)); } catch (_) {} }

  function getSecs(qs) {
    const out = [];
    (qs || []).forEach(q => { const s = (q.section || q.sec || 'General').trim(); if (!out.includes(s)) out.push(s); });
    return out;
  }

  function findActiveTest() {
    if (rfpTest) return rfpTest;
    const qs = (typeof activeQuestions !== 'undefined' && activeQuestions) ? activeQuestions : [];
    const ttl = (byId('quiz-title') && byId('quiz-title').innerText || '').trim();
    const list = (typeof liveTests !== 'undefined' && liveTests) ? liveTests : [];
    return list.find(t => t.title === ttl) || list.find(t => (t.questions || []).length === qs.length && qs[0] && t.questions[0] && t.questions[0].q_en === qs[0].q_en) || null;
  }

  function hideOldOverlays() {
    ['efSubmitOverlay', 'efSubmittedOverlay', 'efResultOverlay'].forEach(id => {
      if (byId(id)) byId(id).style.display = 'none';
    });
    ['rwaSubmitSummary', 'rwaSubmittedSheet', 'testTermsModal', 'testStartModal', 'quizModal'].forEach(id => {
      if (byId(id)) byId(id).classList.add('hidden');
    });
  }

  window.rfpCloseAll = function() {
    rfpMode = 'closed';
    if (byId('sscCleanResultOverlay')) byId('sscCleanResultOverlay').style.display = 'none';
    hideOldOverlays();
    try { if (typeof quizTimerInterval !== 'undefined') clearInterval(quizTimerInterval); } catch (_) {}
    try {
      if (typeof backStack !== 'undefined' && Array.isArray(backStack)) {
        backStack = backStack.filter(x => {
          const s = x && x.fn ? x.fn.toString() : '';
          return !/quizModal|testTermsModal|testStartModal|rwaSubmitSummary/i.test(s);
        });
      }
    } catch (_) {}
  };

  function renderLeaderboardRows(rows, uid, ovScore, ovMax, ovC) {
    rows.sort((a, b) => (Number(b.score || 0) - Number(a.score || 0)) || (Number(a.timeSecs || 99999) - Number(b.timeSecs || 99999)));
    const total = rows.length;
    const myIdx = rows.findIndex(r => r.userId === uid);
    const rank = myIdx >= 0 ? myIdx + 1 : total;
    const pct = total === 1 ? (ovC > 0 ? 100 : 0) : Math.round(((total - rank) / total) * 1000) / 10;
    rfpRank = { rank, total, percentile: pct };

    if (byId('rfp-rk')) byId('rfp-rk').innerHTML = `${rank} <span class="text-[11px] font-semibold text-slate-400">/ ${total}</span>`;
    if (byId('rfp-pc')) byId('rfp-pc').innerText = `${pct}%`;

    const box = byId('rfp-top10');
    if (!box) return;
    const medals = ['🥇', '🥈', '🥉'];
    box.innerHTML = rows.slice(0, 10).map((r, i) => {
      const me = r.userId === uid;
      return `<div class="flex items-center justify-between gap-2 p-2.5 rounded-xl border ${me ? 'bg-indigo-50 border-[#3b5bdb]' : 'bg-slate-50 border-slate-200'}">
        <div class="flex items-center gap-2.5 min-w-0">
          <span class="w-7 h-7 rounded-full ${i<3?'bg-amber-100 text-base':'bg-white border text-xs font-extrabold'} flex items-center justify-center shrink-0">${i<3?medals[i]:(i+1)}</span>
          <div class="min-w-0">
            <p class="font-extrabold text-xs text-slate-900 truncate">${esc(r.userName||'Student')}${me?' <span class="text-[9px] bg-[#3b5bdb] text-white px-1.5 py-0.5 rounded-full">You</span>':''}</p>
            <p class="text-[10px] text-slate-500">Acc: ${r.accuracy??0}% • ⏱ ${fmtHMS(r.timeSecs||0)}</p>
          </div>
        </div>
        <div class="text-right shrink-0"><b class="text-xs text-[#2740a8]">${Number(r.score||0)}</b><p class="text-[9px] text-slate-400">/ ${Number(r.maxMarks||ovMax)}</p></div>
      </div>`;
    }).join('');
  }

  async function loadLeaderboard(tObj, ovScore, ovMax, ovC, ovW, ovS, ovAcc, saveNow) {
    const qs = (typeof activeQuestions !== 'undefined' && activeQuestions) ? activeQuestions : [];
    const uid = uidOf();
    const testId = tObj ? tObj.id : null;
    const payload = {
      testId: testId || 'custom',
      testTitle: (tObj && tObj.title) || (byId('quiz-title') && byId('quiz-title').innerText) || 'Test',
      userId: uid,
      userName: (typeof userProfile !== 'undefined' && userProfile && userProfile.name) || (typeof currentUser !== 'undefined' && currentUser && currentUser.email ? currentUser.email.split('@')[0] : 'Student'),
      score: ovScore, maxMarks: ovMax, correct: ovC, wrong: ovW, skipped: ovS,
      total: qs.length, accuracy: ovAcc, timeSecs: rfpElapsed,
      answers: (typeof userAnswers !== 'undefined' ? userAnswers : []).map(v => (v === null || v === undefined) ? null : Number(v)),
      createdAt: Date.now()
    };

    if (saveNow && testId) {
      setLocalAtt(testId, payload);
      delete rfpBoardCache[testId];
      if (typeof currentUser !== 'undefined' && currentUser) {
        try { await db.collection('test_attempts').doc(`${testId}_${currentUser.uid}`).set(payload); } catch (_) {}
      }
    }

    // Use short in-memory cache when switching section tabs (0 extra Firestore reads!)
    const cached = testId ? rfpBoardCache[testId] : null;
    if (!saveNow && cached && (Date.now() - cached.at) < 120000) {
      const rowsCopy = cached.rows.slice();
      if (!rowsCopy.some(r => r.userId === uid)) rowsCopy.push(payload);
      renderLeaderboardRows(rowsCopy, uid, ovScore, ovMax, ovC);
      return;
    }

    let rows = [];
    if (testId && typeof currentUser !== 'undefined' && currentUser) {
      try {
        const snap = await db.collection('test_attempts').where('testId', '==', testId).limit(50).get();
        rows = snap.docs.map(d => d.data());
        rfpBoardCache[testId] = { rows: rows.slice(), at: Date.now() };
      } catch (_) {}
    }
    if (!rows.length) rows = [payload];
    else if (!rows.some(r => r.userId === uid)) rows.push(payload);

    renderLeaderboardRows(rows, uid, ovScore, ovMax, ovC);
  }

  window.rfpRenderResult = function(secFilter = 'Overall', saveNow = false) {
    ensureCleanOverlay();
    hideOldOverlays();
    rfpMode = 'result';

    const qs = (typeof activeQuestions !== 'undefined' && activeQuestions) ? activeQuestions : [];
    const ans = (typeof userAnswers !== 'undefined' && userAnswers) ? userAnswers : [];
    const tObj = findActiveTest();
    rfpPos = Number((tObj && tObj.posMarks) ?? rfpPos ?? 2);
    rfpNeg = Number((tObj && tObj.negMarks) ?? rfpNeg ?? 0.25);
    const secs = getSecs(qs);

    byId('rfp-hdr').innerHTML = `<button type="button" onclick="rfpCloseAll()" class="p-1.5 bg-white/20 rounded-full text-white font-bold text-sm">←</button><h3 class="font-extrabold text-base">Results</h3>`;
    byId('rfp-tabs').innerHTML = ['Overall', ...secs].map(t => `<button type="button" onclick="rfpRenderResult('${escJs(t)}', false)" class="px-3.5 py-1.5 rounded-lg text-xs font-bold shrink-0 ${t===secFilter?'bg-slate-800 text-white shadow':'bg-slate-100 text-slate-600'}">${esc(t)}</button>`).join('');

    let tot = 0, c = 0, w = 0, s = 0, ovC = 0, ovW = 0, ovS = 0;
    qs.forEach((q, i) => {
      const u = ans[i], ok = u !== null && u !== undefined && Number(u) === Number(q.ans);
      if (u === null || u === undefined) ovS++; else if (ok) ovC++; else ovW++;
      if (secFilter !== 'Overall' && (q.section || q.sec || 'General').trim() !== secFilter) return;
      tot++;
      if (u === null || u === undefined) s++; else if (ok) c++; else w++;
    });

    const att = c + w;
    const net = Math.round(((c * rfpPos) - (w * rfpNeg)) * 100) / 100;
    const maxM = Math.round((tot * rfpPos) * 100) / 100;
    const acc = att ? Math.round((c / att) * 100) : 0;
    const ovScore = Math.round(((ovC * rfpPos) - (ovW * rfpNeg)) * 100) / 100;
    const ovMax = Math.round((qs.length * rfpPos) * 100) / 100;
    const ovAcc = (ovC + ovW) ? Math.round((ovC / (ovC + ovW)) * 100) : 0;

    const secRows = secs.map(sec => {
      let st = 0, sc = 0, sw = 0;
      qs.forEach((q, i) => {
        if ((q.section || q.sec || 'General').trim() !== sec) return;
        st++;
        const u = ans[i];
        if (u !== null && u !== undefined) { if (Number(u) === Number(q.ans)) sc++; else sw++; }
      });
      const sAtt = sc + sw, sNet = Math.round(((sc * rfpPos) - (sw * rfpNeg)) * 100) / 100, sMax = Math.round((st * rfpPos) * 100) / 100;
      return `<tr class="border-t border-slate-200"><td class="py-2.5 px-2.5 font-bold text-slate-800 text-[11px] bg-slate-50/70">${esc(sec)}</td><td class="py-2.5 px-2 text-center text-xs"><b class="text-slate-900">${sNet}</b><span class="text-[10px] text-slate-400"> /${sMax}</span></td><td class="py-2.5 px-2 text-center text-xs ${sAtt>0?'border-l-2 border-[#3b5bdb]':''}"><b class="text-slate-900">${sAtt}</b><span class="text-[10px] text-slate-400"> /${st}</span></td></tr>`;
    }).join('');

    const R = 42, C = 2 * Math.PI * R, cLen = tot ? (c / tot) * C : 0, wLen = tot ? (w / tot) * C : 0;
    byId('rfp-body').innerHTML = `
      <div class="bg-white rounded-2xl border border-slate-200 p-4 space-y-4 shadow-sm">
        <h4 class="font-extrabold text-sm text-slate-900">${secFilter === 'Overall' ? 'Overall Performance Summary' : esc(secFilter) + ' Summary'}</h4>
        <div class="grid grid-cols-2 gap-3.5 text-xs">
          <div class="flex items-center gap-2.5"><span class="w-10 h-10 rounded-full bg-rose-500 text-white flex items-center justify-center text-base shrink-0">🏅</span><div><p id="rfp-rk" class="font-extrabold text-sm text-slate-900">${rfpRank.rank} <span class="text-[11px] text-slate-400">/ ${rfpRank.total}</span></p><p class="text-slate-500">Rank</p></div></div>
          <div class="flex items-center gap-2.5"><span class="w-10 h-10 rounded-full bg-purple-600 text-white flex items-center justify-center text-base shrink-0">⭐</span><div><p class="font-extrabold text-sm text-slate-900">${net} <span class="text-[11px] text-slate-400">/ ${maxM}</span></p><p class="text-slate-500">Score</p></div></div>
          <div class="flex items-center gap-2.5"><span class="w-10 h-10 rounded-full bg-cyan-500 text-white flex items-center justify-center text-base shrink-0">📝</span><div><p class="font-extrabold text-sm text-slate-900">${att} <span class="text-[11px] text-slate-400">/ ${tot}</span></p><p class="text-slate-500">Attempted</p></div></div>
          <div class="flex items-center gap-2.5"><span class="w-10 h-10 rounded-full bg-emerald-500 text-white flex items-center justify-center text-base shrink-0">🎯</span><div><p class="font-extrabold text-sm text-slate-900">${acc}%</p><p class="text-slate-500">Accuracy</p></div></div>
          <div class="flex items-center gap-2.5 col-span-2"><span class="w-10 h-10 rounded-full bg-indigo-500 text-white flex items-center justify-center text-base shrink-0">📊</span><div><p id="rfp-pc" class="font-extrabold text-sm text-slate-900">${rfpRank.percentile}%</p><p class="text-slate-500">Percentile</p></div></div>
        </div>
        <div class="border-t pt-3 flex justify-between text-xs text-slate-600"><span>⏱ Total Time Spent</span><b class="font-mono text-slate-900">${fmtHMS(rfpElapsed)}</b></div>
      </div>
      <div class="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-sm">
        <h4 class="font-extrabold text-sm text-slate-900">Attempt Analysis (${esc(secFilter)})</h4>
        <div class="flex flex-col items-center py-1">
          <div class="relative w-36 h-36"><svg viewBox="0 0 100 100" class="w-full h-full"><circle cx="50" cy="50" r="${R}" fill="none" stroke="#e2e8f0" stroke-width="11"/>${cLen>0?`<circle cx="50" cy="50" r="${R}" fill="none" stroke="#10b981" stroke-width="11" stroke-dasharray="${cLen} ${C}" transform="rotate(-90 50 50)"/>`:''}${wLen>0?`<circle cx="50" cy="50" r="${R}" fill="none" stroke="#ef4444" stroke-width="11" stroke-dasharray="${wLen} ${C}" stroke-dashoffset="${-cLen}" transform="rotate(-90 50 50)"/>`:''}</svg><div class="absolute inset-0 flex flex-col items-center justify-center"><span class="font-extrabold text-2xl text-slate-800">${tot}</span><span class="text-[10px] font-semibold text-slate-500">Total Qs</span></div></div>
          <div class="grid grid-cols-3 gap-2 w-full pt-3 text-center text-xs"><div class="bg-emerald-50 border border-emerald-200 rounded-xl py-2"><b class="text-emerald-700 text-sm">${c}</b><p class="text-[10px] text-emerald-700 font-semibold">Correct</p></div><div class="bg-rose-50 border border-rose-200 rounded-xl py-2"><b class="text-rose-600 text-sm">${w}</b><p class="text-[10px] text-rose-600 font-semibold">Wrong</p></div><div class="bg-slate-100 border border-slate-200 rounded-xl py-2"><b class="text-slate-700 text-sm">${s}</b><p class="text-[10px] text-slate-600 font-semibold">Skipped</p></div></div>
        </div>
      </div>
      <div class="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-sm">
        <div class="flex justify-between items-center"><h4 class="font-extrabold text-sm text-slate-900">Subject-Wise Analysis</h4><span class="text-[11px] font-bold bg-slate-100 text-slate-600 px-2.5 py-1 rounded-full">${secs.length} Subjects</span></div>
        <div class="overflow-hidden rounded-xl border border-slate-200"><table class="w-full text-left border-collapse"><thead><tr class="bg-slate-50 text-[11px] font-bold text-slate-500"><th class="py-2 px-2.5">Section</th><th class="py-2 px-2 text-center text-sky-600">Score</th><th class="py-2 px-2 text-center text-sky-600">Attempted</th></tr></thead><tbody>${secRows}<tr class="border-t-2 border-slate-300 bg-slate-100/80"><td class="py-2.5 px-2.5 font-extrabold text-xs">OVERALL</td><td class="py-2.5 px-2 text-center text-xs"><b>${ovScore}</b><span class="text-[10px] text-slate-500"> /${ovMax}</span></td><td class="py-2.5 px-2 text-center text-xs border-l-2 border-[#3b5bdb]"><b>${ovC+ovW}</b><span class="text-[10px] text-slate-500"> /${qs.length}</span></td></tr></tbody></table></div>
      </div>
      <div class="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-sm">
        <div class="flex justify-between items-center"><h4 class="font-extrabold text-sm text-slate-900">🏆 Top 10 Leaderboard</h4><span class="text-[10px] font-bold bg-amber-100 text-amber-800 px-2.5 py-0.5 rounded-full">Live Rank</span></div>
        <div id="rfp-top10" class="space-y-2"><p class="text-xs text-slate-400 text-center py-2">Loading Top 10...</p></div>
      </div>`;

    byId('rfp-foot').innerHTML = `<button type="button" onclick="rfpRenderSolutions('all','All')" class="w-full bg-[#3b5bdb] text-white py-3 rounded-xl text-sm font-extrabold shadow-md">View Solutions</button>`;
    byId('rfp-body').scrollTop = 0;
    byId('sscCleanResultOverlay').style.display = 'flex';

    loadLeaderboard(tObj, ovScore, ovMax, ovC, ovW, ovS, ovAcc, saveNow);
  };

  window.rfpRenderSolutions = function(filter = 'all', secFilter) {
    ensureCleanOverlay();
    hideOldOverlays();
    rfpMode = 'solutions';
    if (filter) rfpSolFilter = filter;
    if (secFilter !== undefined) rfpSolSec = secFilter;

    const qs = (typeof activeQuestions !== 'undefined' && activeQuestions) ? activeQuestions : [];
    const ans = (typeof userAnswers !== 'undefined' && userAnswers) ? userAnswers : [];
    const tObj = findActiveTest();
    rfpPos = Number((tObj && tObj.posMarks) ?? rfpPos ?? 2);
    rfpNeg = Number((tObj && tObj.negMarks) ?? rfpNeg ?? 0.25);
    const secs = getSecs(qs);
    if (rfpSolSec !== 'All' && !secs.includes(rfpSolSec)) rfpSolSec = 'All';

    let cCor = 0, cWrg = 0, cSkp = 0;
    qs.forEach((q, i) => {
      const u = ans[i];
      if (u === null || u === undefined) cSkp++;
      else if (Number(u) === Number(q.ans)) cCor++;
      else cWrg++;
    });

    byId('rfp-hdr').innerHTML = `<button type="button" onclick="rfpRenderResult('Overall', false)" class="p-1.5 bg-white/20 rounded-full text-white font-bold text-sm">←</button><h3 class="font-extrabold text-base">Solutions & Answer Key</h3>`;
    byId('rfp-tabs').innerHTML = [
      ['all', `All (${qs.length})`],
      ['correct', `✅ Correct (${cCor})`],
      ['wrong', `❌ Wrong (${cWrg})`],
      ['skipped', `⚪ Skipped (${cSkp})`]
    ].map(([k, l]) => `<button type="button" onclick="rfpRenderSolutions('${k}','${escJs(rfpSolSec)}')" class="px-3.5 py-1.5 rounded-xl text-xs font-extrabold shrink-0 ${rfpSolFilter===k?'bg-[#3b5bdb] text-white shadow':'bg-slate-100 text-slate-700'}">${l}</button>`).join('');

    let html = '';
    if (secs.length > 1) {
      html += `<div class="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">${['All', ...secs].map(s => `<button type="button" onclick="rfpRenderSolutions('${rfpSolFilter}','${escJs(s)}')" class="px-3 py-1 rounded-full text-[11px] font-bold shrink-0 border ${rfpSolSec===s?'bg-slate-900 text-white border-slate-900':'bg-white text-slate-600 border-slate-200'}">${esc(s)}</button>`).join('')}</div>`;
    }

    const cards = qs.map((q, i) => {
      const sec = (q.section || q.sec || 'General').trim();
      if (rfpSolSec !== 'All' && sec !== rfpSolSec) return '';
      const u = ans[i], r = Number(q.ans ?? 0), o = q.opts_en || q.options || [];
      const ok = u !== null && u !== undefined && Number(u) === r;
      if (rfpSolFilter === 'correct' && !ok) return '';
      if (rfpSolFilter === 'wrong' && (u === null || u === undefined || ok)) return '';
      if (rfpSolFilter === 'skipped' && u !== null && u !== undefined) return '';

      const qEnHtml = sanitizeRichHtml(q.q_en || q.q || '');
      const qSvgHtml = (q.svg && !qEnHtml.includes('<svg')) ? `<div class="mt-2">${sanitizeRichHtml(q.svg)}</div>` : '';
      const qHiHtml = (q.q_hi && q.q_hi.trim() && q.q_hi.trim() !== (q.q_en || '').trim())
        ? `<div class="text-[13px] text-slate-700 mt-1.5 pt-1.5 border-t border-dashed border-slate-200">${sanitizeRichHtml(q.q_hi)}</div>` : '';

      const optsHtml = o.map((optTxt, oi) => {
        const isRight = oi === r, isUserWrong = (u !== null && u !== undefined && Number(u) === oi && !isRight);
        const cls = isRight ? 'bg-emerald-50 border-emerald-500 text-emerald-950 font-bold'
                  : (isUserWrong ? 'bg-rose-50 border-rose-400 text-rose-950 font-bold' : 'bg-slate-50 border-slate-200 text-slate-800');
        const tag = isRight ? `<span class="text-[10px] font-extrabold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full shrink-0">✓ Right</span>`
                  : (isUserWrong ? `<span class="text-[10px] font-extrabold text-rose-700 bg-rose-100 px-2 py-0.5 rounded-full shrink-0">✗ Your Ans</span>` : '');
        const content = (q.opts_svg && q.opts_svg[oi]) ? q.opts_svg[oi] : optTxt;
        return `<div class="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs ${cls}">
          <div class="rfp-rich leading-snug"><b class="mr-1">${String.fromCharCode(65+oi)})</b> ${sanitizeRichHtml(content)}</div>
          ${tag}
        </div>`;
      }).join('');

      const rightContent = (q.opts_svg && q.opts_svg[r]) ? q.opts_svg[r] : (o[r] || '');
      const solTxt = String(q.exp || q.solution || q.sol || q.explanation || q.detail || '').trim();
      const altTxt = String(q.alternative || q.alt || q.alt_point || q.altPoint || q.shortcut || q.trick || q.key_point || q.keyPoint || '').trim();
      const shiftTxt = getShiftText(q);
      const repTxt = getRepeatText(q);
      const isMR = /math|गणित|reason|रीजनिंग|numeric/i.test(sec);
      const boxTitle = isMR ? '👨‍🏫 टीचर सॉल्यूशन (Step-by-Step + Trick)' : '📚 महत्वपूर्ण वैकल्पिक बिंदु (Extra Exam Points)';

      return `<div class="bg-white p-4 rounded-2xl border text-xs space-y-2.5 shadow-sm ${u===null||u===undefined?'border-slate-200':(ok?'border-emerald-300':'border-rose-300')}">
        <div class="flex justify-between items-center gap-2">
          <span class="text-[10.5px] font-extrabold px-2.5 py-0.5 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-800">${esc(sec)}</span>
          <span class="text-[10.5px] font-extrabold px-2.5 py-0.5 rounded-full ${u===null||u===undefined?'bg-slate-100 text-slate-600':(ok?'bg-emerald-50 text-emerald-700 border border-emerald-200':'bg-rose-50 text-rose-600 border border-rose-200')}">${u===null||u===undefined?'⚪ Skipped (0)':(ok?`✅ +${rfpPos}`:`❌ -${rfpNeg}`)}</span>
        </div>
        ${(shiftTxt || repTxt) ? `<div class="flex flex-wrap gap-1.5 bg-gradient-to-r from-indigo-50 to-rose-50 border border-indigo-200 rounded-xl px-2.5 py-2">${shiftTxt?`<span class="text-[11px] font-extrabold text-indigo-900 bg-white border border-indigo-200 px-2.5 py-0.5 rounded-lg">🎯 Pattern: ${esc(shiftTxt)}</span>`:''}${repTxt?`<span class="text-[11px] font-extrabold text-rose-700 bg-rose-100 border border-rose-200 px-2.5 py-0.5 rounded-lg">🔁 ${esc(repTxt)}</span>`:''}</div>` : ''}
        <div class="rfp-rich font-bold text-slate-900"><span class="text-[#2740a8] mr-1">Q${i+1}.</span>${qEnHtml}${qSvgHtml}${qHiHtml}</div>
        <div class="space-y-1.5">${optsHtml}</div>
        <div class="rfp-rich text-emerald-700 bg-emerald-50/70 border border-emerald-200 rounded-xl px-3 py-2 font-extrabold">Right Answer: ${String.fromCharCode(65+r)}) ${sanitizeRichHtml(rightContent)}</div>
        <div class="${isMR ? 'bg-amber-50/90 border-amber-200 border-l-amber-500' : 'bg-sky-50/90 border-sky-200 border-l-sky-600'} border border-l-4 rounded-xl p-3 space-y-1">
          <p class="text-xs font-extrabold ${isMR ? 'text-amber-950' : 'text-sky-900'}">${boxTitle}</p>
          <div class="rfp-rich text-slate-800">${solTxt ? formatTeacherText(solTxt) : '<span class="text-slate-400 italic">Is prashn mein solution save nahi hua hai.</span>'}</div>
        </div>
        ${altTxt ? `<div class="bg-amber-50/90 border border-amber-200 border-l-4 border-l-amber-500 rounded-xl p-3 space-y-1"><p class="text-xs font-extrabold text-amber-950">⚡ Alternative Point / Short Trick</p><div class="rfp-rich text-amber-950">${formatTeacherText(altTxt)}</div></div>` : ''}
      </div>`;
    }).filter(Boolean).join('');

    byId('rfp-body').innerHTML = html + (cards || `<p class="text-xs text-slate-400 text-center py-10">Is filter mein koi question nahi hai.</p>`);
    byId('rfp-foot').innerHTML = `<div class="grid grid-cols-2 gap-2"><button type="button" onclick="rfpRenderResult('Overall', false)" class="bg-slate-200 text-slate-800 py-2.5 rounded-xl text-xs font-bold">← Back to Result</button><button type="button" onclick="rfpCloseAll()" class="bg-[#3b5bdb] text-white py-2.5 rounded-xl text-xs font-bold">Close Test</button></div>`;
    byId('rfp-body').scrollTop = 0;
    byId('sscCleanResultOverlay').style.display = 'flex';
  };

  async function openSavedAttemptClean(testId) {
    const t = (typeof liveTests !== 'undefined' ? liveTests : []).find(x => x.id === testId);
    if (!t) return alert("Test nahi mila!");
    rfpTest = t;
    rfpPos = Number(t.posMarks ?? 2);
    rfpNeg = Number(t.negMarks ?? 0.25);

    let saved = getLocalAtt(testId);
    if (!saved && typeof currentUser !== 'undefined' && currentUser && testId) {
      try {
        const doc = await db.collection('test_attempts').doc(`${testId}_${currentUser.uid}`).get();
        if (doc.exists) {
          const d = doc.data();
          if (d && Array.isArray(d.answers)) { setLocalAtt(testId, d); saved = d; }
          else saved = d;
        }
      } catch (_) {}
    }
    if (!saved) return alert("Saved result nahi mila!");

    activeQuestions = t.questions || [];
    userAnswers = Array.isArray(saved.answers) && saved.answers.length === activeQuestions.length
      ? saved.answers
      : new Array(activeQuestions.length).fill(null);
    rfpElapsed = Number(saved.timeSecs || 0);
    quizSubmitted = true;

    window.rfpRenderResult('Overall', false);
  }

  function installCleanResultHooks() {
    window.rpOpenSavedResult = openSavedAttemptClean;
    window.openRwaResultView = sec => window.rfpRenderResult(sec || 'Overall', true);
    window.efShowFinalResult = () => window.rfpRenderResult('Overall', true);
    window.efRenderResult = sec => window.rfpRenderResult(sec || 'Overall', false);
    window.efRenderSolutions = (f, s) => window.rfpRenderSolutions(f || 'all', s);
    window.openRwaSolutions = (f, s) => window.rfpRenderSolutions(f || 'all', s);
    window.sscOpenSolutionsPro = (f, s) => window.rfpRenderSolutions(f || 'all', s);
  }
  installCleanResultHooks();
  window.addEventListener('load', () => {
    installCleanResultHooks();
    setTimeout(installCleanResultHooks, 900);
  });

  // Back button cleanly closes Solutions -> Result -> App
  const _origBackRFP = window.handleAndroidBack;
  window.handleAndroidBack = function() {
    if (rfpMode === 'solutions') { window.rfpRenderResult('Overall', false); return true; }
    if (rfpMode === 'result') { window.rfpCloseAll(); return true; }
    return _origBackRFP ? _origBackRFP() : false;
  };
})();
