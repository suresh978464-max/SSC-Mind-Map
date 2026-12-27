(function() {
  window.__sscQuizPaused = false;
  window.__sscForceExitQuiz = false;
  let quizEntryDepth = 1;

  const _origSetInterval = window.setInterval;
  window.setInterval = function(fn, ms) {
    if (typeof fn === 'function' && ms === 1000 && /quiz-timer|secs|timeLeft/i.test(fn.toString())) {
      const args = [...arguments].slice(2);
      return _origSetInterval(function() {
        if (window.__sscQuizPaused) return;
        return fn.apply(this, args);
      }, ms);
    }
    return _origSetInterval.apply(this, arguments);
  };

  if (!document.getElementById('ssc-quiz-pro-css')) {
    document.head.insertAdjacentHTML('beforeend', `<style id="ssc-quiz-pro-css">
      #quizModal #quiz-body { padding-bottom: 88px !important; background: #f8fafc !important; }
      #quizModal .ssc-q-card, #quizModal .ssc-q-card * { font-weight: 700 !important; color: #0f172a !important; }
      #quizModal .ssc-q-card { background: #fff !important; border: 1.5px solid #e2e8f0 !important; border-radius: 16px !important; padding: 14px !important; box-shadow: 0 2px 8px rgba(15,23,42,0.04) !important; font-size: 15px !important; line-height: 1.55 !important; }
      #quizModal .ssc-opt-btn, #quizModal .ssc-opt-btn * { font-weight: 700 !important; color: #0f172a !important; }
      #quizModal .ssc-opt-btn { border-radius: 14px !important; border-width: 1.5px !important; box-shadow: 0 1px 3px rgba(15,23,42,0.04) !important; }
      #quizModal .ssc-bottom-bar { position: fixed !important; bottom: 0 !important; left: 0 !important; right: 0 !important; background: #ffffff !important; border-top: 1.5px solid #e2e8f0 !important; padding: 10px 14px !important; display: grid !important; grid-template-columns: 1fr 1.4fr !important; gap: 10px !important; z-index: 45 !important; box-shadow: 0 -4px 16px rgba(15,23,42,0.08) !important; margin: 0 !important; }
      #quizModal .ssc-btn-prev { background: #f1f5f9 !important; color: #0f172a !important; border: 1.5px solid #cbd5e1 !important; border-radius: 12px !important; padding: 11px 10px !important; font-weight: 800 !important; font-size: 13px !important; width: 100% !important; text-align: center !important; }
      #quizModal .ssc-btn-next { background: linear-gradient(135deg, #2563eb, #1d4ed8) !important; color: #ffffff !important; border: none !important; border-radius: 12px !important; padding: 11px 12px !important; font-weight: 800 !important; font-size: 13px !important; width: 100% !important; text-align: center !important; box-shadow: 0 4px 12px rgba(37,99,235,0.28) !important; }
      #quizModal .ssc-top-strip { display: grid !important; grid-template-columns: repeat(4, 1fr) !important; gap: 6px !important; }
      #quizModal .ssc-top-strip > button:not([data-ssc-hide="1"]) { width: 100% !important; font-size: 11px !important; font-weight: 700 !important; padding: 7px 4px !important; border-radius: 10px !important; line-height: 1.15 !important; }
      #quizModal [data-ssc-range]::after { content: " (" attr(data-ssc-range) ")"; font-weight: 800; opacity: 0.95; }
      #quizModal [data-ssc-secq]::after { content: " • " attr(data-ssc-secq); font-weight: 700; color: #1d4ed8; font-size: 11px; }
    </style>`);
  }

  function isPaletteOpen() {
    return [...document.querySelectorAll('div.fixed, aside.fixed')].some(el => {
      if (el.id === 'quizModal' || el.id === 'ssc-pause-overlay' || el.id === 'ssc-wm-layer') return false;
      if (el.classList.contains('hidden') || getComputedStyle(el).display === 'none') return false;
      return /Not Visited|Color Symbols|INSTRUCTIONS/i.test(el.innerText || '');
    });
  }

  function isQuizActive() {
    const qm = document.getElementById('quizModal');
    const qb = document.getElementById('quiz-body');
    if (window.__sscForceExitQuiz || !qm || qm.classList.contains('hidden') || !qb) return false;
    const isResult = (typeof quizSubmitted !== 'undefined' && quizSubmitted) || /Accuracy:|Right Answer:|Scorecard/i.test(qb.innerText || '');
    return !isResult;
  }

  function ensurePauseModal() {
    if (document.getElementById('ssc-pause-overlay')) return;
    const qm = document.getElementById('quizModal');
    if (!qm) return;
    qm.insertAdjacentHTML('beforeend', `
      <div id="ssc-pause-overlay" class="hidden fixed inset-0 bg-slate-900/90 backdrop-blur-sm flex items-center justify-center p-5" style="z-index:9999;">
        <div class="bg-white w-full max-w-xs rounded-3xl p-6 text-center space-y-4 shadow-2xl">
          <div class="w-16 h-16 mx-auto rounded-full bg-amber-100 text-amber-600 flex items-center justify-center text-3xl font-extrabold">⏸</div>
          <h3 class="font-extrabold text-xl text-slate-900">Test Paused</h3>
          <p class="text-xs text-slate-600">Timer ruk gaya hai! Time Left: <b id="ssc-pause-time" class="text-[#1e3a8a] font-mono">00:00</b></p>
          <button type="button" onclick="togglePauseQuiz(false)" class="w-full bg-[#2563eb] text-white py-3 rounded-2xl text-sm font-extrabold shadow-lg">▶ Resume Test</button>
          <button type="button" onclick="exitPausedQuiz()" class="w-full bg-red-50 text-red-600 border border-red-200 py-2.5 rounded-2xl text-xs font-bold">Exit Test</button>
        </div>
      </div>
    `);
  }

  window.togglePauseQuiz = function(pause) {
    ensurePauseModal();
    window.__sscQuizPaused = !!pause;
    const ov = document.getElementById('ssc-pause-overlay');
    const tEl = document.getElementById('quiz-timer');
    if (pause) {
      if (document.getElementById('ssc-pause-time') && tEl) document.getElementById('ssc-pause-time').innerText = tEl.innerText;
      if (ov) ov.classList.remove('hidden');
    } else {
      if (ov) ov.classList.add('hidden');
    }
  };

  const _origAndroidBack = window.handleAndroidBack;
  const _origGoBack = window.goBack;

  window.exitPausedQuiz = function() {
    if (!confirm("Kya aap sach mein test beech mein chhod kar bahar nikalna chahte hain?")) return;
    window.__sscForceExitQuiz = true;
    window.__sscQuizPaused = false;
    const ov = document.getElementById('ssc-pause-overlay');
    if (ov) ov.classList.add('hidden');
    if (typeof quizTimerInterval !== 'undefined') clearInterval(quizTimerInterval);
    try { if (_origGoBack) _origGoBack(); } finally { window.__sscForceExitQuiz = false; }
  };

  function shouldInterceptForPause() {
    if (!isQuizActive()) return false;
    const hasSubOverlay = (typeof backStack !== 'undefined' && backStack.length > quizEntryDepth) || isPaletteOpen();
    return !hasSubOverlay;
  }

  window.handleAndroidBack = function() {
    if (shouldInterceptForPause()) {
      window.togglePauseQuiz(true);
      return true;
    }
    return _origAndroidBack ? _origAndroidBack() : false;
  };

  window.goBack = function() {
    if (shouldInterceptForPause()) {
      window.togglePauseQuiz(true);
      return;
    }
    if (_origGoBack) _origGoBack();
  };

  function getCurrentTestQuestions() {
    if (typeof activeQuestions !== 'undefined' && activeQuestions.length) return activeQuestions;
    const title = (document.getElementById('quiz-title')?.textContent || '').trim();
    if (title && typeof liveTests !== 'undefined') {
      const found = liveTests.find(t => t.title === title);
      if (found && Array.isArray(found.questions)) return found.questions;
    }
    return [];
  }

  const qm = document.getElementById('quizModal');
  let qmObserver = null;
  let wasHidden = true;

  function enhanceQuizUI() {
    const qb = document.getElementById('quiz-body');
    const hiddenNow = !qm || qm.classList.contains('hidden');
    if (hiddenNow) {
      wasHidden = true;
      window.__sscQuizPaused = false;
      return;
    }
    if (wasHidden) {
      wasHidden = false;
      setTimeout(() => { if (typeof backStack !== 'undefined') quizEntryDepth = Math.max(1, backStack.length); }, 60);
    }
    if (!qb) return;

    const isResult = (typeof quizSubmitted !== 'undefined' && quizSubmitted) || /Accuracy:|Right Answer:|Scorecard/i.test(qb.innerText || '');
    if (isResult) {
      window.__sscQuizPaused = false;
      const ov = document.getElementById('ssc-pause-overlay');
      if (ov) ov.classList.add('hidden');
      return;
    }

    if (qmObserver) qmObserver.disconnect();
    try {
      ensurePauseModal();
      const allBtns = [...qm.querySelectorAll('button')];

      // 0. Section Question Numbers (e.g., (1-50), (51-75) on Section Tabs + Question Header)
      const qs = getCurrentTestQuestions();
      if (qs.length) {
        const secMap = {};
        qs.forEach((q, i) => {
          const s = (q.section || q.sec || 'All Questions').trim();
          if (!secMap[s]) secMap[s] = [];
          secMap[s].push(i + 1);
        });
        allBtns.forEach(btn => {
          const t = (btn.textContent || '').trim();
          if (secMap[t]) {
            const nums = secMap[t];
            const isContig = (nums[nums.length - 1] - nums[0] + 1) === nums.length;
            const rangeTxt = (isContig && nums.length > 1) ? `${nums[0]}–${nums[nums.length - 1]}` : (nums.length === 1 ? `${nums[0]}` : `${nums.length} Qs`);
            btn.setAttribute('data-ssc-range', rangeTxt);
          }
        });
        const qNumEl = [...qm.querySelectorAll('span, div, p')].find(el => !el.children.length && /^Question\s*No\.?\s*:\s*\d+/i.test((el.textContent || '').trim()));
        if (qNumEl) {
          const m = (qNumEl.textContent || '').match(/\d+/);
          const curNum = m ? parseInt(m[0]) : 0;
          const curQ = qs[curNum - 1];
          const sec = curQ ? (curQ.section || curQ.sec || '').trim() : '';
          const nums = sec ? secMap[sec] : null;
          if (nums && nums.length) {
            const pos = nums.indexOf(curNum) + 1;
            if (pos > 0) qNumEl.setAttribute('data-ssc-secq', `${sec} Q${pos}/${nums.length}`);
          }
        }
      }

      // 1. Top dark strip: Hide "Save & Next" & "Submit Section", add Pause
      const markBtn = allBtns.find(b => /mark\s*(?:for)?\s*review/i.test((b.textContent || '').replace(/\s+/g, ' ')));
      if (markBtn && markBtn.parentElement) {
        const strip = markBtn.parentElement;
        strip.classList.add('ssc-top-strip');
        [...strip.children].forEach(ch => {
          const txt = (ch.textContent || '').replace(/\s+/g, ' ').trim();
          if (/^save\s*&\s*next$/i.test(txt) || /submit\s*section/i.test(txt)) {
            ch.dataset.sscHide = '1';
            ch.style.setProperty('display', 'none', 'important');
          }
        });
        if (!strip.querySelector('#ssc-pause-btn')) {
          const pBtn = document.createElement('button');
          pBtn.id = 'ssc-pause-btn';
          pBtn.type = 'button';
          pBtn.className = 'bg-amber-500 text-white font-bold';
          pBtn.innerText = '⏸ Pause';
          pBtn.onclick = () => window.togglePauseQuiz(true);
          const subBtn = [...strip.children].find(ch => /submit\s*test/i.test((ch.textContent || '').replace(/\s+/g, ' ')));
          if (subBtn) strip.insertBefore(pBtn, subBtn);
          else strip.appendChild(pBtn);
        }
      }

      // 2. Bottom Previous + Save & Next bar
      const prevBtn = [...qb.querySelectorAll('button')].find(b => /previous|पिछला/i.test(b.textContent || ''));
      if (prevBtn && prevBtn.parentElement) {
        const bar = prevBtn.parentElement;
        const nextBtn = [...bar.querySelectorAll('button')].find(b => b !== prevBtn && /save|next|finish/i.test(b.textContent || ''));
        if (nextBtn) {
          bar.classList.add('ssc-bottom-bar');
          prevBtn.classList.add('ssc-btn-prev');
          nextBtn.classList.add('ssc-btn-next');
        }
      }

      // 3. Lift floating palette button above bottom bar
      allBtns.forEach(b => {
        if (b.className.includes('fixed') && b.className.includes('bottom-')) b.style.bottom = '76px';
      });

      // 4. Bold Option Cards + Bold Question Card
      const skipRx = /previous|पिछला|next|clear|report|save|submit|finish|back|review|mark|pause|exit|resume|gs|reasoning|math|computer|english|general/i;
      const optBtns = [...qb.querySelectorAll('button')].filter(b => {
        const t = (b.textContent || '').replace(/\s+/g, ' ').trim();
        return t && !skipRx.test(t) && !/^\d+$/.test(t) && !b.closest('.ssc-top-strip') && !b.closest('.ssc-bottom-bar') && !b.hasAttribute('data-ssc-range');
      });
      optBtns.forEach(b => b.classList.add('ssc-opt-btn'));

      if (optBtns.length) {
        const firstOpt = optBtns[0];
        const qCands = [...qb.querySelectorAll('p, div')].filter(el => {
          if (el.querySelector('button, select, input')) return false;
          if (optBtns.some(b => b.contains(el) || el.contains(b))) return false;
          if (!(el.compareDocumentPosition(firstOpt) & Node.DOCUMENT_POSITION_FOLLOWING)) return false;
          const t = (el.textContent || '').trim();
          return t.length >= 4 && !/^(marks for correct|question no\.|report|save|time left|marks:)/i.test(t);
        });
        if (qCands.length) {
          const qEl = qCands[qCands.length - 1];
          const cardTarget = (qEl.parentElement && qEl.parentElement !== qb && !qEl.parentElement.querySelector('button')) ? qEl.parentElement : qEl;
          cardTarget.classList.add('ssc-q-card');
        }
      }
    } finally {
      if (qmObserver) qmObserver.observe(qm, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    }
  }

  if (qm) {
    qmObserver = new MutationObserver(() => enhanceQuizUI());
    qmObserver.observe(qm, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  }
})();
