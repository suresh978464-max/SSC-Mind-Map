(function() {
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

  // Save subjectFolder safely without breaking any other admPublishTest wrappers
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
  let freeTypeFilter = 'all'; // 'all' | 'pdf' | 'mock'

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
