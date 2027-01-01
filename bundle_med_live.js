// =========================================================================
// BUNDLE #5: medium_pdf.js + medium_class.js + live_students.js
// =========================================================================

// --- 1. medium_pdf.js ---
;(function() {
  const byId = id => document.getElementById(id);
  const val = id => (byId(id) ? byId(id).value.trim() : '');

  function getMediumInfo(m) {
    const md = (m && m.medium) ? String(m.medium).toLowerCase() : 'both';
    if (md === 'hindi') return { key: 'hindi', badge: '🇮🇳 Hindi Medium', short: '🇮🇳 Hindi', cls: 'bg-orange-100 text-orange-800 border-orange-200' };
    if (md === 'english') return { key: 'english', badge: '🇬🇧 English Medium', short: '🇬🇧 English', cls: 'bg-sky-100 text-sky-800 border-sky-200' };
    return { key: 'both', badge: '🌐 Hindi + English', short: '🌐 Both', cls: 'bg-slate-100 text-slate-700 border-slate-200' };
  }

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

  let activeStudentMedium = 'all';

  window.filterBatchSubjectMedium = function(med) {
    activeStudentMedium = med || 'all';
    const body = byId('list-modal-body');
    if (!body) return;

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

// --- 2. medium_class.js ---
;(function() {
  const byId = id => document.getElementById(id);
  const val = id => (byId(id) ? byId(id).value.trim() : '');

  function getMediumInfo(item) {
    const md = (item && item.medium) ? String(item.medium).toLowerCase() : 'both';
    if (md === 'hindi') return { key: 'hindi', badge: '🇮🇳 Hindi Medium', short: '🇮🇳 Hindi', cls: 'bg-orange-100 text-orange-800 border-orange-200' };
    if (md === 'english') return { key: 'english', badge: '🇬🇧 English Medium', short: '🇬🇧 English', cls: 'bg-sky-100 text-sky-800 border-sky-200' };
    return { key: 'both', badge: '🌐 Hindi + English', short: '🌐 Both', cls: 'bg-slate-100 text-slate-700 border-slate-200' };
  }

  function injectVideoMediumField() {
    const subSel = byId('adm-c-subject');
    if (subSel && !byId('adm-c-medium')) {
      const grid = subSel.closest('div.grid');
      const target = grid || subSel;
      target.insertAdjacentHTML('afterend', `
        <div class="bg-indigo-50/70 border border-indigo-200 rounded-xl p-2 space-y-1">
          <label class="block text-[10px] font-extrabold text-indigo-900">🌐 Class Medium Chunein (Hindi / English Alag-Alag Upload):</label>
          <select id="adm-c-medium" class="w-full bg-white border border-indigo-300 rounded-lg p-2 text-xs font-bold text-slate-800">
            <option value="hindi">🇮🇳 Hindi Medium</option>
            <option value="english">🇬🇧 English Medium</option>
            <option value="both">🌐 Both (Hindi + English)</option>
          </select>
        </div>
      `);
    }
  }
  injectVideoMediumField();

  window.admAddClass = async function() {
    injectVideoMediumField();
    const t = val('adm-c-title');
    const fIn = byId('adm-c-file');
    const f = fIn && fIn.files ? fIn.files[0] : null;
    let u = val('adm-c-url');
    const isEdit = !!(typeof editIds !== 'undefined' && editIds.class);

    if (!t || (!f && !u && !isEdit)) return alert("Title aur Video File ya Link daalein!");
    if (f && f.size > 200 * 1024 * 1024) return alert("Video 200 MB se chhota hona chahiye!");

    const b = byId('adm-c-btn'), pr = byId('adm-c-prog');
    if (b) { b.disabled = true; b.innerText = "Saving..."; }
    try {
      if (f) {
        if (pr) { pr.classList.remove('hidden'); pr.innerText = "Uploading..."; }
        const ref = firebase.storage().ref('videos/' + Date.now() + '_' + f.name);
        const tk = ref.put(f);
        u = await new Promise((res, rej) => tk.on(
          'state_changed',
          s => { if (pr) pr.innerText = `Uploading: ${Math.round((s.bytesTransferred / s.totalBytes) * 100)}%`; },
          rej,
          () => tk.snapshot.ref.getDownloadURL().then(res).catch(rej)
        ));
      }

      const data = {
        title: t,
        batchId: byId('adm-c-batch') ? byId('adm-c-batch').value : 'FREE',
        subject: byId('adm-c-subject') ? byId('adm-c-subject').value : 'History',
        teacher: val('adm-c-teacher') || "Suresh Sir",
        downloadable: byId('adm-c-dl') ? (byId('adm-c-dl').value === 'true') : true,
        medium: val('adm-c-medium') || 'hindi'
      };
      if (u) data.url = u;
      if (pr) pr.classList.add('hidden');

      if (isEdit) {
        await db.collection('classes').doc(editIds.class).update(data);
        if (typeof cancelEdit === 'function') cancelEdit('class');
        alert("✅ Video Updated!");
      } else {
        data.createdAt = Date.now();
        await db.collection('classes').add(data);
        if (typeof autoNotify === 'function') await autoNotify("NEW VIDEO", `${t} (${data.subject}) uploaded!`);
        if (typeof cancelEdit === 'function') cancelEdit('class');
        alert("✅ Video Published!");
      }
    } catch (e) {
      alert("❌ " + e.message);
    } finally {
      if (b) {
        b.disabled = false;
        b.innerText = (typeof editIds !== 'undefined' && editIds.class) ? "Update Video" : "Publish Video";
      }
    }
  };

  const _origEditClass = window.admEditClass;
  if (typeof _origEditClass === 'function') {
    window.admEditClass = function(id) {
      injectVideoMediumField();
      _origEditClass.apply(this, arguments);
      const d = (typeof liveClasses !== 'undefined') ? liveClasses.find(x => x.id === id) : null;
      if (byId('adm-c-medium')) byId('adm-c-medium').value = (d && d.medium) ? d.medium : 'both';
    };
  }

  const _origCancelClass = window.cancelEdit;
  if (typeof _origCancelClass === 'function') {
    window.cancelEdit = function(type) {
      _origCancelClass.apply(this, arguments);
      if (type === 'class' && byId('adm-c-medium')) byId('adm-c-medium').value = 'hindi';
    };
  }

  function decorateAdminClassesList() {
    const box = byId('adm-list-classes');
    if (!box || typeof liveClasses === 'undefined') return;
    box.querySelectorAll('button[onclick*="admEditClass("]').forEach(btn => {
      const m = (btn.getAttribute('onclick') || '').match(/admEditClass\('([^']+)'\)/);
      if (!m) return;
      const vidObj = liveClasses.find(x => x.id === m[1]);
      if (!vidObj) return;
      const row = btn.closest('div.bg-white');
      const titleEl = row ? row.querySelector('span.truncate') : null;
      if (titleEl && !titleEl.dataset.vidMedTagged) {
        titleEl.dataset.vidMedTagged = '1';
        const info = getMediumInfo(vidObj);
        titleEl.insertAdjacentHTML('afterbegin', `<span class="inline-block text-[9px] font-extrabold px-1.5 py-0.5 rounded border mr-1 ${info.cls}">${info.short}</span>`);
      }
    });
  }

  const _origRenderClasses = window.renderAdmClasses;
  if (typeof _origRenderClasses === 'function') {
    window.renderAdmClasses = function() {
      _origRenderClasses.apply(this, arguments);
      decorateAdminClassesList();
    };
  }

  let activeVidMedium = 'all';

  window.filterBatchVideoMedium = function(med) {
    activeVidMedium = med || 'all';
    const body = byId('list-modal-body');
    if (!body) return;

    ['all', 'hindi', 'english'].forEach(k => {
      const b = byId('ssc-vid-med-btn-' + k);
      if (!b) return;
      if (k === activeVidMedium) {
        b.className = k === 'hindi'
          ? 'py-2 px-2 rounded-xl text-[11px] font-extrabold bg-orange-500 text-white shadow-sm'
          : (k === 'english'
            ? 'py-2 px-2 rounded-xl text-[11px] font-extrabold bg-[#3b5bdb] text-white shadow-sm'
            : 'py-2 px-2 rounded-xl text-[11px] font-extrabold bg-slate-900 text-white shadow-sm');
      } else {
        b.className = 'py-2 px-2 rounded-xl text-[11px] font-bold bg-white border border-slate-200 text-slate-700';
      }
    });

    const cards = [...body.querySelectorAll('[data-ssc-vid-med]')];
    let visibleCount = 0;
    cards.forEach(card => {
      const cm = card.dataset.sscVidMed || 'both';
      const show = activeVidMedium === 'all' || cm === activeVidMedium || cm === 'both';
      card.style.display = show ? '' : 'none';
      if (show) visibleCount++;
    });

    const emptyBox = byId('ssc-vid-med-empty');
    if (emptyBox) {
      if (cards.length > 0 && visibleCount === 0) {
        const lbl = activeVidMedium === 'hindi' ? 'Hindi Medium' : 'English Medium';
        emptyBox.innerText = `Is subject mein abhi koi ${lbl} video class upload nahi hui hai.`;
        emptyBox.classList.remove('hidden');
      } else {
        emptyBox.classList.add('hidden');
      }
    }
  };

  const _origOpenBatchSubjectVid = window.openBatchSubject;
  if (typeof _origOpenBatchSubjectVid === 'function') {
    window.openBatchSubject = function(id, sub) {
      _origOpenBatchSubjectVid.apply(this, arguments);
      const body = byId('list-modal-body');
      if (!body || typeof liveClasses === 'undefined') return;

      const vidBtns = [...body.querySelectorAll('button[onclick*="openVideo("]')];
      if (!vidBtns.length) return;

      let cntAll = 0, cntHi = 0, cntEn = 0;
      vidBtns.forEach(btn => {
        const m = (btn.getAttribute('onclick') || '').match(/openVideo\('([^']+)'\)/);
        if (!m) return;
        const vidObj = liveClasses.find(x => x.id === m[1]);
        const card = btn.closest('div.bg-white');
        if (!card) return;
        const info = getMediumInfo(vidObj);
        card.dataset.sscVidMed = info.key;
        cntAll++;
        if (info.key === 'hindi' || info.key === 'both') cntHi++;
        if (info.key === 'english' || info.key === 'both') cntEn++;

        if (!card.querySelector('[data-vid-med-badge]')) {
          const infoCol = card.firstElementChild;
          if (infoCol) {
            infoCol.insertAdjacentHTML('beforeend', `<span data-vid-med-badge="1" class="inline-block mt-1 text-[9px] font-extrabold px-1.5 py-0.5 rounded border ${info.cls}">${info.badge}</span>`);
          }
        }
      });

      if (!byId('ssc-vid-med-filter-bar')) {
        const firstVidCard = vidBtns[0].closest('div.bg-white');
        const filterHtml = `
          <div id="ssc-vid-med-filter-bar" class="bg-indigo-50/70 border border-indigo-200 rounded-2xl p-2 space-y-1.5">
            <p class="text-[10px] font-extrabold text-indigo-900 px-1">🎥 Class Medium Chunein:</p>
            <div class="grid grid-cols-3 gap-1.5">
              <button id="ssc-vid-med-btn-all" type="button" onclick="filterBatchVideoMedium('all')">All (${cntAll})</button>
              <button id="ssc-vid-med-btn-hindi" type="button" onclick="filterBatchVideoMedium('hindi')">🇮🇳 Hindi (${cntHi})</button>
              <button id="ssc-vid-med-btn-english" type="button" onclick="filterBatchVideoMedium('english')">🇬🇧 English (${cntEn})</button>
            </div>
          </div>
          <div id="ssc-vid-med-empty" class="hidden bg-white p-5 rounded-xl border text-xs text-slate-500 text-center"></div>
        `;
        if (firstVidCard && firstVidCard.parentElement) {
          firstVidCard.insertAdjacentHTML('beforebegin', filterHtml);
        } else {
          body.insertAdjacentHTML('afterbegin', filterHtml);
        }
      }
      window.filterBatchVideoMedium(activeVidMedium);
    };
  }

  let activeFreeVidMed = 'all';

  window.filterFreeVideoMedium = function(med) {
    activeFreeVidMed = med || 'all';
    const box = byId('batches-container');
    if (!box) return;

    ['all', 'hindi', 'english'].forEach(k => {
      const b = byId('ssc-fvid-med-btn-' + k);
      if (!b) return;
      if (k === activeFreeVidMed) {
        b.className = k === 'hindi'
          ? 'py-1.5 px-2 rounded-xl text-[11px] font-extrabold bg-orange-500 text-white shadow-sm'
          : (k === 'english'
            ? 'py-1.5 px-2 rounded-xl text-[11px] font-extrabold bg-[#3b5bdb] text-white shadow-sm'
            : 'py-1.5 px-2 rounded-xl text-[11px] font-extrabold bg-slate-900 text-white shadow-sm');
      } else {
        b.className = 'py-1.5 px-2 rounded-xl text-[11px] font-bold bg-white border border-slate-200 text-slate-700';
      }
    });

    const cards = [...box.querySelectorAll('[data-ssc-fvid-med]')];
    let vis = 0;
    cards.forEach(card => {
      const cm = card.dataset.sscFvidMed || 'both';
      const show = activeFreeVidMed === 'all' || cm === activeFreeVidMed || cm === 'both';
      card.style.display = show ? '' : 'none';
      if (show) vis++;
    });

    const emptyBox = byId('ssc-fvid-med-empty');
    if (emptyBox) {
      if (cards.length > 0 && vis === 0) {
        const lbl = activeFreeVidMed === 'hindi' ? 'Hindi Medium' : 'English Medium';
        emptyBox.innerText = `Abhi koi ${lbl} free class upload nahi hui hai.`;
        emptyBox.classList.remove('hidden');
      } else {
        emptyBox.classList.add('hidden');
      }
    }
  };

  const _origOpenCoursesListVid = window.openCoursesList;
  if (typeof _origOpenCoursesListVid === 'function') {
    window.openCoursesList = function() {
      _origOpenCoursesListVid.apply(this, arguments);
      const box = byId('batches-container');
      if (!box || typeof liveClasses === 'undefined') return;

      const vidBtns = [...box.querySelectorAll('button[onclick*="openVideo("]')];
      if (!vidBtns.length) return;

      let cntAll = 0, cntHi = 0, cntEn = 0;
      vidBtns.forEach(btn => {
        const m = (btn.getAttribute('onclick') || '').match(/openVideo\('([^']+)'\)/);
        if (!m) return;
        const vidObj = liveClasses.find(x => x.id === m[1]);
        const card = btn.closest('div.bg-white');
        if (!card) return;
        const info = getMediumInfo(vidObj);
        card.dataset.sscFvidMed = info.key;
        cntAll++;
        if (info.key === 'hindi' || info.key === 'both') cntHi++;
        if (info.key === 'english' || info.key === 'both') cntEn++;

        const tagSpan = card.querySelector('span');
        if (tagSpan && !card.querySelector('[data-fvid-med-badge]')) {
          tagSpan.insertAdjacentHTML('afterend', ` <span data-fvid-med-badge="1" class="text-[9px] font-extrabold px-1.5 py-0.5 rounded border ${info.cls}">${info.short}</span>`);
        }
      });

      if (!byId('ssc-fvid-med-filter-bar')) {
        const firstCard = vidBtns[0].closest('div.bg-white');
        const filterHtml = `
          <div id="ssc-fvid-med-filter-bar" class="bg-indigo-50/70 border border-indigo-200 rounded-2xl p-2 space-y-1.5">
            <p class="text-[10px] font-extrabold text-indigo-900 px-1">🎥 Free Class Medium:</p>
            <div class="grid grid-cols-3 gap-1.5">
              <button id="ssc-fvid-med-btn-all" type="button" onclick="filterFreeVideoMedium('all')">All (${cntAll})</button>
              <button id="ssc-fvid-med-btn-hindi" type="button" onclick="filterFreeVideoMedium('hindi')">🇮🇳 Hindi (${cntHi})</button>
              <button id="ssc-fvid-med-btn-english" type="button" onclick="filterFreeVideoMedium('english')">🇬🇧 English (${cntEn})</button>
            </div>
          </div>
          <div id="ssc-fvid-med-empty" class="hidden bg-white p-4 rounded-xl border text-xs text-slate-500 text-center"></div>
        `;
        if (firstCard && firstCard.parentElement) firstCard.insertAdjacentHTML('beforebegin', filterHtml);
      }
      window.filterFreeVideoMedium(activeFreeVidMed);
    };
  }
})();

// --- 3. live_students.js ---
;(function() {
  if (typeof firebase === 'undefined' || typeof db === 'undefined') return;

  const LIVE_WINDOW_MS = 10 * 60 * 1000;
  const HEARTBEAT_MS = 4 * 60 * 1000;
  const esc = s => String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');

  function todayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function isAdmEmail(mail) {
    return String(mail || '').toLowerCase() === String(typeof ADMIN_EMAIL !== 'undefined' ? ADMIN_EMAIL : 'suresh978464@gmail.com').toLowerCase();
  }

  let lastWriteTs = 0;
  let lastActStr = '';
  let curActivity = '📱 App mein padh raha hai';
  let curActType = 'browse';
  let hbTimer = null;

  function getTodayStudyMins(addMins) {
    const tk = todayKey();
    const savedDay = localStorage.getItem('ssc_study_day');
    let mins = savedDay === tk ? (parseInt(localStorage.getItem('ssc_study_mins') || '0', 10) || 0) : 0;
    if (addMins > 0) mins += addMins;
    localStorage.setItem('ssc_study_day', tk);
    localStorage.setItem('ssc_study_mins', String(mins));
    return mins;
  }

  function pingPresence(activityText, actType, addMins, force) {
    const u = (typeof auth !== 'undefined' && auth.currentUser) ? auth.currentUser : null;
    if (!u || isAdmEmail(u.email)) return;
    if (document.visibilityState === 'hidden' && !force) return;

    const now = Date.now();
    const nextAct = activityText || curActivity;
    const nextType = actType || curActType;
    const actChanged = nextAct !== lastActStr;

    if (!force && !actChanged && (now - lastWriteTs) < 180000) return;
    if (!force && actChanged && (now - lastWriteTs) < 15000) return;

    curActivity = nextAct;
    curActType = nextType;
    lastActStr = nextAct;
    lastWriteTs = now;

    const studyMins = getTodayStudyMins(addMins || 0);
    try {
      db.collection('users').doc(u.uid).update({
        lastSeen: now,
        activeDay: todayKey(),
        lastActivity: nextAct.slice(0, 90),
        lastActType: nextType,
        studyMinsToday: studyMins
      }).catch(() => {});
    } catch (_) {}
  }

  function startStudentHeartbeat() {
    if (hbTimer) clearInterval(hbTimer);
    pingPresence('📱 App mein active', 'browse', 1, true);
    hbTimer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        pingPresence(curActivity, curActType, 4, false);
      }
    }, HEARTBEAT_MS);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      pingPresence(curActivity, curActType, 0, false);
    }
  });

  window.addEventListener('load', () => {
    const _origVid = window.openVideo;
    if (typeof _origVid === 'function') {
      window.openVideo = function(id) {
        try {
          const c = (typeof liveClasses !== 'undefined' ? liveClasses : []).find(x => x.id === id);
          if (c) pingPresence(`🎥 Video: ${c.title}${c.subject ? ' (' + c.subject + ')' : ''}`, 'video', 1, true);
        } catch (_) {}
        return _origVid.apply(this, arguments);
      };
    }

    const _origTest = window.startTestById;
    if (typeof _origTest === 'function') {
      window.startTestById = function(id) {
        try {
          const t = (typeof liveTests !== 'undefined' ? liveTests : []).find(x => x.id === id);
          if (t) pingPresence(`📝 Test: ${t.title}`, 'test', 1, true);
        } catch (_) {}
        return _origTest.apply(this, arguments);
      };
    }

    const _origPdf = window.openPdfItem;
    if (typeof _origPdf === 'function') {
      window.openPdfItem = function(isPaid, id) {
        try {
          const list = isPaid ? (typeof livePaidPdfs !== 'undefined' ? livePaidPdfs : []) : (typeof liveFreePdfs !== 'undefined' ? liveFreePdfs : []);
          const m = list.find(x => x.id === id);
          if (m) pingPresence(`📄 PDF: ${m.title}`, 'pdf', 1, true);
        } catch (_) {}
        return _origPdf.apply(this, arguments);
      };
    }

    if (typeof auth !== 'undefined') {
      auth.onAuthStateChanged(u => {
        if (u && !isAdmEmail(u.email)) {
          setTimeout(startStudentHeartbeat, 2000);
        } else if (hbTimer) {
          clearInterval(hbTimer);
          hbTimer = null;
        }
      });
    }
  });

  let allStudents = [];
  let lsUnsub = null;
  let lsTick = null;
  let lsListOpen = false;
  let lsTab = 'live';
  let lsSearch = '';

  function formatAgo(ts) {
    if (!ts) return 'Kabhi nahi';
    const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
    if (diffSec < 120) return 'Abhi Online';
    const m = Math.floor(diffSec / 60);
    if (m < 60) return `${m} min pehle`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h} hr pehle`;
    const d = Math.floor(h / 24);
    return `${d} din pehle`;
  }

  function isPaidStu(u) {
    return !!(u.isPremium || (Array.isArray(u.purchasedBatches) && u.purchasedBatches.length > 0));
  }

  function ensureMonitorCard() {
    const admScroll = document.getElementById('adm-scroll');
    if (!admScroll || document.getElementById('adm-live-stu-box')) return;

    const cardHtml = `
      <div id="adm-live-stu-box" class="bg-white rounded-2xl border-2 border-indigo-200 shadow-sm p-3.5 space-y-3">
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            <span class="relative flex h-2.5 w-2.5">
              <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span class="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            </span>
            <h4 class="font-extrabold text-xs text-[#1a2e8a]">📊 Live Students & Padhai Monitor</h4>
          </div>
          <button type="button" onclick="lsRefreshUI()" class="text-[10px] font-bold bg-indigo-50 text-[#2740a8] px-2 py-1 rounded-lg border border-indigo-200">🔄 Refresh</button>
        </div>

        <div class="grid grid-cols-4 gap-1.5 text-center">
          <button type="button" onclick="lsOpenTab('live')" class="bg-emerald-50 border border-emerald-200 rounded-xl p-2 active:scale-95 transition">
            <p id="ls-cnt-live" class="font-extrabold text-lg text-emerald-700 leading-none">0</p>
            <p class="text-[9.5px] font-bold text-emerald-800 mt-1">🟢 Live Abhi</p>
          </button>
          <button type="button" onclick="lsOpenTab('today')" class="bg-sky-50 border border-sky-200 rounded-xl p-2 active:scale-95 transition">
            <p id="ls-cnt-today" class="font-extrabold text-lg text-sky-700 leading-none">0</p>
            <p class="text-[9.5px] font-bold text-sky-800 mt-1">📅 Aaj Padhe</p>
          </button>
          <button type="button" onclick="lsOpenTab('all')" class="bg-indigo-50 border border-indigo-200 rounded-xl p-2 active:scale-95 transition">
            <p id="ls-cnt-total" class="font-extrabold text-lg text-[#2740a8] leading-none">0</p>
            <p class="text-[9.5px] font-bold text-indigo-900 mt-1">👥 Total</p>
          </button>
          <button type="button" onclick="lsOpenTab('paid')" class="bg-amber-50 border border-amber-200 rounded-xl p-2 active:scale-95 transition">
            <p id="ls-cnt-paid" class="font-extrabold text-lg text-amber-700 leading-none">0</p>
            <p class="text-[9.5px] font-bold text-amber-900 mt-1">💎 Paid</p>
          </button>
        </div>

        <div id="ls-activity-bar" class="bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 flex flex-wrap items-center justify-between gap-1.5 text-[10.5px] font-bold text-slate-700">
          <span>🎥 Video: <b id="ls-act-vid" class="text-indigo-700">0</b></span>
          <span>📝 Test: <b id="ls-act-test" class="text-emerald-700">0</b></span>
          <span>📄 PDF: <b id="ls-act-pdf" class="text-rose-600">0</b></span>
          <span>📱 App: <b id="ls-act-app" class="text-slate-800">0</b></span>
        </div>

        <button id="ls-toggle-btn" type="button" onclick="lsToggleList()" class="w-full bg-[#2740a8] text-white py-2 rounded-xl text-xs font-extrabold shadow-sm">
          👀 Padhne Wale Bachon Ki List Dekhein ▾
        </button>

        <div id="ls-list-wrap" class="hidden space-y-2 pt-1 border-t">
          <div id="ls-tabs" class="grid grid-cols-4 gap-1"></div>
          <input id="ls-search-in" type="text" oninput="lsSetSearch(this.value)" placeholder="🔍 Naam / Phone / Email search karein..." class="w-full bg-slate-50 border rounded-xl p-2 text-xs">
          <div id="ls-rows" class="space-y-1.5 max-h-72 overflow-y-auto text-xs"></div>
        </div>
      </div>
    `;

    const ghBox = document.getElementById('adm-gh-sync-box');
    if (ghBox) ghBox.insertAdjacentHTML('afterend', cardHtml);
    else admScroll.insertAdjacentHTML('afterbegin', cardHtml);
  }

  window.lsToggleList = function() {
    lsListOpen = !lsListOpen;
    renderMonitorUI();
  };

  window.lsOpenTab = function(t) {
    lsTab = t;
    lsListOpen = true;
    renderMonitorUI();
  };

  window.lsSetSearch = function(val) {
    lsSearch = String(val || '').trim().toLowerCase();
    renderMonitorRows();
  };

  window.lsRefreshUI = function() {
    renderMonitorUI();
  };

  function renderMonitorUI() {
    ensureMonitorCard();
    const now = Date.now();
    const tk = todayKey();
    const students = allStudents.filter(u => !isAdmEmail(u.email));

    const liveList = students.filter(u => u.lastSeen && (now - u.lastSeen) <= LIVE_WINDOW_MS);
    const todayList = students.filter(u => u.activeDay === tk || (u.lastSeen && (now - u.lastSeen) <= LIVE_WINDOW_MS));
    const paidList = students.filter(isPaidStu);

    const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.innerText = v; };
    setTxt('ls-cnt-live', liveList.length);
    setTxt('ls-cnt-today', todayList.length);
    setTxt('ls-cnt-total', students.length);
    setTxt('ls-cnt-paid', paidList.length);

    let vCnt = 0, tCnt = 0, pCnt = 0, aCnt = 0;
    liveList.forEach(u => {
      if (u.lastActType === 'video') vCnt++;
      else if (u.lastActType === 'test') tCnt++;
      else if (u.lastActType === 'pdf') pCnt++;
      else aCnt++;
    });
    setTxt('ls-act-vid', vCnt);
    setTxt('ls-act-test', tCnt);
    setTxt('ls-act-pdf', pCnt);
    setTxt('ls-act-app', aCnt);

    const wrap = document.getElementById('ls-list-wrap');
    const tbtn = document.getElementById('ls-toggle-btn');
    if (wrap) wrap.classList.toggle('hidden', !lsListOpen);
    if (tbtn) tbtn.innerText = lsListOpen ? '▲ List Band Karein' : `👀 Padhne Wale Bachon Ki List Dekhein (${liveList.length} Live • ${todayList.length} Aaj) ▾`;

    if (lsListOpen) {
      const tabsEl = document.getElementById('ls-tabs');
      if (tabsEl) {
        tabsEl.innerHTML = [
          ['live', `🟢 Live (${liveList.length})`],
          ['today', `📅 Aaj (${todayList.length})`],
          ['paid', `💎 Paid (${paidList.length})`],
          ['all', `👥 Sab (${students.length})`]
        ].map(([k, l]) =>
          `<button type="button" onclick="lsOpenTab('${k}')" class="py-1.5 rounded-lg text-[10px] font-extrabold ${lsTab === k ? 'bg-[#2740a8] text-white shadow-sm' : 'bg-slate-100 text-slate-700'}">${l}</button>`
        ).join('');
      }
      renderMonitorRows();
    }
  }

  function renderMonitorRows() {
    const box = document.getElementById('ls-rows');
    if (!box) return;
    const now = Date.now();
    const tk = todayKey();
    let list = allStudents.filter(u => !isAdmEmail(u.email));

    if (lsTab === 'live') list = list.filter(u => u.lastSeen && (now - u.lastSeen) <= LIVE_WINDOW_MS);
    else if (lsTab === 'today') list = list.filter(u => u.activeDay === tk || (u.lastSeen && (now - u.lastSeen) <= LIVE_WINDOW_MS));
    else if (lsTab === 'paid') list = list.filter(isPaidStu);

    if (lsSearch) {
      list = list.filter(u => `${u.name || ''} ${u.phone || ''} ${u.email || ''} ${u.targetExam || ''} ${u.lastActivity || ''}`.toLowerCase().includes(lsSearch));
    }

    list.sort((a, b) => (b.lastSeen || 0) - (a.lastSeen || 0) || (b.createdAt || 0) - (a.createdAt || 0));

    if (!list.length) {
      box.innerHTML = `<div class="p-4 text-center text-slate-400 border border-dashed rounded-xl">Is section mein abhi koi student nahi hai.</div>`;
      return;
    }

    box.innerHTML = list.slice(0, 80).map((u, i) => {
      const isOnline = !!(u.lastSeen && (now - u.lastSeen) <= LIVE_WINDOW_MS);
      const minsToday = (u.activeDay === tk && u.studyMinsToday) ? Number(u.studyMinsToday) : 0;
      const actText = u.lastActivity || (u.lastSeen ? '📱 App mein active' : 'Abhi tak active nahi hua');
      const paidTag = isPaidStu(u) ? `<span class="text-[9px] font-extrabold bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded-full">💎 PAID</span>` : '';
      return `
        <div class="p-2.5 rounded-xl border ${isOnline ? 'bg-emerald-50/50 border-emerald-200' : 'bg-white border-slate-200'} space-y-1">
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-1.5 min-w-0">
              <span class="w-2 h-2 rounded-full shrink-0 ${isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'}"></span>
              <b class="text-slate-900 truncate">${i + 1}. ${esc(u.name || 'Student')}</b>
              ${paidTag}
            </div>
            <span class="text-[10px] font-bold shrink-0 ${isOnline ? 'text-emerald-700' : 'text-slate-400'}">${formatAgo(u.lastSeen)}</span>
          </div>
          <div class="flex items-center justify-between gap-2 text-[10.5px] text-slate-500">
            <span class="truncate">${esc(u.phone || '-')} • ${esc(u.targetExam || 'SSC')}</span>
            ${minsToday > 0 ? `<span class="font-extrabold text-[#2740a8] shrink-0">⏱ ${minsToday} min aaj</span>` : ''}
          </div>
          <p class="text-[11px] font-semibold text-slate-700 bg-white/80 border border-slate-100 rounded-lg px-2 py-1 truncate">${esc(actText)}</p>
        </div>
      `;
    }).join('');
  }

  function startMonitorListener() {
    ensureMonitorCard();
    if (lsUnsub) return;
    lsUnsub = db.collection('users').onSnapshot(s => {
      allStudents = s.docs.map(d => ({ id: d.id, ...d.data() }));
      renderMonitorUI();
    }, () => {});
    if (lsTick) clearInterval(lsTick);
    lsTick = setInterval(() => {
      if (document.getElementById('adminModal') && !document.getElementById('adminModal').classList.contains('hidden')) {
        renderMonitorUI();
      }
    }, 30000);
  }

  const _origStartAdmLs = window.startAdminListeners;
  window.startAdminListeners = function() {
    if (typeof _origStartAdmLs === 'function') _origStartAdmLs();
    startMonitorListener();
  };

  const _origOpenAdmLs = window.openAdminPanel;
  window.openAdminPanel = function() {
    if (typeof _origOpenAdmLs === 'function') _origOpenAdmLs();
    if (typeof currentUser !== 'undefined' && currentUser && isAdmEmail(currentUser.email)) {
      startMonitorListener();
    }
  };
})();
