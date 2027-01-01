// =========================================================================
// BUNDLE #2: sectional_mock.js + shift_pattern_pro.js + single_device.js
// =========================================================================

// --- 1. sectional_mock.js ---
;(function() {
  const byId = id => document.getElementById(id);
  const val = id => (byId(id) ? byId(id).value.trim() : '');
  const esc = s => String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');

  const EXTRA_SUBS = ["English", "Hindi", "Current Affairs"];
  function getAllFolderSubjects() {
    const base = (typeof SUBJECTS !== 'undefined' && Array.isArray(SUBJECTS)) ? SUBJECTS : [];
    const merged = [...base];
    EXTRA_SUBS.forEach(s => { if (!merged.includes(s)) merged.push(s); });
    return merged;
  }

  function matchSub(a, b) {
    if (!a || !b) return false;
    const x = String(a).toLowerCase().trim();
    const y = String(b).toLowerCase().trim();
    if (x === y) return true;
    if (x.startsWith('math') && y.startsWith('math')) return true;
    if ((x.includes('general awareness') || x === 'gs' || x.includes('general studies')) &&
        (y.includes('general awareness') || y === 'gs' || y.includes('general studies'))) return true;
    return false;
  }

  // =========================================================================
  // 1. ADMIN QUIZ BUILDER: SUBJECT FOLDER SELECTOR ADD KAREIN
  // =========================================================================
  function injectAdminSubjectSelector() {
    const tagSel = byId('adm-t-tag');
    if (tagSel && ![...tagSel.options].some(o => o.value === 'Sectional Subject Mock')) {
      tagSel.insertAdjacentHTML('beforeend', `<option value="Sectional Subject Mock">Sectional Subject Mock</option>`);
    }

    const batchSel = byId('adm-t-batch');
    if (batchSel && !byId('adm-t-sec-sub')) {
      const subs = getAllFolderSubjects();
      batchSel.insertAdjacentHTML('afterend', `
        <div class="bg-indigo-50 border border-indigo-200 rounded-xl p-2 space-y-1">
          <label class="block text-[10px] font-extrabold text-[#2740a8]">📂 Subject Folder (Free PDF / Paid Batch Subject mein dikhane ke liye):</label>
          <select id="adm-t-sec-sub" class="w-full bg-white border border-indigo-200 rounded-lg p-2 text-xs font-bold text-slate-800">
            <option value="">-- Normal Mock (Subject Folder mein nahi) --</option>
            ${subs.map(s => `<option value="${esc(s)}">📁 ${esc(s)}</option>`).join('')}
          </select>
          <p class="text-[10px] text-slate-600 leading-snug">
            • <b>Batch = Free for All</b> + Subject chunein → <b>Free PDF</b> folder mein dikhega.<br>
            • <b>Batch = Paid Batch</b> + Subject chunein → <b>Batch Content → Subject (Paid PDF)</b> mein dikhega.
          </p>
        </div>
      `);
    }
  }
  injectAdminSubjectSelector();

  const _origPublishTest = window.admPublishTest;
  if (typeof _origPublishTest === 'function') {
    window.admPublishTest = async function() {
      const subFolder = val('adm-t-sec-sub');
      const origCollection = db.collection.bind(db);
      db.collection = function(colName) {
        const colRef = origCollection(colName);
        if (colName !== 'tests') return colRef;
        return new Proxy(colRef, {
          get(target, prop) {
            if (prop === 'add') {
              return function(data) {
                if (data && typeof data === 'object') data.subjectFolder = subFolder || '';
                return target.add(data);
              };
            }
            if (prop === 'doc') {
              return function(docId) {
                const docRef = target.doc(docId);
                return new Proxy(docRef, {
                  get(dTarget, dProp) {
                    if (dProp === 'update') {
                      return function(data) {
                        if (data && typeof data === 'object') data.subjectFolder = subFolder || '';
                        return dTarget.update(data);
                      };
                    }
                    const v = dTarget[dProp];
                    return typeof v === 'function' ? v.bind(dTarget) : v;
                  }
                });
              };
            }
            const v = target[prop];
            return typeof v === 'function' ? v.bind(target) : v;
          }
        });
      };
      try {
        return await _origPublishTest.apply(this, arguments);
      } finally {
        db.collection = origCollection;
      }
    };
  }

  const _origEditTest = window.admEditTest;
  if (typeof _origEditTest === 'function') {
    window.admEditTest = function(id) {
      injectAdminSubjectSelector();
      _origEditTest.apply(this, arguments);
      const d = (typeof liveTests !== 'undefined') ? liveTests.find(x => x.id === id) : null;
      if (byId('adm-t-sec-sub')) byId('adm-t-sec-sub').value = (d && d.subjectFolder) ? d.subjectFolder : '';
    };
  }

  const _origCancelEdit = window.cancelEdit;
  if (typeof _origCancelEdit === 'function') {
    window.cancelEdit = function(type) {
      _origCancelEdit.apply(this, arguments);
      if (type === 'test' && byId('adm-t-sec-sub')) byId('adm-t-sec-sub').value = '';
    };
  }

  // =========================================================================
  // 2. FREE PDF FOLDER: SUBJECT-WISE PDFs + FREE SECTIONAL MOCK TESTS
  // =========================================================================
  let freeTypeFilter = 'all';

  window.setFreeFolderType = function(type, sub) {
    freeTypeFilter = type || 'all';
    window.openFreePdfs(sub || 'All', true);
  };

  window.openFreePdfs = function(sub = 'All', upd = false) {
    if (!upd) freeTypeFilter = 'all';

    const allSubs = getAllFolderSubjects();
    const pills = ['All', ...allSubs].map(s =>
      `<button type="button" onclick="openFreePdfs('${esc(s)}',true)" class="px-3 py-1 rounded-full text-[11px] font-bold shrink-0 ${s===sub?'bg-emerald-600 text-white shadow-sm':'bg-white border text-slate-700'}">${esc(s)}</button>`
    ).join('');

    const pdfItems = (typeof liveFreePdfs !== 'undefined' ? liveFreePdfs : []).filter(m =>
      (m.category === 'free_pdf' || !m.category) && (sub === 'All' || matchSub(m.subject, sub))
    );

    const mockItems = (typeof liveTests !== 'undefined' ? liveTests : []).filter(t =>
      (!t.batchId || t.batchId === 'FREE') &&
      t.subjectFolder &&
      (sub === 'All' || matchSub(t.subjectFolder, sub))
    );

    const typeBar = `
      <div class="grid grid-cols-3 gap-1.5 pt-0.5">
        <button type="button" onclick="setFreeFolderType('all','${esc(sub)}')" class="py-1.5 rounded-xl text-[11px] font-extrabold border ${freeTypeFilter==='all'?'bg-slate-900 text-white border-slate-900':'bg-white text-slate-700 border-slate-200'}">All (${pdfItems.length + mockItems.length})</button>
        <button type="button" onclick="setFreeFolderType('pdf','${esc(sub)}')" class="py-1.5 rounded-xl text-[11px] font-extrabold border ${freeTypeFilter==='pdf'?'bg-emerald-600 text-white border-emerald-600':'bg-white text-slate-700 border-slate-200'}">📄 PDFs (${pdfItems.length})</button>
        <button type="button" onclick="setFreeFolderType('mock','${esc(sub)}')" class="py-1.5 rounded-xl text-[11px] font-extrabold border ${freeTypeFilter==='mock'?'bg-[#3b5bdb] text-white border-[#3b5bdb]':'bg-white text-slate-700 border-slate-200'}">📝 Mocks (${mockItems.length})</button>
      </div>`;

    let mockHtml = '';
    if (freeTypeFilter !== 'pdf' && mockItems.length) {
      mockHtml = `
        <div class="space-y-2 pt-1">
          <p class="text-[11px] font-extrabold text-[#2740a8] px-0.5">📝 Subject Sectional Mock Tests (${mockItems.length})</p>
          ${mockItems.map(t => `
            <div class="bg-white p-3.5 border border-indigo-200 rounded-xl flex justify-between items-center gap-2.5 shadow-sm">
              <div class="flex items-center gap-2.5 min-w-0">
                <div class="w-11 h-11 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-center shrink-0 text-lg">📝</div>
                <div class="min-w-0">
                  <span class="text-[10px] font-extrabold bg-indigo-50 text-[#2740a8] px-2 py-0.5 rounded-full">FREE MOCK • ${esc(t.subjectFolder)}</span>
                  <p class="font-bold text-xs text-slate-900 mt-1 truncate">${esc(t.title)}</p>
                  <p class="text-[10px] text-slate-500">${(t.questions || []).length} Qs • ${t.mins || 30} Mins</p>
                </div>
              </div>
              <button type="button" onclick="startTestById('${t.id}')" class="bg-[#3b5bdb] text-white text-[11px] font-extrabold px-3.5 py-2 rounded-xl shrink-0 shadow-sm">Start</button>
            </div>`).join('')}
        </div>`;
    }

    let pdfHtml = '';
    if (freeTypeFilter !== 'mock' && pdfItems.length) {
      pdfHtml = `
        <div class="space-y-2 pt-1">
          <p class="text-[11px] font-extrabold text-emerald-800 px-0.5">📄 Free PDF Notes (${pdfItems.length})</p>
          ${pdfItems.map(m => `
            <div class="bg-white p-3.5 border rounded-xl flex justify-between items-center gap-2.5 shadow-sm">
              <div class="flex items-center gap-2.5 min-w-0">
                ${typeof pdfThumbHtml === 'function' ? pdfThumbHtml(m) : ''}
                <div class="min-w-0">
                  <span class="text-[10px] font-bold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full">FREE • ${esc(m.subject)}</span>
                  <p class="font-bold text-xs mt-1 truncate">${esc(m.title)}</p>
                </div>
              </div>
              <button type="button" onclick="openPdfItem(false,'${m.id}')" class="bg-emerald-600 text-white text-[11px] font-bold px-3 py-1.5 rounded-lg shrink-0">Open PDF</button>
            </div>`).join('')}
        </div>`;
    }

    const emptyMsg = (!mockHtml && !pdfHtml)
      ? `<div class="bg-white p-6 rounded-xl border text-xs text-slate-500 text-center">Is subject mein abhi koi Free PDF ya Sectional Mock nahi hai.</div>`
      : '';

    const fh = `<div class="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">${pills}</div>${typeBar}${mockHtml}${pdfHtml}${emptyMsg}`;
    if (upd) {
      byId('list-modal-body').innerHTML = fh;
      if (byId('list-modal-scroll')) byId('list-modal-scroll').scrollTop = 0;
      if (window.lucide) lucide.createIcons();
    } else if (typeof openFreshPage === 'function') {
      openFreshPage("Free PDF & Subject Mocks", fh);
    }
  };

  // =========================================================================
  // 3. PAID BATCH SUBJECT FOLDER: PAID SECTIONAL MOCKS + VIDEOS + PAID PDFs
  // =========================================================================
  const _origOpenCourseModal = window.openCourseModal;
  if (typeof _origOpenCourseModal === 'function') {
    window.openCourseModal = function(id, tab = 'details', upd = false) {
      _origOpenCourseModal.apply(this, arguments);
      if (tab === 'content' && byId('cm-scroll')) {
        const btns = byId('cm-scroll').querySelectorAll('button[onclick*="openBatchSubject"]');
        btns.forEach(btn => {
          const m = (btn.getAttribute('onclick') || '').match(/openBatchSubject\('([^']+)','([^']+)'\)/);
          if (!m) return;
          const bid = m[1], sub = m[2];
          const mockCnt = (typeof liveTests !== 'undefined' ? liveTests : []).filter(t => t.batchId === bid && matchSub(t.subjectFolder, sub)).length;
          if (mockCnt > 0) {
            const pCount = btn.querySelectorAll('p')[1];
            if (pCount && !pCount.innerText.includes('Mock')) {
              pCount.innerText += ` • ${mockCnt} ${mockCnt === 1 ? 'Mock' : 'Mocks'}`;
            }
          }
        });
      }
    };
  }

  window.openBatchSubject = function(id, sub) {
    if (typeof hasBatchAccess === 'function' && !hasBatchAccess(id)) return;

    const mocks = (typeof liveTests !== 'undefined' ? liveTests : []).filter(t => t.batchId === id && matchSub(t.subjectFolder, sub));
    const vids = (typeof liveClasses !== 'undefined' ? liveClasses : []).filter(c => c.batchId === id && matchSub(c.subject, sub));
    const pdfs = (typeof livePaidPdfs !== 'undefined' ? livePaidPdfs : []).filter(m => m.batchId === id && matchSub(m.subject, sub));

    let h = '';
    if (mocks.length) {
      h += `<div class="space-y-2"><p class="text-[11px] font-extrabold text-[#2740a8] px-0.5">📝 Sectional Subject Mock Tests (${mocks.length})</p>` +
        mocks.map(t => `
          <div class="bg-white p-3.5 border border-indigo-200 rounded-xl flex justify-between items-center gap-2.5 shadow-sm">
            <div class="flex items-center gap-2.5 min-w-0">
              <div class="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-center shrink-0">📝</div>
              <div class="min-w-0">
                <span class="text-[9px] font-extrabold bg-indigo-100 text-[#2740a8] px-1.5 py-0.5 rounded">SECTIONAL MOCK</span>
                <p class="font-bold text-xs text-slate-900 mt-0.5 truncate">${esc(t.title)}</p>
                <p class="text-[10px] text-slate-500">${(t.questions || []).length} Qs • ${t.mins || 30} Mins</p>
              </div>
            </div>
            <button type="button" onclick="startTestById('${t.id}')" class="bg-[#3b5bdb] text-white text-[11px] font-extrabold px-3.5 py-2 rounded-lg shrink-0">Start</button>
          </div>`).join('') + `</div>`;
    }

    if (vids.length) {
      h += `<div class="space-y-2 pt-1"><p class="text-[11px] font-extrabold text-slate-700 px-0.5">🎥 Video Lectures (${vids.length})</p>` +
        vids.map(c => `<div class="bg-white p-3.5 border rounded-xl flex justify-between items-center"><div><p class="font-bold text-xs">🎥 ${esc(c.title)}</p><p class="text-[10px] text-slate-500">${esc(c.teacher || '')}</p></div><div class="flex gap-1.5"><button type="button" onclick="openVideo('${c.id}')" class="bg-[#3b5bdb] text-white text-[11px] font-bold px-3 py-1.5 rounded-lg">Watch</button>${c.downloadable !== false ? `<button type="button" onclick="downloadVideo('${c.id}')" class="bg-slate-800 text-white text-[11px] font-bold px-2.5 py-1.5 rounded-lg">⬇</button>` : ''}</div></div>`).join('') + `</div>`;
    }

    if (pdfs.length) {
      h += `<div class="space-y-2 pt-1"><p class="text-[11px] font-extrabold text-orange-800 px-0.5">🔒 Paid PDF Notes (${pdfs.length})</p>` +
        pdfs.map(m => `<div class="bg-white p-3.5 border rounded-xl flex justify-between items-center gap-2.5"><div class="flex items-center gap-2.5 min-w-0">${typeof pdfThumbHtml === 'function' ? pdfThumbHtml(m) : ''}<div class="min-w-0"><span class="text-[9px] font-bold bg-orange-100 text-orange-700 px-1.5 py-0.5 rounded">PAID PDF</span><p class="font-bold text-xs mt-0.5 truncate">${esc(m.title)}</p></div></div><button type="button" onclick="openPdfItem(true,'${m.id}')" class="bg-emerald-600 text-white text-[11px] font-bold px-3 py-1.5 rounded-lg shrink-0">Read PDF</button></div>`).join('') + `</div>`;
    }

    if (!h) h = `<div class="bg-white p-6 rounded-xl border text-xs text-slate-400 text-center">${esc(sub)} mein abhi koi Video, Paid PDF ya Sectional Mock nahi hai.</div>`;
    if (typeof openFreshPage === 'function') openFreshPage(sub, h);
  };
})();

