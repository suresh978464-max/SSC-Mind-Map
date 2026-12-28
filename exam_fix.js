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

  // 2. INSTANT TEST SUBMIT (0ms — NEVER STUCKS OR HANGS)
  function getSecsLocal(qs) {
    const out = [];
    (qs || []).forEach(q => { const s = q.section || 'General'; if (!out.includes(s)) out.push(s); });
    return out;
  }

  window.openSubmitSummary = function() {
    try {
      const qs = activeQuestions || [];
      if (!qs.length) return alert("Koi active test nahi hai!");
      const titleEl = $('quiz-title');
      if ($('sub-sum-title')) $('sub-sum-title').innerText = (titleEl && titleEl.innerText) || 'Test Summary';
      const secs = getSecsLocal(qs);
      if ($('sub-sum-body')) {
        $('sub-sum-body').innerHTML = secs.map((s, si) => {
          let tot = 0, ans = 0, notAns = 0;
          qs.forEach((q, i) => {
            if ((q.section || 'General') === s) {
              tot++;
              if (userAnswers && userAnswers[i] !== null && userAnswers[i] !== undefined) ans++;
              else notAns++;
            }
          });
          return `<div class="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5 shadow-sm">
            <div><p class="text-[10px] font-bold text-slate-400">Section ${si+1}</p><h4 class="font-extrabold text-sm text-slate-900">${esc(s)}</h4></div>
            <div class="space-y-2 text-xs text-slate-600 pt-1">
              <div class="flex justify-between items-center"><span>❓ Number of Questions</span><b class="text-slate-900">${tot}</b></div>
              <div class="flex justify-between items-center"><span>✅ Answered Questions</span><b class="text-emerald-700">${ans}</b></div>
              <div class="flex justify-between items-center"><span>⚪ Unanswered</span><b class="text-slate-700">${notAns}</b></div>
            </div>
          </div>`;
        }).join('');
      }
      const sumModal = $('rwaSubmitSummary');
      if (sumModal) {
        sumModal.style.zIndex = '9990';
        if (sumModal.classList.contains('hidden')) openPushModal('rwaSubmitSummary');
      }
      if (window.lucide) lucide.createIcons();
    } catch (e) {
      if (confirm("Test submit karein?")) window.confirmFinalSubmit();
    }
  };

  window.confirmFinalSubmit = function() {
    try {
      clearInterval(quizTimerInterval);
      quizSubmitted = true;
      const sumModal = $('rwaSubmitSummary');
      if (sumModal && !sumModal.classList.contains('hidden')) {
        sumModal.classList.add('hidden');
        try { goBack(); } catch (_) {}
      }
      // Save local quick progress immediately
      const qs = activeQuestions || [];
      let c = 0;
      qs.forEach((q, i) => { if (userAnswers[i] !== null && Number(userAnswers[i]) === Number(q.ans)) c++; });
      const acc = qs.length ? Math.round((c / qs.length) * 100) : 0;
      const hist = JSON.parse(localStorage.getItem('ssc_prog') || '[]');
      hist.unshift({ t: ($('quiz-title') && $('quiz-title').innerText) || 'Test', c, tot: qs.length, acc, dt: new Date().toLocaleDateString() });
      localStorage.setItem('ssc_prog', JSON.stringify(hist.slice(0, 25)));

      const sheet = $('rwaSubmittedSheet');
      if (sheet) {
        sheet.style.zIndex = '9995';
        sheet.classList.remove('hidden');
        if (window.lucide) lucide.createIcons();
      } else if (window.openRwaResultView) {
        window.openRwaResultView('Overall');
      }
    } catch (e) {
      if (window.openRwaResultView) window.openRwaResultView('Overall');
    }
  };

  window.submitQuiz = function(auto = false) {
    if (auto) window.confirmFinalSubmit();
    else window.openSubmitSummary();
  };

  // 3. OPEN GOOGLE DRIVE PDFs IN CLEAN READ-ONLY IN-APP PREVIEW (NO "REQUEST EDITOR ACCESS")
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

    // Check access first via original logic if locked/paid
    const isAdmin = !!(currentUser && (currentUser.email||'').toLowerCase() === ADMIN_EMAIL);
    const hasSingle = !!(userProfile.isPremium || isAdmin || (userProfile.purchasedBatches || []).includes('PDF_' + m.id));
    if (!isPaid && m.locked && !hasSingle) return _origPdfItemEF(isPaid, id);
    if (isPaid && m.isSinglePaid && !hasSingle) return _origPdfItemEF(isPaid, id);
    if (isPaid && !m.isSinglePaid && !hasBatchAccess(m.batchId)) return _origPdfItemEF(isPaid, id);

    try {
      let url = m.url || '';
      if (isPaid) {
        const ld = await db.collection('paid_pdf_links').doc(m.id).get();
        url = ld.exists ? (ld.data().url || '') : '';
      }
      const dId = extractDriveId(url);
      if (dId) {
        $('pdf-viewer-title').innerText = m.title || 'PDF Reader';
        const c = $('pdf-pages-container');
        c.innerHTML = `<iframe src="https://drive.google.com/file/d/${dId}/preview" style="width:100%;height:calc(100vh - 70px);border:0;border-radius:12px;background:#fff;" allow="autoplay"></iframe>`;
        openPushModal('pdfViewerModal');
        return;
      }
    } catch (_) {}
    return _origPdfItemEF(isPaid, id);
  };
})();
