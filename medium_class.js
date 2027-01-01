(function() {
  const byId = id => document.getElementById(id);
  const val = id => (byId(id) ? byId(id).value.trim() : '');

  function getMediumInfo(item) {
    const md = (item && item.medium) ? String(item.medium).toLowerCase() : 'both';
    if (md === 'hindi') return { key: 'hindi', badge: '🇮🇳 Hindi Medium', short: '🇮🇳 Hindi', cls: 'bg-orange-100 text-orange-800 border-orange-200' };
    if (md === 'english') return { key: 'english', badge: '🇬🇧 English Medium', short: '🇬🇧 English', cls: 'bg-sky-100 text-sky-800 border-sky-200' };
    return { key: 'both', badge: '🌐 Hindi + English', short: '🌐 Both', cls: 'bg-slate-100 text-slate-700 border-slate-200' };
  }

  // =========================================================================
  // 1. ADMIN PANEL: UPLOAD VIDEO MEIN HINDI / ENGLISH MEDIUM DROPDOWN
  // =========================================================================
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

  // Save medium cleanly with video (100% compatible with github_catalog.js)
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

  // Show [Hindi] / [English] badge in Admin Videos list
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

  // =========================================================================
  // 2. STUDENT VIEW: PAID BATCH SUBJECT MEIN HINDI / ENGLISH CLASS FILTER
  // =========================================================================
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

  // =========================================================================
  // 3. STUDENT VIEW: FREE COURSES MEIN BHI HINDI / ENGLISH CLASS FILTER
  // =========================================================================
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