// --- 2. shift_pattern_pro.js ---
;(function() {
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

  function extractShiftMeta(rawInput) {
    const raw = String(rawInput || '').trim();
    const list = [];
    if (!raw) return list;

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
      if (card.firstElementChild) card.firstElementChild.insertAdjacentHTML('afterend', stripHtml);
      else card.insertAdjacentHTML('afterbegin', stripHtml);
    });
  }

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

  function wrapFn(name, wrapperFactory) {
    const fn = window[name];
    if (typeof fn === 'function' && !fn._spWrapped) {
      const wrapped = wrapperFactory(fn);
      wrapped._spWrapped = true;
      window[name] = wrapped;
    }
  }

  function installAllShiftHooks() {
    wrapFn('admParseBlock', orig => function() {
      const el = byId('adm-q-block');
      const rawBefore = el ? String(el.value || '') : '';
      const prevLen = (typeof admTempQs !== 'undefined') ? admTempQs.length : 0;
      const metaList = extractShiftMeta(rawBefore);
      const res = orig.apply(this, arguments);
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
    });

    wrapFn('renderAdmQPreview', orig => function() {
      const r = orig.apply(this, arguments);
      decorateAdminPreviewSP();
      return r;
    });

    wrapFn('efRenderSolutions', orig => function() {
      const r = orig.apply(this, arguments);
      injectShiftBadgesInContainer(byId('ef-res-body'));
      return r;
    });

    wrapFn('openRwaSolutions', orig => function() {
      const r = orig.apply(this, arguments);
      injectShiftBadgesInContainer(byId('quiz-body'));
      return r;
    });

    wrapFn('sscOpenSolutionsPro', orig => function() {
      const r = orig.apply(this, arguments);
      injectShiftBadgesInContainer(byId('quiz-body'));
      return r;
    });
  }

  installAllShiftHooks();
  window.addEventListener('load', () => {
    installAllShiftHooks();
    setTimeout(installAllShiftHooks, 1000);
  });
})();

