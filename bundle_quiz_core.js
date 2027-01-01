// =========================================================================
// BUNDLE #3: quiz_pro.js + result_pro.js + pyq_series.js + quiz_ui_pro.js
// =========================================================================

// --- 1. quiz_pro.js ---
;(function() {
  const esc = s => String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const escJs = s => String(s || '').replace(/\\/g,'\\\\').replace(/'/g,"\\'");
  const LM = { a:0, b:1, c:2, d:3, '1':0, '2':1, '3':2, '4':3, 'अ':0, 'ब':1, 'स':2, 'द':3, 'क':0, 'ख':1, 'ग':2, 'घ':3 };

  let qpPage = 0, qpSecFilter = 'All';

  function getActiveSec() {
    if ($('adm-t-mode') && $('adm-t-mode').value === 'subject') return ($('adm-t-subject') && $('adm-t-subject').value) || 'GS (General Studies)';
    const activeEl = document.querySelector('#adm-sub-checks .border-\\[\\#3b5bdb\\] span');
    if (activeEl) return activeEl.textContent.replace(/\s*\(\d+\)\s*$/, '').trim();
    const btn = $('adm-load-q-btn');
    if (btn) { const m = btn.textContent.match(/\[(.+?)\]/); if (m) return m[1].trim(); }
    return 'GS (General Studies)';
  }

  function cleanStr(s) {
    return String(s || '').replace(/[\u00A0\u2000-\u200A\u202F\u205F]/g, ' ').replace(/[\u200B-\u200D\uFEFF]/g, '').replace(/\r\n?/g, '\n');
  }

  function detectSectionHeading(cl) {
    if (!cl || cl.length > 70 || /\?$/.test(cl)) return null;
    if (/^(?:Q(?:ues)?\.?\s*\d+|प्रश्न\.?\s*\d+|प्र\.?\s*\d+|\d+[\.\)\:\s]|\(?[A-Da-d]\)?[\.\)\:\s]|Ans|Answer|Correct|उत्तर|सही)/i.test(cl)) return null;
    const low = cl.toLowerCase().replace(/[#=\-*_:\[\]()]/g, ' ').trim();
    const isExp = /^(?:section|part|subject|विषय|खण्ड|भाग)\b/i.test(low) || /^[#=\-]{2,}/.test(cl);
    const rules = [
      [/\b(?:gk|g\.k\.|gs|g\.s\.|general\s*knowledge|general\s*awareness|general\s*studies)\b|सामान्य\s*ज्ञान|सामान्य\s*अध्ययन/, "GS (General Studies)"],
      [/\b(?:math|maths|mathematics|numerical|quant|quantitative|arithmetic)\b|गणित|संख्यात्मक/, "Mathematics (Maths)"],
      [/\b(?:reason|reasoning|intelligence|mental\s*ability)\b|तर्कशक्ति|रीजनिंग/, "Reasoning"],
      [/\b(?:computer|ms\s*excel|ms\s*word)\b|कंप्यूटर/, "Computer"],
      [/\b(?:english|comprehension)\b|अंग्रेजी/, "English"],
      [/\b(?:hindi)\b|हिंदी|हिन्दी/, "Hindi"],
      [/\b(?:general\s*science|science)\b|विज्ञान/, "General Science"],
      [/\b(?:current\s*affairs)\b|करंट\s*अफेयर्स/, "Current Affairs"],
      [/\b(?:static\s*gk)\b|स्टैटिक/, "Static GK"]
    ];
    for (const [rx, label] of rules) { if (rx.test(low) && (isExp || low.length <= 45)) return label; }
    return null;
  }

  function resolveAnswer(ra, opts) {
    if (ra === null || ra === undefined || ra === '') return null;
    let c = cleanStr(ra).replace(/[*_`~✅✔☑✓👉⭐•]/g, ' ').trim();
    c = c.replace(/^(?:ans(?:wer)?|correct(?:\s*answer|\s*option)?|right(?:\s*answer)?|key|sol(?:ution)?|sahi\s*uttar|sahi\s*jawab|सही\s*उत्तर|सही\s*जवाब|उत्तर|जवाब|विकल्प|option|opt|is|है|हैं)\s*[:\-–—=>→\.\s]*/gi, '').trim();
    c = c.replace(/^[\(\[\{\s]+/, '').replace(/[\)\]\}\.\s]+$/, '').trim();
    const lw = c.toLowerCase();
    if (LM.hasOwnProperty(lw)) return LM[lw];
    const mLet = c.match(/^([a-dA-Dअकबखसगदघ])(?:[\)\]\.\:\-–—\s]|$)/);
    if (mLet && LM.hasOwnProperty(mLet[1].toLowerCase())) return LM[mLet[1].toLowerCase()];
    const cleanOpts = (opts || []).map(o => cleanStr(o).replace(/[*_`~✅✔☑✓]/g, '').trim().toLowerCase());
    const exIdx = cleanOpts.findIndex(o => o && o === lw);
    if (exIdx >= 0) return exIdx;
    const mNum = c.match(/^([0-4])$/);
    if (mNum) { const n = parseInt(mNum[1]); return n === 0 ? 0 : n - 1; }
    const partIdx = cleanOpts.findIndex(o => o && lw.length >= 2 && (o.includes(lw) || lw.includes(o)));
    return partIdx >= 0 ? partIdx : null;
  }

  function parseQuestionsText(rawInput) {
    let raw = cleanStr(rawInput).trim();
    if (!raw) return { parsed: [], noAns: 0 };
    const isSingle = $('adm-t-mode') && $('adm-t-mode').value === 'subject';
    let curSec = getActiveSec(), parsed = [], noAns = 0;

    const jsonMatch = raw.match(/\[[\s\S]*\]/);
    if (jsonMatch && /^\s*(?:```(?:json)?\s*)?\[/.test(raw)) {
      const arr = JSON.parse(jsonMatch[0]);
      const nums = arr.map(it => it.ans ?? it.answer ?? it.correct ?? it.correct_answer ?? it.correctAnswer ?? it.right ?? it.rightAnswer ?? it.correctOption).filter(v => typeof v === 'number');
      const oneBased = nums.length > 0 && !nums.includes(0) && nums.includes(4);
      arr.forEach(it => {
        const opts = (it.opts_en || it.options || it.opts || it.choices || [it.a??it.A??it.optA??it.option1, it.b??it.B??it.optB??it.option2, it.c??it.C??it.optC??it.option3, it.d??it.D??it.optD??it.option4]).slice(0,4).map(v => cleanStr(v).trim());
        const qText = cleanStr(it.q_en || it.q || it.question || it.ques || '').trim();
        const qHi = cleanStr(it.q_hi || it.question_hi || it.hindi || '').trim();
        const ra = it.ans ?? it.answer ?? it.correct ?? it.correct_answer ?? it.correctAnswer ?? it.right ?? it.rightAnswer ?? it.correctOption ?? it.key;
        let ansIdx = null;
        if (typeof ra === 'number') ansIdx = Math.min(3, Math.max(0, oneBased ? ra - 1 : ra));
        else ansIdx = resolveAnswer(ra, opts);
        if (ansIdx === null) { ansIdx = 0; noAns++; }
        if (qText && opts.filter(Boolean).length === 4) parsed.push({ q_en: qText, q_hi: qHi, opts_en: opts, ans: ansIdx, section: isSingle ? curSec : (it.section || it.subject || curSec) });
      });
      return { parsed, noAns };
    }

    const nonEmpty = raw.split('\n').map(l => l.trim()).filter(Boolean);
    const pipeLines = nonEmpty.filter(l => (l.match(/\|/g) || []).length >= 5);
    if (pipeLines.length >= Math.max(2, nonEmpty.length * 0.5)) {
      pipeLines.forEach(l => {
        const x = l.split('|').map(v => v.trim()), opts = [x[1], x[2], x[3], x[4]], r = resolveAnswer(x[5], opts);
        if (r === null) noAns++;
        if (x[0] && opts.every(Boolean)) parsed.push({ q_en: x[0], q_hi: '', opts_en: opts, ans: r !== null ? r : 0, section: x[6] && !isSingle ? x[6] : curSec });
      });
      return { parsed, noAns };
    }

    raw = raw.replace(/[ \t]+(?=(?:\([A-Da-dअकबखसगदघ]\)|\[[A-Da-d]\]|[A-Da-d][\.\)]\s|[\(\[]?(?:Ans(?:wer)?|Correct(?:\s*Answer)?|Right\s*Answer|Sahi\s*Uttar|सही\s*उत्तर|सही\s*जवाब|उत्तर|जवाब)\s*[:\-–—=>→\.]))/gi, '\n');

    let cur = null;
    const tickRx = /(\s*(?:✅|✔|☑|✓|\((?:correct|right|ans|सही|उत्तर)\)|\[(?:correct|right|ans)\]))\s*$/i;
    const flush = () => {
      if (cur && cur.q_en && cur.opts_en.filter(Boolean).length === 4) {
        if (cur.ans === null) {
          if (cur.boldOpts.length === 1) cur.ans = cur.boldOpts[0];
          else { cur.ans = 0; noAns++; }
        }
        parsed.push({ q_en: cur.q_en, q_hi: cur.q_hi || '', opts_en: cur.opts_en, ans: cur.ans, section: cur.section || curSec });
      }
      cur = null;
    };

    raw.split('\n').map(l => l.trim()).filter(Boolean).forEach(ln => {
      const cl = ln.replace(/^[\s✅✔☑✓👉⭐•\-\–—]+/, '').replace(/\*\*/g, '').replace(/__/g, '').trim();
      if (!cl || /^(?:answer\s*key|उत्तर\s*कुंजी)\s*:?$/i.test(cl)) return;
      if (/^(?:explanation|व्याख्या|note|विवरण|detail)\s*[:\-–—]/i.test(cl)) { if (cur && cur.opts_en.filter(Boolean).length === 4) flush(); return; }

      if (!isSingle) {
        const detSec = detectSectionHeading(cl);
        if (detSec) { flush(); curSec = detSec; return; }
      }

      const keyMs = [...cl.matchAll(/(?:Q\.?\s*)?(\d+)\s*[\.\-\–—\):=→]+\s*(?:Option\s*)?\(?([A-Da-dअकबखसगदघ])\)?(?=[\s,;.)]|$)/gi)];
      if (keyMs.length >= 1 && cl.replace(/(?:Q\.?\s*)?(\d+)\s*[\.\-\–—\):=→]+\s*(?:Option\s*)?\(?([A-Da-dअकबखसगदघ])\)?[\s,;.)]*/gi, '').trim() === '') {
        flush();
        keyMs.forEach(m => { const idx = parseInt(m[1]) - 1, av = LM[m[2].toLowerCase()]; if (parsed[idx] && av !== undefined) { parsed[idx].ans = av; if (noAns > 0) noAns--; } });
        return;
      }

      const am = cl.match(/^[\[\(]?(?:Ans(?:wer)?|Correct(?:\s*Answer|\s*Option)?|Right\s*Answer|Key|Sol(?:ution)?|Sahi\s*Uttar|Sahi\s*Jawab|सही\s*उत्तर|सही\s*जवाब|उत्तर|जवाब|विकल्प)\s*(?:is|है|हैं)?(?:\s*[:\-–—=>→\.]\s*|\s+)(.+?)[\]\)]?$/i);
      const soloAns = (cur && cur.opts_en.filter(Boolean).length === 4 && cur.ans === null) ? cl.match(/^(?:Option\s*)?\(?([A-Da-dअकबखसगदघ])\)?\.?$/i) : null;
      const om = cl.match(/^(?:[\(\[]\s*([A-Da-dअकबखसगदघ])\s*[\)\]]|([A-Da-dअकबखसगदघ])\s*[\.\)\:\-–—])\s*(.+)/);
      const omNum = (!om && cur && cur.opts_en.filter(Boolean).length < 4) ? cl.match(/^(?:[\(\[]\s*([1-4])\s*[\)\]]|([1-4])\s*[\.\)])\s*(.+)/) : null;
      const qmQ = cl.match(/^(?:Q(?:ues(?:tion)?)?\.?\s*\d+|प्रश्न\.?\s*\d+|प्र\.?\s*\d+)(?:\s*[\.\)\:\-–—]\s*|\s+)(.+)/i);
      const qmN = (!qmQ) ? cl.match(/^(?:\(\d+\)|\d+)\s*[\.\)\:\-–—]\s*(.+)/) : null;
      const qm = qmQ || qmN;

      if ((am || soloAns) && cur) {
        const r = resolveAnswer(am ? am[1] : soloAns[1], cur.opts_en);
        if (r !== null) cur.ans = r;
        if (cur.opts_en.filter(Boolean).length === 4) flush();
      } else if ((om || omNum) && cur) {
        const m = om || omNum, letter = (m[1] || m[2]).toLowerCase(), oi = LM[letter];
        let ot = m[3].trim();
        const isBold = /\*\*[^*]{1,}\*\*/.test(ln.replace(/^\*?\*?[\(\[]?[A-Da-d1-4अकबखसगदघ][\)\]\.\:\-–—]?\*?\*?\s*/, ''));
        if (isBold && !cur.boldOpts.includes(oi)) cur.boldOpts.push(oi);
        if (tickRx.test(ln) || tickRx.test(ot)) { cur.ans = oi; ot = ot.replace(tickRx, '').trim(); }
        cur.opts_en[oi] = ot;
      } else if (qm && !(cur && cur.opts_en.filter(Boolean).length > 0 && cur.opts_en.filter(Boolean).length < 4 && !qmQ && parseInt(cl) <= 4)) {
        flush();
        cur = { q_en: qm[1].trim(), q_hi: '', opts_en: [], ans: null, boldOpts: [], section: curSec };
      } else if (cur && cur.opts_en.filter(Boolean).length === 0) {
        if (/[\u0900-\u097F]/.test(cl) && !/[\u0900-\u097F]/.test(cur.q_en)) cur.q_hi = (cur.q_hi ? cur.q_hi + ' ' : '') + cl;
        else cur.q_en += ' ' + cl;
      }
    });
    flush();
    return { parsed, noAns };
  }

  function ensureProToolbar() {
    if ($('adm-split-bar')) $('adm-split-bar').remove();
    const block = $('adm-q-block');
    if (block) {
      block.rows = 7;
      block.removeAttribute('maxlength');
      block.placeholder = "Yahan 50–500 questions paste karein:\nQ1 'थॉमस कप' का संबंध किस खेल से है?\n(A) बैडमिंटन\n(B) टेनिस\n(C) फुटबॉल\n(D) हॉकी\nAnswer: A";
    }
    const prevBox = $('adm-q-preview');
    if (prevBox && !$('qp-studio-bar')) {
      prevBox.insertAdjacentHTML('beforebegin', `
        <div id="qp-studio-bar" class="space-y-2">
          <div id="qp-live-stats" class="hidden bg-indigo-50 border border-indigo-200 rounded-xl p-2.5 space-y-1.5 text-[11px]"></div>
          <div class="bg-amber-50 border border-amber-200 rounded-xl p-2 space-y-1.5">
            <p class="text-[10px] font-extrabold text-amber-900">⚡ Mock Test Pro Tools (1-Click):</p>
            <div class="flex flex-wrap gap-1">
              <button type="button" onclick="qpApplyKeyPrompt()" class="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[10px] font-extrabold shadow-sm">🔑 Apply Answer Key</button>
              <button type="button" onclick="qpAutoSplit('dp')" class="px-2 py-1 rounded-lg bg-white border border-amber-300 text-[10px] font-bold text-amber-900">Delhi Police (50-25-15-10)</button>
              <button type="button" onclick="qpAutoSplit('ssc')" class="px-2 py-1 rounded-lg bg-white border border-amber-300 text-[10px] font-bold text-amber-900">SSC CGL/CHSL (25×4)</button>
              <button type="button" onclick="qpAutoSplit('gd')" class="px-2 py-1 rounded-lg bg-white border border-amber-300 text-[10px] font-bold text-amber-900">SSC GD (20×4)</button>
              <button type="button" onclick="qpAutoSplit('custom')" class="px-2 py-1 rounded-lg bg-[#2740a8] text-white text-[10px] font-bold">✂️ Custom Split</button>
            </div>
          </div>
          <div id="qp-filter-bar" class="hidden flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5"></div>
        </div>`);
    }
  }
  ensureProToolbar();

  window.qpApplyKeyPrompt = function() {
    if (!admTempQs.length) return alert("Pehle questions load karein!");
    const raw = prompt(`Answer Key paste karein (${admTempQs.length} Qs ready hain):\nFormat 1: 1-B, 2-C, 3-A, 4-D\nFormat 2: B C A D B A C...`);
    if (!raw) return;
    let applied = 0;
    const pairs = [...raw.matchAll(/(?:Q\.?\s*)?(\d+)\s*[\.\-\–—\):=→]+\s*\(?([A-Da-dअकबखसगदघ])\)?/gi)];
    if (pairs.length >= 2) {
      pairs.forEach(m => {
        const idx = parseInt(m[1]) - 1, av = LM[m[2].toLowerCase()];
        if (admTempQs[idx] && av !== undefined) { admTempQs[idx].ans = av; applied++; }
      });
    } else {
      const letters = [...raw.matchAll(/\b([A-Da-d])\b/gi)].map(m => LM[m[1].toLowerCase()]);
      letters.forEach((av, i) => { if (admTempQs[i] && av !== undefined) { admTempQs[i].ans = av; applied++; } });
    }
    if (!applied) return alert("❌ Answer key samajh nahi aayi! Example: 1-B, 2-C, 3-A ya B C A D");
    renderAdmQPreview();
    alert(`✅ ${applied} Questions ke Answers Exact Update Ho Gaye!`);
  };

  window.qpAutoSplit = function(type) {
    if (!admTempQs.length) return alert("Pehle questions load karein!");
    let plan = [];
    if (type === 'dp') plan = [["GS (General Studies)", 50], ["Reasoning", 25], ["Mathematics (Maths)", 15], ["Computer", 10]];
    else if (type === 'ssc') plan = [["Reasoning", 25], ["GS (General Studies)", 25], ["Mathematics (Maths)", 25], ["English", 25]];
    else if (type === 'gd') plan = [["Reasoning", 20], ["GS (General Studies)", 20], ["Mathematics (Maths)", 20], ["Hindi", 20]];
    else {
      const inp = prompt("Har section ka naam aur Q count likhein (e.g. GK:50, Reasoning:25, Maths:15, Computer:10):", "GS (General Studies):50, Reasoning:25, Mathematics (Maths):15, Computer:10");
      if (!inp) return;
      inp.split(',').forEach(part => { const p = part.split(':'); if (p.length >= 2) { const nm = p[0].trim(), cn = parseInt(p[1]); if (nm && cn > 0) plan.push([nm, cn]); } });
    }
    if (!plan.length) return;
    let idx = 0;
    plan.forEach(([nm, cn]) => { for (let k = 0; k < cn && idx < admTempQs.length; k++, idx++) admTempQs[idx].section = nm; });
    if (idx < admTempQs.length) { const last = plan[plan.length - 1][0]; while (idx < admTempQs.length) admTempQs[idx++].section = last; }
    qpSecFilter = 'All'; qpPage = 0;
    renderAdmQPreview();
    alert("✅ Sections Split Ho Gaye!\n" + plan.map(([n]) => `• ${n}: ${admTempQs.filter(q=>q.section===n).length} Qs`).join('\n'));
  };

  window.qpSetSecFilter = function(s) { qpSecFilter = s; qpPage = 0; renderAdmQPreview(); };
  window.qpSetPage = function(p) { qpPage = Math.max(0, p); renderAdmQPreview(); };

  window.renderAdmQPreview = function() {
    ensureProToolbar();
    if ($('adm-q-count')) $('adm-q-count').innerText = admTempQs.length;
    if (window.renderSubCheckboxes) try { renderSubCheckboxes(); } catch(_) {}

    const stats = $('qp-live-stats'), fbar = $('qp-filter-bar'), box = $('adm-q-preview');
    if (!admTempQs.length) {
      if (stats) stats.classList.add('hidden');
      if (fbar) fbar.classList.add('hidden');
      if (box) box.innerHTML = '';
      return;
    }

    const dist = [0, 0, 0, 0], secMap = {};
    admTempQs.forEach(q => { dist[Number(q.ans) || 0]++; const s = q.section || 'General'; secMap[s] = (secMap[s] || 0) + 1; });
    const secs = Object.keys(secMap);

    if (stats) {
      stats.classList.remove('hidden');
      stats.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-1 font-extrabold text-[#1a2e8a]">
          <span>✅ Total: ${admTempQs.length} Qs</span>
          <span>Ans → A:${dist[0]} | B:${dist[1]} | C:${dist[2]} | D:${dist[3]}</span>
        </div>
        <div class="flex flex-wrap gap-1">${secs.map(s => `<span class="bg-white border border-indigo-200 px-2 py-0.5 rounded-lg text-[10px] font-bold">${esc(s)}: <b>${secMap[s]}</b></span>`).join('')}</div>`;
    }

    if (fbar) {
      fbar.classList.toggle('hidden', secs.length <= 1);
      fbar.innerHTML = ['All', ...secs].map(s => `<button type="button" onclick="qpSetSecFilter('${escJs(s)}')" class="px-2.5 py-1 rounded-lg text-[10px] font-bold shrink-0 ${qpSecFilter===s?'bg-[#2740a8] text-white':'bg-white border text-slate-700'}">${esc(s)} (${s==='All'?admTempQs.length:secMap[s]})</button>`).join('');
    }

    const indexed = admTempQs.map((q, idx) => ({ q, idx })).filter(x => qpSecFilter === 'All' || (x.q.section || 'General') === qpSecFilter);
    const perPage = 25, totalPages = Math.max(1, Math.ceil(indexed.length / perPage));
    if (qpPage >= totalPages) qpPage = totalPages - 1;
    const slice = indexed.slice(qpPage * perPage, (qpPage + 1) * perPage);

    let html = slice.map(({ q, idx }) => `
      <div class="bg-slate-50 border rounded-xl p-2 text-[11px] space-y-1">
        <div class="flex justify-between gap-1">
          <div><span class="inline-block text-[9px] bg-indigo-100 text-indigo-800 font-bold px-1.5 py-0.5 rounded mr-1">${esc(q.section||'General')}</span><b>Q${idx+1}. ${esc(q.q_en)}</b></div>
          <button type="button" onclick="admTempQs.splice(${idx},1);renderAdmQPreview()" class="text-red-600 font-bold shrink-0">X</button>
        </div>
        <div class="grid grid-cols-2 gap-1">${(q.opts_en||[]).map((o,oi)=>`<button type="button" onclick="admTempQs[${idx}].ans=${oi};renderAdmQPreview()" class="text-left px-2 py-1 rounded border ${Number(q.ans)===oi?'bg-emerald-600 text-white font-bold':'bg-white'}">${String.fromCharCode(65+oi)}) ${esc(o)}</button>`).join('')}</div>
      </div>`).join('');

    if (totalPages > 1) {
      html += `<div class="flex items-center justify-between pt-1">
        <button type="button" onclick="qpSetPage(${qpPage-1})" ${qpPage===0?'disabled':''} class="px-3 py-1.5 bg-white border rounded-lg text-xs font-bold disabled:opacity-40">← Prev</button>
        <span class="text-[11px] font-bold text-slate-600">Page ${qpPage+1} / ${totalPages} (${indexed.length} Qs)</span>
        <button type="button" onclick="qpSetPage(${qpPage+1})" ${qpPage>=totalPages-1?'disabled':''} class="px-3 py-1.5 bg-white border rounded-lg text-xs font-bold disabled:opacity-40">Next →</button>
      </div>`;
    }
    if (box) box.innerHTML = html;
  };

  window.admParseBlock = function() {
    const raw = $('adm-q-block') ? $('adm-q-block').value : '';
    if (!raw.trim()) return alert("Pehle questions paste karein!");
    try {
      const { parsed, noAns } = parseQuestionsText(raw);
      if (!parsed.length) return alert("❌ Questions parse nahi hue! Har question mein 4 options (A/B/C/D) hone chahiye.");
      admTempQs = admTempQs.concat(parsed);
      $('adm-q-block').value = '';
      qpSecFilter = 'All'; qpPage = 0;
      renderAdmQPreview();
      const dist = [0, 0, 0, 0], sc = {};
      parsed.forEach(q => { dist[Number(q.ans) || 0]++; sc[q.section] = (sc[q.section] || 0) + 1; });
      const warn = noAns ? `\n\n⚠️ ${noAns} Qs mein Answer line nahi mili (unhe '🔑 Apply Answer Key' se 1 click mein set kar sakte hain).` : '';
      alert(`✅ ${parsed.length} Questions Load Ho Gaye!\n\nAnswers Detected:\nA: ${dist[0]} | B: ${dist[1]} | C: ${dist[2]} | D: ${dist[3]}\n\nSections:\n` + Object.keys(sc).map(k => `• ${k}: ${sc[k]} Qs`).join('\n') + warn);
    } catch (e) {
      alert("❌ Parse Error: " + e.message);
    }
  };
})();

// --- 2. result_pro.js ---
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
;(function() {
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

// --- 3. pyq_series.js ---
;(function() {
  const PYQ_ICON = `<div class="w-11 h-11 rounded-full bg-amber-50 border-2 border-amber-600 flex items-center justify-center shrink-0 shadow-sm"><div class="w-8 h-8 rounded-full bg-amber-600 flex items-center justify-center text-white font-extrabold text-[9px]">PYQ</div></div>`;

  const tagSel = document.getElementById('adm-t-tag');
  if (tagSel && ![...tagSel.options].some(o => o.value === 'Previous Year')) {
    tagSel.insertAdjacentHTML('beforeend', `<option value="Previous Year">Previous Year</option>`);
  }

  const secTests = document.getElementById('adm-sec-tests');
  if (secTests && !document.getElementById('adm-pyq-title')) {
    secTests.insertAdjacentHTML('afterbegin', `
      <div class="bg-white p-3.5 rounded-2xl border-2 border-amber-400 space-y-2">
        <h4 class="font-bold text-xs text-amber-900">📜 Create Previous Year (PYQ) Folder</h4>
        <input id="adm-pyq-title" type="text" placeholder="PYQ Folder Name (e.g. Delhi Police PYQ 2025)" class="w-full border rounded-xl p-2 text-xs">
        <div class="grid grid-cols-2 gap-1.5">
          <select id="adm-pyq-exam" class="border rounded-xl p-2 text-xs">${EXAMS.map(x=>`<option>${x}</option>`).join('')}<option value="All">All Exams</option></select>
          <input id="adm-pyq-price" type="number" value="0" placeholder="Price ₹ (0 = Free)" class="border rounded-xl p-2 text-xs">
        </div>
        <input id="adm-pyq-desc" type="text" placeholder="Short Info (e.g. All Shifts Official PYQ Mock Tests)" class="w-full border rounded-xl p-2 text-xs">
        <button id="adm-pyq-btn" type="button" onclick="admAddPyqFolder()" class="w-full bg-amber-600 text-white py-2 rounded-xl text-xs font-bold shadow">📜 Create PYQ Folder</button>
        <div id="adm-list-pyq" class="space-y-1.5 text-xs pt-1"></div>
      </div>
    `);
  }

  window.admAddPyqFolder = async function() {
    const t = V('adm-pyq-title'), price = Math.max(0, parseInt($('adm-pyq-price').value) || 0);
    if (!t) return alert("PYQ Folder ka naam likhein!");
    const b = $('adm-pyq-btn'); b.disabled = true; b.innerText = "Creating...";
    try {
      await db.collection('batches').add({
        title: t, exam: $('adm-pyq-exam').value, price, validity: '12 Months',
        desc: V('adm-pyq-desc') || `${t} Official Previous Year Mock Tests`,
        isTestSeries: true, isPyq: true, createdAt: Date.now()
      });
      ['adm-pyq-title', 'adm-pyq-desc'].forEach(i => $(i).value = '');
      $('adm-pyq-price').value = '0';
      alert(`✅ PYQ Folder "${t}" Ban Gaya! Ab Quiz Builder dropdown se "${t}" chunkar tests publish karein.`);
    } catch (e) { alert("❌ " + e.message); }
    finally { b.disabled = false; b.innerText = "📜 Create PYQ Folder"; }
  };

  window.renderAdmPyqFolders = function() {
    const box = document.getElementById('adm-list-pyq'); if (!box) return;
    const pyqs = liveBatches.filter(b => b.isTestSeries && b.isPyq);
    box.innerHTML = pyqs.length ? `<p class="font-bold text-[11px] text-amber-900 pt-1">PYQ Folders (${pyqs.length}):</p>` + pyqs.map(s => `
      <div class="bg-amber-50 border border-amber-200 p-2 rounded-xl flex justify-between items-center gap-1">
        <span class="truncate">📜 ${Number(s.price)>0?'₹'+s.price:'FREE'} • <b>${s.title}</b> (${liveTests.filter(t=>t.batchId===s.id).length} Tests)</span>
        <div class="flex gap-1.5 shrink-0">
          <button onclick="admDel('batches','${s.id}')" class="text-red-600 font-bold">Del</button>
        </div>
      </div>`).join('') : '';
  };

  const _origPop = window.populateBatchDropdowns;
  window.populateBatchDropdowns = function() {
    if (_origPop) _origPop();
    const tSel = document.getElementById('adm-t-batch');
    if (!tSel) return;
    const pyqList = liveBatches.filter(b => b.isTestSeries && b.isPyq);
    if (pyqList.length && !tSel.querySelector('optgroup[label*="Previous Year"]')) {
      tSel.insertAdjacentHTML('beforeend', `<optgroup label="📜 Previous Year (PYQ) Folders">${pyqList.map(b => `<option value="${b.id}">📜 ${b.title} (${Number(b.price)>0?'₹'+b.price:'FREE'})</option>`).join('')}</optgroup>`);
    }
  };
  db.collection('batches').onSnapshot(() => { if (window.renderAdmPyqFolders) renderAdmPyqFolders(); if (window.populateBatchDropdowns) populateBatchDropdowns(); }, () => {});

  function pyqTestCard(t) {
    const qLen = (t.questions||[]).length, pos = Number(t.posMarks || 2), maxM = Math.round(qLen * pos * 100) / 100;
    const isFree = !t.batchId || t.batchId === 'FREE' || Number((liveBatches.find(x=>x.id===t.batchId)||{}).price||0) === 0;
    return `<div onclick="startTestById('${t.id}')" class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden cursor-pointer">
      <div class="p-3.5 space-y-2">
        <div class="flex items-center gap-1.5">
          <span class="text-[10px] font-extrabold px-2 py-0.5 rounded ${isFree?'bg-emerald-600 text-white':'bg-orange-500 text-white'}">${isFree?'FREE':'PAID'}</span>
          <span class="text-[10px] font-bold px-2 py-0.5 rounded border border-amber-400 text-amber-800 bg-amber-50">• PYQ</span>
        </div>
        <div class="flex items-center justify-between gap-2.5">
          ${PYQ_ICON}
          <h4 class="font-bold text-xs text-slate-900 flex-1">${t.title}</h4>
          <span class="w-6 h-6 rounded-full bg-slate-800 text-white flex items-center justify-center text-xs shrink-0">›</span>
        </div>
      </div>
      <div class="bg-slate-100 px-3.5 py-2 text-[11px] font-semibold text-slate-600 flex items-center gap-3">
        <span>${t.mins||60} min</span><span>•</span><span>${qLen} Qs</span><span>•</span><span>${maxM} marks</span>
      </div>
    </div>`;
  }

  window.openPyqFolderPage = function() {
    switchTab('tests');
    const bar = document.getElementById('tests-tabs-bar');
    if (bar && !bar.classList.contains('hidden')) renderTestsNavBar('pyq');
    document.getElementById('tests-tab-title').innerText = 'Previous Year (PYQ)';

    const pyqFolders = liveBatches.filter(b => b.isTestSeries && b.isPyq);
    const pyqIds = pyqFolders.map(b => b.id);
    let html = pyqFolders.map(s => {
      const o = Number(s.price) === 0 || hasBatchAccess(s.id);
      const cnt = liveTests.filter(t => t.batchId === s.id).length;
      return `<div onclick="${o?`openTestSeriesFolder('${s.id}')`:`buyBatchRazorpay('${s.id}')`}" class="bg-white card-ui rounded-2xl border border-amber-300 shadow-sm p-3.5 flex items-center justify-between gap-3 cursor-pointer">
        ${PYQ_ICON}
        <div class="flex-1 min-w-0">
          <h4 class="font-extrabold text-sm text-slate-900 truncate">${s.title}</h4>
          <p class="text-[11px] text-slate-500 mt-0.5">${cnt} PYQ Tests • ${s.exam||'All'} • <b class="${Number(s.price)===0||o?'text-emerald-600':'text-amber-700'}">${Number(s.price)===0?'FREE':(o?'Unlocked ✅':'₹'+s.price)}</b></p>
        </div>
        <span class="px-3 py-1.5 rounded-xl text-[11px] font-bold shrink-0 ${o?'bg-amber-600 text-white':'bg-orange-500 text-white'}">${o?'Open ›':`Buy ₹${s.price}`}</span>
      </div>`;
    }).join('');

    const loosePyqs = liveTests.filter(t => !pyqIds.includes(t.batchId) && t.tag === 'Previous Year');
    html += loosePyqs.map(pyqTestCard).join('');
    document.getElementById('tests-container').innerHTML = html || `<div class="bg-white p-6 rounded-xl border text-xs text-slate-400 text-center">Admin ne abhi koi Previous Year (PYQ) Test add nahi kiya hai.</div>`;
    lucide.createIcons();
  };

  function renderTestsNavBar(activeKey) {
    const bar = document.getElementById('tests-tabs-bar');
    if (!bar) return;
    bar.classList.remove('hidden');
    bar.innerHTML = [
      ['tab_free', '🟢 Free Series'],
      ['tab_paid', '🏆 Paid Series'],
      ['tab_pyq', '📜 Previous Year']
    ].map(([k, l]) => `<button onclick="${k==='tab_pyq'?'openPyqFolderPage()':`openTestsByTag('${k}')`}" class="flex-1 py-2 rounded-xl text-[11px] font-bold ${(activeKey==='pyq'&&k==='tab_pyq')||(activeKey===k)?'bg-[#3b5bdb] text-white shadow':'bg-white card-ui border text-slate-600'}">${l}</button>`).join('');
  }

  const _origOpenTests = window.openTestsByTag;
  window.openTestsByTag = function(tag, subMode = 'folders', subFilter = 'All') {
    if (tag === 'Previous Year' || tag === 'tab_pyq') {
      window.openPyqFolderPage();
      return;
    }
    _origOpenTests.apply(this, arguments);
    if (tag === 'All' || tag === 'tab_free' || tag === 'tab_paid') {
      renderTestsNavBar(tag === 'tab_paid' ? 'tab_paid' : 'tab_free');
    }
    const cont = document.getElementById('tests-container');
    if (subMode !== 'subject' && cont && (tag === 'Paid Test Series' || tag === 'Free Test Series' || tag === 'All' || tag === 'tab_free' || tag === 'tab_paid')) {
      const pyqCount = liveBatches.filter(b => b.isTestSeries && b.isPyq).length + liveTests.filter(t => t.tag === 'Previous Year').length;
      const pyqBanner = `
        <div onclick="openPyqFolderPage()" class="bg-gradient-to-r from-amber-50 to-orange-50 rounded-2xl border-2 border-amber-300 shadow-sm p-3.5 flex items-center justify-between gap-3 cursor-pointer">
          ${PYQ_ICON}
          <div class="flex-1 min-w-0">
            <h4 class="font-extrabold text-sm text-amber-950">Previous Year (PYQ) Series</h4>
            <p class="text-[11px] text-amber-800 font-semibold mt-0.5">${pyqCount} PYQ Folders & Papers • Sabhi Exams</p>
          </div>
          <span class="px-3 py-1.5 rounded-xl bg-amber-600 text-white text-[11px] font-bold shrink-0">Open ›</span>
        </div>`;
      if (cont.innerHTML.includes('Abhi koi')) cont.innerHTML = pyqBanner;
      else cont.insertAdjacentHTML('afterbegin', pyqBanner);
    }
  };
})();

// --- 4. quiz_ui_pro.js ---
;(function() {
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

      allBtns.forEach(b => {
        if (b.className.includes('fixed') && b.className.includes('bottom-')) b.style.bottom = '76px';
      });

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
