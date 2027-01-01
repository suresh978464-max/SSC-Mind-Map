// =========================================================================
// BUNDLE #6: exam_fix.js + html_media_fix.js
// =========================================================================

// --- 1. exam_fix.js ---
;(function() {
  const byId = id => document.getElementById(id);
  const esc = s => String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const escJs = s => String(s || '').replace(/\\/g,'\\\\').replace(/'/g,"\\'");
  function fmtHMS(sec) { sec = Math.max(0, Math.floor(sec || 0)); return `${String(Math.floor(sec/3600)).padStart(2,'0')}:${String(Math.floor((sec%3600)/60)).padStart(2,'0')}:${String(sec%60).padStart(2,'0')}`; }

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

  if (!byId('ef-sol-rich-css')) {
    document.head.insertAdjacentHTML('beforeend', `<style id="ef-sol-rich-css">
      .ef-rich svg { max-width: 100%; height: auto; display: block; margin: 8px auto; background: #fff; border-radius: 10px; padding: 6px; border: 1px solid #e2e8f0; }
    </style>`);
  }

  let efElapsed = 0, efLastFirstQ = '', efSavedDone = false, efRank = { rank: 1, total: 1, percentile: 100 }, efBoard = [], efSolSec = 'All';

  setInterval(() => {
    const qm = $('quizModal');
    if (qm && !qm.classList.contains('hidden') && !quizSubmitted && typeof activeQuestions !== 'undefined' && activeQuestions.length) {
      const fq = (activeQuestions[0] && activeQuestions[0].q_en) || '';
      if (fq !== efLastFirstQ) { efLastFirstQ = fq; efElapsed = 0; efSavedDone = false; }
      efElapsed++;
    }
  }, 1000);

  function findCurTest() {
    const qs = (typeof activeQuestions !== 'undefined' && activeQuestions) ? activeQuestions : [];
    const ttl = ($('quiz-title') && $('quiz-title').innerText || '').trim();
    const list = (typeof liveTests !== 'undefined' && liveTests) ? liveTests : [];
    return list.find(t => t.title === ttl) || list.find(t => (t.questions||[]).length === qs.length && qs[0] && t.questions[0] && t.questions[0].q_en === qs[0].q_en) || null;
  }

  function getSecsLocal(qs) {
    const out = [];
    (qs || []).forEach(q => { const s = (q.section || q.sec || 'General').trim(); if (!out.includes(s)) out.push(s); });
    return out;
  }

  function swapQuizHeaderRows() {
    const body = $('quiz-body');
    if (!body || body.children.length < 2) return;
    const r1 = body.children[0], r2 = body.children[1];
    if (!r1 || !r2 || r1.dataset.swapped === '1') return;
    const s1 = r1.children[0], s2 = r2.children[0];
    if (!s1 || !s2 || !s1.textContent.includes('Question No.')) return;
    r1.dataset.swapped = '1';
    const qH = s1.innerHTML, qC = s1.className;
    s1.innerHTML = s2.innerHTML; s1.className = s2.className;
    s2.innerHTML = qH; s2.className = qC;
  }
  const qb = $('quiz-body');
  if (qb && window.MutationObserver) new MutationObserver(() => swapQuizHeaderRows()).observe(qb, { childList: true });

  function ensureOverlays() {
    if (!$('efSubmitOverlay')) {
      document.body.insertAdjacentHTML('beforeend', `
        <div id="efSubmitOverlay" style="display:none;position:fixed;inset:0;z-index:99990;background:#fff;flex-direction:column;">
          <div style="padding:14px 16px;border-bottom:1px solid #e2e8f0;background:#fff;"><h3 id="ef-sum-title" style="font-weight:800;font-size:15px;color:#0f172a;margin:0;">Test Summary</h3></div>
          <div id="ef-sum-body" style="flex:1;overflow-y:auto;padding:16px;background:#f8fafc;" class="space-y-3"></div>
          <div style="padding:16px;background:#fff;border-top:1px solid #e2e8f0;text-align:center;">
            <p style="font-weight:700;font-size:13px;color:#1e293b;margin:0 0 12px 0;">Are you sure you want to submit the test?</p>
            <div style="display:flex;justify-content:center;gap:12px;">
              <button type="button" onclick="confirmFinalSubmit()" style="padding:10px 34px;background:#3b5bdb;color:#fff;border:none;border-radius:10px;font-weight:800;font-size:13px;">Yes</button>
              <button type="button" onclick="efCloseSubmitOverlay()" style="padding:10px 34px;background:#fff;color:#334155;border:1px solid #cbd5e1;border-radius:10px;font-weight:800;font-size:13px;">No</button>
            </div>
          </div>
        </div>
        <div id="efSubmittedOverlay" style="display:none;position:fixed;inset:0;z-index:99995;background:rgba(0,0,0,0.6);align-items:flex-end;justify-content:center;">
          <div style="background:#fff;width:100%;max-width:448px;border-radius:24px 24px 0 0;padding:24px;text-align:center;">
            <div style="width:48px;height:48px;margin:0 auto 12px;border-radius:16px;background:#eef2ff;color:#3b5bdb;display:flex;align-items:center;justify-content:center;font-size:24px;">📄</div>
            <h3 style="font-weight:800;font-size:18px;color:#0f172a;margin:0 0 6px 0;">Quiz Submitted</h3>
            <p style="font-size:12px;color:#64748b;margin:0 0 16px 0;">Your test has been submitted successfully. Click below to view your Result & Top 10 Rank.</p>
            <button type="button" onclick="efShowFinalResult()" style="width:100%;padding:14px;background:#3b5bdb;color:#fff;border:none;border-radius:12px;font-weight:800;font-size:14px;cursor:pointer;">View Result</button>
          </div>
        </div>
        <div id="efResultOverlay" style="display:none;position:fixed;inset:0;z-index:99998;background:#f4f6fb;flex-direction:column;">
          <div id="ef-res-hdr" class="rwa-header text-white px-4 py-3.5 flex items-center gap-3 shrink-0 shadow"></div>
          <div id="ef-res-tabs" class="bg-white border-b px-3 py-2.5 flex gap-2 overflow-x-auto no-scrollbar shrink-0"></div>
          <div id="ef-res-body" class="flex-1 overflow-y-auto p-4 space-y-4"></div>
          <div id="ef-res-foot" class="p-3 bg-white border-t shrink-0"></div>
        </div>`);
    }
  }
  ensureOverlays();

  window.efCloseSubmitOverlay = function() {
    if ($('efSubmitOverlay')) $('efSubmitOverlay').style.display = 'none';
    if ($('rwaSubmitSummary')) $('rwaSubmitSummary').classList.add('hidden');
  };

  window.efCloseResultAll = function() {
    if ($('efResultOverlay')) $('efResultOverlay').style.display = 'none';
    if ($('efSubmittedOverlay')) $('efSubmittedOverlay').style.display = 'none';
    if ($('efSubmitOverlay')) $('efSubmitOverlay').style.display = 'none';
    if ($('quizModal') && !$('quizModal').classList.contains('hidden')) {
      try { goBack(); } catch (_) { $('quizModal').classList.add('hidden'); }
    }
  };

  window.openSubmitSummary = function() {
    ensureOverlays();
    const qs = (typeof activeQuestions !== 'undefined' && activeQuestions) ? activeQuestions : [];
    if (!qs.length) return alert("Koi active test nahi hai!");
    $('ef-sum-title').innerText = ($('quiz-title') && $('quiz-title').innerText) || 'Test Summary';
    const secs = getSecsLocal(qs);
    $('ef-sum-body').innerHTML = secs.map((s, si) => {
      let tot = 0, ans = 0, notAns = 0;
      qs.forEach((q, i) => { if ((q.section || q.sec || 'General').trim() === s) { tot++; if (userAnswers && userAnswers[i] !== null && userAnswers[i] !== undefined) ans++; else notAns++; } });
      return `<div class="bg-white rounded-2xl border border-slate-200 p-4 space-y-2 shadow-sm"><div><p class="text-[10px] font-bold text-slate-400">Section ${si+1}</p><h4 class="font-extrabold text-sm text-slate-900">${esc(s)}</h4></div><div class="space-y-1.5 text-xs text-slate-600 pt-1"><div class="flex justify-between"><span>❓ Number of Questions</span><b class="text-slate-900">${tot}</b></div><div class="flex justify-between"><span>✅ Answered Questions</span><b class="text-emerald-700">${ans}</b></div><div class="flex justify-between"><span>⚪ Unanswered</span><b class="text-slate-700">${notAns}</b></div></div></div>`;
    }).join('');
    $('efSubmitOverlay').style.display = 'flex';
  };

  window.confirmFinalSubmit = function() {
    ensureOverlays();
    try { clearInterval(quizTimerInterval); } catch (_) {}
    try { quizSubmitted = true; } catch (_) {}
    efSavedDone = false;
    window.efCloseSubmitOverlay();
    $('efSubmittedOverlay').style.display = 'flex';
  };

  window.submitQuiz = function(auto = false) {
    if (auto) window.confirmFinalSubmit();
    else window.openSubmitSummary();
  };

  async function syncResultAndTop10(tObj, ovScore, ovMax, ovC, ovW, ovS, ovAcc) {
    const qs = activeQuestions || [];
    const uid = (currentUser && currentUser.uid) ? currentUser.uid : 'guest';
    const testId = tObj ? tObj.id : null;
    const payload = {
      testId: testId || 'custom', testTitle: (tObj && tObj.title) || ($('quiz-title') && $('quiz-title').innerText) || 'Test',
      userId: uid, userName: (userProfile && userProfile.name) || (currentUser && currentUser.email ? currentUser.email.split('@')[0] : 'Student'),
      score: ovScore, maxMarks: ovMax, correct: ovC, wrong: ovW, skipped: ovS, total: qs.length,
      accuracy: ovAcc, timeSecs: efElapsed, answers: (userAnswers || []).map(v => v === null ? null : Number(v)), createdAt: Date.now()
    };
    if (!efSavedDone) {
      efSavedDone = true;
      try {
        const hist = JSON.parse(localStorage.getItem('ssc_prog') || '[]');
        hist.unshift({ t: payload.testTitle, c: ovC, tot: qs.length, acc: ovAcc, dt: new Date().toLocaleDateString() });
        localStorage.setItem('ssc_prog', JSON.stringify(hist.slice(0, 25)));
        if (testId) localStorage.setItem(`ssc_att_${testId}_${uid}`, JSON.stringify(payload));
      } catch (_) {}
      if (testId && currentUser) {
        try { await db.collection('test_attempts').doc(`${testId}_${currentUser.uid}`).set(payload); } catch (_) {}
      }
    }
    let rows = [];
    if (testId && currentUser) {
      try { const snap = await db.collection('test_attempts').where('testId', '==', testId).get(); rows = snap.docs.map(d => d.data()); } catch (_) {}
    }
    if (!rows.length) rows = [payload];
    else if (!rows.some(r => r.userId === uid)) rows.push(payload);
    rows.sort((a, b) => (Number(b.score || 0) - Number(a.score || 0)) || (Number(a.timeSecs || 99999) - Number(b.timeSecs || 99999)));
    const total = rows.length, myIdx = rows.findIndex(r => r.userId === uid), rank = myIdx >= 0 ? myIdx + 1 : total;
    const pct = total === 1 ? (ovC > 0 ? 100 : 0) : Math.round(((total - rank) / total) * 1000) / 10;
    efBoard = rows; efRank = { rank, total, percentile: pct };

    if ($('ef-rk')) $('ef-rk').innerHTML = `${rank} <span class="text-[11px] font-semibold text-slate-400">/ ${total}</span>`;
    if ($('ef-pc')) $('ef-pc').innerText = `${pct}%`;
    const box = $('ef-top10'); if (!box) return;
    const medals = ['🥇','🥈','🥉'];
    box.innerHTML = rows.slice(0, 10).map((r, i) => {
      const me = r.userId === uid;
      return `<div class="flex items-center justify-between gap-2 p-2.5 rounded-xl border ${me?'bg-indigo-50 border-[#3b5bdb]':'bg-slate-50 border-slate-200'}"><div class="flex items-center gap-2.5 min-w-0"><span class="w-7 h-7 rounded-full ${i<3?'bg-amber-100 text-base':'bg-white border text-xs font-extrabold'} flex items-center justify-center shrink-0">${i<3?medals[i]:(i+1)}</span><div class="min-w-0"><p class="font-extrabold text-xs text-slate-900 truncate">${esc(r.userName||'Student')}${me?' <span class="text-[9px] bg-[#3b5bdb] text-white px-1.5 py-0.5 rounded-full">You</span>':''}</p><p class="text-[10px] text-slate-500">Acc: ${r.accuracy??0}% • ⏱ ${fmtHMS(r.timeSecs||0)}</p></div></div><div class="text-right shrink-0"><b class="text-xs text-[#2740a8]">${Number(r.score||0)}</b><p class="text-[9px] text-slate-400">/ ${Number(r.maxMarks||ovMax)}</p></div></div>`;
    }).join('');
  }

  window.efShowFinalResult = function() {
    ensureOverlays();
    $('efSubmittedOverlay').style.display = 'none';
    if ($('rwaSubmittedSheet')) $('rwaSubmittedSheet').classList.add('hidden');
    window.efRenderResult('Overall');
  };

  window.efRenderResult = function(secFilter = 'Overall') {
    ensureOverlays();
    const qs = activeQuestions || [], secs = getSecsLocal(qs), tObj = findCurTest();
    const pos = Number((tObj && tObj.posMarks) ?? 2), neg = Number((tObj && tObj.negMarks) ?? 0.25);

    $('ef-res-hdr').innerHTML = `<button type="button" onclick="efCloseResultAll()" class="p-1.5 bg-white/20 rounded-full text-white font-bold text-sm">←</button><h3 class="font-extrabold text-base">Results</h3>`;
    $('ef-res-tabs').innerHTML = ['Overall', ...secs].map(t => `<button type="button" onclick="efRenderResult('${escJs(t)}')" class="px-3.5 py-1.5 rounded-lg text-xs font-bold shrink-0 ${t===secFilter?'bg-slate-800 text-white shadow':'bg-slate-100 text-slate-600'}">${esc(t)}</button>`).join('');

    let tot = 0, c = 0, w = 0, s = 0, ovC = 0, ovW = 0, ovS = 0;
    qs.forEach((q, i) => {
      const u = userAnswers ? userAnswers[i] : null, ok = u !== null && u !== undefined && Number(u) === Number(q.ans);
      if (u === null || u === undefined) ovS++; else if (ok) ovC++; else ovW++;
      if (secFilter !== 'Overall' && (q.section || q.sec || 'General').trim() !== secFilter) return;
      tot++; if (u === null || u === undefined) s++; else if (ok) c++; else w++;
    });
    const att = c + w, net = Math.round(((c * pos) - (w * neg)) * 100) / 100, maxM = Math.round((tot * pos) * 100) / 100, acc = att ? Math.round((c / att) * 100) : 0;
    const ovScore = Math.round(((ovC * pos) - (ovW * neg)) * 100) / 100, ovMax = Math.round((qs.length * pos) * 100) / 100, ovAcc = (ovC + ovW) ? Math.round((ovC / (ovC + ovW)) * 100) : 0;

    const secRows = secs.map(sec => {
      let st = 0, sc = 0, sw = 0;
      qs.forEach((q, i) => { if ((q.section || q.sec || 'General').trim() !== sec) return; st++; const u = userAnswers[i]; if (u !== null && u !== undefined) { if (Number(u) === Number(q.ans)) sc++; else sw++; } });
      const sAtt = sc + sw, sNet = Math.round(((sc * pos) - (sw * neg)) * 100) / 100, sMax = Math.round((st * pos) * 100) / 100;
      return `<tr class="border-t border-slate-200"><td class="py-2.5 px-2.5 font-bold text-slate-800 text-[11px] bg-slate-50/70">${esc(sec)}</td><td class="py-2.5 px-2 text-center text-xs"><b class="text-slate-900">${sNet}</b><span class="text-[10px] text-slate-400"> /${sMax}</span></td><td class="py-2.5 px-2 text-center text-xs ${sAtt>0?'border-l-2 border-[#3b5bdb]':''}"><b class="text-slate-900">${sAtt}</b><span class="text-[10px] text-slate-400"> /${st}</span></td></tr>`;
    }).join('');

    const R = 42, C = 2 * Math.PI * R, cLen = tot ? (c / tot) * C : 0, wLen = tot ? (w / tot) * C : 0;
    $('ef-res-body').innerHTML = `
      <div class="bg-white rounded-2xl border border-slate-200 p-4 space-y-4 shadow-sm">
        <h4 class="font-extrabold text-sm text-slate-900">${secFilter === 'Overall' ? 'Overall Performance Summary' : esc(secFilter) + ' Summary'}</h4>
        <div class="grid grid-cols-2 gap-3.5 text-xs">
          <div class="flex items-center gap-2.5"><span class="w-10 h-10 rounded-full bg-rose-500 text-white flex items-center justify-center text-base shrink-0">🏅</span><div><p id="ef-rk" class="font-extrabold text-sm text-slate-900">${efRank.rank} <span class="text-[11px] text-slate-400">/ ${efRank.total}</span></p><p class="text-slate-500">Rank</p></div></div>
          <div class="flex items-center gap-2.5"><span class="w-10 h-10 rounded-full bg-purple-600 text-white flex items-center justify-center text-base shrink-0">⭐</span><div><p class="font-extrabold text-sm text-slate-900">${net} <span class="text-[11px] text-slate-400">/ ${maxM}</span></p><p class="text-slate-500">Score</p></div></div>
          <div class="flex items-center gap-2.5"><span class="w-10 h-10 rounded-full bg-cyan-500 text-white flex items-center justify-center text-base shrink-0">📝</span><div><p class="font-extrabold text-sm text-slate-900">${att} <span class="text-[11px] text-slate-400">/ ${tot}</span></p><p class="text-slate-500">Attempted</p></div></div>
          <div class="flex items-center gap-2.5"><span class="w-10 h-10 rounded-full bg-emerald-500 text-white flex items-center justify-center text-base shrink-0">🎯</span><div><p class="font-extrabold text-sm text-slate-900">${acc}%</p><p class="text-slate-500">Accuracy</p></div></div>
          <div class="flex items-center gap-2.5 col-span-2"><span class="w-10 h-10 rounded-full bg-indigo-500 text-white flex items-center justify-center text-base shrink-0">📊</span><div><p id="ef-pc" class="font-extrabold text-sm text-slate-900">${efRank.percentile}%</p><p class="text-slate-500">Percentile</p></div></div>
        </div>
        <div class="border-t pt-3 flex justify-between text-xs text-slate-600"><span>⏱ Total Time Spent</span><b class="font-mono text-slate-900">${fmtHMS(efElapsed)}</b></div>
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
        <div id="ef-top10" class="space-y-2"><p class="text-xs text-slate-400 text-center py-2">Loading Top 10...</p></div>
      </div>`;
    $('ef-res-foot').innerHTML = `<button type="button" onclick="efRenderSolutions('all','All')" class="w-full bg-[#3b5bdb] text-white py-3 rounded-xl text-sm font-extrabold shadow-md">View Solutions</button>`;
    $('efResultOverlay').style.display = 'flex';
    syncResultAndTop10(tObj, ovScore, ovMax, ovC, ovW, ovS, ovAcc);
  };

  window.efRenderSolutions = function(filter = 'all', secFilter) {
    if (secFilter !== undefined) efSolSec = secFilter;
    const qs = activeQuestions || [], tObj = findCurTest(), secs = getSecsLocal(qs);
    const pos = Number((tObj && tObj.posMarks) ?? 2), neg = Number((tObj && tObj.negMarks) ?? 0.25);

    let cCor = 0, cWrg = 0, cSkp = 0;
    qs.forEach((q, i) => {
      const u = userAnswers ? userAnswers[i] : null;
      if (u === null || u === undefined) cSkp++;
      else if (Number(u) === Number(q.ans)) cCor++;
      else cWrg++;
    });
    if (efSolSec !== 'All' && !secs.includes(efSolSec)) efSolSec = 'All';

    $('ef-res-hdr').innerHTML = `<button type="button" onclick="efRenderResult('Overall')" class="p-1.5 bg-white/20 rounded-full text-white font-bold text-sm">←</button><h3 class="font-extrabold text-base">Solutions & Answer Key</h3>`;
    $('ef-res-tabs').innerHTML = [
      ['all', `All (${qs.length})`],
      ['correct', `✅ Correct (${cCor})`],
      ['wrong', `❌ Wrong (${cWrg})`],
      ['skipped', `⚪ Skipped (${cSkp})`]
    ].map(([k, l]) => `<button type="button" onclick="efRenderSolutions('${k}','${escJs(efSolSec)}')" class="px-3.5 py-1.5 rounded-lg text-xs font-extrabold shrink-0 ${filter===k?'bg-[#3b5bdb] text-white shadow':'bg-slate-100 text-slate-700'}">${l}</button>`).join('');

    let html = '';
    if (secs.length > 1) {
      html += `<div class="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">${['All', ...secs].map(s => `<button type="button" onclick="efRenderSolutions('${filter}','${escJs(s)}')" class="px-3 py-1 rounded-full text-[11px] font-bold shrink-0 border ${efSolSec===s?'bg-slate-900 text-white border-slate-900':'bg-white text-slate-600 border-slate-200'}">${esc(s)}</button>`).join('')}</div>`;
    }

    const cards = qs.map((q, i) => {
      const sec = (q.section || q.sec || 'General').trim();
      if (efSolSec !== 'All' && sec !== efSolSec) return '';
      const u = userAnswers ? userAnswers[i] : null, r = Number(q.ans ?? 0), o = q.opts_en || q.options || [];
      const ok = u !== null && u !== undefined && Number(u) === r;
      if (filter === 'correct' && !ok) return '';
      if (filter === 'wrong' && (u === null || u === undefined || ok)) return '';
      if (filter === 'skipped' && u !== null && u !== undefined) return '';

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
          <div class="ef-rich leading-snug"><b class="mr-1">${String.fromCharCode(65+oi)})</b> ${sanitizeRichHtml(content)}</div>
          ${tag}
        </div>`;
      }).join('');

      const rightContent = (q.opts_svg && q.opts_svg[r]) ? q.opts_svg[r] : (o[r] || '');
      const solTxt = String(q.exp || q.solution || q.sol || q.explanation || q.detail || '').trim();
      const altTxt = String(q.alternative || q.alt || q.alt_point || q.altPoint || q.shortcut || q.trick || q.key_point || q.keyPoint || '').trim();
      const isMR = /math|गणित|reason|रीजनिंग|numeric/i.test(sec);
      const boxTitle = isMR ? '👨‍🏫 टीचर सॉल्यूशन (Step-by-Step + Trick)' : '📚 महत्वपूर्ण वैकल्पिक बिंदु (Extra Exam Points)';

      return `<div class="bg-white p-4 rounded-2xl border text-xs space-y-2.5 shadow-sm ${u===null||u===undefined?'border-slate-200':(ok?'border-emerald-300':'border-rose-300')}">
        <div class="flex justify-between items-center gap-2">
          <span class="text-[10.5px] font-extrabold px-2.5 py-0.5 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-800">${esc(sec)}</span>
          <span class="text-[10.5px] font-extrabold px-2.5 py-0.5 rounded-full ${u===null||u===undefined?'bg-slate-100 text-slate-600':(ok?'bg-emerald-50 text-emerald-700 border border-emerald-200':'bg-rose-50 text-rose-600 border border-rose-200')}">${u===null||u===undefined?'⚪ Skipped (0)':(ok?`✅ +${pos}`:`❌ -${neg}`)}</span>
        </div>
        <div class="ef-rich text-[14px] font-bold text-slate-900 leading-relaxed"><span class="text-[#2740a8] mr-1">Q${i+1}.</span>${qEnHtml}${qSvgHtml}${qHiHtml}</div>
        <div class="space-y-1.5">${optsHtml}</div>
        <div class="ef-rich text-emerald-700 bg-emerald-50/70 border border-emerald-200 rounded-xl px-3 py-2 font-extrabold">Right Answer: ${String.fromCharCode(65+r)}) ${sanitizeRichHtml(rightContent)}</div>
        <div class="${isMR ? 'bg-amber-50/90 border-amber-200 border-l-amber-500' : 'bg-sky-50/90 border-sky-200 border-l-sky-600'} border border-l-4 rounded-xl p-3 space-y-1">
          <p class="text-xs font-extrabold ${isMR ? 'text-amber-950' : 'text-sky-900'}">${boxTitle}</p>
          <div class="ef-rich text-[12.5px] text-slate-800 leading-relaxed">${solTxt ? formatTeacherText(solTxt) : '<span class="text-slate-400 italic">Is prashn ka solution save nahi hua — Mock ko dobara Import/Publish karein.</span>'}</div>
        </div>
        ${altTxt ? `<div class="bg-amber-50/90 border border-amber-200 border-l-4 border-l-amber-500 rounded-xl p-3 space-y-1">
          <p class="text-xs font-extrabold text-amber-950">⚡ Alternative Point / Short Trick</p>
          <div class="ef-rich text-[12.5px] text-amber-950 leading-relaxed">${formatTeacherText(altTxt)}</div>
        </div>` : ''}
      </div>`;
    }).filter(Boolean).join('');

    $('ef-res-body').innerHTML = html + (cards || `<p class="text-xs text-slate-400 text-center py-10">Is filter mein koi question nahi hai.</p>`);
    $('ef-res-foot').innerHTML = `<div class="grid grid-cols-2 gap-2"><button type="button" onclick="efRenderResult('Overall')" class="bg-slate-200 text-slate-800 py-2.5 rounded-xl text-xs font-bold">← Back to Result</button><button type="button" onclick="efCloseResultAll()" class="bg-[#3b5bdb] text-white py-2.5 rounded-xl text-xs font-bold">Close Test</button></div>`;
  };

  function extractDriveId(u) { const s = String(u || ''), m1 = s.match(/\/file\/d\/([a-zA-Z0-9_-]+)/), m2 = s.match(/[?&]id=([a-zA-Z0-9_-]+)/); return m1 ? m1[1] : (m2 ? m2[1] : null); }
  const _origPdfItemEF = window.openPdfItem;
  window.openPdfItem = async function(isPaid, id) {
    const m = (isPaid ? livePaidPdfs : liveFreePdfs).find(x => x.id === id);
    if (!m || m.hasEmbeddedPdf) return _origPdfItemEF(isPaid, id);
    const isAdmin = !!(currentUser && (currentUser.email||'').toLowerCase() === ADMIN_EMAIL);
    const hasSingle = !!(userProfile.isPremium || isAdmin || (userProfile.purchasedBatches || []).includes('PDF_' + m.id));
    if (!isPaid && m.locked && !hasSingle) return _origPdfItemEF(isPaid, id);
    if (isPaid && m.isSinglePaid && !hasSingle) return _origPdfItemEF(isPaid, id);
    if (isPaid && !m.isSinglePaid && !hasBatchAccess(m.batchId)) return _origPdfItemEF(isPaid, id);
    try {
      let url = m.url || '';
      if (isPaid) { const ld = await db.collection('paid_pdf_links').doc(m.id).get(); url = ld.exists ? (ld.data().url || '') : ''; }
      const dId = extractDriveId(url);
      if (dId) {
        $('pdf-viewer-title').innerText = m.title || 'PDF Reader';
        $('pdf-pages-container').innerHTML = `<iframe src="https://drive.google.com/file/d/${dId}/preview" style="width:100%;height:calc(100vh - 70px);border:0;border-radius:12px;background:#fff;" allow="autoplay"></iframe>`;
        openPushModal('pdfViewerModal'); return;
      }
    } catch (_) {}
    return _origPdfItemEF(isPaid, id);
  };
})();

// --- 2. html_media_fix.js ---
;(function() {
  const MEDIA_TAG_RX = /<(?:img|svg|br|b|strong|i|u|sup|sub|table)(?:\s[^>]*)?>/i;

  if (!document.getElementById('ssc-media-css')) {
    document.head.insertAdjacentHTML('beforeend', `<style id="ssc-media-css">#quiz-body svg,#adm-q-preview svg,#ef-res-body svg{max-width:100%;height:auto;display:inline-block;margin:6px 0;background:#fff;border-radius:8px;padding:4px}#quiz-body img,#adm-q-preview img,#ef-res-body img{max-width:100%;max-height:240px;border-radius:10px;margin:6px 0;object-fit:contain;background:#fff}</style>`);
  }

  function toDirectImgUrl(u) {
    const s = String(u || '').trim();
    const m1 = s.match(/\/file\/d\/([a-zA-Z0-9_-]+)/), m2 = s.match(/[?&]id=([a-zA-Z0-9_-]+)/);
    const did = m1 ? m1[1] : (m2 ? m2[1] : null);
    return (s.includes('drive.google.com') && did) ? `https://lh3.googleusercontent.com/d/${did}` : s;
  }

  function sanitizeMediaHtml(html) {
    return String(html || '')
      .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
      .replace(/\son\w+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
      .replace(/javascript:/gi, '');
  }

  function renderHtmlInElement(root) {
    if (!root) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    let n;
    while ((n = walker.nextNode())) {
      const p = n.parentElement;
      if (!p) continue;
      if (p.closest('[data-ssc-media-done="1"], svg, textarea, script, style, pre, code')) continue;
      if (MEDIA_TAG_RX.test(n.nodeValue)) nodes.push(n);
    }
    nodes.forEach(tn => {
      const span = document.createElement('span');
      span.dataset.sscMediaDone = '1';
      span.innerHTML = sanitizeMediaHtml(tn.nodeValue);
      if (tn.parentNode) tn.parentNode.replaceChild(span, tn);
    });
  }

  const anchor = document.getElementById('adm-q-block')?.parentElement;
  if (anchor && !document.getElementById('adm-hq-card')) {
    anchor.insertAdjacentHTML('beforebegin', `
      <div id="adm-hq-card" class="bg-gradient-to-r from-amber-50 to-orange-50 border-2 border-orange-300 p-3 rounded-xl space-y-2">
        <p class="font-extrabold text-xs text-orange-900">🌐 HTML File / HTML Code → Mock Test (Images, SVG & Solutions)</p>
        <input id="adm-hq-file" type="file" accept=".html,.htm,.txt,.json" onchange="admReadHtmlFile(this)" class="w-full bg-white border rounded-lg p-1.5 text-xs">
        <textarea id="adm-hq-text" rows="3" placeholder="Apni poori .html file chunein ya HTML code yahan paste karein..." class="w-full bg-white border rounded-lg p-2 text-xs font-mono"></textarea>
        <button id="adm-hq-btn" type="button" onclick="admLoadHtmlQuiz()" class="w-full bg-orange-500 text-white py-2 rounded-lg text-xs font-bold shadow">⚡ HTML se Mock Test Load Karein</button>
      </div>
    `);
  }

  window.admReadHtmlFile = function(inp) {
    const f = inp.files[0]; if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      document.getElementById('adm-hq-text').value = r.result || '';
      if (!V('adm-t-title')) document.getElementById('adm-t-title').value = f.name.replace(/\.(html?|txt|json)$/i, '').replace(/[_-]+/g, ' ');
    };
    r.readAsText(f);
  };

  function optStr(x) {
    if (x && typeof x === 'object') return String(x.text || x.label || x.en || x.val || '').trim();
    return String(x ?? '').trim();
  }

  function normalizeAnyQ(it) {
    if (!it || typeof it !== 'object') return null;
    let q = String(it.q_en ?? it.question_en ?? it.question ?? it.q ?? it.text ?? it.que ?? it.title ?? '').trim();
    const qHi = String(it.q_hi ?? it.question_hi ?? it.hindi ?? it.hi ?? '').trim();
    if (qHi && !q.includes(qHi)) q = q ? `${q} | ${qHi}` : qHi;
    const svgHtml = String(it.svg || it.shape || it.diagram || it.figure || '').trim();
    if (svgHtml && !q.includes('<svg')) q += `<br>${svgHtml}`;
    const imgUrl = it.img || it.image || it.q_img || it.imgUrl || it.imageUrl;
    if (imgUrl && !q.includes('<img')) q += `<br><img src='${toDirectImgUrl(imgUrl)}'>`;

    const rawArr = it.opts_en || it.options || it.opts || it.choices || [it.a ?? it.optA ?? it.A, it.b ?? it.optB ?? it.B, it.c ?? it.optC ?? it.C, it.d ?? it.optD ?? it.D];
    if (!Array.isArray(rawArr) || rawArr.length < 4) return null;
    let opts = rawArr.slice(0, 4).map(optStr);
    if (Array.isArray(it.opts_svg) && it.opts_svg.length >= 4) {
      opts = opts.map((o, i) => it.opts_svg[i] ? `${o ? o + '<br>' : ''}${it.opts_svg[i]}` : o);
    }
    if (Array.isArray(it.opts_hi) && it.opts_hi.length >= 4) {
      opts = opts.map((o, i) => { const h = optStr(it.opts_hi[i]); return (h && h !== o) ? `${o} | ${h}` : o; });
    }
    const ra = it.ans ?? it.answer ?? it.correct ?? it.correctIndex ?? it.correctOption ?? it.right ?? 0;
    const ans = typeof ra === 'number' ? Math.min(3, Math.max(0, ra)) : (typeof resolveAnsIndex === 'function' ? resolveAnsIndex(ra, opts) : 0);
    const section = String(it.sec || it.section || it.subject || it.topic || it.category || '').trim().slice(0, 25);

    const exp = String(it.exp ?? it.solution ?? it.sol ?? it.explanation ?? it.detail ?? '').trim();
    const alternative = String(it.alternative ?? it.alt ?? it.alt_point ?? it.altPoint ?? it.shortcut ?? it.trick ?? it.key_point ?? it.keyPoint ?? '').trim();
    const shiftPattern = String(it.shiftPattern ?? it.shift_pattern ?? it.shift ?? it.pattern ?? it.exam_shift ?? it.examShift ?? it.asked_in ?? it.askedIn ?? it.pyq ?? it.source ?? '').trim();
    const repeatCount = String(it.repeatCount ?? it.repeat_count ?? it.repeat ?? it.repeats ?? it.repeated ?? it.repeat_shifts ?? it.repeatShifts ?? it.shift_count ?? it.shiftCount ?? it.frequency ?? it.freq ?? '').trim();

    if (!q || !opts.every(Boolean)) return null;
    const out = { q_en: sanitizeMediaHtml(q), opts_en: opts.map(sanitizeMediaHtml), ans };
    if (section) out.section = section;
    if (exp) { out.exp = exp; out.solution = exp; }
    if (alternative) out.alternative = alternative;
    if (shiftPattern) out.shiftPattern = shiftPattern;
    if (repeatCount && repeatCount !== '0') out.repeatCount = repeatCount;
    return out;
  }

  function extractFromSandboxedIframe(htmlRaw) {
    return new Promise(resolve => {
      if (!/<script/i.test(htmlRaw)) return resolve([]);
      const modHtml = htmlRaw.replace(/(<script[^>]*>)([\s\S]*?)(<\/script>)/gi, (_, open, js, close) => {
        return open + js.replace(/^([ \t]*)(?:const|let)\s+/gm, '$1var ') + close;
      });
      const probe = `<script>
        setTimeout(function(){
          var out = [];
          var direct = window.QUESTIONS || window.questions || window.quizData || window.mcqs;
          if (Array.isArray(direct) && direct.length) {
            out = direct;
          } else {
            var keys = Object.getOwnPropertyNames(window);
            for (var i = 0; i < keys.length; i++) {
              try {
                var v = window[keys[i]];
                if (Array.isArray(v) && v.length > 0 && v[0] && typeof v[0] === 'object') {
                  var s = JSON.stringify(v[0]);
                  if (/q_en|"q"|"question"|"text"|"options"|"opts"|"ans"|"correct"/i.test(s)) { out = v; break; }
                }
              } catch(e) {}
            }
          }
          window.parent.postMessage({ type: 'SSC_HQ_DATA', items: out }, '*');
        }, 250);
      <\/script>`;
      const srcdoc = modHtml.includes('</body>') ? modHtml.replace('</body>', probe + '</body>') : (modHtml + probe);
      const ifr = document.createElement('iframe');
      ifr.setAttribute('sandbox', 'allow-scripts');
      ifr.style.cssText = 'position:fixed;left:-9999px;width:10px;height:10px;opacity:0;';
      let done = false;
      const finish = items => {
        if (done) return; done = true;
        window.removeEventListener('message', onMsg);
        ifr.remove();
        resolve(Array.isArray(items) ? items : []);
      };
      const onMsg = ev => { if (ev.source === ifr.contentWindow && ev.data && ev.data.type === 'SSC_HQ_DATA') finish(ev.data.items); };
      window.addEventListener('message', onMsg);
      setTimeout(() => finish([]), 2000);
      ifr.srcdoc = srcdoc;
      document.body.appendChild(ifr);
    });
  }

  window.admLoadHtmlQuiz = async function() {
    const raw = (document.getElementById('adm-hq-text')?.value || '').trim();
    if (!raw) return alert("Pehle .html file chunein ya HTML paste karein!");
    const b = document.getElementById('adm-hq-btn'); b.disabled = true; b.innerText = "HTML padh raha hoon...";
    try {
      let loaded = [];
      if (raw.startsWith('[')) {
        try { loaded = JSON.parse(raw.replace(/,\s*([\}\]])/g, '$1')).map(normalizeAnyQ).filter(Boolean); } catch (_) {}
      }
      if (!loaded.length) {
        const arr = await extractFromSandboxedIframe(raw);
        if (arr.length) loaded = arr.map(normalizeAnyQ).filter(Boolean);
      }
      if (!loaded.length) {
        const doc = new DOMParser().parseFromString(raw, 'text/html');
        doc.querySelectorAll('script, style').forEach(el => el.remove());
        doc.querySelectorAll('img').forEach(im => im.setAttribute('src', toDirectImgUrl(im.getAttribute('src') || '')));
        const mediaMap = {}; let mIdx = 0;
        doc.querySelectorAll('svg, img').forEach(el => {
          const key = ` __SSC_MEDIA_${mIdx++}__ `;
          mediaMap[key.trim()] = sanitizeMediaHtml(el.outerHTML);
          el.replaceWith(doc.createTextNode(key));
        });
        doc.querySelectorAll('br').forEach(br => br.replaceWith(doc.createTextNode('\n')));
        doc.querySelectorAll('p, div, li, tr, h1, h2, h3, h4').forEach(blk => blk.append(doc.createTextNode('\n')));
        const plain = (doc.body ? doc.body.textContent : raw).replace(/\n{2,}/g, '\n');
        const lm = { a:0, b:1, c:2, d:3 }; let cur = null;
        const restore = s => s.replace(/__SSC_MEDIA_\d+__/g, k => mediaMap[k] || '');
        const flush = () => { if (cur && cur.q && cur.opts.length === 4) loaded.push({ q_en: restore(cur.q.trim()), opts_en: cur.opts.map(o => restore(o.trim())), ans: cur.ans }); cur = null; };
        plain.split('\n').map(l => l.trim()).filter(Boolean).forEach(ln => {
          const am = ln.match(/^(?:Ans(?:wer)?|Correct(?:\s*Answer)?|Right\s*Answer|Sahi\s*Uttar|सही\s*उत्तर|उत्तर)\s*[:\-\.=]*\s*\(?([A-Da-d1-4])\)?/i);
          const om = ln.match(/^\(?([A-Da-d])\)?[\.\)\:]\s*(.+)/);
          const qm = ln.match(/^(?:Q\.?\s*\d+|\d+)[\.\)\:]\s*(.+)/i);
          if (am && cur) { const v = am[1].toLowerCase(); cur.ans = lm[v] !== undefined ? lm[v] : (parseInt(v) - 1 || 0); flush(); }
          else if (om && cur) cur.opts[lm[om[1].toLowerCase()]] = om[2];
          else if (qm) { flush(); cur = { q: qm[1], opts: [], ans: 0 }; }
          else if (cur && !cur.opts.length) cur.q += ' ' + ln;
        });
        flush();
      }

      if (!loaded.length) throw new Error("Is HTML mein questions nahi mile!");
      admTempQs = admTempQs.concat(loaded);
      const tTitle = document.querySelector('#adm-hq-text')?.value?.match(/<title>(.*?)<\/title>/i);
      if (tTitle && !V('adm-t-title')) document.getElementById('adm-t-title').value = tTitle[1].trim();
      renderAdmQPreview();
      document.getElementById('adm-hq-text').value = '';
      document.getElementById('adm-hq-file').value = '';
      const solCnt = loaded.filter(x => x.exp).length;
      const altCnt = loaded.filter(x => x.alternative).length;
      alert(`✅ HTML se ${loaded.length} Questions Load Ho Gaye!\n\n👨‍🏫 Solutions: ${solCnt}/${loaded.length}\n⚡ Alt Points: ${altCnt}/${loaded.length}\n\nAb 'Publish Quiz' dabao!`);
    } catch (e) {
      alert("❌ " + e.message);
    } finally {
      b.disabled = false; b.innerText = "⚡ HTML se Mock Test Load Karein";
    }
  };

  function observeBox(id) {
    const box = document.getElementById(id);
    if (box && !box.dataset.sscMediaObs) {
      box.dataset.sscMediaObs = '1';
      let timer = null;
      const obs = new MutationObserver(() => {
        clearTimeout(timer);
        timer = setTimeout(() => {
          obs.disconnect();
          try { renderHtmlInElement(box); } finally { obs.observe(box, { childList: true, subtree: true }); }
        }, 0);
      });
      renderHtmlInElement(box);
      obs.observe(box, { childList: true, subtree: true });
    }
  }
  ['quiz-body', 'adm-q-preview', 'ef-res-body'].forEach(observeBox);
  window.addEventListener('load', () => ['quiz-body', 'adm-q-preview', 'ef-res-body'].forEach(observeBox));
})();
