(function() {
  let quizLang = localStorage.getItem('ssc_quiz_lang') || 'both';

  function detectLang(str) {
    const s = String(str || '');
    const hiChars = (s.match(/[\u0900-\u097F]/g) || []).length;
    const enChars = (s.match(/[A-Za-z]/g) || []).length;
    if (hiChars >= 2 && hiChars >= enChars * 0.3) return 'hi';
    if (enChars >= 2) return 'en';
    return hiChars > 0 ? 'hi' : 'neutral';
  }

  function splitBi(str, explicitHi) {
    const raw = String(str || '').trim();
    if (explicitHi && String(explicitHi).trim() && String(explicitHi).trim() !== raw) {
      return { en: raw, hi: String(explicitHi).trim() };
    }
    for (const sep of ['|', '\n', ' / ']) {
      if (raw.includes(sep)) {
        const parts = raw.split(sep).map(x => x.trim()).filter(Boolean);
        const hiP = parts.filter(p => detectLang(p) === 'hi').join(' ');
        const enP = parts.filter(p => detectLang(p) === 'en').join(' ');
        if (hiP && enP) return { en: enP, hi: hiP };
      }
    }
    return { en: raw, hi: raw };
  }

  function ensureLangBar() {
    const qMod = document.getElementById('quizModal');
    if (!qMod || document.getElementById('quiz-lang-bar')) return;
    const hdr = qMod.firstElementChild;
    if (!hdr) return;
    hdr.insertAdjacentHTML('afterend', `
      <div id="quiz-lang-bar" class="bg-slate-50 border-b px-3 py-1.5 flex items-center justify-between shrink-0">
        <span class="text-[10px] font-bold text-slate-600">🌐 Test Language:</span>
        <div class="flex gap-1">
          <button type="button" onclick="setMockLang('both')" data-ql="both" class="ql-btn px-2.5 py-1 rounded-lg text-[10px] font-bold">Both</button>
          <button type="button" onclick="setMockLang('en')" data-ql="en" class="ql-btn px-2.5 py-1 rounded-lg text-[10px] font-bold">English</button>
          <button type="button" onclick="setMockLang('hi')" data-ql="hi" class="ql-btn px-2.5 py-1 rounded-lg text-[10px] font-bold">हिंदी</button>
        </div>
      </div>
    `);
    paintLangButtons();
  }

  function paintLangButtons() {
    document.querySelectorAll('.ql-btn').forEach(b => {
      const act = b.dataset.ql === quizLang;
      b.className = `ql-btn px-2.5 py-1 rounded-lg text-[10px] font-bold ${act ? 'bg-[#3b5bdb] text-white shadow-sm' : 'bg-white border text-slate-700'}`;
    });
  }

  window.setMockLang = function(lang) {
    quizLang = lang;
    localStorage.setItem('ssc_quiz_lang', lang);
    paintLangButtons();
    const qb = document.getElementById('quiz-body');
    if (qb) qb.dataset.qlKey = '';
    applyQuizLang();
  };

  function getOptionButtons(qb) {
    const known = [...qb.querySelectorAll('button[onclick*="selectRwaOpt("], button[onclick*="selectOption("]')];
    if (known.length >= 2) return known;
    const skipRx = /previous|next|clear|report|save|submit|finish|back|review|mark|attempt|start|coach|section|gs|reasoning|math|computer|english|general/i;
    return [...qb.querySelectorAll('button')].filter(b => {
      const t = (b.innerText || '').trim();
      return t && !skipRx.test(t) && !/^\d+$/.test(t);
    });
  }

  function findQuestionEl(qb, optBtns, qObj) {
    const firstOpt = optBtns[0];
    if (!firstOpt) return null;
    const targetStart = qObj ? String(qObj.q_en || '').split('|')[0].trim().slice(0, 22).toLowerCase() : '';
    const candidates = [...qb.querySelectorAll('p, div, h4, h3, span')].filter(el => {
      if (el.querySelector('button, select, input')) return false;
      if (optBtns.some(b => b.contains(el) || el.contains(b))) return false;
      if (!(el.compareDocumentPosition(firstOpt) & Node.DOCUMENT_POSITION_FOLLOWING)) return false;
      const t = (el.innerText || '').trim();
      if (t.length < 4) return false;
      if (/^(marks for correct|question no\.|report|save|time left|marks:)/i.test(t)) return false;
      return true;
    });
    if (!candidates.length) return null;
    if (targetStart) {
      const matched = candidates.filter(el => (el.innerText || '').toLowerCase().includes(targetStart));
      if (matched.length) return matched[matched.length - 1];
    }
    return candidates[candidates.length - 1];
  }

  function readBtnText(btn) {
    if (btn.dataset.origOpt) return btn.dataset.origOpt;
    const spans = [...btn.querySelectorAll('span')];
    const txtSpan = spans.length >= 2 ? spans[spans.length - 1] : null;
    let raw = (txtSpan ? txtSpan.innerText : btn.innerText || '').trim().replace(/^[A-Da-d][\.\)]\s*/, '');
    btn.dataset.origOpt = raw;
    return raw;
  }

  function setBtnText(btn, text, idx) {
    if (text === undefined) return;
    btn.style.fontWeight = '700';
    const spans = [...btn.querySelectorAll('span')];
    if (spans.length >= 2) {
      spans[spans.length - 1].innerText = text;
      spans[spans.length - 1].style.fontWeight = '700';
    } else {
      btn.innerText = `${String.fromCharCode(65 + idx)}. ${text}`;
    }
  }

  function applyQuizLang() {
    ensureLangBar();
    const bar = document.getElementById('quiz-lang-bar');
    const qb = document.getElementById('quiz-body');
    if (!qb) return;

    const isResult = (typeof quizSubmitted !== 'undefined' && quizSubmitted) || /Accuracy:|Right Answer:/i.test(qb.innerText || '');
    if (isResult) {
      if (bar) bar.classList.add('hidden');
      return;
    }
    if (bar) bar.classList.remove('hidden');

    const optBtns = getOptionButtons(qb);
    const idx = (typeof quizIdx !== 'undefined') ? quizIdx : 0;
    const qObj = (typeof activeQuestions !== 'undefined' && activeQuestions[idx]) ? activeQuestions[idx] : null;
    const qEl = findQuestionEl(qb, optBtns, qObj);
    if (!qEl || !optBtns.length) return;

    const key = `${idx}_${quizLang}_${optBtns.length}`;
    if (qb.dataset.qlKey === key) return;
    qb.dataset.qlKey = key;

    if (!qEl.dataset.origQ) qEl.dataset.origQ = qEl.innerText.trim();
    const biQ = splitBi(qObj ? qObj.q_en : qEl.dataset.origQ, qObj ? qObj.q_hi : '');
    const rawOpts = (qObj && qObj.opts_en && qObj.opts_en.length === optBtns.length) ? qObj.opts_en : optBtns.map(readBtnText);
    const expHiOpts = (qObj && qObj.opts_hi && qObj.opts_hi.length === optBtns.length) ? qObj.opts_hi : null;
    const optPairs = rawOpts.map((o, i) => splitBi(o, expHiOpts ? expHiOpts[i] : ''));

    qEl.style.fontWeight = '700';
    if (quizLang === 'both') {
      qEl.innerHTML = biQ.en !== biQ.hi
        ? `<div class="font-bold text-sm text-slate-900 leading-relaxed">${biQ.en}</div><div class="font-bold text-sm text-slate-700 pt-1.5 mt-1.5 border-t leading-relaxed">${biQ.hi}</div>`
        : `<div class="font-bold text-sm text-slate-900 leading-relaxed">${biQ.en}</div>`;
      optBtns.forEach((b, i) => setBtnText(b, rawOpts[i], i));
    } else if (quizLang === 'en') {
      qEl.innerHTML = `<div class="font-bold text-sm text-slate-900 leading-relaxed">${biQ.en}</div>`;
      optBtns.forEach((b, i) => setBtnText(b, optPairs[i].en || rawOpts[i], i));
    } else {
      qEl.innerHTML = `<div class="font-bold text-sm text-slate-900 leading-relaxed">${biQ.hi}</div>`;
      optBtns.forEach((b, i) => setBtnText(b, optPairs[i].hi || rawOpts[i], i));
    }
  }

  function injectTermsLang() {
    const btn = document.getElementById('tt-attempt-btn');
    if (!btn || document.getElementById('tt-lang-box')) return;
    btn.insertAdjacentHTML('beforebegin', `
      <div id="tt-lang-box" class="bg-indigo-50 border border-indigo-200 rounded-2xl p-3 flex items-center justify-between">
        <span class="text-xs font-bold text-indigo-950">🌐 Test Language:</span>
        <div class="flex gap-1">
          <button type="button" onclick="setMockLang('both')" data-ql="both" class="ql-btn px-2.5 py-1 rounded-lg text-[10px] font-bold">Both</button>
          <button type="button" onclick="setMockLang('en')" data-ql="en" class="ql-btn px-2.5 py-1 rounded-lg text-[10px] font-bold">English</button>
          <button type="button" onclick="setMockLang('hi')" data-ql="hi" class="ql-btn px-2.5 py-1 rounded-lg text-[10px] font-bold">हिंदी</button>
        </div>
      </div>
    `);
    paintLangButtons();
  }

  ensureLangBar();
  injectTermsLang();
  const qb = document.getElementById('quiz-body');
  if (qb) new MutationObserver(() => applyQuizLang()).observe(qb, { childList: true });
  const qm = document.getElementById('quizModal');
  if (qm) new MutationObserver(() => applyQuizLang()).observe(qm, { attributes: true, attributeFilter: ['class'] });
  new MutationObserver(() => injectTermsLang()).observe(document.body, { childList: true });
})();
