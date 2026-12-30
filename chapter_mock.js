(function() {
  const byId = id => document.getElementById(id);
  const val = id => (byId(id) ? byId(id).value.trim() : '');
  const esc = s => String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const escJs = s => String(s || '').replace(/\\/g,'\\\\').replace(/'/g,"\\'");

  const EXTRA_SUBS = ["English", "Hindi", "Current Affairs"];
  function getAllSubjects() {
    const base = (typeof SUBJECTS !== 'undefined' && Array.isArray(SUBJECTS)) ? SUBJECTS : [
      "History","Geography","Polity","Economics","Biology","Physics","Chemistry",
      "Static GK","Computer","Mathematics","Reasoning","General Awareness"
    ];
    const out = [...base];
    EXTRA_SUBS.forEach(s => { if (!out.includes(s)) out.push(s); });
    return out;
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

  function getMedMeta(med) {
    const m = String(med || 'both').toLowerCase();
    if (m === 'hindi') return { key: 'hindi', label: '🇮🇳 Hindi Medium', short: '🇮🇳 Hindi', cls: 'bg-orange-100 text-orange-800 border-orange-200' };
    if (m === 'english') return { key: 'english', label: '🇬🇧 English Medium', short: '🇬🇧 English', cls: 'bg-sky-100 text-sky-800 border-sky-200' };
    return { key: 'both', label: '🌐 Hindi + English', short: '🌐 Both', cls: 'bg-slate-100 text-slate-700 border-slate-200' };
  }

  // =========================================================================
  // 1. ADMIN QUIZ BUILDER: CHAPTER-WISE MOCK (BATCH + SUBJECT + MEDIUM)
  // =========================================================================
  function injectAdminChapterFields() {
    const batchSel = byId('adm-t-batch');
    if (!batchSel || byId('adm-cw-box')) return;
    const subs = getAllSubjects();
    const anchor = (byId('adm-t-sec-sub') && byId('adm-t-sec-sub').closest('div.rounded-xl')) || batchSel;

    anchor.insertAdjacentHTML('afterend', `
      <div id="adm-cw-box" class="bg-purple-50 border border-purple-200 rounded-xl p-2.5 space-y-2">
        <div class="flex items-center justify-between gap-2">
          <label class="text-[11px] font-extrabold text-purple-950">📖 Paid Batch Chapter-Wise Mock?</label>
          <select id="adm-cw-enable" onchange="toggleChapterMockBox()" class="bg-white border border-purple-300 rounded-lg px-2 py-1 text-[11px] font-extrabold text-purple-900">
            <option value="no">No (Normal Test)</option>
            <option value="yes">✅ Yes (Chapter-Wise Mock)</option>
          </select>
        </div>
        <div id="adm-cw-fields" class="hidden space-y-1.5 pt-1 border-t border-purple-200">
          <div class="grid grid-cols-2 gap-1.5">
            <select id="adm-cw-sub" class="bg-white border border-purple-300 rounded-lg p-2 text-xs font-bold text-slate-800">
              ${subs.map(s => `<option value="${esc(s)}">📚 ${esc(s)}</option>`).join('')}
            </select>
            <select id="adm-cw-med" class="bg-white border border-purple-300 rounded-lg p-2 text-xs font-bold text-slate-800">
              <option value="hindi">🇮🇳 Hindi Medium</option>
              <option value="english">🇬🇧 English Medium</option>
              <option value="both">🌐 Both Medium</option>
            </select>
          </div>
          <input id="adm-cw-chap" type="text" placeholder="Chapter Name (e.g. Ch 1: सिंधु घाटी सभ्यता / Percentage)" class="w-full bg-white border border-purple-300 rounded-lg p-2 text-xs">
          <p class="text-[10px] text-purple-800 font-semibold">👆 Upar Batch dropdown mein apna <b>Paid Batch</b> chunein — ye test seedha us Batch ke <b>📝 Chapter Mock</b> section mein dikhega.</p>
        </div>
      </div>
    `);
  }
  injectAdminChapterFields();

  window.toggleChapterMockBox = function() {
    const isYes = val('adm-cw-enable') === 'yes';
    const fields = byId('adm-cw-fields');
    if (fields) fields.classList.toggle('hidden', !isYes);
    if (isYes && byId('adm-t-dest') && byId('adm-t-dest').value !== 'batch') {
      byId('adm-t-dest').value = 'batch';
      if (window.syncDestFolders) window.syncDestFolders();
    }
  };

  // Hook admPublishTest safely to store chapter-wise fields
  const _origPublishCW = window.admPublishTest;
  if (typeof _origPublishCW === 'function') {
    window.admPublishTest = async function() {
      injectAdminChapterFields();
      const isCW = val('adm-cw-enable') === 'yes';
      const cwSub = isCW ? val('adm-cw-sub') : '';
      const cwMed = isCW ? (val('adm-cw-med') || 'hindi') : '';
      const cwChap = isCW ? val('adm-cw-chap') : '';

      const origCollection = db.collection.bind(db);
      db.collection = function(colName) {
        const colRef = origCollection(colName);
        if (colName !== 'tests') return colRef;
        return new Proxy(colRef, {
          get(target, prop) {
            if (prop === 'add') {
              return function(data) {
                if (data && typeof data === 'object') {
                  data.isChapterWise = isCW;
                  data.chapterSubject = cwSub;
                  data.chapterMedium = cwMed;
                  data.chapterName = cwChap;
                }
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
                        if (data && typeof data === 'object') {
                          data.isChapterWise = isCW;
                          data.chapterSubject = cwSub;
                          data.chapterMedium = cwMed;
                          data.chapterName = cwChap;
                        }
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
        return await _origPublishCW.apply(this, arguments);
      } finally {
        db.collection = origCollection;
      }
    };
  }

  const _origEditTestCW = window.admEditTest;
  if (typeof _origEditTestCW === 'function') {
    window.admEditTest = function(id) {
      injectAdminChapterFields();
      _origEditTestCW.apply(this, arguments);
      const d = (typeof liveTests !== 'undefined') ? liveTests.find(x => x.id === id) : null;
      const isCW = !!(d && d.isChapterWise);
      if (byId('adm-cw-enable')) byId('adm-cw-enable').value = isCW ? 'yes' : 'no';
      if (byId('adm-cw-sub') && d && d.chapterSubject) byId('adm-cw-sub').value = d.chapterSubject;
      if (byId('adm-cw-med') && d && d.chapterMedium) byId('adm-cw-med').value = d.chapterMedium;
      if (byId('adm-cw-chap')) byId('adm-cw-chap').value = (d && d.chapterName) ? d.chapterName : '';
      window.toggleChapterMockBox();
    };
  }

  const _origCancelCW = window.cancelEdit;
  if (typeof _origCancelCW === 'function') {
    window.cancelEdit = function(type) {
      _origCancelCW.apply(this, arguments);
      if (type === 'test') {
        if (byId('adm-cw-enable')) byId('adm-cw-enable').value = 'no';
        if (byId('adm-cw-chap')) byId('adm-cw-chap').value = '';
        window.toggleChapterMockBox();
      }
    };
  }

  const _origRenderTestsListCW = window.renderAdmTestsList;
  if (typeof _origRenderTestsListCW === 'function') {
    window.renderAdmTestsList = function() {
      _origRenderTestsListCW.apply(this, arguments);
      const box = byId('adm-list-tests');
      if (!box || typeof liveTests === 'undefined') return;
      box.querySelectorAll('button[onclick*="admEditTest("]').forEach(btn => {
        const m = (btn.getAttribute('onclick') || '').match(/admEditTest\('([^']+)'\)/);
        if (!m) return;
        const t = liveTests.find(x => x.id === m[1]);
        if (!t || !t.isChapterWise) return;
        const card = btn.closest('div.bg-white');
        const infoDiv = card ? card.firstElementChild : null;
        if (infoDiv && !infoDiv.querySelector('[data-cw-adm-badge]')) {
          const mm = getMedMeta(t.chapterMedium);
          infoDiv.insertAdjacentHTML('afterbegin', `<span data-cw-adm-badge="1" class="text-[9px] font-extrabold bg-purple-100 text-purple-800 px-1.5 py-0.5 rounded mr-1">📖 ${esc(t.chapterSubject || 'Chapter')} • ${mm.short}</span>`);
        }
      });
    };
  }

  // =========================================================================
  // 2. STUDENT VIEW: PAID BATCH MEIN "CHAPTER MOCK" SECTION (ALL SUBJECTS + MEDIUM)
  // =========================================================================
  let cwBatchId = null;
  let cwMedFilter = 'all';   // 'all' | 'hindi' | 'english'
  let cwSubFilter = 'All';   // 'All' | subject name

  function getBatchChapterMocks(batchId) {
    return (typeof liveTests !== 'undefined' ? liveTests : []).filter(t => t.batchId === batchId && !!t.isChapterWise);
  }

  window.setChapterMockFilter = function(med, sub) {
    if (med !== undefined && med !== null) cwMedFilter = med;
    if (sub !== undefined && sub !== null) cwSubFilter = sub;
    if (cwBatchId) renderChapterMocksSection(cwBatchId);
  };

  function renderChapterMocksSection(batchId) {
    cwBatchId = batchId;
    const scroll = byId('cm-scroll');
    if (!scroll) return;
    const unlocked = typeof hasBatchAccess === 'function' ? hasBatchAccess(batchId) : false;

    if (!unlocked) {
      scroll.innerHTML = `
        <div class="bg-white p-5 rounded-2xl border border-amber-200 text-center space-y-2">
          <p class="font-bold text-sm">🔒 Paid Chapter-Wise Mocks Locked Hain</p>
          <p class="text-xs text-slate-500">Niche <b>Buy Now</b> par click karke batch unlock karein — sabhi subjects ke Hindi aur English Medium Chapter-Wise Mocks khul jayenge.</p>
        </div>`;
      scroll.scrollTop = 0;
      return;
    }

    const allMocks = getBatchChapterMocks(batchId);
    const allSubs = getAllSubjects();

    // Filter by medium first so subject counts reflect selected medium
    const medMocks = allMocks.filter(t => {
      const m = String(t.chapterMedium || 'both').toLowerCase();
      return cwMedFilter === 'all' || m === cwMedFilter || m === 'both';
    });

    const cntAll = allMocks.length;
    const cntHi = allMocks.filter(t => { const m = String(t.chapterMedium || 'both').toLowerCase(); return m === 'hindi' || m === 'both'; }).length;
    const cntEn = allMocks.filter(t => { const m = String(t.chapterMedium || 'both').toLowerCase(); return m === 'english' || m === 'both'; }).length;

    const finalList = cwSubFilter === 'All'
      ? medMocks
      : medMocks.filter(t => matchSub(t.chapterSubject || t.subject || t.subjectFolder, cwSubFilter));

    const medBar = `
      <div class="bg-white border border-slate-200 rounded-2xl p-2.5 space-y-2 shadow-sm">
        <p class="text-[11px] font-extrabold text-slate-700">🌐 Medium Chunein (Chapter-Wise Mock):</p>
        <div class="grid grid-cols-3 gap-1.5">
          <button type="button" onclick="setChapterMockFilter('all', null)" class="py-2 rounded-xl text-[11px] font-extrabold ${cwMedFilter==='all'?'bg-slate-900 text-white shadow':'bg-slate-100 text-slate-700'}">All (${cntAll})</button>
          <button type="button" onclick="setChapterMockFilter('hindi', null)" class="py-2 rounded-xl text-[11px] font-extrabold ${cwMedFilter==='hindi'?'bg-orange-500 text-white shadow':'bg-orange-50 text-orange-800 border border-orange-200'}">🇮🇳 Hindi (${cntHi})</button>
          <button type="button" onclick="setChapterMockFilter('english', null)" class="py-2 rounded-xl text-[11px] font-extrabold ${cwMedFilter==='english'?'bg-[#3b5bdb] text-white shadow':'bg-sky-50 text-sky-800 border border-sky-200'}">🇬🇧 English (${cntEn})</button>
        </div>
      </div>`;

    const subPills = ['All', ...allSubs].map(s => {
      const cnt = s === 'All' ? medMocks.length : medMocks.filter(t => matchSub(t.chapterSubject || t.subject || t.subjectFolder, s)).length;
      const active = cwSubFilter === s;
      return `<button type="button" onclick="setChapterMockFilter(null, '${escJs(s)}')" class="px-3 py-1.5 rounded-full text-[11px] font-bold shrink-0 border ${active ? 'bg-[#2740a8] text-white border-[#2740a8] shadow-sm' : 'bg-white text-slate-700 border-slate-200'}">${esc(s)} (${cnt})</button>`;
    }).join('');

    const cardsHtml = finalList.length ? finalList.map((t, idx) => {
      const mm = getMedMeta(t.chapterMedium);
      const qLen = (t.questions || []).length;
      const subName = t.chapterSubject || t.subject || 'General';
      return `
        <div class="bg-white rounded-2xl border border-purple-200 p-3.5 shadow-sm space-y-2">
          <div class="flex items-center justify-between gap-1.5 flex-wrap">
            <div class="flex items-center gap-1.5 flex-wrap">
              <span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 border border-purple-200">📖 ${esc(subName)}</span>
              <span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${mm.cls}">${mm.label}</span>
            </div>
            <span class="text-[10px] font-bold text-slate-400">#${idx + 1}</span>
          </div>
          <div class="flex items-center justify-between gap-3">
            <div class="min-w-0 flex-1">
              ${t.chapterName ? `<p class="text-[11px] font-extrabold text-[#2740a8] truncate">${esc(t.chapterName)}</p>` : ''}
              <h4 class="font-extrabold text-sm text-slate-900 leading-snug">${esc(t.title)}</h4>
              <p class="text-[11px] text-slate-500 mt-0.5 font-semibold">${qLen} Qs • ${t.mins || 30} Mins</p>
            </div>
            <button type="button" onclick="startTestById('${t.id}')" class="bg-[#3b5bdb] text-white text-xs font-extrabold px-4 py-2.5 rounded-xl shrink-0 shadow">Start</button>
          </div>
        </div>`;
    }).join('') : `
      <div class="bg-white p-6 rounded-2xl border border-slate-200 text-xs text-slate-500 text-center space-y-1">
        <p class="font-bold text-slate-700">Abhi is filter mein koi Chapter-Wise Mock nahi hai.</p>
        <p class="text-[11px] text-slate-400">Admin Panel → 4. Quiz se is batch ke liye Hindi ya English Medium Chapter-Wise Mock upload karein.</p>
      </div>`;

    scroll.innerHTML = `
      ${medBar}
      <div class="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">${subPills}</div>
      <div class="space-y-2.5">${cardsHtml}</div>
    `;
    scroll.scrollTop = 0;
    if (window.lucide) lucide.createIcons();
  }

  // Wrap openCourseModal to add "Chapter Mock" tab + Content banner
  const _origOpenCourseCW = window.openCourseModal;
  if (typeof _origOpenCourseCW === 'function') {
    window.openCourseModal = function(id, tab = 'details', upd = false) {
      const isChapterTab = (tab === 'chapter');
      _origOpenCourseCW(id, isChapterTab ? 'details' : tab, upd);

      const tabsBar = byId('cm-tabs');
      const scroll = byId('cm-scroll');
      const cwMocks = getBatchChapterMocks(id);

      if (tabsBar && !tabsBar.querySelector('[data-cw-tab="1"]')) {
        tabsBar.className = 'flex gap-2 px-4 py-2.5 bg-white border-b shrink-0 overflow-x-auto no-scrollbar';
        tabsBar.insertAdjacentHTML('beforeend', `
          <button type="button" data-cw-tab="1" onclick="openCourseModal('${id}','chapter',true)" class="px-4 py-1.5 rounded-xl text-xs font-bold shrink-0 ${isChapterTab ? 'bg-[#2740a8] text-white' : 'bg-purple-50 border border-purple-200 text-purple-900'}">
            📝 Chapter Mock${cwMocks.length ? ` (${cwMocks.length})` : ''}
          </button>
        `);
      }

      if (isChapterTab) {
        if (tabsBar) {
          tabsBar.querySelectorAll('button').forEach(b => {
            if (b.dataset.cwTab === '1') b.className = 'px-4 py-1.5 rounded-xl text-xs font-bold shrink-0 bg-[#2740a8] text-white';
            else b.className = 'px-4 py-1.5 rounded-xl text-xs font-bold shrink-0 bg-slate-100 text-slate-700';
          });
        }
        cwMedFilter = 'all';
        cwSubFilter = 'All';
        renderChapterMocksSection(id);
      } else if (tab === 'content' && scroll && typeof hasBatchAccess === 'function' && hasBatchAccess(id)) {
        // Add a crisp quick-access Chapter-Wise Mock card inside Content tab too
        if (!byId('cm-cw-banner')) {
          scroll.insertAdjacentHTML('afterbegin', `
            <div id="cm-cw-banner" onclick="openCourseModal('${id}','chapter',true)" class="bg-gradient-to-r from-purple-50 to-indigo-50 border-2 border-purple-300 rounded-2xl p-3.5 flex items-center justify-between gap-3 cursor-pointer shadow-sm">
              <div class="flex items-center gap-3 min-w-0">
                <div class="w-11 h-11 rounded-xl bg-purple-600 text-white flex items-center justify-center text-lg shrink-0 shadow">📖</div>
                <div class="min-w-0">
                  <h4 class="font-extrabold text-sm text-purple-950">Chapter-Wise Mock Tests</h4>
                  <p class="text-[11px] text-purple-800 font-semibold mt-0.5">${cwMocks.length} Mocks • All Subjects (Hindi &amp; English Medium)</p>
                </div>
              </div>
              <span class="px-3 py-1.5 rounded-xl bg-purple-700 text-white text-[11px] font-extrabold shrink-0">Open ›</span>
            </div>
          `);
        }
        // Hide chapter mocks from bottom loose list in Content tab so there's no clutter
        cwMocks.forEach(t => {
          const btn = scroll.querySelector(`button[onclick*="startTestById('${t.id}')"]`);
          if (btn) { const row = btn.closest('div'); if (row && !row.id) row.style.display = 'none'; }
        });
      }
    };
  }
})();
