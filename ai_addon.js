(function() {
  // REMOVE AI NOTES & HOME NOTIF BOX COMPLETELY
  document.querySelectorAll('[onclick*="aiNotesModal"]').forEach(el => el.remove());
  if ($('aiNotesModal')) $('aiNotesModal').remove();
  if ($('home-notif-box')) $('home-notif-box').remove();

  const SERIES_ICON = `<div class="w-12 h-12 rounded-full bg-red-50 border-2 border-[#1a2e8a] flex items-center justify-center shrink-0 shadow-sm"><div class="w-9 h-9 rounded-full rwa-header flex items-center justify-center text-white font-extrabold text-[9px] leading-tight text-center">SSC<br>MAP</div></div>`;

  // 1. BOLD DASHBOARD + COLORFUL FOLDER PICS
  const NEW_CARDS = [
    {t:"Paid Classes",c:"bg-indigo-100",fn:"openCoursesList(false,'all')",svg:`<svg viewBox="0 0 36 36" class="w-8 h-8"><rect x="4" y="7" width="28" height="18" rx="3" fill="#4f46e5"/><rect x="7" y="10" width="22" height="12" rx="1.5" fill="#e0e7ff"/><polygon points="16,13 16,19 22,16" fill="#f59e0b"/><rect x="2" y="26" width="32" height="3" rx="1.5" fill="#312e81"/></svg>`},
    {t:"Free Courses",c:"bg-rose-100",fn:"openCoursesList(true,'all')",svg:`<svg viewBox="0 0 36 36" class="w-8 h-8"><rect x="6" y="15" width="24" height="16" rx="2.5" fill="#f43f5e"/><rect x="4" y="11" width="28" height="5" rx="1.5" fill="#fb7185"/><rect x="16" y="11" width="4" height="20" fill="#fde047"/><path d="M18 11c-4 0-7-3-5-5s5 3 5 5zm0 0c4 0 7-3 5-5s-5 3-5 5z" fill="#facc15"/></svg>`},
    {t:"Free Weekly Test",c:"bg-emerald-100",fn:"openWeeklyExamFolders()",svg:`<svg viewBox="0 0 36 36" class="w-8 h-8"><rect x="5" y="7" width="26" height="24" rx="4" fill="#10b981"/><rect x="5" y="7" width="26" height="7" rx="3" fill="#047857"/><circle cx="11" cy="6" r="2" fill="#d1fae5"/><circle cx="25" cy="6" r="2" fill="#d1fae5"/><path d="M12 21l4 4 8-8" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`},
    {t:"Books",c:"bg-amber-100",fn:"openBooksPage('All')",svg:`<svg viewBox="0 0 36 36" class="w-8 h-8"><rect x="6" y="7" width="12" height="22" rx="2" fill="#f59e0b"/><rect x="18" y="7" width="12" height="22" rx="2" fill="#d97706"/><rect x="9" y="11" width="6" height="2" rx="1" fill="#fef3c7"/><rect x="21" y="11" width="6" height="2" rx="1" fill="#fef3c7"/><rect x="9" y="15" width="6" height="2" rx="1" fill="#fef3c7"/></svg>`},
    {t:"Free PDF",c:"bg-red-100",fn:"openFreePdfs()",svg:`<svg viewBox="0 0 36 36" class="w-8 h-8"><path d="M8 5h14l8 8v18a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z" fill="#ef4444"/><path d="M22 5v8h8" fill="#fca5a5"/><rect x="9" y="19" width="18" height="8" rx="2" fill="#fff"/><text x="18" y="25" font-size="6.5" font-weight="900" text-anchor="middle" fill="#dc2626">PDF</text></svg>`},
    {t:"Paid Test Series",c:"bg-cyan-100",fn:"openTestsByTag('Paid Test Series')",svg:`<svg viewBox="0 0 36 36" class="w-8 h-8"><rect x="7" y="6" width="22" height="26" rx="3" fill="#0891b2"/><rect x="13" y="4" width="10" height="4" rx="1.5" fill="#f59e0b"/><rect x="11" y="13" width="14" height="2.5" rx="1" fill="#cffafe"/><rect x="11" y="19" width="14" height="2.5" rx="1" fill="#cffafe"/><rect x="11" y="25" width="9" height="2.5" rx="1" fill="#fde047"/></svg>`},
    {t:"Syllabus Previous",c:"bg-lime-100",fn:"openMaterialCategory('syllabus_pyq','Syllabus & Previous Year')",svg:`<svg viewBox="0 0 36 36" class="w-8 h-8"><rect x="6" y="5" width="20" height="26" rx="3" fill="#65a30d"/><rect x="10" y="11" width="12" height="2.5" rx="1" fill="#ecfccb"/><rect x="10" y="17" width="12" height="2.5" rx="1" fill="#ecfccb"/><rect x="10" y="23" width="8" height="2.5" rx="1" fill="#ecfccb"/><path d="M28 14l4 4-9 9-4-4z" fill="#f59e0b"/></svg>`},
    {t:"Premium PDF",c:"bg-purple-100",fn:"openPremiumPdfs()",svg:`<svg viewBox="0 0 36 36" class="w-8 h-8"><path d="M8 5h14l8 8v18a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z" fill="#7c3aed"/><path d="M22 5v8h8" fill="#c4b5fd"/><rect x="12" y="18" width="12" height="9" rx="2" fill="#f59e0b"/><path d="M15 18v-2.5a3 3 0 0 1 6 0V18" stroke="#fef3c7" stroke-width="2" fill="none"/></svg>`},
    {t:"Free Test Series",c:"bg-orange-100",fn:"openTestsByTag('Free Test Series')",svg:`<svg viewBox="0 0 36 36" class="w-8 h-8"><rect x="7" y="6" width="22" height="26" rx="3" fill="#ea580c"/><rect x="13" y="4" width="10" height="4" rx="1.5" fill="#fde047"/><path d="M13 18l3.5 3.5 7-7" stroke="#fff" stroke-width="2.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="11" y="25" width="14" height="2.5" rx="1" fill="#fed7aa"/></svg>`},
    {t:"Saved Question",c:"bg-purple-100",fn:"openSavedQuestions()",svg:`<svg viewBox="0 0 36 36" class="w-8 h-8"><path d="M9 5h18a2 2 0 0 1 2 2v24l-11-6-11 6V7a2 2 0 0 1 2-2z" fill="#9333ea"/><polygon points="18,10 20,14 24,14.5 21,17.5 22,21.5 18,19.5 14,21.5 15,17.5 12,14.5 16,14" fill="#fde047"/></svg>`},
    {t:"New Vacancy",c:"bg-yellow-100",fn:"openVacancies()",svg:`<svg viewBox="0 0 36 36" class="w-8 h-8"><rect x="4" y="11" width="28" height="19" rx="3" fill="#d97706"/><path d="M13 11V8a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v3" stroke="#78350f" stroke-width="2.5" fill="none"/><rect x="15" y="18" width="6" height="4" rx="1" fill="#fef3c7"/><circle cx="29" cy="10" r="4.5" fill="#ef4444"/></svg>`},
    {t:"Join Us",c:"bg-blue-100",fn:"openJoinUs()",svg:`<svg viewBox="0 0 36 36" class="w-8 h-8"><circle cx="18" cy="18" r="13" fill="#2563eb"/><ellipse cx="18" cy="18" rx="6" ry="13" stroke="#bfdbfe" stroke-width="2" fill="none"/><line x1="5" y1="18" x2="31" y2="18" stroke="#bfdbfe" stroke-width="2"/></svg>`}
  ];
  if ($('rwa-grid')) {
    $('rwa-grid').innerHTML = NEW_CARDS.map(x => `<button onclick="${x.fn}" class="bg-white card-ui rounded-2xl p-3 shadow-sm border border-slate-100 flex flex-col items-center gap-2"><div class="w-12 h-12 rounded-2xl ${x.c} flex items-center justify-center shadow-inner">${x.svg}</div><span class="text-xs font-extrabold text-center leading-tight">${x.t}</span></button>`).join('');
  }
  if ($('home-greeting-name')) $('home-greeting-name').className = "font-extrabold text-base px-0.5";

  // HOOK PUSH NOTIFICATION TO PHONE STATUS BAR
  const _origAutoNotify = window.autoNotify;
  window.autoNotify = async function(tag, msg) {
    if (_origAutoNotify) await _origAutoNotify(tag, msg);
    try { callApi({ action: "push", title: `SSC MIND MAP • ${tag}`, body: msg }).catch(() => {}); } catch(_) {}
  };
  const _origAdmAddAlert = window.admAddAlert;
  window.admAddAlert = async function() {
    const tag = V('adm-a-title') || "UPDATE", msg = V('adm-a-msg'), isEdit = !!editIds.alert;
    await _origAdmAddAlert();
    if (!isEdit && msg) {
      try { callApi({ action: "push", title: `SSC MIND MAP • ${tag}`, body: msg }).catch(() => {}); } catch(_) {}
    }
  };

  // KEEP VIDEO BATCHES & TEST SERIES SEPARATE
  window.renderTopBatches = function() {
    const paid = liveBatches.filter(b => !b.isTestSeries && Number(b.price) > 0 && (selectedExam === 'All' || b.exam === selectedExam || b.exam === 'All'));
    $('top-batches-slider').innerHTML = paid.length ? paid.map(b => `<div onclick="openCourseModal('${b.id}')" class="w-full min-w-full snap-center bg-slate-900 rounded-2xl shadow-sm border overflow-hidden cursor-pointer">${b.thumb ? `<img src="${b.thumb}" class="w-full aspect-video object-contain bg-slate-900">` : `<div class="w-full aspect-video rwa-header flex flex-col items-center justify-center text-white p-4 text-center"><span class="text-[10px] bg-white/20 px-2.5 py-0.5 rounded-full mb-1">${b.exam}</span><b class="text-base">${b.title}</b><span class="mt-2 bg-orange-500 px-3 py-0.5 rounded-full text-xs font-extrabold">₹${b.price}</span></div>`}</div>`).join('') : `<div class="w-full bg-white card-ui border border-dashed rounded-2xl p-4 text-center text-xs text-slate-500">Admin se Paid Batch add karne par yahan Full HD Thumbnail dikhega.</div>`;
    $('top-batches-dots').innerHTML = paid.map(() => `<span class="w-1.5 h-1.5 rounded-full bg-indigo-300"></span>`).join('');
  };
  window.populateBatchDropdowns = function() {
    const vidBatches = liveBatches.filter(b => !b.isTestSeries);
    const freeSeries = liveBatches.filter(b => b.isTestSeries && Number(b.price) === 0);
    const paidSeries = liveBatches.filter(b => b.isTestSeries && Number(b.price) > 0);
    const foVid = `<option value="FREE">Free for All</option>` + vidBatches.map(b => `<option value="${b.id}">${b.title} (₹${b.price})</option>`).join('');
    if ($('adm-c-batch')) $('adm-c-batch').innerHTML = foVid;
    const foTest = `<option value="FREE">Free (Standalone Test)</option>`
      + (freeSeries.length ? `<optgroup label="🟢 Free Test Series Folders">` + freeSeries.map(b => `<option value="${b.id}">🟢 ${b.title} (FREE)</option>`).join('') + `</optgroup>` : '')
      + (paidSeries.length ? `<optgroup label="🏆 Paid Test Series Folders">` + paidSeries.map(b => `<option value="${b.id}">🏆 ${b.title} (₹${b.price})</option>`).join('') + `</optgroup>` : '')
      + (vidBatches.length ? `<optgroup label="📚 Video Batches">` + vidBatches.map(b => `<option value="${b.id}">${b.title} (₹${b.price})</option>`).join('') + `</optgroup>` : '');
    if ($('adm-t-batch')) $('adm-t-batch').innerHTML = foTest;
    const po = vidBatches.filter(b => Number(b.price) > 0), mp = $('adm-mp-batch');
    if (mp) mp.innerHTML = po.length ? po.map(b => `<option value="${b.id}">${b.title} (₹${b.price})</option>`).join('') : `<option value="">Pehle Paid Batch banayein!</option>`;
    const flt = `<option value="ALL">All Batches</option>` + foVid;
    document.querySelectorAll('.batch-filter-sel').forEach(el => { const cur = el.value || 'ALL'; el.innerHTML = flt; el.value = cur; });
  };
  renderTopBatches(); populateBatchDropdowns();

  // MY COURSES FILTER
  window.openCoursesList = function(isFree, subTab = 'all') {
    switchTab('batches');
    $('batches-tab-title').innerText = isFree ? "Free Courses" : (subTab === 'my' ? "My Courses" : "Paid Classes");
    $('batches-tabs-bar').innerHTML = isFree ? '' : [['my','My Courses'],['all','All Courses']].map(([k,l]) => `<button onclick="openCoursesList(false,'${k}')" class="px-4 py-1.5 rounded-xl text-xs font-bold ${subTab===k?'bg-[#3b5bdb] text-white':'bg-white card-ui border text-slate-600'}">${l}</button>`).join('');
    let bs = liveBatches.filter(b => !b.isTestSeries && (selectedExam === 'All' || b.exam === selectedExam || b.exam === 'All'));
    if (isFree) bs = bs.filter(b => Number(b.price) === 0);
    else if (subTab === 'my') bs = bs.filter(b => Number(b.price) === 0 || hasBatchAccess(b.id));
    else bs = bs.filter(b => Number(b.price) > 0);
    let h = bs.map(b => {
      const o = hasBatchAccess(b.id);
      return `<div class="bg-white card-ui rounded-2xl border shadow-sm overflow-hidden">${b.thumb?`<img onclick="openCourseModal('${b.id}')" src="${b.thumb}" class="w-full aspect-video object-contain bg-slate-900 cursor-pointer">`:''}<div class="p-4 space-y-2"><div class="flex gap-1.5"><span class="text-[10px] font-bold bg-indigo-50 text-indigo-700 px-2.5 py-0.5 rounded-full">${b.exam}</span><span class="text-[10px] font-bold bg-slate-100 text-slate-600 px-2.5 py-0.5 rounded-full">${b.validity||'12 Months'}</span>${b.couponCode?`<span class="text-[10px] font-bold bg-emerald-50 text-emerald-700 px-2.5 py-0.5 rounded-full">Code: ${b.couponCode}</span>`:''}</div><h4 onclick="openCourseModal('${b.id}')" class="font-bold text-sm cursor-pointer">${b.title}</h4><p class="font-extrabold text-base">${Number(b.price)>0?'₹ '+b.price:'FREE'}</p><button onclick="openCourseModal('${b.id}')" class="w-full ${o?'bg-emerald-600':'bg-[#4c6ef5]'} text-white py-2.5 rounded-xl text-xs font-bold shadow">${o?'Open Course ✅':'Buy Now'}</button></div></div>`;
    }).join('');
    if (isFree || subTab === 'my') h += liveClasses.filter(c => !c.batchId || c.batchId === 'FREE').map(c => `<div class="bg-white card-ui p-3.5 rounded-2xl border flex justify-between items-center"><div><span class="text-[10px] font-bold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full">FREE • ${c.subject}</span><h4 class="font-bold text-xs mt-1">${c.title}</h4></div><button onclick="openVideo('${c.id}')" class="bg-[#3b5bdb] text-white px-3.5 py-1.5 rounded-xl text-xs font-bold">Watch</button></div>`).join('');
    $('batches-container').innerHTML = h || '<p class="text-xs text-slate-400 text-center py-8">Abhi is section mein koi course nahi hai.</p>';
    lucide.createIcons();
  };

  // ================= RWA-STYLE TEST SERIES UI (5-STEP FLOW) =================
  function testCardHtml(t, isFree) {
    const qLen = (t.questions||[]).length, pos = Number(t.posMarks || 2), maxM = Math.round(qLen * pos * 100) / 100;
    const o = hasBatchAccess(t.batchId);
    return `<div onclick="startTestById('${t.id}')" class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden cursor-pointer">
      <div class="p-3.5 space-y-2">
        <div class="flex items-center gap-1.5">
          <span class="text-[10px] font-extrabold px-2 py-0.5 rounded ${isFree?'bg-emerald-600 text-white':'bg-orange-500 text-white'}">${isFree?'FREE':'PAID'}</span>
          <span class="text-[10px] font-bold px-2 py-0.5 rounded border border-rose-300 text-rose-600 bg-rose-50">• LIVE</span>
          ${!o?'<span class="text-[10px] font-bold text-orange-600 ml-auto">🔒 Locked</span>':''}
        </div>
        <div class="flex items-center justify-between gap-2.5">
          <div class="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center shrink-0"><i data-lucide="file-text" class="w-5 h-5 text-[#3b5bdb]"></i></div>
          <h4 class="font-bold text-xs text-slate-900 flex-1">${t.title}</h4>
          <span class="w-6 h-6 rounded-full bg-slate-800 text-white flex items-center justify-center text-xs shrink-0">›</span>
        </div>
      </div>
      <div class="bg-slate-100 px-3.5 py-2 text-[11px] font-semibold text-slate-600 flex items-center gap-3">
        <span>${t.mins||60} min</span><span>•</span><span>${qLen} Qs</span><span>•</span><span>${maxM} marks</span>
      </div>
    </div>`;
  }

  // Inject Terms & Start Confirmation Modals
  if (!$('testTermsModal')) {
    document.body.insertAdjacentHTML('beforeend', `
      <div id="testTermsModal" class="hidden fixed inset-0 bg-black/50 z-50 flex items-end justify-center">
        <div class="bg-white w-full max-w-md rounded-t-3xl p-5 space-y-4 max-h-[85%] overflow-y-auto shadow-2xl">
          <div class="flex justify-between items-start">
            <div class="flex gap-1.5" id="tt-badges"></div>
            <button onclick="goBack()" class="w-7 h-7 rounded-full bg-slate-800 text-white flex items-center justify-center text-xs font-bold">✕</button>
          </div>
          <h3 id="tt-title" class="font-extrabold text-base text-slate-900"></h3>
          <div class="grid grid-cols-3 gap-2 bg-slate-50 border rounded-2xl p-3 text-center">
            <div><p class="text-[11px] text-slate-400">🕒 Time</p><b id="tt-mins" class="text-sm text-slate-800">60</b><p class="text-[10px] text-slate-500">Minutes</p></div>
            <div><p class="text-[11px] text-slate-400">❓ Total</p><b id="tt-qs" class="text-sm text-slate-800">80</b><p class="text-[10px] text-slate-500">Questions</p></div>
            <div><p class="text-[11px] text-slate-400">🏅 Max</p><b id="tt-marks" class="text-sm text-slate-800">160</b><p class="text-[10px] text-slate-500">Marks</p></div>
          </div>
          <div class="space-y-1.5 text-xs text-slate-600">
            <p class="font-extrabold text-sm text-slate-900">Terms & Conditions</p>
            <ul class="list-disc pl-4 space-y-1">
              <li>Ensure you have a stable internet connection before starting the test.</li>
              <li>You must attempt the questions within the allotted time.</li>
              <li>Marks: <b id="tt-scheme">+2.00 correct, -0.25 negative</b>.</li>
              <li>This test is set up as per the latest SSC exam pattern and difficulty level.</li>
              <li>Do not close or refresh the app until you submit the test.</li>
            </ul>
          </div>
          <button id="tt-attempt-btn" class="w-full bg-[#3b5bdb] text-white py-3.5 rounded-2xl text-sm font-extrabold shadow-lg">Attempt</button>
        </div>
      </div>
      <div id="testStartModal" class="hidden fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-5">
        <div class="bg-white w-full max-w-sm rounded-3xl p-6 space-y-4 shadow-2xl">
          <h3 id="ts-title" class="font-extrabold text-lg text-slate-900"></h3>
          <div class="space-y-2 text-xs text-slate-600">
            <div class="flex justify-between"><span>Total Number of questions:</span><b id="ts-qs" class="text-slate-900"></b></div>
            <div class="flex justify-between"><span>Total time available:</span><b id="ts-mins" class="text-slate-900"></b></div>
            <div class="flex justify-between"><span>Maximum Marks:</span><b id="ts-marks" class="text-slate-900"></b></div>
          </div>
          <button id="ts-start-btn" class="w-full bg-[#3b5bdb] text-white py-3 rounded-2xl text-sm font-extrabold shadow">Start test</button>
          <button onclick="goBack()" class="w-full text-xs font-bold text-slate-400">Cancel</button>
        </div>
      </div>
    `);
  }

  let pendingTestObj = null;
  window.startTestById = function(id) {
    const t = liveTests.find(x => x.id === id); if (!t) return;
    if (!hasBatchAccess(t.batchId)) { buyBatchRazorpay(t.batchId); return; }
    pendingTestObj = t;
    const qs = t.questions || [], pos = Number(t.posMarks ?? 2), neg = Number(t.negMarks ?? 0.25), maxM = Math.round(qs.length * pos * 100) / 100;
    const isFree = !t.batchId || t.batchId === 'FREE' || Number((liveBatches.find(x=>x.id===t.batchId)||{}).price||0) === 0;
    $('tt-badges').innerHTML = `<span class="text-[10px] font-extrabold px-2 py-0.5 rounded ${isFree?'bg-emerald-600 text-white':'bg-orange-500 text-white'}">${isFree?'FREE':'PAID'}</span><span class="text-[10px] font-bold px-2 py-0.5 rounded border border-rose-300 text-rose-600 bg-rose-50">• LIVE</span>`;
    $('tt-title').innerText = t.title; $('tt-mins').innerText = t.mins || 60; $('tt-qs').innerText = qs.length; $('tt-marks').innerText = maxM;
    $('tt-scheme').innerText = `+${pos.toFixed(2)} for correct, -${neg.toFixed(2)} negative`;
    $('tt-attempt-btn').onclick = () => {
      goBack();
      $('ts-title').innerText = t.title; $('ts-qs').innerText = qs.length;
      $('ts-mins').innerText = `${t.mins || 60} mins`; $('ts-marks').innerText = maxM;
      $('ts-start-btn').onclick = () => { goBack(); launchRwaQuiz(t); };
      openPushModal('testStartModal');
    };
    openPushModal('testTermsModal');
  };

  // PHOTO 1: FREE WEEKLY TEST EXAM FOLDERS
  window.openWeeklyExamFolders = function(skip = false) {
    const html = EXAMS.map(ex => {
      const cnt = liveTests.filter(t => t.tag === 'Free Weekly Test' && (t.exam === ex || t.exam === 'All' || !t.exam)).length;
      return `<button onclick="openExamWeeklyTests('${ex}')" class="w-full bg-white p-3.5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between gap-3 text-left">${SERIES_ICON}<div class="flex-1 min-w-0"><p class="font-extrabold text-sm text-slate-900">${ex}</p><p class="text-[11px] text-emerald-700 font-semibold">${cnt} Free Weekly Tests</p></div><span class="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 font-bold">›</span></button>`;
    }).join('');
    if (skip) { $('list-modal-title').innerText = "Free Weekly Test"; $('list-modal-body').innerHTML = html; $('list-modal-scroll').scrollTop = 0; }
    else openFreshPage("Free Weekly Test", html);
  };
  window.openExamWeeklyTests = function(ex) {
    const l = liveTests.filter(t => t.tag === 'Free Weekly Test' && (t.exam === ex || t.exam === 'All' || !t.exam));
    openFreshPage(`${ex} — Weekly Tests`, l.length ? l.map(t => testCardHtml(t, true)).join('') : `<div class="bg-white p-6 rounded-xl border text-xs text-slate-400 text-center">${ex} ke liye abhi koi Free Weekly Test nahi hai.</div>`, () => openWeeklyExamFolders(true));
    lucide.createIcons();
  };

  // PHOTO 1 & 2: PAID TEST SERIES & FREE TEST SERIES FOLDERS
  if ($('tests-container') && !$('tests-tabs-bar')) {
    $('tests-container').insertAdjacentHTML('beforebegin', `<div id="tests-tabs-bar" class="hidden flex gap-2"></div>`);
  }
  window.openTestSeriesFolder = function(seriesId) {
    const s = liveBatches.find(x => x.id === seriesId); if (!s) return;
    if (Number(s.price) > 0 && !hasBatchAccess(seriesId)) { buyBatchRazorpay(seriesId); return; }
    const tests = liveTests.filter(t => t.batchId === seriesId), isFree = Number(s.price) === 0;
    const html = tests.length ? tests.map(t => testCardHtml(t, isFree)).join('') : `<div class="bg-white p-6 rounded-xl border text-xs text-slate-400 text-center">Admin ne is Test Series mein abhi koi test add nahi kiya hai.</div>`;
    openFreshPage(s.title, html);
    lucide.createIcons();
  };
  window.openTestsByTag = function(tag) {
    switchTab('tests');
    const bar = $('tests-tabs-bar');
    if (tag === 'All' || tag === 'tab_free' || tag === 'tab_paid') {
      const mode = tag === 'tab_paid' ? 'paid' : 'free';
      if (bar) {
        bar.classList.remove('hidden');
        bar.innerHTML = [['tab_free','🟢 Free Test Series'],['tab_paid','🏆 Paid Test Series']].map(([k,l]) => `<button onclick="openTestsByTag('${k}')" class="flex-1 py-2 rounded-xl text-xs font-bold ${(mode==='free'&&k==='tab_free')||(mode==='paid'&&k==='tab_paid')?'bg-[#3b5bdb] text-white shadow':'bg-white card-ui border text-slate-600'}">${l}</button>`).join('');
      }
      tag = mode === 'paid' ? 'Paid Test Series' : 'Free Test Series';
    } else if (bar) bar.classList.add('hidden');

    if (tag === 'Paid Test Series') {
      $('tests-tab-title').innerText = 'Paid Test Series';
      const seriesFolders = liveBatches.filter(b => b.isTestSeries && Number(b.price) > 0), seriesIds = seriesFolders.map(b => b.id);
      let html = seriesFolders.map(s => {
        const o = hasBatchAccess(s.id), cnt = liveTests.filter(t => t.batchId === s.id).length;
        return `<div onclick="${o?`openTestSeriesFolder('${s.id}')`:`buyBatchRazorpay('${s.id}')`}" class="bg-white card-ui rounded-2xl border border-slate-200 shadow-sm p-3.5 flex items-center justify-between gap-3 cursor-pointer">
          ${SERIES_ICON}
          <div class="flex-1 min-w-0">
            <h4 class="font-extrabold text-sm text-slate-900 truncate">${s.title}</h4>
            <p class="text-[11px] text-slate-500 mt-0.5">${cnt} Tests • ${s.exam||'All'} • <b class="${o?'text-emerald-600':'text-[#2740a8]'}">${o?'Unlocked ✅':'₹'+s.price}</b></p>
            ${s.couponCode && !o?`<span class="inline-block mt-1 text-[10px] font-bold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded">Code: ${s.couponCode} → ₹${s.discountPrice}</span>`:''}
          </div>
          <span class="px-3 py-1.5 rounded-xl text-[11px] font-bold shrink-0 ${o?'bg-emerald-600 text-white':'bg-[#0891b2] text-white'}">${o?'Open ›':`Buy ₹${s.price}`}</span>
        </div>`;
      }).join('');
      const loosePaid = liveTests.filter(t => !seriesIds.includes(t.batchId) && (t.tag === 'Paid Test Series' || (t.batchId && t.batchId !== 'FREE' && Number((liveBatches.find(x=>x.id===t.batchId)||{}).price||0) > 0)));
      html += loosePaid.map(t => testCardHtml(t, false)).join('');
      $('tests-container').innerHTML = html || `<p class="text-xs text-slate-400 text-center py-8">Abhi koi Paid Test Series nahi hai.</p>`;
    } else {
      $('tests-tab-title').innerText = 'Free Test Series';
      const freeFolders = liveBatches.filter(b => b.isTestSeries && Number(b.price) === 0), freeIds = freeFolders.map(b => b.id);
      let html = freeFolders.map(s => {
        const cnt = liveTests.filter(t => t.batchId === s.id).length;
        return `<div onclick="openTestSeriesFolder('${s.id}')" class="bg-white card-ui rounded-2xl border border-slate-200 shadow-sm p-3.5 flex items-center justify-between gap-3 cursor-pointer">
          ${SERIES_ICON}
          <div class="flex-1 min-w-0">
            <h4 class="font-extrabold text-sm text-slate-900 truncate">${s.title}</h4>
            <p class="text-[11px] text-emerald-700 font-semibold mt-0.5">${cnt} Free Tests • ${s.exam||'All'}</p>
          </div>
          <span class="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 font-bold shrink-0">›</span>
        </div>`;
      }).join('');
      const looseFree = liveTests.filter(t => !freeIds.includes(t.batchId) && (!t.batchId || t.batchId === 'FREE') && t.tag !== 'Paid Test Series');
      html += looseFree.map(t => testCardHtml(t, true)).join('');
      $('tests-container').innerHTML = html || `<p class="text-xs text-slate-400 text-center py-8">Abhi koi Free Test Series nahi hai.</p>`;
    }
    lucide.createIcons();
  };

  // PHOTO 5: RWA-STYLE EXAM HALL QUIZ ENGINE (Sections, Mark for Review, +2.00 / -0.25, Report, Bilingual)
  let reviewFlags = [], curPosMarks = 2, curNegMarks = 0.25, wrongQs = [];
  function launchRwaQuiz(test) {
    const qs = test.questions || []; if (!qs.length) return alert("Questions empty!");
    activeQuestions = qs; userAnswers = new Array(qs.length).fill(null); reviewFlags = new Array(qs.length).fill(false);
    quizIdx = 0; quizSubmitted = false; curPosMarks = Number(test.posMarks ?? 2); curNegMarks = Number(test.negMarks ?? 0.25);
    const hdr = $('quizModal').firstElementChild;
    hdr.className = "bg-white border-b px-3 py-2.5 flex items-center justify-between shrink-0";
    hdr.innerHTML = `<div class="flex items-center gap-2 min-w-0"><button onclick="goBack()" class="p-1 bg-slate-100 rounded-full text-slate-700"><i data-lucide="arrow-left" class="w-4 h-4"></i></button><div class="w-8 h-8 rounded-full rwa-header text-white flex items-center justify-center font-extrabold text-[8px] shrink-0">SSC</div><h3 id="quiz-title" class="font-bold text-xs text-slate-900 truncate">${test.title}</h3></div><div class="text-right shrink-0"><p class="text-[9px] text-slate-400 font-bold">Time Left</p><span id="quiz-timer" class="bg-amber-200 text-slate-900 px-2 py-0.5 rounded text-xs font-mono font-extrabold">00:00</span></div>`;
    $('quiz-footer').className = "hidden";
    openPushModal('quizModal');
    renderRwaQuestion();
    clearInterval(quizTimerInterval);
    let secs = (test.mins || 60) * 60;
    quizTimerInterval = setInterval(() => {
      secs--;
      const h = Math.floor(secs / 3600), m = Math.floor((secs % 3600) / 60), s = secs % 60;
      $('quiz-timer').innerText = `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
      if (secs <= 0) { clearInterval(quizTimerInterval); submitQuiz(true); }
    }, 1000);
    lucide.createIcons();
  }
  function renderRwaQuestion() {
    const q = activeQuestions[quizIdx], ch = userAnswers[quizIdx];
    const secs = [...new Set(activeQuestions.map(x => x.section || 'All Questions'))];
    const curSec = q.section || 'All Questions';
    $('quiz-palette').className = "bg-white border-b px-3 py-2 space-y-2 shrink-0";
    $('quiz-palette').innerHTML = `
      <div class="flex gap-1.5 overflow-x-auto no-scrollbar">${secs.map(s => `<button onclick="jumpToSection('${s}')" class="px-3 py-1.5 rounded-lg text-[11px] font-bold shrink-0 ${s===curSec?'bg-emerald-600 text-white':'bg-[#3b5bdb] text-white opacity-85'}">${s}</button>`).join('')}</div>
      <div class="grid grid-cols-4 gap-1.5">
        <button onclick="markReviewNext()" class="bg-slate-800 text-white py-1.5 rounded-lg text-[10px] font-bold">Mark Review</button>
        <button onclick="saveNextRwa()" class="bg-slate-800 text-white py-1.5 rounded-lg text-[10px] font-bold">Save & Next</button>
        <button onclick="clearRwaAns()" class="bg-slate-800 text-white py-1.5 rounded-lg text-[10px] font-bold">Clear</button>
        <button onclick="submitQuiz(false)" class="bg-emerald-700 text-white py-1.5 rounded-lg text-[10px] font-bold">Submit Test</button>
      </div>
      <div class="flex justify-between items-center text-[10px] font-semibold">
        <span><span class="text-emerald-700">Marks for correct: +${curPosMarks.toFixed(2)}</span> | <span class="text-red-600">Negative: -${curNegMarks.toFixed(2)}</span></span>
        <div class="flex gap-1 overflow-x-auto no-scrollbar max-w-[42%]">${activeQuestions.map((_,i) => `<button onclick="jumpRwa(${i})" class="w-6 h-6 rounded text-[10px] shrink-0 ${reviewFlags[i]?'bg-purple-600 text-white':(userAnswers[i]!==null?'bg-emerald-600 text-white':'bg-slate-100 text-slate-700')} ${i===quizIdx?'ring-2 ring-[#3b5bdb] font-extrabold':''}">${i+1}</button>`).join('')}</div>
      </div>`;
    $('quiz-body').innerHTML = `
      <div class="flex items-center justify-between border-b pb-2">
        <span class="text-xs font-extrabold text-slate-800">Question No. : ${quizIdx+1} / ${activeQuestions.length}</span>
        <div class="flex items-center gap-2">
          <button onclick="reportRwaQuestion()" class="bg-red-500 text-white px-2.5 py-1 rounded-lg text-[10px] font-bold">Report</button>
          <button onclick="saveCurrentQuestion()" class="bg-emerald-600 text-white px-2.5 py-1 rounded-lg text-[10px] font-bold">🔖 Save</button>
        </div>
      </div>
      <div class="bg-white border rounded-2xl p-4 space-y-2 shadow-sm">
        <p class="font-semibold text-sm text-slate-900 leading-relaxed">${q.q_en}</p>
        ${q.q_hi && q.q_hi !== q.q_en ? `<p class="text-sm text-slate-700 pt-1 border-t">${q.q_hi}</p>` : ''}
      </div>
      <div class="space-y-2.5">
        ${(q.opts_en||[]).map((o,i) => `<button onclick="selectRwaOpt(${i})" class="w-full text-left p-3.5 rounded-xl border flex items-center gap-3 text-xs font-semibold ${ch===i?'border-2 border-[#3b5bdb] bg-indigo-50 text-[#1a2e8a]':'bg-white border-slate-200'}"><span class="w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${ch===i?'border-[#3b5bdb] bg-[#3b5bdb] text-white':'border-slate-300'}">${ch===i?'✓':''}</span><span>${o}</span></button>`).join('')}
      </div>
      <div class="flex justify-between pt-2">
        <button onclick="prevRwa()" ${quizIdx===0?'disabled':''} class="px-4 py-2 bg-slate-200 rounded-xl text-xs font-bold text-slate-800">← Previous</button>
        <button onclick="saveNextRwa()" class="px-5 py-2 bg-[#3b5bdb] text-white rounded-xl text-xs font-bold">${quizIdx===activeQuestions.length-1?'Finish & Submit':'Save & Next →'}</button>
      </div>`;
  }
  window.jumpToSection = s => { const idx = activeQuestions.findIndex(q => (q.section || 'All Questions') === s); if (idx >= 0) { quizIdx = idx; renderRwaQuestion(); } };
  window.jumpRwa = i => { quizIdx = i; renderRwaQuestion(); };
  window.prevRwa = () => { if (quizIdx > 0) { quizIdx--; renderRwaQuestion(); } };
  window.selectRwaOpt = i => { userAnswers[quizIdx] = i; reviewFlags[quizIdx] = false; renderRwaQuestion(); };
  window.clearRwaAns = () => { userAnswers[quizIdx] = null; reviewFlags[quizIdx] = false; renderRwaQuestion(); };
  window.markReviewNext = () => { reviewFlags[quizIdx] = true; if (quizIdx < activeQuestions.length - 1) quizIdx++; renderRwaQuestion(); };
  window.saveNextRwa = () => { if (quizIdx < activeQuestions.length - 1) { quizIdx++; renderRwaQuestion(); } else submitQuiz(false); };
  window.reportRwaQuestion = async () => {
    const q = activeQuestions[quizIdx]; if (!q || !currentUser) return alert("Login karein!");
    const note = prompt("Question mein kya galti hai? (Optional):"); if (note === null) return;
    await db.collection('doubts').add({ userId: currentUser.uid, userName: userProfile.name, subject: 'Reported Question', question: `[REPORT: ${$('quiz-title').innerText} Q${quizIdx+1}] ${q.q_en} | Note: ${note}`, status: 'open', reply: '', createdAt: Date.now() });
    alert("✅ Question Admin ko report ho gaya!");
  };

  window.submitQuiz = function(auto = false) {
    if (quizSubmitted || (!auto && !confirm("Test submit karein?"))) return;
    quizSubmitted = true; clearInterval(quizTimerInterval);
    let c = 0, w = 0, s = 0; wrongQs = [];
    activeQuestions.forEach((q,i) => { if (userAnswers[i] === null) { s++; wrongQs.push(q); } else if (Number(userAnswers[i]) === Number(q.ans)) c++; else { w++; wrongQs.push(q); } });
    const netMarks = Math.round(((c * curPosMarks) - (w * curNegMarks)) * 100) / 100;
    const maxMarks = Math.round((activeQuestions.length * curPosMarks) * 100) / 100;
    const acc = Math.round((c / activeQuestions.length) * 100);
    const hist = JSON.parse(localStorage.getItem('ssc_prog') || '[]');
    hist.unshift({t:$('quiz-title').innerText,c,tot:activeQuestions.length,acc,dt:new Date().toLocaleDateString()});
    localStorage.setItem('ssc_prog', JSON.stringify(hist.slice(0,20)));
    $('quiz-palette').className = "hidden";
    const rev = activeQuestions.map((q,i) => { const u = userAnswers[i], r = Number(q.ans), o = q.opts_en||[], ok = u !== null && Number(u) === r; return `<div class="p-3 rounded-xl border text-xs space-y-1 ${u===null?'bg-slate-50':(ok?'bg-emerald-50 border-emerald-200':'bg-red-50 border-red-200')}"><b>Q${i+1}. ${q.q_en}</b><p>${u===null?'Skipped':(ok?`✅ +${curPosMarks}`:`❌ -${curNegMarks}`)} ${u!==null?`• Your: <b>${String.fromCharCode(65+u)}) ${o[u]}</b>`:''}</p><p class="text-emerald-700">Right Answer: <b>${String.fromCharCode(65+r)}) ${o[r]}</b></p></div>`; }).join('');
    const coach = wrongQs.length ? `<button id="ai-coach-btn" onclick="explainQuizMistakes()" class="w-full bg-gradient-to-r from-purple-600 to-indigo-600 text-white py-2.5 rounded-xl text-xs font-bold shadow">🤖 AI Weak-Topic Coach</button><div id="ai-coach-out" class="hidden bg-white border border-purple-200 rounded-xl p-3 text-left text-xs text-slate-700 whitespace-pre-line"></div>` : '';
    $('quiz-body').innerHTML = `<div class="bg-indigo-50 border rounded-2xl p-4 text-center space-y-3"><div class="w-24 h-24 mx-auto bg-[#3b5bdb] text-white rounded-full flex flex-col items-center justify-center"><span class="font-extrabold text-lg">${netMarks}/${maxMarks}</span><span class="text-[10px]">MARKS</span></div><h3 class="font-extrabold text-lg">Accuracy: ${acc}%</h3><div class="grid grid-cols-3 gap-2 text-xs"><div class="bg-white p-2 rounded-xl"><b class="text-emerald-600 text-base">${c}</b><br>Correct</div><div class="bg-white p-2 rounded-xl"><b class="text-red-600 text-base">${w}</b><br>Wrong</div><div class="bg-white p-2 rounded-xl"><b class="text-slate-600 text-base">${s}</b><br>Skipped</div></div>${coach}<button onclick="goBack()" class="w-full bg-[#3b5bdb] text-white py-2.5 rounded-xl text-xs font-bold">Back to App</button></div><div class="space-y-2 pt-2">${rev}</div>`;
    $('quiz-body').scrollTop = 0;
  };
  window.explainQuizMistakes = async function() {
    const b = $('ai-coach-btn'), out = $('ai-coach-out'); b.disabled = true; out.classList.remove('hidden'); out.innerText = "Checking mistakes... ⏳";
    try { out.innerText = await askGemini(`Explain these SSC questions briefly in Hinglish:\n` + wrongQs.slice(0,5).map((q,i)=>`${i+1}. ${q.q_en.slice(0,100)} (Ans: ${(q.opts_en||[])[Number(q.ans)]||''})`).join('\n')); } catch(e){out.innerText="❌ "+e.message;} finally{b.disabled=false;}
  };

  // ================= PDF LOCK & SINGLE PAID PDF (BATCH PDFs STAY IN BATCH) =================
  function hasSinglePdfAccess(pdfId) {
    if (userProfile.isPremium || (currentUser && (currentUser.email||'').toLowerCase() === ADMIN_EMAIL)) return true;
    return (userProfile.purchasedBatches || []).includes('PDF_' + pdfId);
  }
  window.openPremiumPdfs = function(sub = 'All', upd = false) {
    const pills = ['All',...SUBJECTS].map(s => `<button onclick="openPremiumPdfs('${s}',true)" class="px-3 py-1 rounded-full text-[11px] font-bold shrink-0 ${s===sub?'bg-purple-700 text-white':'bg-white border text-slate-700'}">${s}</button>`).join('');
    const items = [...livePaidPdfs.filter(m => !!m.isSinglePaid).map(m => ({...m, isPaidCol: true})), ...liveFreePdfs.filter(m => !!m.locked).map(m => ({...m, isPaidCol: false}))].filter(m => sub === 'All' || m.subject === sub);
    const lh = items.length ? items.map(m => {
      const needBuy = !hasSinglePdfAccess(m.id), pr = Number(m.price || 20);
      return `<div class="bg-white p-3.5 border rounded-xl flex justify-between items-center gap-2.5 shadow-sm"><div class="flex items-center gap-2.5 min-w-0">${pdfThumbHtml(m)}<div class="min-w-0"><span class="text-[10px] font-bold ${needBuy?'bg-purple-100 text-purple-800':'bg-emerald-50 text-emerald-700'} px-2 py-0.5 rounded-full">${needBuy?`🔒 ₹${pr}`:'UNLOCKED ✅'} • ${m.subject}</span><p class="font-bold text-xs mt-1 truncate">${m.title}</p></div></div><button onclick="openPdfItem(${m.isPaidCol},'${m.id}')" class="${needBuy?'bg-orange-500':'bg-purple-700'} text-white text-[11px] font-bold px-3 py-1.5 rounded-lg shrink-0">${needBuy?`Buy ₹${pr} 🔒`:'Open PDF'}</button></div>`;
    }).join('') : '<div class="bg-white p-6 rounded-xl border text-xs text-slate-500 text-center">Abhi koi Single Premium PDF nahi hai. (Batch PDFs sirf Batch mein rahengi.)</div>';
    const fh = `<div class="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">${pills}</div>${lh}`;
    if (upd) { $('list-modal-body').innerHTML = fh; $('list-modal-scroll').scrollTop = 0; lucide.createIcons(); } else openFreshPage("Premium PDF", fh);
  };
  function getAllCatPdfs(cat) {
    const f = liveFreePdfs.filter(m => cat === 'free_pdf' ? (m.category === 'free_pdf' || !m.category) : m.category === cat).map(m => ({...m, isPaidCol: false}));
    const p = livePaidPdfs.filter(m => !!m.isSinglePaid && (cat === 'free_pdf' ? (m.category === 'free_pdf' || m.category === 'paid_pdf') : m.category === cat)).map(m => ({...m, isPaidCol: true}));
    return [...p, ...f];
  }
  window.openFreePdfs = function(sub = 'All', upd = false) {
    const pills = ['All',...SUBJECTS].map(s => `<button onclick="openFreePdfs('${s}',true)" class="px-3 py-1 rounded-full text-[11px] font-bold shrink-0 ${s===sub?'bg-emerald-600 text-white':'bg-white border text-slate-700'}">${s}</button>`).join('');
    const items = getAllCatPdfs('free_pdf').filter(m => !m.locked && !m.isSinglePaid && (sub === 'All' || m.subject === sub));
    const lh = items.length ? items.map(m => `<div class="bg-white p-3.5 border rounded-xl flex justify-between items-center gap-2.5 shadow-sm"><div class="flex items-center gap-2.5 min-w-0">${pdfThumbHtml(m)}<div class="min-w-0"><span class="text-[10px] font-bold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full">FREE • ${m.subject}</span><p class="font-bold text-xs mt-1 truncate">${m.title}</p></div></div><button onclick="openPdfItem(false,'${m.id}')" class="bg-emerald-600 text-white text-[11px] font-bold px-3 py-1.5 rounded-lg shrink-0">Open PDF</button></div>`).join('') : '<div class="bg-white p-6 rounded-xl border text-xs text-slate-500 text-center">Abhi koi Free PDF nahi hai.</div>';
    const fh = `<div class="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">${pills}</div>${lh}`;
    if (upd) { $('list-modal-body').innerHTML = fh; $('list-modal-scroll').scrollTop = 0; lucide.createIcons(); } else openFreshPage("Free PDF", fh);
  };
  window.openBooksPage = function(tab = 'All', upd = false) {
    const tabs = ['All','Free','Paid'].map(t => `<button onclick="openBooksPage('${t}',true)" class="px-4 py-1.5 rounded-xl text-xs font-bold ${t===tab?'bg-[#3b5bdb] text-white':'bg-white border text-slate-700'}">${t==='All'?'All Books':(t==='Free'?'Free E-Books':'Buy Books')}</button>`).join('');
    const allB = getAllCatPdfs('books');
    const list = tab === 'Free' ? allB.filter(m => !m.isPaidCol && !m.locked) : (tab === 'Paid' ? allB.filter(m => m.isPaidCol || m.locked) : allB);
    const cards = list.length ? list.map(m => {
      const needBuy = (m.isSinglePaid || m.locked) ? !hasSinglePdfAccess(m.id) : false, pr = Number(m.price || 50);
      return `<div class="bg-white rounded-2xl border shadow-sm overflow-hidden p-3 space-y-2.5">${m.thumb?`<div class="w-full h-44 bg-slate-100 rounded-xl flex items-center justify-center overflow-hidden"><img src="${m.thumb}" class="h-full w-full object-contain"></div>`:`<div class="w-full h-32 bg-amber-50 rounded-xl flex items-center justify-center"><i data-lucide="book-open" class="w-12 h-12 text-amber-500"></i></div>`}<div><span class="text-[10px] font-bold px-2 py-0.5 rounded-full ${needBuy?'bg-orange-100 text-orange-700':'bg-emerald-100 text-emerald-700'}">${m.isSinglePaid||m.locked?`BOOK ₹${pr}`:'FREE BOOK'} • ${m.subject}</span><h4 class="font-bold text-sm text-slate-900 mt-1">${m.title}</h4></div><button onclick="openPdfItem(${m.isPaidCol},'${m.id}')" class="w-full ${needBuy?'bg-orange-500':'bg-[#4c6ef5]'} text-white py-2.5 rounded-xl text-xs font-bold">${!needBuy?'Open Book PDF':`Buy Book ₹${pr} 🔒`}</button></div>`;
    }).join('') : '<div class="bg-white p-6 rounded-xl border text-xs text-slate-500 text-center">Abhi Books folder mein koi book nahi hai.</div>';
    const fh = `<div class="flex gap-2">${tabs}</div>${cards}`;
    if (upd) { $('list-modal-body').innerHTML = fh; $('list-modal-scroll').scrollTop = 0; lucide.createIcons(); } else openFreshPage("Books", fh);
  };
  window.openMaterialCategory = function(cat, title) {
    const all = getAllCatPdfs(cat);
    openFreshPage(title, all.length ? all.map(m => {
      const needBuy = (m.isSinglePaid || m.locked) ? !hasSinglePdfAccess(m.id) : false, pr = Number(m.price || 20);
      return `<div class="bg-white p-3.5 border rounded-xl flex justify-between items-center gap-2.5"><div class="flex items-center gap-2.5 min-w-0">${pdfThumbHtml(m)}<div class="min-w-0"><span class="text-[9px] font-bold px-1.5 py-0.5 rounded ${needBuy?'bg-orange-100 text-orange-700':'bg-emerald-100 text-emerald-700'}">${needBuy?`🔒 ₹${pr}`:(m.isSinglePaid||m.locked?'UNLOCKED':'FREE')} • ${m.subject}</span><p class="font-bold text-xs mt-1 truncate">${m.title}</p></div></div><button onclick="openPdfItem(${m.isPaidCol},'${m.id}')" class="${needBuy?'bg-orange-500':'bg-[#3b5bdb]'} text-white text-[11px] font-bold px-3 py-1.5 rounded-lg shrink-0">${!needBuy?'Open PDF':`Buy ₹${pr} 🔒`}</button></div>`;
    }).join('') : '<div class="bg-white p-6 rounded-xl border text-xs text-slate-500 text-center">Abhi is section mein koi PDF nahi hai.</div>');
  };
  const _origPdf = window.openPdfItem;
  window.openPdfItem = async function(isPaid, id) {
    const m = (isPaid ? livePaidPdfs : liveFreePdfs).find(x => x.id === id); if (!m) return;
    if (!isPaid && m.locked && !hasSinglePdfAccess(m.id)) { window.buySinglePdfModal(false, m.id); return; }
    if (isPaid && m.isSinglePaid && !hasSinglePdfAccess(m.id)) { window.buySinglePdfModal(true, m.id); return; }
    return _origPdf(isPaid, id);
  };
  window.buySinglePdfModal = function(isPaidCol, id) {
    const m = (isPaidCol ? livePaidPdfs : liveFreePdfs).find(x => x.id === id); if (!m) return;
    const price = Number(m.price || 20);
    if ($('rzp-coupon-box')) $('rzp-coupon-box').classList.add('hidden');
    if ($('rzp-coupon-msg')) $('rzp-coupon-msg').classList.add('hidden');
    $('rzp-batch-title').innerText = `📄 PDF: ${m.title}`; $('rzp-batch-price').innerHTML = `₹${price}`;
    const rzp = m.rzpLink || appConfig.rzpLink1 || '', qr = m.qrImg || appConfig.qrImg || '';
    let h = '';
    if (rzp) h += `<button onclick="openExternalUrl('${rzp}')" class="w-full bg-[#3b5bdb] text-white py-3 rounded-xl text-xs font-bold shadow">1. 💳 Pay ₹${price} via Razorpay Link</button>`;
    if (qr) h += `<div class="bg-amber-50 border border-amber-200 rounded-xl p-3 text-center space-y-2"><p class="text-xs font-bold text-amber-900">2. 📷 Scan QR Code & Pay ₹${price}</p><img src="${qr}" class="w-48 h-48 mx-auto rounded-xl border bg-white p-1 object-contain"><p class="text-[10px] text-slate-600">Payment ke baad screenshot Support par bhejein—Admin turant ye PDF unlock kar denge.</p></div>`;
    if (!h) h = `<div class="p-3 bg-slate-50 border rounded-xl text-xs text-slate-500">Admin ne abhi Razorpay Link ya QR Code add nahi kiya hai.</div>`;
    $('rzp-options-body').innerHTML = h;
    openPushModal('rzpModal');
  };
  const _origBuyBatch = window.buyBatchRazorpay;
  window.buyBatchRazorpay = function(id) { if ($('rzp-coupon-box')) $('rzp-coupon-box').classList.remove('hidden'); _origBuyBatch(id); };

  // ================= ADMIN: TEST SERIES FOLDERS + MARKS SCHEME + SINGLE PDFs =================
  if ($('adm-sec-tests') && !$('adm-ts-title')) {
    $('adm-sec-tests').insertAdjacentHTML('afterbegin', `
      <div class="bg-white p-3.5 rounded-2xl border-2 border-cyan-300 space-y-2">
        <h4 class="font-bold text-xs text-cyan-800">🏆 Create Test Series Folder (Paid ya Free — e.g. Ranks / Winner)</h4>
        <div class="grid grid-cols-2 gap-1.5">
          <select id="adm-ts-kind" onchange="$('adm-ts-price').value=(this.value==='free'?'0':'99');$('adm-ts-paid-opts').classList.toggle('hidden',this.value==='free')" class="border rounded-xl p-2 text-xs font-bold text-cyan-900">
            <option value="paid">🏆 Paid Test Series</option><option value="free">🟢 Free Test Series</option>
          </select>
          <select id="adm-ts-exam" class="border rounded-xl p-2 text-xs">${EXAMS.map(x=>`<option>${x}</option>`).join('')}<option value="All">All</option></select>
        </div>
        <input id="adm-ts-title" type="text" placeholder="Series Name (e.g. Ranks Test Series / Safalta Free)" class="w-full border rounded-xl p-2 text-xs">
        <div class="grid grid-cols-2 gap-1.5">
          <input id="adm-ts-price" type="number" value="99" placeholder="Price ₹ (0 for Free)" class="border rounded-xl p-2 text-xs">
          <input id="adm-ts-valid" type="text" placeholder="Validity (6 Months)" class="border rounded-xl p-2 text-xs">
        </div>
        <input id="adm-ts-desc" type="text" placeholder="Short Info (e.g. 20 Full Hard Mock Tests)" class="w-full border rounded-xl p-2 text-xs">
        <div id="adm-ts-paid-opts" class="space-y-2">
          <input id="adm-ts-rzp" type="url" placeholder="Razorpay Link for this Series (Optional)" class="w-full border rounded-xl p-2 text-xs">
          <div class="grid grid-cols-2 gap-1.5 bg-emerald-50 border border-emerald-200 rounded-xl p-2">
            <input id="adm-ts-coupon" type="text" placeholder="Coupon (Optional)" class="border rounded-lg p-1.5 text-xs bg-white uppercase">
            <input id="adm-ts-dprice" type="number" placeholder="Offer Price ₹" class="border rounded-lg p-1.5 text-xs bg-white">
          </div>
        </div>
        <button id="adm-ts-btn" onclick="admAddTestSeries()" class="w-full bg-[#0891b2] text-white py-2 rounded-xl text-xs font-bold shadow">Create Test Series Folder</button>
        <div id="adm-list-series" class="space-y-1.5 text-xs pt-1"></div>
      </div>`);
  }
  if ($('adm-t-batch') && !$('adm-t-pos')) {
    $('adm-t-batch').insertAdjacentHTML('afterend', `<div class="grid grid-cols-2 gap-1.5"><input id="adm-t-pos" type="number" step="0.5" value="2" placeholder="+Marks (2)" class="border rounded-xl p-2 text-xs"><input id="adm-t-neg" type="number" step="0.05" value="0.25" placeholder="-Negative (0.25)" class="border rounded-xl p-2 text-xs"></div>`);
  }
  window.admPublishTest = async function() {
    const t = V('adm-t-title'); if (!t || !admTempQs.length) return alert("Title aur questions daalein!");
    try {
      const data = { title:t, tag:$('adm-t-tag').value, exam:$('adm-t-exam').value, mins:parseInt($('adm-t-mins').value)||60, batchId:$('adm-t-batch').value, posMarks:parseFloat($('adm-t-pos')?.value)||2, negMarks:parseFloat($('adm-t-neg')?.value)||0.25, questions:admTempQs };
      if (editIds.test) { await db.collection('tests').doc(editIds.test).update(data); cancelEdit('test'); alert("✅ Quiz Updated!"); }
      else { data.createdAt = Date.now(); await db.collection('tests').add(data); await autoNotify("NEW TEST", `${t} (${data.exam}) added!`); cancelEdit('test'); alert("✅ Quiz Published!"); }
    } catch (e) { alert("❌ " + e.message); }
  };
  window.renderAdmSeries = function() {
    const box = $('adm-list-series'); if (!box) return;
    const sers = liveBatches.filter(b => b.isTestSeries);
    box.innerHTML = sers.length ? `<p class="font-bold text-[11px] text-cyan-800 pt-1">Test Series Folders (${sers.length}):</p>` + sers.map(s => `<div class="${Number(s.price)>0?'bg-cyan-50 border-cyan-200':'bg-emerald-50 border-emerald-200'} p-2 rounded-xl border flex justify-between items-center gap-1"><span class="truncate">${Number(s.price)>0?'🏆 ₹'+s.price:'🟢 FREE'} • <b>${s.title}</b> (${liveTests.filter(t=>t.batchId===s.id).length} Tests)</span><div class="flex gap-1.5 shrink-0"><button onclick="admEditSeriesPrice('${s.id}')" class="bg-white border px-2 py-0.5 rounded font-bold text-cyan-800">₹ Edit</button><button onclick="admDel('batches','${s.id}')" class="text-red-600 font-bold">Del</button></div></div>`).join('') : '';
  };
  db.collection('batches').onSnapshot(() => { if (window.renderAdmSeries) window.renderAdmSeries(); }, () => {});
  window.admAddTestSeries = async function() {
    const t = V('adm-ts-title'), kind = $('adm-ts-kind').value, price = kind === 'free' ? 0 : (parseInt($('adm-ts-price').value) || 0);
    if (!t) return alert("Test Series ka naam likhein!");
    const b = $('adm-ts-btn'); b.disabled = true; b.innerText = "Creating...";
    try {
      await db.collection('batches').add({ title:t, exam:$('adm-ts-exam').value, price, validity:V('adm-ts-valid')||'6 Months', desc:V('adm-ts-desc'), rzpLink1:kind==='free'?'':V('adm-ts-rzp'), couponCode:kind==='free'?'':V('adm-ts-coupon').toUpperCase(), discountPrice:(kind==='paid'&&$('adm-ts-dprice').value!=='')?(parseInt($('adm-ts-dprice').value)||0):null, isTestSeries:true, createdAt:Date.now() });
      ['adm-ts-title','adm-ts-valid','adm-ts-desc','adm-ts-rzp','adm-ts-coupon','adm-ts-dprice'].forEach(i => $(i).value = ''); $('adm-ts-price').value = kind === 'free' ? '0' : '99';
      await autoNotify("NEW TEST SERIES", `${t} (${price > 0 ? '₹' + price : 'FREE'}) launched!`);
      alert(`✅ "${t}" Ban Gaya!`);
    } catch (e) { alert("❌ " + e.message); } finally { b.disabled = false; b.innerText = "Create Test Series Folder"; }
  };
  window.admEditSeriesPrice = async function(id) { const s = liveBatches.find(x => x.id === id); if (!s) return; const np = prompt(`"${s.title}" ka naya Price ₹:`, s.price || 0); if (np !== null) { await db.collection('batches').doc(id).update({ price: Math.max(0, parseInt(np) || 0) }); alert("✅ Updated!"); } };
  window.admGrantTestSeries = async function(uid) {
    const sers = liveBatches.filter(b => b.isTestSeries && Number(b.price) > 0);
    if (!sers.length) return alert("Abhi koi Paid Test Series folder nahi hai!");
    const n = parseInt(prompt("Test Series number daalein:\n" + sers.map((s,i) => `${i+1}. ${s.title} (₹${s.price})`).join('\n')));
    if (n && sers[n-1]) { await db.collection('users').doc(uid).update({ purchasedBatches: firebase.firestore.FieldValue.arrayUnion(sers[n-1].id) }); alert(`✅ "${sers[n-1].title}" Unlocked!`); }
  };

  if ($('adm-sec-materials') && !$('adm-sp-title')) {
    $('adm-sec-materials').insertAdjacentHTML('afterbegin', `
      <div class="bg-white p-3.5 rounded-2xl border-2 border-orange-300 space-y-2">
        <h4 class="font-bold text-xs text-orange-800">🔒 Sell Single Paid PDF (Batch se Alag — ₹20 / ₹50)</h4>
        <input id="adm-sp-title" type="text" placeholder="PDF Title (e.g. History 500 One-Liner PDF)" class="w-full border rounded-xl p-2 text-xs">
        <div class="grid grid-cols-3 gap-1.5">
          <select id="adm-sp-cat" class="border rounded-xl p-2 text-xs"><option value="free_pdf">Notes PDF</option><option value="books">Paid Book</option><option value="syllabus_pyq">Syllabus/PYQ</option></select>
          <select id="adm-sp-subject" class="border rounded-xl p-2 text-xs">${SUBJECTS.map(s=>`<option>${s}</option>`).join('')}</select>
          <input id="adm-sp-price" type="number" placeholder="Price ₹ (20)" class="border rounded-xl p-2 text-xs">
        </div>
        <input id="adm-sp-rzp" type="url" placeholder="Razorpay Link for this PDF (Optional)" class="w-full border rounded-xl p-2 text-xs">
        <div class="bg-amber-50 border border-amber-200 rounded-xl p-2"><label class="block text-[11px] font-bold text-amber-900">🖼 Cover Photo (Optional)</label><input id="adm-sp-thumb" type="file" accept="image/*" class="w-full text-xs mt-1"></div>
        <div class="bg-orange-50 border border-orange-200 rounded-xl p-2"><label class="block text-[11px] font-bold text-orange-900">Direct PDF (Max 20 MB)</label><input id="adm-sp-file" type="file" accept="application/pdf" class="w-full text-xs mt-1"><p id="adm-sp-prog" class="hidden text-[11px] font-bold text-orange-700"></p></div>
        <input id="adm-sp-url" type="url" placeholder="Ya Google Drive PDF Link" class="w-full border rounded-xl p-2 text-xs">
        <button id="adm-sp-btn" onclick="admAddSinglePdf()" class="w-full bg-orange-500 text-white py-2.5 rounded-xl text-xs font-bold shadow">🔒 Publish Locked PDF</button>
        <div id="adm-list-singlepdfs" class="space-y-1.5 text-xs pt-1"></div>
      </div>`);
  }
  window.renderAdmSinglePdfs = function() {
    const box = $('adm-list-singlepdfs'); if (!box) return;
    const singles = livePaidPdfs.filter(x => x.isSinglePaid);
    box.innerHTML = singles.length ? `<p class="font-bold text-[11px] text-orange-800 pt-1">Locked Single PDFs (${singles.length}):</p>` + singles.map(d => `<div class="bg-orange-50 p-2 rounded-xl border border-orange-200 flex justify-between items-center gap-1"><span class="truncate">🔒 <b>₹${d.price||20}</b> • ${d.title}</span><div class="flex gap-1.5 shrink-0"><button onclick="admEditSinglePdfPrice('${d.id}')" class="bg-white border px-2 py-0.5 rounded font-bold text-orange-800">₹ Edit</button><button onclick="admDelPaidPdf('${d.id}','${d.batchId}')" class="text-red-600 font-bold">Del</button></div></div>`).join('') : '';
  };
  db.collection('paid_pdfs').onSnapshot(() => { if (window.renderAdmSinglePdfs) window.renderAdmSinglePdfs(); }, () => {});
  window.admAddSinglePdf = async function() {
    const t = V('adm-sp-title'), price = parseInt($('adm-sp-price').value) || 20, fIn = $('adm-sp-file'), u = V('adm-sp-url'), f = fIn.files[0], tf = $('adm-sp-thumb').files[0];
    if (!t || (!f && !u)) return alert("Title aur PDF File ya Link daalein!");
    if (f && f.size > 20*1024*1024) return alert("Max 20 MB.");
    const b = $('adm-sp-btn'), pr = $('adm-sp-prog'); b.disabled = true; b.innerText = "Publishing...";
    try {
      const data = { title:t, category:$('adm-sp-cat').value, subject:$('adm-sp-subject').value, price, isSinglePaid:true, rzpLink:V('adm-sp-rzp'), hasEmbeddedPdf:!!f, createdAt:Date.now() };
      if (tf) data.thumb = await compressImg(tf, 600);
      const ref = await db.collection('paid_pdfs').add(data), vbid = 'PDF_' + ref.id;
      await db.collection('paid_pdfs').doc(ref.id).update({ batchId: vbid });
      if (f) { const ch = await readPdfChunks(f, pr); for (let i = 0; i < ch.length; i += 4) { pr.innerText = `Uploading ${Math.min(i+4,ch.length)}/${ch.length}...`; await Promise.all(ch.slice(i,i+4).map((dt,k) => db.collection('batches').doc(vbid).collection('paid_pdf_chunks').add({materialId:ref.id,index:i+k,data:dt}))); } }
      else await db.collection('paid_pdf_links').doc(ref.id).set({ batchId: vbid, url: u });
      pr.classList.add('hidden'); ['adm-sp-title','adm-sp-price','adm-sp-rzp','adm-sp-url','adm-sp-file','adm-sp-thumb'].forEach(i => $(i).value = '');
      await autoNotify("NEW PAID PDF", `${t} (Sirf ₹${price}) launched!`);
      alert(`✅ Locked PDF (₹${price}) Live Ho Gaya!`);
    } catch (e) { alert("❌ " + e.message); } finally { b.disabled = false; b.innerText = "🔒 Publish Locked PDF"; }
  };
  window.admEditSinglePdfPrice = async function(id) { const d = livePaidPdfs.find(x => x.id === id); if (!d) return; const np = prompt("Naya Price ₹:", d.price || 20); if (np !== null) { await db.collection('paid_pdfs').doc(id).update({ price: Math.max(0, parseInt(np) || 0) }); alert("✅ Updated!"); } };
  window.admToggleLockFreePdf = async function(id) { const d = liveFreePdfs.find(x => x.id === id); if (!d) return; const np = prompt(`"${d.title}" Lock Price ₹ (0 = Free):`, d.price || 20); if (np === null) return; const val = Math.max(0, parseInt(np) || 0); await db.collection('free_pdfs').doc(id).update({ locked: val > 0, price: val }); alert(val > 0 ? `🔒 ₹${val} Lock!` : "🟢 Free!"); };
  window.admGrantSinglePdf = async function(uid) {
    const allLocked = [...livePaidPdfs.filter(x => x.isSinglePaid).map(x => ({id:x.id,title:x.title,price:x.price||20})), ...liveFreePdfs.filter(x => x.locked).map(x => ({id:x.id,title:x.title,price:x.price||20}))];
    if (!allLocked.length) return alert("Abhi koi Locked Single PDF nahi hai!");
    const n = parseInt(prompt("PDF number daalein:\n" + allLocked.map((p,i) => `${i+1}. ${p.title} (₹${p.price})`).join('\n')));
    if (n && allLocked[n-1]) { await db.collection('users').doc(uid).update({ purchasedBatches: firebase.firestore.FieldValue.arrayUnion('PDF_' + allLocked[n-1].id) }); alert("✅ Unlocked!"); }
  };

  const _origAdmStart = window.startAdminListeners;
  window.startAdminListeners = function() {
    _origAdmStart();
    if (window.renderAdmSinglePdfs) window.renderAdmSinglePdfs();
    if (window.renderAdmSeries) window.renderAdmSeries();
    adminUnsubs.push(db.collection('batches').onSnapshot(s => {
      $('adm-list-batches').innerHTML = s.docs.filter(d => !d.data().isTestSeries).map(doc => {
        const id = doc.id, d = doc.data();
        return `<div class="bg-white p-2 rounded-xl border flex justify-between items-center gap-1"><div><b>${d.title} (₹${d.price})</b>${d.couponCode?`<br><span class="text-[10px] text-emerald-700 font-bold">🎟 Code: ${d.couponCode} → ₹${d.discountPrice}</span>`:''}</div><div class="flex gap-2 shrink-0"><button onclick="admEditBatch('${id}')" class="text-[#2740a8] font-bold">Edit</button><button onclick="admDel('batches','${id}')" class="text-red-600 font-bold">Del</button></div></div>`;
      }).join('');
    }));
    adminUnsubs.push(db.collection('free_pdfs').onSnapshot(s => {
      $('adm-list-freepdfs').innerHTML = s.docs.map(doc => {
        const id = doc.id, d = doc.data();
        return `<div class="bg-white p-2 rounded-xl border flex justify-between items-center gap-1"><span class="truncate">${d.locked?`🔒 ₹${d.price||20}`:'🟢'} ${d.title}</span><div class="flex gap-1 shrink-0"><button onclick="admToggleLockFreePdf('${id}')" class="bg-orange-100 text-orange-800 px-1.5 py-0.5 rounded font-bold">🔒 ₹</button><button onclick="admEditFreePdf('${id}')" class="text-[#2740a8] font-bold">Edit</button><button onclick="admTriggerEditThumb('free_pdfs','${id}')" class="bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded font-bold">🖼</button>${d.thumb?`<button onclick="admRemoveThumb('free_pdfs','${id}')" class="bg-slate-200 px-1.5 py-0.5 rounded font-bold">✕</button>`:''}<button onclick="admDelFreePdf('${id}')" class="text-red-600 font-bold">Del</button></div></div>`;
      }).join('');
    }));
    adminUnsubs.push(db.collection('users').onSnapshot(s => {
      $('adm-list-users').innerHTML = s.docs.map(doc => {
        const id = doc.id, d = doc.data();
        return `<div class="p-2 border rounded-xl flex justify-between items-center gap-1"><div><b>${d.name}</b> (${d.phone||''})<br><span class="text-slate-500">${d.email}</span></div><div class="flex gap-1 shrink-0"><button onclick="admGrantBatch('${id}')" class="bg-emerald-600 text-white px-1.5 py-1 rounded font-bold">+Batch</button><button onclick="admGrantTestSeries('${id}')" class="bg-cyan-600 text-white px-1.5 py-1 rounded font-bold">+Series</button><button onclick="admGrantSinglePdf('${id}')" class="bg-orange-500 text-white px-1.5 py-1 rounded font-bold">+PDF</button></div></div>`;
      }).join('');
    }));
    adminUnsubs.push(db.collection('doubts').onSnapshot(s => {
      $('adm-list-doubts').innerHTML = s.docs.map(doc => {
        const id = doc.id, d = doc.data();
        return `<div class="p-2 border rounded-xl space-y-1"><div><b>${d.userName}:</b> ${d.question}</div>${d.reply?`<p class="text-emerald-700">${d.reply}</p>`:`<div class="flex gap-1.5"><button onclick="admReplyDoubt('${id}')" class="bg-violet-600 text-white px-2 py-0.5 rounded font-bold">Reply</button><button onclick='admAiDraftDoubt("${id}", ${JSON.stringify(d.question||"")})' class="bg-indigo-600 text-white px-2 py-0.5 rounded font-bold">✨ AI Draft</button></div>`}</div>`;
      }).join('');
    }));
  };
  if ($('adm-cfg-apk') && !$('adm-off-upd-btn')) $('adm-cfg-apk').insertAdjacentHTML('afterend', `<button id="adm-off-upd-btn" onclick="admDisableUpdatePopup()" class="w-full bg-slate-200 text-slate-800 py-2 rounded-xl text-xs font-bold mt-1">❌ Turn OFF Update Popup</button>`);
  window.admDisableUpdatePopup = async function() { try { await db.collection('app_config').doc('main').set({ latestApkVer: 0, forceUpdate: false }, { merge: true }); if ($('updateModal')) $('updateModal').classList.add('hidden'); alert("✅ Update Popup Band!"); } catch (e) { alert("❌ " + e.message); } };

  // AI SUPERPOWERS
  async function askGemini(prompt) { const r = await callApi({ action: "ai", prompt: prompt.slice(0, 3800) }); if (!r || !r.ok) throw new Error((r && r.msg) || "AI error"); return (r.text || "").trim(); }
  if ($('adm-scroll') && !$('adm-ai-cmd')) {
    $('adm-scroll').insertAdjacentHTML('afterbegin', `<div class="bg-gradient-to-r from-[#1a2e8a] to-[#3b5bdb] text-white p-3.5 rounded-2xl shadow-md space-y-2"><div class="flex items-center justify-between"><p class="font-extrabold text-xs">🤖 AI Folder Command Center</p><span class="text-[9px] bg-white/20 px-2 py-0.5 rounded-full">Live Control</span></div><textarea id="adm-ai-cmd" rows="2" placeholder="Command dein (e.g. 'Delhi Police batch ka price 99 karo', 'Polity ke 25 hard MCQ Ranks Test Series mein dalo')" class="w-full text-slate-900 rounded-xl p-2 text-xs"></textarea><button id="adm-ai-cmd-btn" onclick="admRunAiCmd()" class="w-full bg-orange-500 text-white py-2 rounded-xl text-xs font-bold shadow">⚡ Run AI Command</button></div>`);
  }
  const tc = $('adm-sec-tests') ? $('adm-sec-tests').querySelectorAll('.bg-white')[1] || $('adm-sec-tests').firstElementChild : null;
  if (tc && !$('adm-ai-topic')) {
    tc.insertAdjacentHTML('afterbegin', `<div class="bg-gradient-to-r from-indigo-50 to-purple-50 border-2 border-indigo-200 p-3 rounded-xl space-y-2 mb-2"><p class="font-extrabold text-xs text-indigo-900">✨ Deep AI Quiz Generator (Up to 100 Hard MCQs)</p><input id="adm-ai-topic" type="text" placeholder="Topic (e.g. Indian Polity Articles, Modern History)" class="w-full bg-white border rounded-lg p-2 text-xs"><div class="grid grid-cols-3 gap-1.5"><select id="adm-ai-qcnt" class="bg-white border rounded-lg p-2 text-xs font-semibold"><option value="10">10 Qs</option><option value="25" selected>25 Qs</option><option value="50">50 Qs</option><option value="100">100 Qs</option></select><select id="adm-ai-diff" class="bg-white border rounded-lg p-2 text-xs font-semibold"><option value="Hard">Hard (Tier-2)</option><option value="Extreme">Extreme Hard</option><option value="Moderate">Moderate PYQ</option></select><select id="adm-ai-lang" class="bg-white border rounded-lg p-2 text-xs font-semibold"><option value="English">English</option><option value="Hindi">Hindi</option><option value="Bilingual">Bilingual</option></select></div><input id="adm-ai-focus" type="text" placeholder="Deep Focus (Optional: Statement-based, Chronology, PYQ)" class="w-full bg-white border rounded-lg p-2 text-xs"><button id="adm-ai-qbtn" onclick="admAiGenQuiz()" class="w-full bg-gradient-to-r from-[#3b5bdb] to-purple-600 text-white py-2.5 rounded-lg text-xs font-bold shadow">✨ Generate Deep MCQs with AI</button></div>`);
  }
  if ($('adm-b-desc') && !$('adm-b-ai-btn')) $('adm-b-desc').insertAdjacentHTML('beforebegin', `<button id="adm-b-ai-btn" onclick="admAiBatchDesc()" class="w-full bg-indigo-50 border border-indigo-200 text-indigo-800 py-1.5 rounded-xl text-[11px] font-bold">✨ AI se Course Description Likhwao</button>`);
  if ($('adm-a-msg') && !$('adm-a-ai-btn')) $('adm-a-msg').insertAdjacentHTML('beforebegin', `<button id="adm-a-ai-btn" onclick="admAiAlertMsg()" class="w-full bg-indigo-50 border border-indigo-200 text-indigo-800 py-1.5 rounded-xl text-[11px] font-bold">✨ AI se Alert Message Likhwao</button>`);
  if ($('doubt-input') && !$('ai-doubt-btn')) $('doubt-input').insertAdjacentHTML('afterend', `<button id="ai-doubt-btn" onclick="askAiDoubt()" class="w-full bg-gradient-to-r from-purple-600 to-indigo-600 text-white py-2.5 rounded-xl text-xs font-bold shadow">🤖 Ask AI Tutor (2 Sec Solution)</button><div id="ai-doubt-ans" class="hidden bg-indigo-50 border border-indigo-200 rounded-xl p-3 text-xs text-slate-800 whitespace-pre-line max-h-56 overflow-y-auto"></div>`);

  async function genDeepMcqs(topic, total, diff, lang, focus, onProg) {
    let out = []; const rule = diff === 'Extreme' ? "Extreme Hard UPSC/SSC Tier-2: multi-statement, assertion-reason, chronology, exact clauses." : (diff === 'Hard' ? "Hard SSC CGL Tier-2 conceptual analytical MCQs." : "SSC PYQ level MCQs.");
    while (out.length < total) {
      const need = Math.min(20, total - out.length); if (onProg) onProg(out.length, total);
      const avoid = out.slice(-5).map(x => x.q_en.slice(0, 40)).join(" | ");
      const txt = await askGemini(`Generate exactly ${need} unique ${rule} MCQs on "${topic}" in ${lang}.${focus?' Focus: '+focus:''}${avoid?' Avoid: '+avoid:''} Return ONLY JSON array: [{"q_en":"...","q_hi":"...","opts_en":["A","B","C","D"],"ans":0,"section":"General Awareness"}]`);
      const m = txt.match(/\[[\s\S]*\]/); if (!m) break;
      const valid = JSON.parse(m[0]).map(it => ({q_en:String(it.q_en||it.q||'').trim(), q_hi:String(it.q_hi||'').trim(), opts_en:(it.opts_en||it.options||[it.a,it.b,it.c,it.d]).slice(0,4).map(String), ans:Math.min(3,Math.max(0,parseInt(it.ans??0)||0)), section:String(it.section||topic).slice(0,25)})).filter(x => x.q_en && x.opts_en.length === 4);
      if (!valid.length) break; out = out.concat(valid);
    }
    return out.slice(0, total);
  }
  window.admAiGenQuiz = async function() {
    const topic = V('adm-ai-topic') || V('adm-t-title'), cnt = parseInt($('adm-ai-qcnt').value) || 25, diff = $('adm-ai-diff').value, lang = $('adm-ai-lang').value, focus = V('adm-ai-focus');
    if (!topic) return alert("Pehle Topic likhein!"); const b = $('adm-ai-qbtn'); b.disabled = true;
    try {
      const qs = await genDeepMcqs(topic, cnt, diff, lang, focus, (d, t) => b.innerText = `Deep AI Generating: ${d}/${t}...`);
      if (!qs.length) throw new Error("Generate nahi hua!"); admTempQs = admTempQs.concat(qs);
      if (!V('adm-t-title')) $('adm-t-title').value = `${topic} (${diff})`; renderAdmQPreview();
      alert(`✅ ${qs.length} Deep MCQs Load Ho Gaye!`);
    } catch (e) { alert("❌ " + e.message); } finally { b.disabled = false; b.innerText = "✨ Generate Deep MCQs with AI"; }
  };
  window.admRunAiCmd = async function() {
    const cmd = V('adm-ai-cmd'); if (!cmd) return alert("Command likhein!"); const b = $('adm-ai-cmd-btn'); b.disabled = true; b.innerText = "AI samajh raha hai...";
    try {
      const ctx = { batches: liveBatches.filter(x=>!x.isTestSeries).map(x => ({id:x.id,title:x.title,price:x.price,exam:x.exam})), testSeries: liveBatches.filter(x=>x.isTestSeries).map(x => ({id:x.id,title:x.title,price:x.price})), tests: liveTests.slice(0,12).map(x => ({id:x.id,title:x.title,tag:x.tag})), freePdfs: liveFreePdfs.slice(0,12).map(x => ({id:x.id,title:x.title,price:x.price||0})), singlePdfs: livePaidPdfs.filter(x=>x.isSinglePaid).slice(0,12).map(x=>({id:x.id,title:x.title,price:x.price||20})) };
      const txt = await askGemini(`Admin Assistant for SSC MIND MAP. Folders: ${JSON.stringify(ctx).slice(0,1800)}. Command: "${cmd}". Return ONLY ONE JSON: {"action":"update_batch|lock_pdf|create_batch|create_series|create_test|add_alert|add_vacancy|delete_doc","col":"...","docId":"...","price":20,"data":{},"topic":"...","count":20,"diff":"Hard","lang":"English","title":"...","tag":"Free Weekly Test","exam":"SSC CGL","batchId":"FREE","mins":30,"summary":"..."}`);
      const m = txt.match(/\{[\s\S]*\}/); if (!m) throw new Error("Command samajh nahi aaya!"); const plan = JSON.parse(m[0]);
      if (!confirm(`🤖 AI Plan:\n${plan.summary||plan.action}\n\nApply karein?`)) return;
      if (plan.action === 'update_batch' && plan.docId) await db.collection('batches').doc(plan.docId).update(plan.data||{});
      else if (plan.action === 'lock_pdf' && plan.docId) { const pr = Math.max(0,parseInt(plan.price)||0); await db.collection(plan.col==='paid_pdfs'?'paid_pdfs':'free_pdfs').doc(plan.docId).update(plan.col==='paid_pdfs'?{price:pr}:{locked:pr>0,price:pr}); }
      else if (plan.action === 'create_batch') await db.collection('batches').add({...(plan.data||{}),isTestSeries:false,createdAt:Date.now()});
      else if (plan.action === 'create_series') await db.collection('batches').add({...(plan.data||{}),isTestSeries:true,createdAt:Date.now()});
      else if (plan.action === 'create_test') { const cnt = Math.min(100,parseInt(plan.count)||20), qs = await genDeepMcqs(plan.topic||plan.title,cnt,plan.diff||'Hard',plan.lang||'English','',(d,t)=>b.innerText=`Creating: ${d}/${t}...`); await db.collection('tests').add({title:plan.title||plan.topic,tag:plan.tag||'Free Weekly Test',exam:plan.exam||'All',mins:parseInt(plan.mins)||cnt,batchId:plan.batchId||'FREE',posMarks:2,negMarks:0.25,questions:qs,createdAt:Date.now()}); }
      else if (plan.action === 'add_alert') await db.collection('announcements').add({...(plan.data||{}),createdAt:Date.now()});
      else if (plan.action === 'add_vacancy') await db.collection('vacancies').add({...(plan.data||{}),createdAt:Date.now()});
      else if (plan.action === 'delete_doc' && plan.col && plan.docId) await db.collection(plan.col).doc(plan.docId).delete();
      $('adm-ai-cmd').value = ''; alert("✅ Folder Updated Live!");
    } catch (e) { alert("❌ " + e.message); } finally { b.disabled = false; b.innerText = "⚡ Run AI Command"; }
  };
  window.admAiBatchDesc = async function() { const b = $('adm-b-ai-btn'); b.disabled = true; try { $('adm-b-desc').value = await askGemini(`Write 4 short Hinglish bullets for SSC batch "${V('adm-b-title')||'Target Batch'}" (${$('adm-b-exam').value}, Rs ${V('adm-b-price')||199}).`); } catch(e){alert(e.message);} finally{b.disabled=false;} };
  window.admAiAlertMsg = async function() { const b = $('adm-a-ai-btn'); b.disabled = true; try { $('adm-a-msg').value = (await askGemini(`Write 1 exciting 1-line Hinglish notification for SSC app tag "${V('adm-a-title')||'UPDATE'}".`)).replace(/^["']|["']$/g,''); } catch(e){alert(e.message);} finally{b.disabled=false;} };
  window.admAiDraftDoubt = async function(id, q) { try { const r = await askGemini(`SSC teacher solution in Hinglish: "${q}"`), e = prompt("AI Reply:", r); if (e) await db.collection('doubts').doc(id).update({reply:e,status:'resolved'}); } catch(err){alert(err.message);} };
  window.askAiDoubt = async function() { const q = V('doubt-input'); if (!q) return alert("Sawaal likhein!"); const b = $('ai-doubt-btn'), out = $('ai-doubt-ans'); b.disabled = true; out.classList.remove('hidden'); out.innerText = "Soch raha hoon... ⏳"; try { out.innerText = await askGemini(`SSC ${$('doubt-subject').value} tutor solution in Hinglish with trick:\n${q}`); } catch(e){out.innerText="❌ "+e.message;} finally{b.disabled=false;} };
})();
