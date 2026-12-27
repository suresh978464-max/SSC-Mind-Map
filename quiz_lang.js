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
    const skipRx = /previous|next|clear|report|save|submit|finish|back|review|mark|translate|attempt|start/i;
    return [...qb.querySelectorAll('button')].filter(b => !skipRx.test((b.innerText || '').trim()));
  }

  function readBtnText(btn) {
    if (btn.dataset.origOpt) return btn.dataset.origOpt;
    const spans = [...btn.querySelectorAll('span')];
    const txtSpan = spans.length >= 2 ? spans[spans.length - 1] : null;
    let raw = (txtSpan ? txtSpan.innerText : btn.innerText || '').trim();
    raw = raw.replace(/^[A-Da-d][\.\)]\s*/, '');
    btn.dataset.origOpt = raw;
    return raw;
  }

  function setBtnText(btn, text, idx) {
    if (text === undefined) return;
    const spans = [...btn.querySelectorAll('span')];
    if (spans.length >= 2) {
      spans[spans.length - 1].innerText = text;
    } else {
      btn.innerText = `${String.fromCharCode(65 + idx)}. ${text}`;
    }
  }

  async function translateQuestion(idx, srcQ, srcOpts, target) {
    const cacheKey = `${idx}_${target}_${srcQ.slice(0, 30)}`;
    if (transCache[cacheKey]) return transCache[cacheKey];
    const tName = target === 'hi' ? 'Hindi (Devanagari script)' : 'English';
    const prompt = `Translate this SSC exam MCQ and 4 options into clean ${tName}. Keep numbers/formulas exact. Return ONLY valid JSON (no markdown): {"q":"...","opts":["A","B","C","D"]}\nQuestion: ${srcQ}\nOptions: ${JSON.stringify(srcOpts)}`;
    const res = await callApi({ action: 'ai', prompt: prompt.slice(0, 3500) }, 30000);
    if (!res || !res.ok) throw new Error((res && res.msg) || 'AI translate error');
    const m = (res.text || '').match(/\{[\s\S]*\}/);
    if (!m) throw new Error('Invalid AI format');
    const parsed = JSON.parse(m[0]);
    if (!parsed.q || !Array.isArray(parsed.opts) || parsed.opts.length < 4) throw new Error('Incomplete options');
    transCache[cacheKey] = parsed;
    return parsed;
  }

  async function applyQuizLang() {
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
    const qBox = qb.querySelector('.rounded-2xl.border, .rounded-xl.border, .bg-white.border, .bg-slate-50.border');
    if (!qBox || !optBtns.length) return;

    const idx = (typeof quizIdx !== 'undefined') ? quizIdx : 0;
    const key = `${idx}_${quizLang}_${optBtns.length}`;
    if (qb.dataset.qlKey === key) return;
    qb.dataset.qlKey = key;

    const mySeq = ++reqSeq;
    const qObj = (typeof activeQuestions !== 'undefined' && activeQuestions[idx]) ? activeQuestions[idx] : null;
    if (!qBox.dataset.origQ) qBox.dataset.origQ = qBox.innerText.trim();

    const srcEn = qObj ? qObj.q_en : qBox.dataset.origQ;
    const srcHi = qObj ? qObj.q_hi : '';
    const biQ = splitBi(srcEn, srcHi);

    const rawOpts = (qObj && qObj.opts_en && qObj.opts_en.length === optBtns.length)
      ? qObj.opts_en
      : optBtns.map(readBtnText);
    const expHiOpts = (qObj && qObj.opts_hi && qObj.opts_hi.length === optBtns.length) ? qObj.opts_hi : null;
    const optPairs = rawOpts.map((o, i) => splitBi(o, expHiOpts ? expHiOpts[i] : ''));
    const enOpts = optPairs.map(p => p.en);
    const hiOpts = optPairs.map(p => p.hi);

    if (quizLang === 'both') {
      qBox.innerHTML = biQ.en && biQ.hi && biQ.en !== biQ.hi
        ? `<p class="font-semibold text-sm text-slate-900 leading-relaxed">${biQ.en}</p><p class="text-sm text-slate-700 pt-1.5 mt-1.5 border-t leading-relaxed">${biQ.hi}</p>`
        : `<p class="font-semibold text-sm text-slate-900 leading-relaxed">${biQ.en || biQ.hi}</p>`;
      optBtns.forEach((b, i) => setBtnText(b, rawOpts[i], i));
      return;
    }

    if (quizLang === 'en') {
      if (biQ.en && enOpts.every(Boolean)) {
        qBox.innerHTML = `<p class="font-semibold text-sm text-slate-900 leading-relaxed">${biQ.en}</p>`;
        optBtns.forEach((b, i) => setBtnText(b, enOpts[i], i));
      } else {
        const srcQ = biQ.hi || srcHi || srcEn;
        qBox.innerHTML = `<p class="text-xs font-bold text-[#3b5bdb]">Translating to English... ⏳</p>`;
        try {
          const tr = await translateQuestion(idx, srcQ, rawOpts, 'en');
          if (mySeq !== reqSeq || quizLang !== 'en' || !document.body.contains(qBox)) return;
          qBox.innerHTML = `<p class="font-semibold text-sm text-slate-900 leading-relaxed">${tr.q}</p>`;
          optBtns.forEach((b, i) => setBtnText(b, tr.opts[i], i));
        } catch (err) {
          if (mySeq !== reqSeq || !document.body.contains(qBox)) return;
          qBox.innerHTML = `<p class="font-semibold text-sm text-slate-900 leading-relaxed">${srcQ}</p><p class="text-[10px] text-red-500 mt-1">⚠️ ${err.message}</p>`;
        }
      }
      return;
    }

    if (quizLang === 'hi') {
      if (biQ.hi && hiOpts.every(Boolean)) {
        qBox.innerHTML = `<p class="font-semibold text-sm text-slate-900 leading-relaxed">${biQ.hi}</p>`;
        optBtns.forEach((b, i) => setBtnText(b, hiOpts[i], i));
      } else {
        const srcQ = biQ.en || srcEn || srcHi;
        qBox.innerHTML = `<p class="text-xs font-bold text-[#3b5bdb]">हिंदी में अनुवाद हो रहा है... ⏳</p>`;
        try {
          const tr = await translateQuestion(idx, srcQ, rawOpts, 'hi');
          if (mySeq !== reqSeq || quizLang !== 'hi' || !document.body.contains(qBox)) return;
          qBox.innerHTML = `<p class="font-semibold text-sm text-slate-900 leading-relaxed">${tr.q}</p>`;
          optBtns.forEach((b, i) => setBtnText(b, tr.opts[i], i));
        } catch (err) {
          if (mySeq !== reqSeq || !document.body.contains(qBox)) return;
          qBox.innerHTML = `<p class="font-semibold text-sm text-slate-900 leading-relaxed">${srcQ}</p><p class="text-[10px] text-red-500 mt-1">⚠️ ${err.message}</p>`;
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
