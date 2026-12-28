(function() {
  const byId = id => document.getElementById(id);
  const esc = s => String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const escJs = s => String(s || '').replace(/\\/g,'\\\\').replace(/'/g,"\\'");

  // Safe HTML/SVG renderer (<br> aur <svg> ko asli diagram banayega)
  function sanitizeRichHtml(raw) {
    let s = String(raw || '').trim();
    if (!s) return '';
    if (!/<(?:br|b|strong|i|em|u|sup|sub|p|div|span|ul|ol|li|img|svg)\b/i.test(s)) {
      return esc(s).replace(/\n/g, '<br>');
    }
    s = s.replace(/<\s*(script|iframe|object|embed|style|link)[^>]*>[\s\S]*?<\/\s*\1\s*>/gi, '');
    s = s.replace(/\son\w+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
    s = s.replace(/javascript\s*:/gi, '');
    return s;
  }

  function formatTeacherText(raw) {
    const clean = sanitizeRichHtml(raw);
    if (!clean) return '';
    return clean
      .replace(/(?:^|<br>)\s*((?:Step\s*\d+|Trick|Formula|Shortcut|Note|Important|Concept|Rule|उत्तर|हल|नियम|सूत्र|ट्रिक)\s*:)/gi, '<br><b class="text-slate-900">$1</b>')
      .replace(/^<br>/, '');
  }

  function getSolText(q) {
    return String(q.exp || q.solution || q.sol || q.explanation || q.detail || '').trim();
  }

  function getAltText(q) {
    return String(q.alternative || q.alt || q.alt_point || q.altPoint || q.shortcut || q.trick || q.key_point || q.keyPoint || '').trim();
  }

  if (!byId('ssc-sol-pro-css')) {
    document.head.insertAdjacentHTML('beforeend', `<style id="ssc-sol-pro-css">
      .ssc-sol-rich svg { max-width: 100%; height: auto; display: block; margin-top: 8px; background: #fff; border-radius: 10px; padding: 6px; border: 1px solid #e2e8f0; }
      .ssc-sol-card { animation: sscFadeIn .18s ease-out; }
      @keyframes sscFadeIn { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: translateY(0); } }
    </style>`);
  }

  // =========================================================================
  // 1. IMPORTER FIX: JSON / Text se 'exp' aur 'alternative' ko bachakar save karna
  // =========================================================================
  function extractExtrasFromRaw(rawInput) {
    const raw = String(rawInput || '').trim();
    const list = [];
    if (!raw) return list;

    // A) JSON format (even with ```json or multiple arrays)
    if (raw.includes('{') && (raw.includes('"q_en"') || raw.includes('"q"') || raw.includes('"question"'))) {
      let s = raw.replace(/```json/gi, '').replace(/```/g, '').replace(/\]\s*,?\s*\[/g, ',').trim();
      const first = s.indexOf('['), last = s.lastIndexOf(']');
      if (first >= 0 && last > first) s = s.slice(first, last + 1);
      else if (!s.startsWith('[')) s = '[' + s + ']';
      s = s.replace(/,\s*([\}\]])/g, '$1');

      let objs = null;
      try {
        const p = JSON.parse(s);
        if (Array.isArray(p)) objs = p;
      } catch (_) {}

      if (!objs) {
        objs = [];
        let depth = 0, inStr = false, isEsc = false, start = -1;
        for (let i = 0; i < s.length; i++) {
          const ch = s[i];
          if (isEsc) { isEsc = false; continue; }
          if (ch === '\\' && inStr) { isEsc = true; continue; }
          if (ch === '"') { inStr = !inStr; continue; }
          if (inStr) continue;
          if (ch === '{') { if (depth === 0) start = i; depth++; }
          else if (ch === '}') {
            depth--;
            if (depth === 0 && start >= 0) {
              try { objs.push(JSON.parse(s.slice(start, i + 1).replace(/,\s*\}/g, '}'))); } catch (_) {}
              start = -1;
            }
          }
        }
      }

      if (objs && objs.length) {
        objs.forEach(it => {
          if (!it) return;
          const qKey = String(it.q_en || it.q || it.question || it.ques || '').trim();
          const exp = String(it.exp ?? it.explanation ?? it.solution ?? it.sol ?? it.detail ?? '').trim();
          const alt = String(it.alternative ?? it.alt ?? it.alt_point ?? it.altPoint ?? it.shortcut ?? it.trick ?? it.key_point ?? '').trim();
          if (qKey) list.push({ qKey, exp, alt });
        });
        return list;
      }
    }

    // B) Plain text / Explanation: / Alternative: lines
    let cur = null, active = null;
    raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean).forEach(ln => {
      const cl = ln.replace(/^[\s✅✔☑✓👉⭐•\-\–—]+/, '').replace(/\*\*/g, '').trim();
      const qm = cl.match(/^(?:Q(?:ues(?:tion)?)?\.?\s*\d+|प्रश्न\.?\s*\d+|प्र\.?\s*\d+|\d+)(?:\s*[\.\)\:\-–—]\s*|\s+)(.+)/i);
      const altM = cl.match(/^(?:alternative(?:\s*(?:method|point))?|alt(?:\s*point)?|shortcut|trick|key\s*point|वैकल्पिक(?:\s*(?:तरीका|बिंदु))?|शॉर्टकट|ट्रिक)\s*[:\-–—=>→\.]\s*(.+)$/i);
      const expM = cl.match(/^(?:explanation|exp|sol(?:ution)?|व्याख्या|हल|विवरण|detail)\s*[:\-–—=>→\.]\s*(.+)$/i);

      if (qm && !/^[A-Da-d1-4][\.\)]/.test(cl)) {
        if (cur) list.push(cur);
        cur = { qKey: qm[1].trim(), exp: '', alt: '' };
        active = null;
      } else if (altM && cur) {
        active = 'alt';
        cur.alt = (cur.alt ? cur.alt + '\n' : '') + altM[1].trim();
      } else if (expM && cur && expM[1].trim().length > 6) {
        active = 'exp';
        cur.exp = (cur.exp ? cur.exp + '\n' : '') + expM[1].trim();
      } else if (cur && active && !/^(?:\(?[A-Da-d1-4]\)?[\.\)\:]|Ans|Answer|Correct)/i.test(cl)) {
        cur[active] = (cur[active] ? cur[active] + '\n' : '') + cl;
      }
    });
    if (cur) list.push(cur);
    return list;
  }

  const _origAdmParseBlock = window.admParseBlock;
  if (typeof _origAdmParseBlock === 'function') {
    window.admParseBlock = function() {
      const blockEl = byId('adm-q-block');
      const rawBefore = blockEl ? String(blockEl.value || '') : '';
      const prevLen = (typeof admTempQs !== 'undefined') ? admTempQs.length : 0;
      const extras = extractExtrasFromRaw(rawBefore);

      const ret = _origAdmParseBlock.apply(this, arguments);

      if (typeof admTempQs !== 'undefined' && admTempQs.length > prevLen) {
        const added = admTempQs.slice(prevLen);
        added.forEach((q, i) => {
          const qText = String(q.q_en || '').trim();
          const meta = extras.find(m => m.qKey && qText && (m.qKey === qText || qText.includes(m.qKey.slice(0, 40)))) || extras[i];
          if (meta) {
            if (meta.exp && !getSolText(q)) { q.exp = meta.exp; q.solution = meta.exp; }
            if (meta.alt && !getAltText(q)) { q.alternative = meta.alt; }
          }
        });
        if (window.renderAdmQPreview) renderAdmQPreview();
      }
      return ret;
    };
  }

  // =========================================================================
  // 2. STUDENT VIEW: SOLUTIONS & ANSWER KEY (Diagram + Solution + Alt Point)
  // =========================================================================
  let solStatusFilter = 'all';
  let solSectionFilter = 'All';

  window.openRwaSolutions = function(statusFilter, secFilter) {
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
      hdr.innerHTML = `
        <button type="button" onclick="openRwaResultView('Overall')" class="p-1 bg-white/20 rounded-full">
          <i data-lucide="arrow-left" class="w-5 h-5"></i>
        </button>
        <h3 class="font-extrabold text-base">Solutions & Answer Key</h3>`;
    }

    let cAll = qs.length, cCor = 0, cWrg = 0, cSkp = 0;
    const secs = [];
    qs.forEach((q, i) => {
      const s = (q.section || q.sec || 'General').trim();
      if (!secs.includes(s)) secs.push(s);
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
        `<button type="button" onclick="openRwaSolutions('${k}', '${escJs(solSectionFilter)}')" class="px-3.5 py-1.5 rounded-xl text-xs font-extrabold shrink-0 border ${solStatusFilter === k ? actCls + ' border-transparent shadow-sm' : 'bg-slate-100 text-slate-700 border-slate-200'}">${lbl}</button>`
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
        ${['All', ...secs].map(s => `<button type="button" onclick="openRwaSolutions('${solStatusFilter}','${escJs(s)}')" class="px-3 py-1 rounded-full text-[11px] font-bold shrink-0 border ${solSectionFilter===s ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600 border-slate-200'}">${esc(s)}</button>`).join('')}
      </div>`;
    }

    if (!list.length) {
      bodyHtml += `<div class="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs font-bold text-slate-500">Is filter mein koi question nahi mila.</div>`;
    } else {
      bodyHtml += list.map(({ q, idx, u, status, sec }) => {
        const opts = q.opts_en || q.options || [];
        const rightIdx = Number(q.ans ?? 0);
        const rightLetter = String.fromCharCode(65 + rightIdx);
        const rightOptText = opts[rightIdx] || '';

        const statusBadge = status === 'correct'
          ? `<span class="text-[11px] font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">✅ Correct</span>`
          : status === 'wrong'
          ? `<span class="text-[11px] font-extrabold text-rose-700 bg-rose-50 border border-rose-200 px-2.5 py-0.5 rounded-full">❌ Wrong</span>`
          : `<span class="text-[11px] font-bold text-slate-600 bg-slate-100 border border-slate-200 px-2.5 py-0.5 rounded-full">⚪ Skipped</span>`;

        const qEnHtml = sanitizeRichHtml(q.q_en || q.q || '');
        const qHiHtml = (q.q_hi && q.q_hi.trim() && q.q_hi.trim() !== (q.q_en || '').trim())
          ? `<div class="text-[13px] text-slate-700 mt-1.5 pt-1.5 border-t border-dashed border-slate-200">${sanitizeRichHtml(q.q_hi)}</div>` : '';

        const optsHtml = opts.map((o, oi) => {
          const isRight = oi === rightIdx;
          const isUserWrong = (u !== null && u !== undefined && Number(u) === oi && !isRight);
          let cls = 'bg-slate-50 border-slate-200 text-slate-800';
          let tag = '';
          if (isRight) {
            cls = 'bg-emerald-50 border-emerald-500 text-emerald-950 font-bold';
            tag = `<span class="text-[10px] font-extrabold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full shrink-0">✓ Right</span>`;
          } else if (isUserWrong) {
            cls = 'bg-rose-50 border-rose-400 text-rose-950 font-bold';
            tag = `<span class="text-[10px] font-extrabold text-rose-700 bg-rose-100 px-2 py-0.5 rounded-full shrink-0">✗ Your Ans</span>`;
          }
          return `<div class="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs ${cls}">
            <div class="ssc-sol-rich leading-snug"><b class="mr-1">${String.fromCharCode(65 + oi)})</b> ${sanitizeRichHtml(o)}</div>
            ${tag}
          </div>`;
        }).join('');

        const solTxt = getSolText(q);
        const altTxt = getAltText(q);

        return `
        <div class="ssc-sol-card bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-sm">
          <div class="flex items-center justify-between gap-2">
            <span class="text-[11px] font-extrabold text-indigo-800 bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 rounded-full">${esc(sec)}</span>
            ${statusBadge}
          </div>

          <div class="ssc-sol-rich text-[14px] font-bold text-slate-900 leading-relaxed">
            <span class="text-[#2740a8] mr-1">Q${idx + 1}.</span>${qEnHtml}${qHiHtml}
          </div>

          <div class="space-y-1.5">${optsHtml}</div>

          <div class="text-xs font-extrabold text-emerald-700 bg-emerald-50/70 border border-emerald-200 rounded-xl px-3 py-2">
            Right Answer: ${rightLetter}) ${sanitizeRichHtml(rightOptText)}
          </div>

          <div class="bg-sky-50/90 border border-sky-200 border-l-4 border-l-sky-600 rounded-xl p-3 space-y-1">
            <p class="text-xs font-extrabold text-sky-900 flex items-center gap-1.5">👨‍🏫 Solution (सरल भाषा में हल)</p>
            <div class="ssc-sol-rich text-[12.5px] text-slate-800 leading-relaxed">
              ${solTxt ? formatTeacherText(solTxt) : '<span class="text-slate-400 italic">Is prashn ka detailed solution abhi add nahi kiya gaya hai.</span>'}
            </div>
          </div>

          ${altTxt ? `
          <div class="bg-amber-50/90 border border-amber-200 border-l-4 border-l-amber-500 rounded-xl p-3 space-y-1">
            <p class="text-xs font-extrabold text-amber-950 flex items-center gap-1.5">⚡ Alternative Point / Short Trick</p>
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

  // =========================================================================
  // 3. ADMIN PANEL: MANUAL FIELDS + PREVIEW EDIT BOXES + AI GENERATOR
  // =========================================================================
  function injectAdminSingleQFields() {
    const ansSel = byId('adm-q-ans');
    if (ansSel && !byId('adm-q-sol')) {
      ansSel.insertAdjacentHTML('afterend', `
        <textarea id="adm-q-sol" rows="2" placeholder="👨‍🏫 Solution (Teacher jaise aasan bhasha mein hal likhein...)" class="w-full border border-sky-200 bg-sky-50/50 rounded-lg p-1.5 text-xs"></textarea>
        <textarea id="adm-q-alt" rows="1" placeholder="⚡ Alternative Point / Short Trick / Extra Exam Fact..." class="w-full border border-amber-200 bg-amber-50/50 rounded-lg p-1.5 text-xs"></textarea>
      `);
    }
  }
  injectAdminSingleQFields();

  const _origAddOneQ = window.admAddOneQ;
  if (typeof _origAddOneQ === 'function') {
    window.admAddOneQ = function() {
      const prevLen = (typeof admTempQs !== 'undefined') ? admTempQs.length : 0;
      const solVal = (byId('adm-q-sol') && byId('adm-q-sol').value || '').trim();
      const altVal = (byId('adm-q-alt') && byId('adm-q-alt').value || '').trim();
      _origAddOneQ.apply(this, arguments);
      if (typeof admTempQs !== 'undefined' && admTempQs.length > prevLen) {
        const lastQ = admTempQs[admTempQs.length - 1];
        if (solVal) { lastQ.exp = solVal; lastQ.solution = solVal; }
        if (altVal) { lastQ.alternative = altVal; }
        if (byId('adm-q-sol')) byId('adm-q-sol').value = '';
        if (byId('adm-q-alt')) byId('adm-q-alt').value = '';
        if (window.renderAdmQPreview) renderAdmQPreview();
      }
    };
  }

  function injectAiSolButton() {
    injectAdminSingleQFields();
    const bar = byId('qp-studio-bar');
    if (bar && !byId('qp-ai-sol-btn')) {
      const btnRow = bar.querySelector('.flex.flex-wrap.gap-1');
      if (btnRow) {
        btnRow.insertAdjacentHTML('beforeend', `<button id="qp-ai-sol-btn" type="button" onclick="qpGenerateAiSolutions()" class="px-2.5 py-1 rounded-lg bg-sky-600 text-white text-[10px] font-extrabold shadow-sm">👨‍🏫 AI Teacher Solutions + Alt Points</button>`);
      }
    } else if (!bar && byId('adm-q-preview') && !byId('qp-ai-sol-btn')) {
      byId('adm-q-preview').insertAdjacentHTML('beforebegin', `<button id="qp-ai-sol-btn" type="button" onclick="qpGenerateAiSolutions()" class="w-full py-2 rounded-xl bg-sky-600 text-white text-xs font-extrabold shadow-sm">👨‍🏫 AI: Sabhi Qs ke Teacher Solutions + Alternative Points Banayein</button>`);
    }
  }
  injectAiSolButton();

  function attachPreviewSolBoxes() {
    const box = byId('adm-q-preview');
    if (!box || typeof admTempQs === 'undefined') return;
    const cards = [...box.children].filter(el => el.tagName === 'DIV' && el.querySelector('button[onclick*="admTempQs.splice"]'));
    cards.forEach(card => {
      if (card.querySelector('[data-ssc-sol-wrap="1"]')) return;
      const delBtn = card.querySelector('button[onclick*="admTempQs.splice"]');
      const m = delBtn && (delBtn.getAttribute('onclick') || '').match(/admTempQs\.splice\((\d+)/);
      if (!m) return;
      const idx = parseInt(m[1]);
      const q = admTempQs[idx];
      if (!q) return;
      if (card.querySelector(`textarea[oninput*="admTempQs[${idx}].solution"]`)) return;
      card.insertAdjacentHTML('beforeend', `
        <div data-ssc-sol-wrap="1" class="grid grid-cols-1 gap-1 pt-1.5 mt-1 border-t border-slate-200">
          <textarea rows="2" oninput="admTempQs[${idx}].exp=this.value;admTempQs[${idx}].solution=this.value" placeholder="👨‍🏫 Solution (exp) yahan likhein..." class="w-full px-2 py-1 rounded-lg border border-sky-200 bg-sky-50/70 text-[10px] text-slate-800">${esc(getSolText(q))}</textarea>
          <textarea rows="1" oninput="admTempQs[${idx}].alternative=this.value" placeholder="⚡ Alternative Point / Short Trick..." class="w-full px-2 py-1 rounded-lg border border-amber-200 bg-amber-50/70 text-[10px] text-amber-950">${esc(getAltText(q))}</textarea>
        </div>
      `);
    });
  }

  const _origRenderPrev = window.renderAdmQPreview;
  if (typeof _origRenderPrev === 'function') {
    window.renderAdmQPreview = function() {
      _origRenderPrev.apply(this, arguments);
      injectAiSolButton();
      attachPreviewSolBoxes();
    };
  }

  window.qpGenerateAiSolutions = async function() {
    if (typeof admTempQs === 'undefined' || !admTempQs.length) return alert("Pehle questions load karein!");
    if (typeof callApi !== 'function') return alert("AI API helper (callApi) available nahi hai!");

    const targets = admTempQs.map((q, idx) => ({ q, idx })).filter(x => !getSolText(x.q) || !getAltText(x.q));
    if (!targets.length) return alert("✅ Sabhi questions mein Solution aur Alternative Point pehle se maujood hain!");

    const btn = byId('qp-ai-sol-btn');
    const oldTxt = btn ? btn.innerText : '';
    if (btn) btn.disabled = true;

    let done = 0;
    const batchSize = 5;
    try {
      for (let i = 0; i < targets.length; i += batchSize) {
        const chunk = targets.slice(i, i + batchSize);
        if (btn) btn.innerText = `⏳ Generating ${Math.min(i + batchSize, targets.length)}/${targets.length}...`;

        const payload = chunk.map(({ q, idx }) => ({
          idx,
          q: String(q.q_en || '').replace(/<svg[\s\S]*?<\/svg>/gi, '[Diagram]').slice(0, 260),
          opts: q.opts_en || [],
          ans: String.fromCharCode(65 + Number(q.ans || 0))
        }));

        const prompt = `You are a friendly Indian SSC teacher. For each MCQ below, write:
1) "exp": Step-by-step, crystal-clear explanation in simple Hindi/Hinglish just like a teacher explains in class.
2) "alternative": 1 helpful Alternative Point, Shortcut Trick, or Important Related Exam Fact in simple Hindi/Hinglish.
Return ONLY a valid JSON array with no markdown: [{"idx":0,"exp":"...","alternative":"..."}]\n\nMCQs:\n${JSON.stringify(payload)}`;

        try {
          const res = await callApi({ action: "ai", prompt: prompt.slice(0, 3800) }, 50000);
          if (res && res.ok && res.text) {
            const m = res.text.match(/\[[\s\S]*\]/);
            if (m) {
              const arr = JSON.parse(m[0]);
              arr.forEach(it => {
                const target = admTempQs[Number(it.idx)];
                if (target) {
                  const eTxt = String(it.exp || it.solution || '').trim();
                  const aTxt = String(it.alternative || it.alt || '').trim();
                  if (eTxt && !getSolText(target)) { target.exp = eTxt; target.solution = eTxt; }
                  if (aTxt && !getAltText(target)) { target.alternative = aTxt; }
                  done++;
                }
              });
            }
          }
        } catch (_) {}
      }
      if (window.renderAdmQPreview) renderAdmQPreview();
      alert(`✅ ${done} Questions ke Teacher Solutions aur Alternative Points add ho gaye! Ab 'Publish Quiz' dabayein.`);
    } finally {
      if (btn) { btn.disabled = false; btn.innerText = oldTxt || '👨‍🏫 AI Teacher Solutions + Alt Points'; }
    }
  };
})();
