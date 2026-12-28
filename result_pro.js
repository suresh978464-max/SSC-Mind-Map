window.esc = function(s) { return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); };
window.escJs = function(s) { return String(s || '').replace(/\\/g,'\\\\').replace(/'/g,"\\'"); };
window.ALL_MOCK_SUBJECTS = ["GS (General Studies)","Mathematics (Maths)","Reasoning","English","Hindi","Computer","General Science","Current Affairs","Static GK","History","Geography","Polity","Economics"];
window.isWeeklyFolder = function(b) { return !!(b && b.isTestSeries && (b.seriesType === 'weekly' || (Number(b.price) === 0 && (b.title||'').toLowerCase().includes('weekly')))); };
window.getTestDest = function(t) {
  if (!t) return 'free_series';
  if (t.dest === 'weekly' || t.dest === 'free_series' || t.dest === 'paid_series' || t.dest === 'batch') return t.dest;
  const b = (typeof liveBatches !== 'undefined' ? liveBatches : []).find(x => x.id === t.batchId);
  if ((t.tag||'').toLowerCase().includes('weekly') || window.isWeeklyFolder(b)) return 'weekly';
  if ((b && b.isTestSeries && Number(b.price) > 0) || t.tag === 'Paid Test Series') return 'paid_series';
  if (b && !b.isTestSeries) return 'batch';
  return 'free_series';
};
window.showQuizToast = function(msg, bg) {
  let el = document.getElementById('quiz-mini-toast');
  if (!el) { document.body.insertAdjacentHTML('beforeend', '<div id="quiz-mini-toast" class="hidden fixed top-16 left-1/2 -translate-x-1/2 px-4 py-2 rounded-full text-white text-xs font-extrabold shadow-2xl z-[90] whitespace-nowrap"></div>'); el = document.getElementById('quiz-mini-toast'); }
  el.className = 'fixed top-16 left-1/2 -translate-x-1/2 px-4 py-2 rounded-full text-white text-xs font-extrabold shadow-2xl z-[90] whitespace-nowrap ' + (bg || 'bg-slate-900');
  el.innerText = msg; clearTimeout(el._tm); el._tm = setTimeout(() => el.classList.add('hidden'), 1800);
};
(function() {
  const byId = id => document.getElementById(id);
  const esc = s => String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const escJs = s => String(s || '').replace(/\\/g,'\\\\').replace(/'/g,"\\'");

  let rpTest = null, rpPos = 2, rpNeg = 0.25, rpQTimes = [], rpElapsed = 0, rpNeedsSave = false;
  let rpLeaderboard = [], rpRankInfo = { rank: 1, total: 1, percentile: 100 };
  let solStatusFilter = 'all', solSectionFilter = 'All';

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

  function ensureSolCss() {
    if (!byId('ssc-sol-pro-css')) {
      document.head.insertAdjacentHTML('beforeend', `<style id="ssc-sol-pro-css">
        .ssc-sol-rich svg { max-width: 100%; height: auto; display: block; margin: 8px auto; background: #fff; border-radius: 10px; padding: 6px; border: 1px solid #e2e8f0; }
      </style>`);
    }
  }

  function fmtHMS(sec) {
    sec = Math.max(0, Math.floor(sec || 0));
    return `${String(Math.floor(sec/3600)).padStart(2,'0')}:${String(Math.floor((sec%3600)/60)).padStart(2,'0')}:${String(sec%60).padStart(2,'0')}`;
  }
  function fmtMin(sec) { return ((Math.max(0, Number(sec) || 0)) / 60).toFixed(2) + ' min'; }
  function getSecs(qs) { const s = []; (qs || []).forEach(q => { const x = q.section || q.sec || 'General'; if (!s.includes(x)) s.push(x); }); return s; }
  function uidOf() { return (currentUser && currentUser.uid) ? currentUser.uid : 'guest'; }
  function locKey(testId) { return `ssc_att_${testId}_${uidOf()}`; }
  function getLocalAtt(testId) { try { return JSON.parse(localStorage.getItem(locKey(testId)) || 'null'); } catch(_) { return null; } }
  function setLocalAtt(testId, data) { try { localStorage.setItem(locKey(testId), JSON.stringify(data)); } catch(_) {} }

  // Direct Solutions & Answer Key Renderer (No other file can overwrite this!)
  window.sscOpenSolutionsPro = function(statusFilter, secFilter) {
    ensureSolCss();
    if (statusFilter) solStatusFilter = statusFilter;
    if (secFilter) solSectionFilter = secFilter;

    const qm = byId('quizModal');
    const qb = byId('quiz-body');
    const qp = byId('quiz-palette');
    const qf = byId('quiz-footer');
    if (!qm || !qb) return;

    const qs = (typeof activeQuestions !== 'undefined' && Array.isArray(activeQuestions)) ? activeQuestions : [];
    const ansArr = (typeof userAnswers !== 'undefined' && Array.isArray(userAnswers)) ? userAnswers : [];

    const hdr = qm.firstElementChild;
    if (hdr) {
      hdr.className = "rwa-header text-white px-4 py-3.5 flex items-center gap-3 shrink-0 shadow";
      hdr.innerHTML = `<button type="button" onclick="openRwaResultView('Overall')" class="p-1 bg-white/20 rounded-full"><i data-lucide="arrow-left" class="w-5 h-5"></i></button><h3 class="font-extrabold text-base">Solutions & Answer Key</h3>`;
    }

    let cAll = qs.length, cCor = 0, cWrg = 0, cSkp = 0;
    const secs = getSecs(qs);
    qs.forEach((q, i) => {
      const u = ansArr[i];
      if (u === null || u === undefined) cSkp++;
      else if (Number(u) === Number(q.ans)) cCor++;
      else cWrg++;
    });

    if (solSectionFilter !== 'All' && !secs.includes(solSectionFilter)) solSectionFilter = 'All';

    if (qp) {
      qp.className = "bg-white border-b px-3 py-2.5 flex gap-2 overflow-x-auto no-scrollbar shrink-0";
      const tabs = [
        ['all', `All (${cAll})`, 'bg-[#3b5bdb] text-white'],
        ['correct', `✅ Correct (${cCor})`, 'bg-emerald-600 text-white'],
        ['wrong', `❌ Wrong (${cWrg})`, 'bg-rose-600 text-white'],
        ['skipped', `⚪ Skipped (${cSkp})`, 'bg-slate-700 text-white']
      ];
      qp.innerHTML = tabs.map(([k, lbl, actCls]) =>
        `<button type="button" onclick="window.sscOpenSolutionsPro('${k}','${escJs(solSectionFilter)}')" class="px-3.5 py-1.5 rounded-xl text-xs font-extrabold shrink-0 border ${solStatusFilter === k ? actCls + ' border-transparent shadow-sm' : 'bg-slate-100 text-slate-700 border-slate-200'}">${lbl}</button>`
      ).join('');
    }

    const list = qs.map((q, idx) => {
      const u = ansArr[idx];
      const status = (u === null || u === undefined) ? 'skipped' : (Number(u) === Number(q.ans) ? 'correct' : 'wrong');
      return { q, idx, u, status, sec: (q.section || q.sec || 'General').trim() };
    }).filter(item => {
      if (solStatusFilter !== 'all' && item.status !== solStatusFilter) return false;
      if (solSectionFilter !== 'All' && item.sec !== solSectionFilter) return false;
      return true;
    });

    let bodyHtml = '';
    if (secs.length > 1) {
      bodyHtml += `<div class="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
        ${['All', ...secs].map(s => `<button type="button" onclick="window.sscOpenSolutionsPro('${solStatusFilter}','${escJs(s)}')" class="px-3 py-1 rounded-full text-[11px] font-bold shrink-0 border ${solSectionFilter===s ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600 border-slate-200'}">${esc(s)}</button>`).join('')}
      </div>`;
    }

    if (!list.length) {
      bodyHtml += `<div class="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs font-bold text-slate-500">Is filter mein koi question nahi mila.</div>`;
    } else {
      bodyHtml += list.map(({ q, idx, u, status, sec }) => {
        const opts = q.opts_en || q.options || [];
        const rightIdx = Number(q.ans ?? 0);
        const rightLetter = String.fromCharCode(65 + rightIdx);
        const rightOptText = (q.opts_svg && q.opts_svg[rightIdx]) ? q.opts_svg[rightIdx] : (opts[rightIdx] || '');

        const statusBadge = status === 'correct'
          ? `<span class="text-[11px] font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">✅ +${rpPos}</span>`
          : status === 'wrong'
          ? `<span class="text-[11px] font-extrabold text-rose-700 bg-rose-50 border border-rose-200 px-2.5 py-0.5 rounded-full">❌ -${rpNeg}</span>`
          : `<span class="text-[11px] font-bold text-slate-600 bg-slate-100 border border-slate-200 px-2.5 py-0.5 rounded-full">⚪ Skipped (0)</span>`;

        const qEnHtml = sanitizeRichHtml(q.q_en || q.q || '');
        const qSvgHtml = (q.svg && !qEnHtml.includes('<svg')) ? `<div class="mt-2">${sanitizeRichHtml(q.svg)}</div>` : '';
        const qHiHtml = (q.q_hi && q.q_hi.trim() && q.q_hi.trim() !== (q.q_en || '').trim())
          ? `<div class="text-[13px] text-slate-700 mt-1.5 pt-1.5 border-t border-dashed border-slate-200">${sanitizeRichHtml(q.q_hi)}</div>` : '';

        const optsHtml = opts.map((o, oi) => {
          const isRight = oi === rightIdx;
          const isUserWrong = (u !== null && u !== undefined && Number(u) === oi && !isRight);
          let cls = 'bg-slate-50 border-slate-200 text-slate-800', tag = '';
          if (isRight) {
            cls = 'bg-emerald-50 border-emerald-500 text-emerald-950 font-bold';
            tag = `<span class="text-[10px] font-extrabold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full shrink-0">✓ Right</span>`;
          } else if (isUserWrong) {
            cls = 'bg-rose-50 border-rose-400 text-rose-950 font-bold';
            tag = `<span class="text-[10px] font-extrabold text-rose-700 bg-rose-100 px-2 py-0.5 rounded-full shrink-0">✗ Your Ans</span>`;
          }
          const optContent = (q.opts_svg && q.opts_svg[oi]) ? q.opts_svg[oi] : o;
          return `<div class="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs ${cls}">
            <div class="ssc-sol-rich leading-snug"><b class="mr-1">${String.fromCharCode(65 + oi)})</b> ${sanitizeRichHtml(optContent)}</div>
            ${tag}
          </div>`;
        }).join('');

        const solTxt = String(q.exp || q.solution || q.sol || q.explanation || q.detail || '').trim();
        const altTxt = String(q.alternative || q.alt || q.alt_point || q.altPoint || q.shortcut || q.trick || q.key_point || q.keyPoint || '').trim();
        const isMR = /math|गणित|reason|रीजनिंग|numeric/i.test(sec);
        const boxTitle = isMR ? '👨‍🏫 टीचर सॉल्यूशन (Step-by-Step + Trick)' : '📚 महत्वपूर्ण वैकल्पिक बिंदु (Extra Exam Points)';

        return `
        <div class="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-sm">
          <div class="flex items-center justify-between gap-2">
            <span class="text-[11px] font-extrabold text-indigo-800 bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 rounded-full">${esc(sec)}</span>
            ${statusBadge}
          </div>
          <div class="ssc-sol-rich text-[14px] font-bold text-slate-900 leading-relaxed">
            <span class="text-[#2740a8] mr-1">Q${idx + 1}.</span>${qEnHtml}${qSvgHtml}${qHiHtml}
          </div>
          <div class="space-y-1.5">${optsHtml}</div>
          <div class="ssc-sol-rich text-xs font-extrabold text-emerald-700 bg-emerald-50/70 border border-emerald-200 rounded-xl px-3 py-2">
            Right Answer: ${rightLetter}) ${sanitizeRichHtml(rightOptText)}
          </div>
          <div class="${isMR ? 'bg-amber-50/90 border-amber-200 border-l-amber-500' : 'bg-sky-50/90 border-sky-200 border-l-sky-600'} border border-l-4 rounded-xl p-3 space-y-1">
            <p class="text-xs font-extrabold ${isMR ? 'text-amber-950' : 'text-sky-900'}">${boxTitle}</p>
            <div class="ssc-sol-rich text-[12.5px] text-slate-800 leading-relaxed">
              ${solTxt ? formatTeacherText(solTxt) : '<span class="text-slate-400 italic">Is prashn mein solution save nahi hai — naya Mock (exp ke sath) import/publish karein.</span>'}
            </div>
          </div>
          ${altTxt ? `
          <div class="bg-amber-50/90 border border-amber-200 border-l-4 border-l-amber-500 rounded-xl p-3 space-y-1">
            <p class="text-xs font-extrabold text-amber-950">⚡ Alternative Point / Short Trick</p>
            <div class="ssc-sol-rich text-[12.5px] text-amber-950 leading-relaxed">${formatTeacherText(altTxt)}</div>
          </div>` : ''}
        </div>`;
      }).join('');
    }

    qb.className = "flex-1 p-3.5 pb-24 overflow-y-auto space-y-3.5 bg-[#f4f6fb]";
    qb.innerHTML = bodyHtml;

    if (qf) {
      qf.className = "p-3 bg-white border-t grid grid-cols-2 gap-2.5 shrink-0 shadow-[0_-4px_12px_rgba(15,23,42,0.05)]";
      qf.innerHTML = `
        <button type="button" onclick="openRwaResultView('Overall')" class="w-full bg-slate-100 border border-slate-300 text-slate-800 py-3 rounded-xl text-xs font-extrabold">← Back to Result</button>
        <button type="button" onclick="goBack()" class="w-full bg-[#3b5bdb] text-white py-3 rounded-xl text-xs font-extrabold shadow-md">Close Test</button>`;
    }
    if (window.lucide) lucide.createIcons();
  };
  window.openRwaSolutions = window.sscOpenSolutionsPro;

  // Track real per-question time every second during active quiz
  setInterval(() => {
    const qm = $('quizModal');
    if (qm && !qm.classList.contains('hidden') && !quizSubmitted && rpTest && activeQuestions && activeQuestions.length) {
      rpElapsed++;
      rpQTimes[quizIdx] = (rpQTimes[quizIdx] || 0) + 1;
    }
  }, 1000);

  async function fetchSavedAttempt(testId) {
    const loc = getLocalAtt(testId);
    if (currentUser && testId) {
      try {
        const doc = await db.collection('test_attempts').doc(`${testId}_${currentUser.uid}`).get();
        if (doc.exists) {
          const d = doc.data();
          if (d && Array.isArray(d.answers)) { setLocalAtt(testId, d); return d; }
          if (loc) return Object.assign({}, d, { answers: loc.answers, qTimes: loc.qTimes });
          return d;
        }
      } catch (_) {}
    }
    return loc;
  }

  function setTermsActionButtons(t, hasSaved) {
    const oldBtn = $('tt-attempt-btn');
    if (!oldBtn) return;
    let bar = $('tt-dual-bar');
    if (hasSaved) {
      oldBtn.classList.add('hidden');
      if (!bar) {
        oldBtn.insertAdjacentHTML('afterend', `<div id="tt-dual-bar" class="grid grid-cols-2 gap-3 pt-1">
          <button id="tt-view-res-btn" type="button" class="w-full bg-white border-2 border-slate-200 text-[#3b5bdb] py-3 rounded-xl text-sm font-extrabold shadow-sm">View Result</button>
          <button id="tt-reattempt-btn" type="button" class="w-full bg-[#3b5bdb] text-white py-3 rounded-xl text-sm font-extrabold shadow-lg">Reattempt</button>
        </div>`);
        bar = $('tt-dual-bar');
      } else bar.classList.remove('hidden');
      $('tt-view-res-btn').onclick = () => { goBack(); window.rpOpenSavedResult(t.id); };
      $('tt-reattempt-btn').onclick = () => {
        rpTest = t; rpPos = Number(t.posMarks ?? 2); rpNeg = Number(t.negMarks ?? 0.25);
        rpQTimes = new Array((t.questions || []).length).fill(0); rpElapsed = 0; rpNeedsSave = true;
        oldBtn.click();
      };
    } else {
      if (bar) bar.classList.add('hidden');
      oldBtn.classList.remove('hidden');
      const origClick = oldBtn.onclick;
      oldBtn.onclick = () => {
        rpTest = t; rpPos = Number(t.posMarks ?? 2); rpNeg = Number(t.negMarks ?? 0.25);
        rpQTimes = new Array((t.questions || []).length).fill(0); rpElapsed = 0; rpNeedsSave = true;
        if (origClick) origClick();
      };
    }
  }

  const _origStartRp = window.startTestById;
  window.startTestById = function(id) {
    const t = liveTests.find(x => x.id === id);
    _origStartRp(id);
    if (!t || !$('testTermsModal') || $('testTermsModal').classList.contains('hidden')) return;
    const loc = getLocalAtt(t.id);
    setTermsActionButtons(t, !!loc);
    fetchSavedAttempt(t.id).then(saved => {
      if ($('testTermsModal') && !$('testTermsModal').classList.contains('hidden') && $('tt-title') && $('tt-title').innerText === t.title) {
        setTermsActionButtons(t, !!saved);
      }
    });
  };

  window.rpOpenSavedResult = async function(testId) {
    const t = liveTests.find(x => x.id === testId);
    if (!t) return alert("Test nahi mila!");
    const saved = await fetchSavedAttempt(testId);
    if (!saved) return alert("Saved result nahi mila!");
    rpTest = t; rpPos = Number(t.posMarks ?? 2); rpNeg = Number(t.negMarks ?? 0.25);
    activeQuestions = t.questions || [];
    userAnswers = Array.isArray(saved.answers) && saved.answers.length === activeQuestions.length ? saved.answers : new Array(activeQuestions.length).fill(null);
    rpQTimes = Array.isArray(saved.qTimes) ? saved.qTimes : new Array(activeQuestions.length).fill(0);
    rpElapsed = Number(saved.timeSecs || 0);
    quizSubmitted = true; rpNeedsSave = false;
    openPushModal('quizModal');
    window.openRwaResultView('Overall');
  };

  async function saveAttemptAndFetchLeaderboard(myScore, c, w, s, acc, maxMarks) {
    const testId = rpTest && rpTest.id;
    const payload = {
      testId: testId || 'custom',
      testTitle: (rpTest && rpTest.title) || 'Test',
      userId: uidOf(),
      userName: (userProfile && userProfile.name) || (currentUser && currentUser.email ? currentUser.email.split('@')[0] : 'Student'),
      score: myScore, maxMarks, correct: c, wrong: w, skipped: s,
      total: activeQuestions.length, accuracy: acc, timeSecs: rpElapsed,
      answers: userAnswers.map(v => v === null ? null : Number(v)),
      qTimes: rpQTimes.map(v => Number(v || 0)),
      createdAt: Date.now()
    };
    if (rpNeedsSave && testId) {
      setLocalAtt(testId, payload);
      if (currentUser) {
        try { await db.collection('test_attempts').doc(`${testId}_${currentUser.uid}`).set(payload); } catch (_) {}
      }
      rpNeedsSave = false;
    }

    let rows = [];
    if (testId && currentUser) {
      try {
        const snap = await db.collection('test_attempts').where('testId', '==', testId).get();
        rows = snap.docs.map(d => d.data());
      } catch (_) {}
    }
    if (!rows.length) rows = [payload];
    else if (!rows.some(r => r.userId === payload.userId)) rows.push(payload);

    rows.sort((a, b) => {
      const sd = Number(b.score || 0) - Number(a.score || 0);
      if (sd !== 0) return sd;
      return Number(a.timeSecs || 99999) - Number(b.timeSecs || 99999);
    });

    const total = rows.length;
    const myIdx = rows.findIndex(r => r.userId === payload.userId);
    const rank = myIdx >= 0 ? myIdx + 1 : total;
    const percentile = total === 1 ? (c > 0 ? 100 : 0) : Math.round(((total - rank) / total) * 1000) / 10;
    rpLeaderboard = rows;
    rpRankInfo = { rank, total, percentile };
    updateLeaderboardAndRankUI();
  }

  function updateLeaderboardAndRankUI() {
    if ($('rp-rank-val')) $('rp-rank-val').innerHTML = `${rpRankInfo.rank} <span class="text-[11px] font-semibold text-slate-400">/ ${rpRankInfo.total}</span>`;
    if ($('rp-pct-val')) $('rp-pct-val').innerText = `${rpRankInfo.percentile}%`;
    const box = $('rp-top10-box');
    if (!box) return;
    const myUid = uidOf();
    const top10 = rpLeaderboard.slice(0, 10);
    const medals = ['🥇', '🥈', '🥉'];
    let html = top10.map((r, i) => {
      const isMe = r.userId === myUid;
      return `<div class="flex items-center justify-between gap-2 p-2.5 rounded-xl border ${isMe ? 'bg-indigo-50 border-[#3b5bdb] ring-1 ring-[#3b5bdb]' : 'bg-slate-50/70 border-slate-200'}">
        <div class="flex items-center gap-2.5 min-w-0">
          <span class="w-7 h-7 rounded-full ${i<3?'bg-amber-100 text-base':'bg-white border text-slate-700 text-xs font-extrabold'} flex items-center justify-center shrink-0">${i < 3 ? medals[i] : (i + 1)}</span>
          <div class="min-w-0">
            <p class="font-extrabold text-xs text-slate-900 truncate">${esc(r.userName || 'Student')} ${isMe ? '<span class="text-[9px] bg-[#3b5bdb] text-white px-1.5 py-0.5 rounded-full ml-1">You</span>' : ''}</p>
            <p class="text-[10px] text-slate-500">Acc: ${r.accuracy ?? 0}% • ⏱ ${fmtHMS(r.timeSecs || 0)}</p>
          </div>
        </div>
        <div class="text-right shrink-0">
          <p class="font-extrabold text-xs text-[#2740a8]">${Number(r.score || 0)}</p>
          <p class="text-[9px] text-slate-400">/ ${Number(r.maxMarks || (activeQuestions.length * rpPos))}</p>
        </div>
      </div>`;
    }).join('');

    if (rpRankInfo.rank > 10) {
      const me = rpLeaderboard[rpRankInfo.rank - 1];
      if (me) {
        html += `<div class="text-center text-[10px] text-slate-400 py-0.5">• • •</div>
        <div class="flex items-center justify-between gap-2 p-2.5 rounded-xl border bg-indigo-50 border-[#3b5bdb]">
          <div class="flex items-center gap-2.5 min-w-0">
            <span class="w-7 h-7 rounded-full bg-[#3b5bdb] text-white text-xs font-extrabold flex items-center justify-center shrink-0">#${rpRankInfo.rank}</span>
            <div class="min-w-0"><p class="font-extrabold text-xs text-slate-900 truncate">${esc(me.userName || 'You')} <span class="text-[9px] bg-[#3b5bdb] text-white px-1.5 py-0.5 rounded-full ml-1">You</span></p><p class="text-[10px] text-slate-500">Acc: ${me.accuracy ?? 0}% • ⏱ ${fmtHMS(me.timeSecs || 0)}</p></div>
          </div>
          <div class="text-right shrink-0"><p class="font-extrabold text-xs text-[#2740a8]">${Number(me.score || 0)}</p><p class="text-[9px] text-slate-400">/ ${Number(me.maxMarks || (activeQuestions.length * rpPos))}</p></div>
        </div>`;
      }
    }
    box.innerHTML = html || `<p class="text-xs text-slate-400 text-center py-3">Abhi koi rank data nahi hai.</p>`;
  }

  window.openRwaResultView = function(secFilter = 'Overall') {
    if ($('rwaSubmittedSheet')) $('rwaSubmittedSheet').classList.add('hidden');
    const qs = activeQuestions || [], secs = getSecs(qs);
    const hdr = $('quizModal').firstElementChild;
    hdr.className = "rwa-header text-white px-4 py-3.5 flex items-center gap-3 shrink-0 shadow";
    hdr.innerHTML = `<button onclick="goBack()" class="p-1 bg-white/20 rounded-full"><i data-lucide="arrow-left" class="w-5 h-5"></i></button><h3 class="font-extrabold text-base">Results</h3>`;

    $('quiz-palette').className = "bg-white border-b px-3 py-2.5 flex gap-2 overflow-x-auto no-scrollbar shrink-0";
    $('quiz-palette').innerHTML = ['Overall', ...secs].map(t => `<button onclick="openRwaResultView('${escJs(t)}')" class="px-3.5 py-1.5 rounded-lg text-xs font-bold shrink-0 ${t===secFilter?'bg-slate-800 text-white shadow':'bg-slate-100 text-slate-600'}">${esc(t)}</button>`).join('');

    let tot = 0, c = 0, w = 0, s = 0, tCor = 0, tWrg = 0, tSkp = 0;
    let ovC = 0, ovW = 0, ovS = 0;
    qs.forEach((q, i) => {
      const u = userAnswers[i], qt = Number(rpQTimes[i] || 0), ok = u !== null && Number(u) === Number(q.ans);
      if (u === null) ovS++; else if (ok) ovC++; else ovW++;
      if (secFilter !== 'Overall' && (q.section || q.sec || 'General') !== secFilter) return;
      tot++;
      if (u === null) { s++; tSkp += qt; }
      else if (ok) { c++; tCor += qt; }
      else { w++; tWrg += qt; }
    });

    const att = c + w;
    const netMarks = Math.round(((c * rpPos) - (w * rpNeg)) * 100) / 100;
    const maxMarks = Math.round((tot * rpPos) * 100) / 100;
    const acc = att > 0 ? Math.round((c / att) * 100) : 0;
    const ovScore = Math.round(((ovC * rpPos) - (ovW * rpNeg)) * 100) / 100;
    const ovMax = Math.round((qs.length * rpPos) * 100) / 100;
    const ovAcc = (ovC + ovW) > 0 ? Math.round((ovC / (ovC + ovW)) * 100) : 0;

    const secRows = secs.map(sec => {
      let st = 0, sc = 0, sw = 0;
      qs.forEach((q, i) => {
        if ((q.section || q.sec || 'General') !== sec) return;
        st++;
        const u = userAnswers[i];
        if (u !== null) { if (Number(u) === Number(q.ans)) sc++; else sw++; }
      });
      const sAtt = sc + sw, sNet = Math.round(((sc * rpPos) - (sw * rpNeg)) * 100) / 100, sMax = Math.round((st * rpPos) * 100) / 100;
      return `<tr class="border-t border-slate-200">
        <td class="py-2.5 px-2.5 font-bold text-slate-800 text-[11px] bg-slate-50/70">${esc(sec)}</td>
        <td class="py-2.5 px-2 text-center text-xs"><b class="text-slate-900">${sNet}</b><span class="text-[10px] text-slate-400"> /${sMax}</span></td>
        <td class="py-2.5 px-2 text-center text-xs ${sAtt>0?'border-l-2 border-[#3b5bdb]':''}"><b class="text-slate-900">${sAtt}</b><span class="text-[10px] text-slate-400"> /${st}</span></td>
      </tr>`;
    }).join('');

    const R = 42, C = 2 * Math.PI * R, cLen = tot ? (c / tot) * C : 0, wLen = tot ? (w / tot) * C : 0;
    $('quiz-body').className = "flex-1 p-4 pb-20 overflow-y-auto space-y-4 bg-[#f4f6fb]";
    $('quiz-body').innerHTML = `
      <div class="bg-white rounded-2xl border border-slate-200 p-4 space-y-4 shadow-sm">
        <h4 class="font-extrabold text-sm text-slate-900">${secFilter === 'Overall' ? 'Overall Performance Summary' : esc(secFilter) + ' Summary'}</h4>
        <div class="grid grid-cols-2 gap-3.5">
          <div class="flex items-center gap-2.5"><div class="w-10 h-10 rounded-full bg-rose-500 text-white flex items-center justify-center shrink-0 shadow-sm"><i data-lucide="award" class="w-5 h-5"></i></div><div><p id="rp-rank-val" class="font-extrabold text-sm text-slate-900">${rpRankInfo.rank} <span class="text-[11px] font-semibold text-slate-400">/ ${rpRankInfo.total}</span></p><p class="text-[11px] text-slate-500">Rank</p></div></div>
          <div class="flex items-center gap-2.5"><div class="w-10 h-10 rounded-full bg-purple-600 text-white flex items-center justify-center shrink-0 shadow-sm"><i data-lucide="star" class="w-5 h-5"></i></div><div><p class="font-extrabold text-sm text-slate-900">${netMarks} <span class="text-[11px] font-semibold text-slate-400">/ ${maxMarks}</span></p><p class="text-[11px] text-slate-500">Score</p></div></div>
          <div class="flex items-center gap-2.5"><div class="w-10 h-10 rounded-full bg-cyan-500 text-white flex items-center justify-center shrink-0 shadow-sm"><i data-lucide="clipboard-check" class="w-5 h-5"></i></div><div><p class="font-extrabold text-sm text-slate-900">${att} <span class="text-[11px] font-semibold text-slate-400">/ ${tot}</span></p><p class="text-[11px] text-slate-500">Attempted</p></div></div>
          <div class="flex items-center gap-2.5"><div class="w-10 h-10 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-sm"><i data-lucide="target" class="w-5 h-5"></i></div><div><p class="font-extrabold text-sm text-slate-900">${acc}%</p><p class="text-[11px] text-slate-500">Accuracy</p></div></div>
          <div class="flex items-center gap-2.5 col-span-2"><div class="w-10 h-10 rounded-full bg-indigo-500 text-white flex items-center justify-center shrink-0 shadow-sm"><i data-lucide="gauge" class="w-5 h-5"></i></div><div><p id="rp-pct-val" class="font-extrabold text-sm text-slate-900">${rpRankInfo.percentile}%</p><p class="text-[11px] text-slate-500">Percentile</p></div></div>
        </div>
        <div class="border-t pt-3 flex items-center justify-between text-xs text-slate-600"><span class="flex items-center gap-1.5 font-semibold"><i data-lucide="clock" class="w-4 h-4 text-slate-400"></i> Total Time Spent</span><b class="font-mono text-slate-900">${fmtHMS(rpElapsed)}</b></div>
      </div>

      <div class="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-sm">
        <h4 class="font-extrabold text-sm text-slate-900">Attempt Analysis (${esc(secFilter)})</h4>
        <div class="flex flex-col items-center py-1">
          <div class="relative w-36 h-36"><svg viewBox="0 0 100 100" class="w-full h-full"><circle cx="50" cy="50" r="${R}" fill="none" stroke="#e2e8f0" stroke-width="11"/>${cLen > 0 ? `<circle cx="50" cy="50" r="${R}" fill="none" stroke="#10b981" stroke-width="11" stroke-dasharray="${cLen} ${C}" transform="rotate(-90 50 50)"/>` : ''}${wLen > 0 ? `<circle cx="50" cy="50" r="${R}" fill="none" stroke="#ef4444" stroke-width="11" stroke-dasharray="${wLen} ${C}" stroke-dashoffset="${-cLen}" transform="rotate(-90 50 50)"/>` : ''}</svg><div class="absolute inset-0 flex flex-col items-center justify-center"><span class="font-extrabold text-2xl text-slate-800">${tot}</span><span class="text-[10px] font-semibold text-slate-500">Total Qs</span></div></div>
          <div class="grid grid-cols-3 gap-2 w-full pt-3 text-center text-xs"><div class="bg-emerald-50 border border-emerald-200 rounded-xl py-2"><b class="text-emerald-700 text-sm">${c}</b><p class="text-[10px] text-emerald-700 font-semibold">Correct</p></div><div class="bg-rose-50 border border-rose-200 rounded-xl py-2"><b class="text-rose-600 text-sm">${w}</b><p class="text-[10px] text-rose-600 font-semibold">Wrong</p></div><div class="bg-slate-100 border border-slate-200 rounded-xl py-2"><b class="text-slate-700 text-sm">${s}</b><p class="text-[10px] text-slate-600 font-semibold">Skipped</p></div></div>
        </div>
        <div class="border-t pt-3 space-y-2 text-xs text-slate-700">
          <div class="flex items-center gap-2"><span class="w-3 h-3 rounded-full bg-emerald-500 shrink-0"></span><span>Time spent on correct qs: <b class="text-slate-900">${fmtMin(tCor)}</b></span></div>
          <div class="flex items-center gap-2"><span class="w-3 h-3 rounded-full bg-rose-600 shrink-0"></span><span>Time spent on incorrect qs: <b class="text-slate-900">${fmtMin(tWrg)}</b></span></div>
          <div class="flex items-center gap-2"><span class="w-3 h-3 rounded-full bg-slate-400 shrink-0"></span><span>Time spent on not attempted qs: <b class="text-slate-900">${fmtMin(tSkp)}</b></span></div>
        </div>
      </div>

      <div class="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-sm">
        <div class="flex items-center justify-between">
          <h4 class="font-extrabold text-sm text-slate-900">Subject-Wise Analysis</h4>
          <span class="text-[11px] font-bold bg-slate-100 text-slate-600 px-2.5 py-1 rounded-full">${secs.length} ${secs.length===1?'Subject':'Subjects'}</span>
        </div>
        <div class="overflow-hidden rounded-xl border border-slate-200">
          <table class="w-full text-left border-collapse">
            <thead><tr class="bg-slate-50 text-[11px] font-bold text-slate-500"><th class="py-2 px-2.5">Section</th><th class="py-2 px-2 text-center text-sky-600">Score</th><th class="py-2 px-2 text-center text-sky-600">Attempted</th></tr></thead>
            <tbody>
              ${secRows}
              <tr class="border-t-2 border-slate-300 bg-slate-100/80"><td class="py-2.5 px-2.5 font-extrabold text-xs text-slate-900">OVERALL</td><td class="py-2.5 px-2 text-center text-xs"><b class="text-slate-900">${ovScore}</b><span class="text-[10px] text-slate-500"> /${ovMax}</span></td><td class="py-2.5 px-2 text-center text-xs border-l-2 border-[#3b5bdb]"><b class="text-slate-900">${ovC+ovW}</b><span class="text-[10px] text-slate-500"> /${qs.length}</span></td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-sm">
        <div class="flex items-center justify-between">
          <h4 class="font-extrabold text-sm text-slate-900">🏆 Top 10 Leaderboard</h4>
          <span class="text-[10px] font-bold bg-amber-100 text-amber-800 px-2.5 py-0.5 rounded-full">Live Rank</span>
        </div>
        <div id="rp-top10-box" class="space-y-2"><p class="text-xs text-slate-400 text-center py-3">Top 10 rank load ho rahi hai...</p></div>
      </div>`;

    $('quiz-footer').className = "p-3 bg-white border-t shrink-0";
    $('quiz-footer').innerHTML = `<button type="button" onclick="window.sscOpenSolutionsPro('all')" class="w-full bg-[#3b5bdb] text-white py-3 rounded-xl text-sm font-extrabold shadow-md">View Solutions</button>`;
    lucide.createIcons();

    saveAttemptAndFetchLeaderboard(ovScore, ovC, ovW, ovS, ovAcc, ovMax);
  };
})();
