(function() {
  const esc = s => String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const escJs = s => String(s || '').replace(/\\/g,'\\\\').replace(/'/g,"\\'");
  function fmtHMS(sec) { sec = Math.max(0, Math.floor(sec || 0)); return `${String(Math.floor(sec/3600)).padStart(2,'0')}:${String(Math.floor((sec%3600)/60)).padStart(2,'0')}:${String(sec%60).padStart(2,'0')}`; }

  let efElapsed = 0, efLastFirstQ = '', efSavedDone = false, efRank = { rank: 1, total: 1, percentile: 100 }, efBoard = [];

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
    (qs || []).forEach(q => { const s = q.section || 'General'; if (!out.includes(s)) out.push(s); });
    return out;
  }

  // 1. SWAP SECTION NAME & QUESTION NO.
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

  // 2. OWN BULLETPROOF SUBMIT + RESULT OVERLAYS (z-index 99990 - 99998)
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
      qs.forEach((q, i) => { if ((q.section || 'General') === s) { tot++; if (userAnswers && userAnswers[i] !== null && userAnswers[i] !== undefined) ans++; else notAns++; } });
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
  };async function syncResultAndTop10(tObj, ovScore, ovMax, ovC, ovW, ovS, ovAcc) {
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
      if (secFilter !== 'Overall' && (q.section || 'General') !== secFilter) return;
      tot++; if (u === null || u === undefined) s++; else if (ok) c++; else w++;
    });
    const att = c + w, net = Math.round(((c * pos) - (w * neg)) * 100) / 100, maxM = Math.round((tot * pos) * 100) / 100, acc = att ? Math.round((c / att) * 100) : 0;
    const ovScore = Math.round(((ovC * pos) - (ovW * neg)) * 100) / 100, ovMax = Math.round((qs.length * pos) * 100) / 100, ovAcc = (ovC + ovW) ? Math.round((ovC / (ovC + ovW)) * 100) : 0;

    const secRows = secs.map(sec => {
      let st = 0, sc = 0, sw = 0;
      qs.forEach((q, i) => { if ((q.section || 'General') !== sec) return; st++; const u = userAnswers[i]; if (u !== null && u !== undefined) { if (Number(u) === Number(q.ans)) sc++; else sw++; } });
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
    $('ef-res-foot').innerHTML = `<button type="button" onclick="efRenderSolutions('all')" class="w-full bg-[#3b5bdb] text-white py-3 rounded-xl text-sm font-extrabold shadow-md">View Solutions</button>`;
    $('efResultOverlay').style.display = 'flex';
    syncResultAndTop10(tObj, ovScore, ovMax, ovC, ovW, ovS, ovAcc);
  };

  window.efRenderSolutions = function(filter = 'all') {
    const qs = activeQuestions || [], tObj = findCurTest();
    const pos = Number((tObj && tObj.posMarks) ?? 2), neg = Number((tObj && tObj.negMarks) ?? 0.25);
    $('ef-res-hdr').innerHTML = `<button type="button" onclick="efRenderResult('Overall')" class="p-1.5 bg-white/20 rounded-full text-white font-bold text-sm">←</button><h3 class="font-extrabold text-base">Solutions & Answer Key</h3>`;
    $('ef-res-tabs').innerHTML = [['all','All'],['correct','✅ Correct'],['wrong','❌ Wrong'],['skipped','⚪ Skipped']].map(([k,l]) => `<button type="button" onclick="efRenderSolutions('${k}')" class="px-3.5 py-1.5 rounded-lg text-xs font-bold shrink-0 ${filter===k?'bg-[#3b5bdb] text-white':'bg-slate-100 text-slate-700'}">${l}</button>`).join('');
    const cards = qs.map((q, i) => {
      const u = userAnswers ? userAnswers[i] : null, r = Number(q.ans), o = q.opts_en || [], ok = u !== null && u !== undefined && Number(u) === r;
      if (filter === 'correct' && !ok) return ''; if (filter === 'wrong' && (u === null || u === undefined || ok)) return ''; if (filter === 'skipped' && u !== null && u !== undefined) return '';
      return `<div class="bg-white p-3.5 rounded-2xl border text-xs space-y-1.5 shadow-sm ${u===null||u===undefined?'border-slate-200':(ok?'border-emerald-300 bg-emerald-50/40':'border-rose-300 bg-rose-50/40')}"><div class="flex justify-between items-center"><span class="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600">${esc(q.section||'General')}</span><span class="text-[10px] font-extrabold ${u===null||u===undefined?'text-slate-500':(ok?'text-emerald-700':'text-rose-600')}">${u===null||u===undefined?'Skipped (0)':(ok?`✅ +${pos}`:`❌ -${neg}`)}</span></div><p class="font-bold text-slate-900 leading-relaxed">Q${i+1}. ${esc(q.q_en)}</p>${q.q_hi && q.q_hi !== q.q_en ? `<p class="text-slate-700">${esc(q.q_hi)}</p>` : ''}${u!==null&&u!==undefined?`<p class="text-slate-700">Your Answer: <b class="${ok?'text-emerald-700':'text-rose-600'}">${String.fromCharCode(65+Number(u))}) ${esc(o[Number(u)])}</b></p>`:''}<p class="text-emerald-700 font-semibold">Right Answer: <b>${String.fromCharCode(65+r)}) ${esc(o[r])}</b></p></div>`;
    }).filter(Boolean).join('');
    $('ef-res-body').innerHTML = cards || `<p class="text-xs text-slate-400 text-center py-10">Is filter mein koi question nahi hai.</p>`;
    $('ef-res-foot').innerHTML = `<div class="grid grid-cols-2 gap-2"><button type="button" onclick="efRenderResult('Overall')" class="bg-slate-200 text-slate-800 py-2.5 rounded-xl text-xs font-bold">← Back to Result</button><button type="button" onclick="efCloseResultAll()" class="bg-[#3b5bdb] text-white py-2.5 rounded-xl text-xs font-bold">Close Test</button></div>`;
  };

  // 3. GOOGLE DRIVE PDF CLEAN IN-APP READ-ONLY PREVIEW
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
