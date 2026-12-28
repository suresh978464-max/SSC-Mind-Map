(function() {
  const esc = s => String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');

  // 1. SWAP SECTION NAME & QUESTION NO. IN EXAM HALL
  function swapQuizHeaderRows() {
    const body = $('quiz-body');
    if (!body || body.children.length < 2) return;
    const r1 = body.children[0], r2 = body.children[1];
    if (!r1 || !r2 || r1.dataset.swapped === '1') return;
    const s1 = r1.children[0], s2 = r2.children[0];
    if (!s1 || !s2 || !s1.textContent.includes('Question No.')) return;
    r1.dataset.swapped = '1';
    const qHtml = s1.innerHTML, qCls = s1.className;
    const secHtml = s2.innerHTML, secCls = s2.className;
    s1.innerHTML = secHtml; s1.className = secCls;
    s2.innerHTML = qHtml; s2.className = qCls;
  }
  const qb = $('quiz-body');
  if (qb && window.MutationObserver) {
    new MutationObserver(() => swapQuizHeaderRows()).observe(qb, { childList: true });
  }

  // 2. OWN BULLETPROOF SUBMIT OVERLAYS (NEVER GETS STUCK!)
  function ensureSubmitOverlays() {
    if (!$('efSubmitOverlay')) {
      document.body.insertAdjacentHTML('beforeend', `
        <div id="efSubmitOverlay" style="display:none;position:fixed;inset:0;z-index:99990;background:#fff;flex-direction:column;">
          <div style="padding:14px 16px;border-bottom:1px solid #e2e8f0;background:#fff;">
            <h3 id="ef-sum-title" style="font-weight:800;font-size:15px;color:#0f172a;margin:0;">Test Summary</h3>
          </div>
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
            <button type="button" onclick="efShowFinalResult()" style="width:100%;padding:14px;background:#3b5bdb;color:#fff;border:none;border-radius:12px;font-weight:800;font-size:14px;">View Result</button>
          </div>
        </div>`);
    }
  }
  ensureSubmitOverlays();

  window.efCloseSubmitOverlay = function() {
    if ($('efSubmitOverlay')) $('efSubmitOverlay').style.display = 'none';
    if ($('rwaSubmitSummary')) $('rwaSubmitSummary').classList.add('hidden');
  };

  window.efShowFinalResult = function() {
    if ($('efSubmittedOverlay')) $('efSubmittedOverlay').style.display = 'none';
    if ($('rwaSubmittedSheet')) $('rwaSubmittedSheet').classList.add('hidden');
    try {
      if (window.openRwaResultView) window.openRwaResultView('Overall');
    } catch (e) {
      alert("Result Error: " + e.message);
    }
  };

  function getSecsLocal(qs) {
    const out = [];
    (qs || []).forEach(q => { const s = q.section || 'General'; if (!out.includes(s)) out.push(s); });
    return out;
  }

  window.openSubmitSummary = function() {
    ensureSubmitOverlays();
    const qs = (typeof activeQuestions !== 'undefined' && activeQuestions) ? activeQuestions : [];
    if (!qs.length) return alert("Koi active test nahi hai!");
    const titleEl = $('quiz-title');
    $('ef-sum-title').innerText = (titleEl && titleEl.innerText) || 'Test Summary';
    const secs = getSecsLocal(qs);
    $('ef-sum-body').innerHTML = secs.map((s, si) => {
      let tot = 0, ans = 0, notAns = 0;
      qs.forEach((q, i) => {
        if ((q.section || 'General') === s) {
          tot++;
          if (typeof userAnswers !== 'undefined' && userAnswers[i] !== null && userAnswers[i] !== undefined) ans++;
          else notAns++;
        }
      });
      return `<div class="bg-white rounded-2xl border border-slate-200 p-4 space-y-2 shadow-sm">
        <div><p class="text-[10px] font-bold text-slate-400">Section ${si+1}</p><h4 class="font-extrabold text-sm text-slate-900">${esc(s)}</h4></div>
        <div class="space-y-1.5 text-xs text-slate-600 pt-1">
          <div class="flex justify-between"><span>❓ Number of Questions</span><b class="text-slate-900">${tot}</b></div>
          <div class="flex justify-between"><span>✅ Answered Questions</span><b class="text-emerald-700">${ans}</b></div>
          <div class="flex justify-between"><span>⚪ Unanswered</span><b class="text-slate-700">${notAns}</b></div>
        </div>
      </div>`;
    }).join('');
    $('efSubmitOverlay').style.display = 'flex';
  };

  window.confirmFinalSubmit = function() {
    ensureSubmitOverlays();
    try { clearInterval(quizTimerInterval); } catch (_) {}
    try { quizSubmitted = true; } catch (_) {}
    window.efCloseSubmitOverlay();
    try {
      const qs = activeQuestions || [];
      let c = 0;
      qs.forEach((q, i) => { if (userAnswers[i] !== null && Number(userAnswers[i]) === Number(q.ans)) c++; });
      const acc = qs.length ? Math.round((c / qs.length) * 100) : 0;
      const hist = JSON.parse(localStorage.getItem('ssc_prog') || '[]');
      hist.unshift({ t: ($('quiz-title') && $('quiz-title').innerText) || 'Test', c, tot: qs.length, acc, dt: new Date().toLocaleDateString() });
      localStorage.setItem('ssc_prog', JSON.stringify(hist.slice(0, 25)));
    } catch (_) {}
    $('efSubmittedOverlay').style.display = 'flex';
  };

  window.submitQuiz = function(auto = false) {
    if (auto) window.confirmFinalSubmit();
    else window.openSubmitSummary();
  };

  // 3. GOOGLE DRIVE PDF CLEAN IN-APP READ-ONLY PREVIEW
  function extractDriveId(u) {
    const s = String(u || '');
    const m1 = s.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
    const m2 = s.match(/[?&]id=([a-zA-Z0-9_-]+)/);
    return m1 ? m1[1] : (m2 ? m2[1] : null);
  }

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
        openPushModal('pdfViewerModal');
        return;
      }
    } catch (_) {}
    return _origPdfItemEF(isPaid, id);
  };
})();
