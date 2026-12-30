(function() {
  const byId = id => document.getElementById(id);
  const esc = s => String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');

  function getShiftText(q) {
    if (!q) return '';
    return String(
      q.shiftPattern ?? q.shift_pattern ?? q.shift ?? q.pattern ??
      q.exam_shift ?? q.examShift ?? q.asked_in ?? q.askedIn ??
      q.pyq_shift ?? q.pyqShift ?? q.pyq ?? q.exam_date ?? q.examDate ??
      q.shift_info ?? q.shiftInfo ?? q.source ?? ''
    ).trim();
  }

  function getRepeatText(q) {
    if (!q) return '';
    const v = q.repeatCount ?? q.repeat_count ?? q.repeat ?? q.repeats ??
              q.repeated ?? q.repeat_shifts ?? q.repeatShifts ??
              q.shift_count ?? q.shiftCount ?? q.frequency ?? q.freq ??
              q.times_asked ?? q.timesAsked ?? q.asked_count ?? q.askedCount ??
              q.repeat_times ?? q.repeatTimes ?? '';
    const s = String(v).trim();
    if (!s || s === '0' || s === 'false' || s === 'null' || s === 'undefined') return '';
    if (/^\d+$/.test(s)) return `${s} Shifts mein repeated`;
    return s;
  }

  // =========================================================================
  // 1. IMPORTER HOOK: JSON / TEXT SE SHIFT PATTERN & REPEAT COUNT SAVE KARNA
  // =========================================================================
  function extractShiftMeta(rawInput) {
    const raw = String(rawInput || '').trim();
    const list = [];
    if (!raw) return list;

    // A) JSON format
    if (raw.includes('{') && (raw.includes('"q_en"') || raw.includes('"q"') || raw.includes('"question"'))) {
      let s = raw.replace(/```json/gi, '').replace(/```/g, '').replace(/\]\s*,?\s*\[/g, ',').trim();
      const first = s.indexOf('['), last = s.lastIndexOf(']');
      if (first >= 0 && last > first) s = s.slice(first, last + 1);
      else if (!s.startsWith('[')) s = '[' + s + ']';
      s = s.replace(/,\s*([\}\]])/g, '$1');

      let objs = null;
      try { const p = JSON.parse(s); if (Array.isArray(p)) objs = p; } catch (_) {}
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
          if (!qKey) return;
          list.push({
            qKey,
            shiftPattern: getShiftText(it),
            repeatRaw: it.repeatCount ?? it.repeat_count ?? it.repeat ?? it.repeats ?? it.repeated ?? it.repeat_shifts ?? it.repeatShifts ?? it.shift_count ?? it.shiftCount ?? it.frequency ?? it.freq ?? it.times_asked ?? it.timesAsked ?? it.asked_count ?? ''
          });
        });
        return list;
      }
    }

    // B) Plain text lines (Shift: ... / Pattern: ... / Repeat: ...)
    let cur = null;
    raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean).forEach(ln => {
      const cl = ln.replace(/^[\s✅✔☑✓👉⭐•\-\–—]+/, '').replace(/\*\*/g, '').trim();
      const qm = cl.match(/^(?:Q(?:ues(?:tion)?)?\.?\s*\d+|प्रश्न\.?\s*\d+|प्र\.?\s*\d+|\d+)(?:\s*[\.\)\:\-–—]\s*|\s+)(.+)/i);
      const sm = cl.match(/^(?:shift\s*pattern|exam\s*shift|shift|pattern|asked\s*in|pyq|शिफ्ट|पैटर्न)\s*[:\-–—=>→]\s*(.+)$/i);
      const rm = cl.match(/^(?:repeat(?:\s*count|\s*shifts)?|repeated|frequency|times\s*asked|रिपीट|कितनी\s*बार)\s*[:\-–—=>→]\s*(.+)$/i);
      if (qm && !/^[A-Da-d1-4][\.\)]/.test(cl)) {
        if (cur) list.push(cur);
        cur = { qKey: qm[1].trim(), shiftPattern: '', repeatRaw: '' };
      } else if (sm && cur) {
        cur.shiftPattern = sm[1].trim();
      } else if (rm && cur) {
        cur.repeatRaw = rm[1].trim();
      }
    });
    if (cur) list.push(cur);
    return list;
  }

  const _origAdmParseSP = window.admParseBlock;
  if (typeof _origAdmParseSP === 'function') {
    window.admParseBlock = function() {
      const el = byId('adm-q-block');
      const rawBefore = el ? String(el.value || '') : '';
      const prevLen = (typeof admTempQs !== 'undefined') ? admTempQs.length : 0;
      const metaList = extractShiftMeta(rawBefore);

      const res = _origAdmParseSP.apply(this, arguments);

      if (typeof admTempQs !== 'undefined' && admTempQs.length > prevLen && metaList.length) {
        const added = admTempQs.slice(prevLen);
        added.forEach((q, i) => {
          const qText = String(q.q_en || '').trim();
          const m = metaList.find(x => x.qKey && qText && (x.qKey === qText || qText.includes(x.qKey.slice(0, 40)))) || metaList[i];
          if (m) {
            if (m.shiftPattern && !getShiftText(q)) q.shiftPattern = m.shiftPattern;
            if (m.repeatRaw !== '' && m.repeatRaw !== undefined && !getRepeatText(q)) q.repeatCount = String(m.repeatRaw).trim();
          }
        });
        if (window.renderAdmQPreview) window.renderAdmQPreview();
      }
      return res;
    };
  }

  // Admin Preview mein Shift Pattern aur Repeat Count dikhana & edit karne ka option
  function decorateAdminPreviewSP() {
    const box = byId('adm-q-preview');
    if (!box || typeof admTempQs === 'undefined') return;
    [...box.children].forEach(card => {
      if (card.tagName !== 'DIV' || card.querySelector('[data-sp-adm="1"]')) return;
      const delBtn = card.querySelector('button[onclick*="admTempQs.splice"]');
      const m = delBtn && (delBtn.getAttribute('onclick') || '').match(/admTempQs\.splice\((\d+)/);
      if (!m) return;
      const idx = parseInt(m[1]);
      const q = admTempQs[idx];
      if (!q) return;
      card.insertAdjacentHTML('beforeend', `
        <div data-sp-adm="1" class="grid grid-cols-2 gap-1 pt-1">
          <input type="text" value="${esc(getShiftText(q))}" oninput="admTempQs[${idx}].shiftPattern=this.value" placeholder="🎯 Shift Pattern (e.g. CGL 14 Sep S-1)" class="px-2 py-1 rounded-lg border border-indigo-200 bg-indigo-50/60 text-[10px] text-indigo-950">
          <input type="text" value="${esc(q.repeatCount ?? q.repeat ?? '')}" oninput="admTempQs[${idx}].repeatCount=this.value" placeholder="🔁 Repeat Shifts (e.g. 5)" class="px-2 py-1 rounded-lg border border-rose-200 bg-rose-50/60 text-[10px] text-rose-950">
        </div>
      `);
    });
  }

  const _origPrevSP = window.renderAdmQPreview;
  if (typeof _origPrevSP === 'function') {
    window.renderAdmQPreview = function() {
      _origPrevSP.apply(this, arguments);
      decorateAdminPreviewSP();
    };
  }

  // =========================================================================
  // 2. SOLUTIONS SCREEN: SHIFT PATTERN & REPEAT COUNT BADGES DIKHANA
  // =========================================================================
  function injectShiftBadgesInContainer(container) {
    if (!container || typeof activeQuestions === 'undefined' || !Array.isArray(activeQuestions)) return;
    const cards = [...container.children].filter(el => el.tagName === 'DIV' && el.querySelector('.ef-rich, .ssc-sol-rich'));
    cards.forEach(card => {
      if (card.querySelector('[data-ssc-shift-box="1"]')) return;
      const qMatch = (card.innerText || '').match(/\bQ(\d+)\./);
      if (!qMatch) return;
      const idx = parseInt(qMatch[1]) - 1;
      const q = activeQuestions[idx];
      if (!q) return;

      const shiftTxt = getShiftText(q);
      const repTxt = getRepeatText(q);
      if (!shiftTxt && !repTxt) return;

      const stripHtml = `
        <div data-ssc-shift-box="1" class="flex flex-wrap items-center gap-1.5 bg-gradient-to-r from-indigo-50 via-purple-50 to-rose-50 border border-indigo-200 rounded-xl px-2.5 py-2">
          ${shiftTxt ? `<span class="inline-flex items-center gap-1 text-[11px] font-extrabold text-indigo-900 bg-white border border-indigo-200 px-2.5 py-0.5 rounded-lg shadow-sm">🎯 Pattern: ${esc(shiftTxt)}</span>` : ''}
          ${repTxt ? `<span class="inline-flex items-center gap-1 text-[11px] font-extrabold text-rose-700 bg-rose-100/80 border border-rose-200 px-2.5 py-0.5 rounded-lg">🔁 ${esc(repTxt)}</span>` : ''}
        </div>`;

      // Insert cleanly right after header row (1st child)
      if (card.firstElementChild) card.firstElementChild.insertAdjacentHTML('afterend', stripHtml);
      else card.insertAdjacentHTML('afterbegin', stripHtml);
    });
  }

  const _origEfSol = window.efRenderSolutions;
  if (typeof _origEfSol === 'function') {
    window.efRenderSolutions = function() {
      _origEfSol.apply(this, arguments);
      injectShiftBadgesInContainer(byId('ef-res-body'));
    };
  }

  const _origRwaSol = window.openRwaSolutions;
  if (typeof _origRwaSol === 'function') {
    window.openRwaSolutions = function() {
      _origRwaSol.apply(this, arguments);
      injectShiftBadgesInContainer(byId('quiz-body'));
    };
  }
})();
