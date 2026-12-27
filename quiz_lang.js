(function() {
  let quizLang = localStorage.getItem('ssc_quiz_lang') || 'both';
  const transCache = {};
  let isApplying = false;

  const hasHindi = s => /[\u0900-\u097F]/.test(String(s || ''));
  const hasEng = s => /[A-Za-z]{2,}/.test(String(s || ''));

  function splitBi(str, explicitHi) {
    const raw = String(str || '').trim();
    if (explicitHi && String(explicitHi).trim() && String(explicitHi).trim() !== raw) {
      return { en: raw, hi: String(explicitHi).trim() };
    }
    if (raw.includes('|')) {
      const parts = raw.split('|').map(x => x.trim()).filter(Boolean);
      const hiP = parts.filter(hasHindi).join(' | '), enP = parts.filter(p => !hasHindi(p)).join(' | ');
      if (hiP && enP) return { en: enP, hi: hiP };
    }
    if (raw.includes('\n')) {
      const lines = raw.split('\n').map(x => x.trim()).filter(Boolean);
      const hiL = lines.filter(hasHindi).join('\n'), enL = lines.filter(l => !hasHindi(l)).join('\n');
      if (hiL && enL) return { en: enL, hi: hiL };
    }
    if (hasHindi(raw) && !hasEng(raw)) return { en: '', hi: raw };
    return { en: raw, hi: '' };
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
          <button onclick="setMockLang('both')" data-ql="both" class="ql-btn px-2.5 py-1 rounded-lg text-[10px] font-bold">Both</button>
          <button onclick="setMockLang('en')" data-ql="en" class="ql-btn px-2.5 py-1 rounded-lg text-[10px] font-bold">English</button>
          <button onclick="setMockLang('hi')" data-ql="hi" class="ql-btn px-2.5 py-1 rounded-lg text-[10px] font-bold">हिंदी</button>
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

  async function translateQuestion(idx, q, target) {
    const cacheKey = `${idx}_${target}_${(q.q_en||'').slice(0,25)}`;
    if (transCache[cacheKey]) return transCache[cacheKey];
    const tName = target === 'hi' ? 'Hindi (Devanagari)' : 'English';
    const prompt = `Translate this SSC MCQ into clean ${tName}. Keep numbers/formulas exact. Return ONLY JSON: {"q":"...","opts":["A","B","C","D"]}\nQuestion: ${q.q_en || q.q_hi}\nOptions: ${JSON.stringify(q.opts_en || [])}`;
    const res = await callApi({ action: 'ai', prompt: prompt.slice(0, 3500) }, 25000);
    if (res && res.ok && res.text) {
      const m = res.text.match(/\{[\s\S]*\}/);
      if (m) {
        const parsed = JSON.parse(m[0]);
        if (parsed.q && Array.isArray(parsed.opts) && parsed.opts.length === 4) {
          transCache[cacheKey] = parsed;
          return parsed;
        }
      }
    }
    return null;
  }

  async function applyQuizLang() {
    if (isApplying) return;
    ensureLangBar();
    const bar = document.getElementById('quiz-lang-bar');
    if (typeof quizSubmitted !== 'undefined' && quizSubmitted) {
      if (bar) bar.classList.add('hidden');
      return;
    }
    if (bar) bar.classList.remove('hidden');

    if (typeof activeQuestions === 'undefined' || typeof quizIdx === 'undefined' || !activeQuestions[quizIdx]) return;
    const qb = document.getElementById('quiz-body');
    if (!qb) return;
    const key = `${quizIdx}_${quizLang}`;
    if (qb.dataset.qlKey === key) return;

    const q = activeQuestions[quizIdx];
    const qBox = qb.querySelector('.rounded-2xl.border');
    const optBtns = [...qb.querySelectorAll('button[onclick*="selectRwaOpt("], button[onclick*="selectOption("]')];
    if (!qBox || !optBtns.length) return;

    isApplying = true;
    try {
      const biQ = splitBi(q.q_en, q.q_hi);
      const enOpts = q.opts_en || [];
      const hiOpts = (q.opts_hi && q.opts_hi.length === 4) ? q.opts_hi : enOpts.map(o => splitBi(o).hi);
      const enCleanOpts = enOpts.map(o => splitBi(o).en || o);

      let showQ = '', showOpts = enOpts;
      if (quizLang === 'both') {
        showQ = biQ.en && biQ.hi
          ? `<p class="font-semibold text-sm text-slate-900 leading-relaxed">${biQ.en}</p><p class="text-sm text-slate-700 pt-1.5 mt-1.5 border-t leading-relaxed">${biQ.hi}</p>`
          : `<p class="font-semibold text-sm text-slate-900 leading-relaxed">${biQ.en || biQ.hi}</p>`;
        showOpts = enOpts;
      } else if (quizLang === 'en') {
        if (biQ.en) {
          showQ = `<p class="font-semibold text-sm text-slate-900 leading-relaxed">${biQ.en}</p>`;
          showOpts = enCleanOpts;
        } else {
          qBox.innerHTML = `<p class="text-xs font-bold text-[#3b5bdb]">Translating to English... ⏳</p>`;
          isApplying = false;
          const tr = await translateQuestion(quizIdx, q, 'en');
          if (quizLang !== 'en' || !document.body.contains(qBox)) return;
          isApplying = true;
          showQ = `<p class="font-semibold text-sm text-slate-900 leading-relaxed">${tr ? tr.q : biQ.hi}</p>`;
          showOpts = tr ? tr.opts : enOpts;
        }
      } else if (quizLang === 'hi') {
        if (biQ.hi) {
          showQ = `<p class="font-semibold text-sm text-slate-900 leading-relaxed">${biQ.hi}</p>`;
          showOpts = hiOpts.every(Boolean) ? hiOpts : enOpts;
        } else {
          qBox.innerHTML = `<p class="text-xs font-bold text-[#3b5bdb]">हिंदी में अनुवाद हो रहा है... ⏳</p>`;
          isApplying = false;
          const tr = await translateQuestion(quizIdx, q, 'hi');
          if (quizLang !== 'hi' || !document.body.contains(qBox)) return;
          isApplying = true;
          showQ = `<p class="font-semibold text-sm text-slate-900 leading-relaxed">${tr ? tr.q : biQ.en}</p>`;
          showOpts = tr ? tr.opts : enOpts;
        }
      }

      qBox.innerHTML = showQ;
      optBtns.forEach((btn, i) => {
        if (showOpts[i] === undefined) return;
        const spans = btn.querySelectorAll('span');
        if (spans.length >= 2) spans[1].innerText = showOpts[i];
        else btn.innerText = `${String.fromCharCode(65 + i)}. ${showOpts[i]}`;
      });
      qb.dataset.qlKey = key;
    } finally {
      isApplying = false;
    }
  }

  // Also add language picker in Terms & Conditions modal if present
  function injectTermsLang() {
    const btn = document.getElementById('tt-attempt-btn');
    if (!btn || document.getElementById('tt-lang-box')) return;
    btn.insertAdjacentHTML('beforebegin', `
      <div id="tt-lang-box" class="bg-indigo-50 border border-indigo-200 rounded-2xl p-3 flex items-center justify-between">
        <span class="text-xs font-bold text-indigo-950">🌐 Test Language:</span>
        <div class="flex gap-1">
          <button onclick="setMockLang('both')" data-ql="both" class="ql-btn px-2.5 py-1 rounded-lg text-[10px] font-bold">Both</button>
          <button onclick="setMockLang('en')" data-ql="en" class="ql-btn px-2.5 py-1 rounded-lg text-[10px] font-bold">English</button>
          <button onclick="setMockLang('hi')" data-ql="hi" class="ql-btn px-2.5 py-1 rounded-lg text-[10px] font-bold">हिंदी</button>
        </div>
      </div>
    `);
    paintLangButtons();
  }

  const qb = document.getElementById('quiz-body');
  if (qb) {
    new MutationObserver(() => applyQuizLang()).observe(qb, { childList: true });
  }
  new MutationObserver(() => injectTermsLang()).observe(document.body, { childList: true });
  injectTermsLang();
})();
