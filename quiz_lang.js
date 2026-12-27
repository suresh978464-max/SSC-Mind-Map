(function() {
  let quizLang = localStorage.getItem('ssc_quiz_lang') || 'both';
  const transCache = {};
  let reqSeq = 0;

  function detectLang(str) {
    const s = String(str || '');
    const hiChars = (s.match(/[\u0900-\u097F]/g) || []).length;
    const enChars = (s.match(/[A-Za-z]/g) || []).length;
    if (hiChars >= 3 && hiChars >= enChars * 0.35) return 'hi';
    if (enChars >= 3) return 'en';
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
    const lang = detectLang(raw);
    if (lang === 'hi') return { en: '', hi: raw };
    if (lang === 'en') return { en: raw, hi: '' };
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

  async function translateQuestion(idx, srcQ, srcOpts, target) {
    const cacheKey = `${idx}_${target}_${srcQ.slice(0, 30)}`;
    if (transCache[cacheKey]) return transCache[cacheKey];
    const tName = target === 'hi' ? 'Hindi (Devanagari script)' : 'English';
    const prompt = `Translate this SSC exam MCQ question and all 4 options into clean ${tName}. Keep numbers, dates, and formulas exact. Return ONLY valid JSON (no markdown): {"q":"...","opts":["A","B","C","D"]}\nQuestion: ${srcQ}\nOptions: ${JSON.stringify(srcOpts)}`;
    const res = await callApi({ action: 'ai', prompt: prompt.slice(0, 3500) }, 30000);
    if (!res || !res.ok) throw new Error((res && res.msg) || 'AI translate error');
    const m = (res.text || '').match(/\{[\s\S]*\}/);
    if (!m) throw new Error('Invalid AI format');
    const parsed = JSON.parse(m[0]);
    if (!parsed.q || !Array.isArray(parsed.opts) || parsed.opts.length < 4) throw new Error('Incomplete options');
    transCache[cacheKey] = parsed;
    return parsed;
  }

  function setOptionsText(optBtns, arr) {
    optBtns.forEach((btn, i) => {
      if (arr[i] === undefined) return;
      const spans = btn.querySelectorAll('span');
      if (spans.length >= 2) spans[1].innerText = arr[i];
      else btn.innerText = `${String.fromCharCode(65 + i)}. ${arr[i]}`;
    });
  }

  async function applyQuizLang() {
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

    qb.dataset.qlKey = key;
    const mySeq = ++reqSeq;

    const biQ = splitBi(q.q_en, q.q_hi);
    const rawOpts = q.opts_en || [];
    const expHiOpts = (q.opts_hi && q.opts_hi.length === 4) ? q.opts_hi : null;
    const optPairs = rawOpts.map((o, i) => splitBi(o, expHiOpts ? expHiOpts[i] : ''));
    const enOpts = optPairs.map(p => p.en);
    const hiOpts = optPairs.map(p => p.hi);

    if (quizLang === 'both') {
      qBox.innerHTML = biQ.en && biQ.hi && biQ.en !== biQ.hi
        ? `<p class="font-semibold text-sm text-slate-900 leading-relaxed">${biQ.en}</p><p class="text-sm text-slate-700 pt-1.5 mt-1.5 border-t leading-relaxed">${biQ.hi}</p>`
        : `<p class="font-semibold text-sm text-slate-900 leading-relaxed">${biQ.en || biQ.hi}</p>`;
      setOptionsText(optBtns, rawOpts);
      return;
    }

    if (quizLang === 'en') {
      if (biQ.en && enOpts.every(Boolean)) {
        qBox.innerHTML = `<p class="font-semibold text-sm text-slate-900 leading-relaxed">${biQ.en}</p>`;
        setOptionsText(optBtns, enOpts);
      } else {
        const srcQ = biQ.hi || q.q_hi || q.q_en;
        const srcOpts = rawOpts;
        qBox.innerHTML = `<p class="text-xs font-bold text-[#3b5bdb]">Translating to English... ⏳</p>`;
        try {
          const tr = await translateQuestion(quizIdx, srcQ, srcOpts, 'en');
          if (mySeq !== reqSeq || quizLang !== 'en' || !document.body.contains(qBox)) return;
          qBox.innerHTML = `<p class="font-semibold text-sm text-slate-900 leading-relaxed">${tr.q}</p>`;
          setOptionsText(optBtns, tr.opts);
        } catch (err) {
          if (mySeq !== reqSeq || !document.body.contains(qBox)) return;
          qBox.innerHTML = `<p class="font-semibold text-sm text-slate-900 leading-relaxed">${srcQ}</p><p class="text-[10px] text-red-500 mt-1">⚠️ Translate error: ${err.message}</p>`;
        }
      }
      return;
    }

    if (quizLang === 'hi') {
      if (biQ.hi && hiOpts.every(Boolean)) {
        qBox.innerHTML = `<p class="font-semibold text-sm text-slate-900 leading-relaxed">${biQ.hi}</p>`;
        setOptionsText(optBtns, hiOpts);
      } else {
        const srcQ = biQ.en || q.q_en || q.q_hi;
        const srcOpts = rawOpts;
        qBox.innerHTML = `<p class="text-xs font-bold text-[#3b5bdb]">हिंदी में अनुवाद हो रहा है... ⏳</p>`;
        try {
          const tr = await translateQuestion(quizIdx, srcQ, srcOpts, 'hi');
          if (mySeq !== reqSeq || quizLang !== 'hi' || !document.body.contains(qBox)) return;
          qBox.innerHTML = `<p class="font-semibold text-sm text-slate-900 leading-relaxed">${tr.q}</p>`;
          setOptionsText(optBtns, tr.opts);
        } catch (err) {
          if (mySeq !== reqSeq || !document.body.contains(qBox)) return;
          qBox.innerHTML = `<p class="font-semibold text-sm text-slate-900 leading-relaxed">${srcQ}</p><p class="text-[10px] text-red-500 mt-1">⚠️ Translate error: ${err.message}</p>`;
        }
      }
    }
  }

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
  if (qb) new MutationObserver(() => applyQuizLang()).observe(qb, { childList: true });
  new MutationObserver(() => injectTermsLang()).observe(document.body, { childList: true });
  injectTermsLang();
})();