// --- 3. single_device.js ---
;(function() {
  if (typeof auth === 'undefined' || typeof db === 'undefined') return;

  const DEV_KEY = 'ssc_dev_id';
  const TOK_KEY = 'ssc_login_tok';

  function getDeviceId() {
    let id = localStorage.getItem(DEV_KEY);
    if (!id) {
      id = 'dev_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
      localStorage.setItem(DEV_KEY, id);
    }
    return id;
  }

  function makeNewToken() {
    return getDeviceId() + '_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
  }

  let sessionUnsub = null;
  let handledUid = null;
  let isClaiming = false;
  let forceClaimOnNextLogin = false;

  ['gateSignIn', 'verifyLoginOtp', 'verifyAndRegister', 'sendEmailOtp'].forEach(fnName => {
    const orig = window[fnName];
    if (typeof orig !== 'function') return;
    window[fnName] = async function() {
      forceClaimOnNextLogin = true;
      try {
        return await orig.apply(this, arguments);
      } finally {
        if (!auth.currentUser) forceClaimOnNextLogin = false;
      }
    };
  });

  function closeAllActiveScreens() {
    try { if (typeof quizTimerInterval !== 'undefined') clearInterval(quizTimerInterval); } catch (_) {}
    ['efResultOverlay', 'efSubmitOverlay', 'efSubmittedOverlay'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.style.display = 'none';
    });
    ['quizModal', 'pdfViewerModal', 'courseModal', 'listModal', 'adminModal', 'rzpModal', 'editProfileModal', 'sideDrawer', 'testTermsModal', 'testStartModal', 'rwaPaletteDrawer', 'rwaSubmitSummary', 'rwaSubmittedSheet'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.classList.add('hidden');
    });
    try { if (typeof backStack !== 'undefined') backStack = []; } catch (_) {}
  }

  async function forceRemoteLogout() {
    if (sessionUnsub) { sessionUnsub(); sessionUnsub = null; }
    handledUid = null;
    forceClaimOnNextLogin = false;
    isClaiming = false;

    localStorage.removeItem('ssc_logged_in');
    localStorage.removeItem(TOK_KEY);
    document.documentElement.classList.remove('ssc-authed');

    closeAllActiveScreens();
    const gate = document.getElementById('auth-gate');
    if (gate) gate.classList.remove('hidden');

    try { await auth.signOut(); } catch (_) {}
    alert("⚠️ Aapki ID kisi dusre phone/device par login ho gayi hai, isliye is device se logout kar diya gaya hai.");
  }

  async function claimAndWatchSession(u) {
    if (!u || handledUid === u.uid) return;
    handledUid = u.uid;
    if (sessionUnsub) { sessionUnsub(); sessionUnsub = null; }

    let localTok = localStorage.getItem(TOK_KEY);

    if (forceClaimOnNextLogin) {
      forceClaimOnNextLogin = false;
      isClaiming = true;
      localTok = makeNewToken();
      localStorage.setItem(TOK_KEY, localTok);
      try {
        await db.collection('users').doc(u.uid).set({
          activeSessionId: localTok,
          activeDeviceAt: Date.now()
        }, { merge: true });
      } catch (_) {}
      isClaiming = false;
    }

    sessionUnsub = db.collection('users').doc(u.uid).onSnapshot(async snap => {
      if (!auth.currentUser || auth.currentUser.uid !== u.uid) return;
      if (isClaiming || snap.metadata.hasPendingWrites) return;

      const data = snap.exists ? (snap.data() || {}) : {};
      const remoteTok = data.activeSessionId || '';
      localTok = localStorage.getItem(TOK_KEY);

      if (!remoteTok) {
        isClaiming = true;
        localTok = localTok || makeNewToken();
        localStorage.setItem(TOK_KEY, localTok);
        try {
          await db.collection('users').doc(u.uid).set({
            activeSessionId: localTok,
            activeDeviceAt: Date.now()
          }, { merge: true });
        } catch (_) {}
        isClaiming = false;
        return;
      }

      if (!localTok || remoteTok !== localTok) {
        forceRemoteLogout();
      }
    }, () => {});
  }

  auth.onAuthStateChanged(u => {
    if (u) {
      claimAndWatchSession(u);
    } else {
      if (sessionUnsub) { sessionUnsub(); sessionUnsub = null; }
      handledUid = null;
      isClaiming = false;
    }
  });

  if (auth.currentUser) {
    claimAndWatchSession(auth.currentUser);
  }
})();
