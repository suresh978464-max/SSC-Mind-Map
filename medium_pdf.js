(function() {
  const byId = id => document.getElementById(id);
  const val = id => (byId(id) ? byId(id).value.trim() : '');

  function getMediumInfo(m) {
    const md = (m && m.medium) ? String(m.medium).toLowerCase() : 'both';
    if (md === 'hindi') return { key: 'hindi', badge: '🇮🇳 Hindi Medium', short: '🇮🇳 Hindi', cls: 'bg-orange-100 text-orange-800 border-orange-200' };
    if (md === 'english') return { key: 'english', badge: '🇬🇧 English Medium', short: '🇬🇧 English', cls: 'bg-sky-100 text-sky-800 border-sky-200' };
    return { key: 'both', badge: '🌐 Hindi + English', short: '🌐 Both', cls: 'bg-slate-100 text-slate-700 border-slate-200' };
  }

  // =========================================================================
  // 1. ADMIN PANEL: UPLOAD PAID PDF MEIN MEDIUM DROPDOWN ADD KAREIN
  // =========================================================================
  function injectPaidPdfMediumField() {
    const subSel = byId('adm-mp-subject');
    if (subSel && !byId('adm-mp-medium')) {
      const grid = subSel.closest('div.grid');
      const target = grid || subSel;
      target.insertAdjacentHTML('afterend', `
        <div class="bg-amber-50/70 border border-amber-200 rounded-xl p-2 space-y-1">
          <label class="block text-[10px] font-extrabold text-amber-900">🌐 PDF Medium Chunein (Alag-Alag Upload ke liye):</label>
          <select id="adm-mp-medium" class="w-full bg-white border border-amber-300 rounded-lg p-2 text-xs font-bold text-slate-800">
            <option value="hindi">🇮🇳 Hindi Medium</option>
            <option value="english">🇬🇧 English Medium</option>
            <option value="both">🌐 Both (Hindi + English)</option>
          </select>
        </div>
      `);
    }
  }
  injectPaidPdfMediumField();

  const _origAddPaidPdf = window.admAddPaidPdf;
  if (typeof _origAddPaidPdf === 'function') {
    window.admAddPaidPdf = async function() {
      injectPaidPdfMediumField();
      const med = val('adm-mp-medium') || 'hindi';
      const origCollection = db.collection.bind(db);
      db.collection = function(colName) {
        const colRef = origCollection(colName);
        if (colName !== 'paid_pdfs') return colRef;
        return new Proxy(colRef, {
          get(target, prop) {
            if (prop === 'add') {
              return function(data) {
                if (data && typeof data === 'object') data.medium = med;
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
                        if (data && typeof data === 'object') data.medium = med;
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
        return await _origAddPaidPdf.apply(this, arguments);
      } finally {
        db.collection = origCollection;
      }
    };
  }

  const _origEditPaidPdf = window.admEditPaidPdf;
  if (typeof _origEditPaidPdf === 'function') {
    window.admEditPaidPdf = function(id) {
      injectPaidPdfMediumField();
      _origEditPaidPdf.apply(this, arguments);
      const d = (typeof livePaidPdfs !== 'undefined') ? livePaidPdfs.find(x => x.id === id) : null;
      if (byId('adm-mp-medium')) byId('adm-mp-medium').value = (d && d.medium) ? d.medium : 'both';
    };
  }

  const _origCancelPaidPdf = window.cancelEdit;
  if (typeof _origCancelPaidPdf === 'function') {
    window.cancelEdit = function(type) {
      _origCancelPaidPdf.apply(this, arguments);
      if (type === 'paidpdf' && byId('adm-mp-medium')) byId('adm-mp-medium').value = 'hindi';
    };
  }

  // Show [Hindi] / [English] tag in Admin Paid PDFs list
  function decorateAdminPaidPdfList() {
    const box = byId('adm-list-paidpdfs');
    if (!box || typeof livePaidPdfs === 'undefined') return;
    box.querySelectorAll('button[onclick*="admEditPaidPdf("]').forEach(btn => {
      const m = (btn.getAttribute('onclick') || '').match(/admEditPaidPdf\('([^']+)'\)/);
      if (!m) return;
      const pdfObj = livePaidPdfs.find(x => x.id === m[1]);
      if (!pdfObj) return;
      const row = btn.closest('div.bg-white');
      const titleEl = row ? row.querySelector('span.truncate') : null;
      if (titleEl && !titleEl.dataset.medTagged) {
        titleEl.dataset.medTagged = '1';
        const info = getMediumInfo(pdfObj);
        titleEl.insertAdjacentHTML('afterbegin', `<span class="inline-block text-[9px] font-extrabold px-1.5 py-0.5 rounded border mr-1 ${info.cls}">${info.short}</span>`);
      }
    });
  }

  const _origRenderPaidPdfs = window.renderAdmPaidPdfs;
  if (typeof _origRenderPaidPdfs === 'function') {
    window.renderAdmPaidPdfs = function() {
      _origRenderPaidPdfs.apply(this, arguments);
      decorateAdminPaidPdfList();
    };
  }

  // =========================================================================
  // 2. STUDENT VIEW: PAID BATCH SUBJECT MEIN HINDI / ENGLISH MEDIUM FILTER
  // =========================================================================
  let activeStudentMedium = 'all'; // 'all' | 'hindi' | 'english'

  window.filterBatchSubjectMedium = function(med) {
    activeStudentMedium = med || 'all';
    const body = byId('list-modal-body');
    if (!body) return;

    // Update filter buttons UI
    ['all', 'hindi', 'english'].forEach(k => {
      const b = byId('ssc-med-btn-' + k);
      if (!b) return;
      if (k === activeStudentMedium) {
        b.className = k === 'hindi'
          ? 'py-2 px-2 rounded-xl text-[11px] font-extrabold bg-orange-500 text-white shadow-sm'
          : (k === 'english' ? 'py-2 px-2 rounded-xl text-[11px] font-extrabold bg-[#3b5bdb] text-white shadow-sm'
          : 'py-2 px-2 rounded-xl text-[11px] font-extrabold bg-slate-900 text-white shadow-sm');
      } else {
        b.className = 'py-2 px-2 rounded-xl text-[11px] font-bold bg-white border border-slate-200 text-slate-700';
      }
    });

    const cards = [...body.querySelectorAll('[data-ssc-pdf-med]')];
    let visibleCount = 0;
    cards.forEach(card => {
      const cm = card.dataset.sscPdfMed || 'both';
      const show = activeStudentMedium === 'all' || cm === activeStudentMedium || cm === 'both';
      card.style.display = show ? '' : 'none';
      if (show) visibleCount++;
    });

    const emptyBox = byId('ssc-med-empty');
    if (emptyBox) {
      if (cards.length > 0 && visibleCount === 0) {
        const lbl = activeStudentMedium === 'hindi' ? 'Hindi Medium' : 'English Medium';
        emptyBox.innerText = `Is subject mein abhi koi ${lbl} PDF upload nahi hui hai.`;
        emptyBox.classList.remove('hidden');
      } else {
        emptyBox.classList.add('hidden');
      }
    }
  };

  const _origOpenBatchSubject = window.openBatchSubject;
  if (typeof _origOpenBatchSubject === 'function') {
    window.openBatchSubject = function(id, sub) {
      _origOpenBatchSubject.apply(this, arguments);
      const body = byId('list-modal-body');
      if (!body || typeof livePaidPdfs === 'undefined') return;

      const pdfBtns = [...body.querySelectorAll('button[onclick*="openPdfItem(true,"]')];
      if (!pdfBtns.length) return;

      let cntAll = 0, cntHi = 0, cntEn = 0;
      pdfBtns.forEach(btn => {
        const m = (btn.getAttribute('onclick') || '').match(/openPdfItem\(true,\s*'([^']+)'\)/);
        if (!m) return;
        const pdfObj = livePaidPdfs.find(x => x.id === m[1]);
        const card = btn.closest('div.bg-white');
        if (!card) return;
        const info = getMediumInfo(pdfObj);
        card.dataset.sscPdfMed = info.key;
        cntAll++;
        if (info.key === 'hindi' || info.key === 'both') cntHi++;
        if (info.key === 'english' || info.key === 'both') cntEn++;

        // Add medium badge beside "PAID PDF"
        const paidTag = card.querySelector('span');
        if (paidTag && !card.querySelector('[data-med-badge]')) {
          paidTag.insertAdjacentHTML('afterend', ` <span data-med-badge="1" class="text-[9px] font-extrabold px-1.5 py-0.5 rounded border ${info.cls}">${info.badge}</span>`);
        }
      });

      if (!byId('ssc-med-filter-bar')) {
        const firstPdfCard = pdfBtns[0].closest('div.bg-white');
        const filterHtml = `
          <div id="ssc-med-filter-bar" class="bg-slate-50 border border-slate-200 rounded-2xl p-2 space-y-1.5">
            <p class="text-[10px] font-extrabold text-slate-600 px-1">🌐 PDF Medium Chunein:</p>
            <div class="grid grid-cols-3 gap-1.5">
              <button id="ssc-med-btn-all" type="button" onclick="filterBatchSubjectMedium('all')">All (${cntAll})</button>
              <button id="ssc-med-btn-hindi" type="button" onclick="filterBatchSubjectMedium('hindi')">🇮🇳 Hindi (${cntHi})</button>
              <button id="ssc-med-btn-english" type="button" onclick="filterBatchSubjectMedium('english')">🇬🇧 English (${cntEn})</button>
            </div>
          </div>
          <div id="ssc-med-empty" class="hidden bg-white p-5 rounded-xl border text-xs text-slate-500 text-center"></div>
        `;
        if (firstPdfCard && firstPdfCard.parentElement) {
          firstPdfCard.insertAdjacentHTML('beforebegin', filterHtml);
        } else {
          body.insertAdjacentHTML('afterbegin', filterHtml);
        }
      }
      window.filterBatchSubjectMedium(activeStudentMedium);
    };
  }
})();
