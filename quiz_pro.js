(function() {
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

    // Split inline options & answers cleanly onto separate lines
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

      // Bottom Answer Key lines (e.g., 1-B, 2-C, 3-A or 1. (B) 2. (D))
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
  }function ensureProToolbar() {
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
