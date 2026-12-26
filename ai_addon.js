(function() {
  document.querySelectorAll('[onclick*="aiNotesModal"]').forEach(el => el.remove());
  if ($('aiNotesModal')) $('aiNotesModal').remove();
  if ($('home-notif-box')) $('home-notif-box').remove();

  const esc = s => String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const escJs = s => String(s || '').replace(/\\/g,'\\\\').replace(/'/g,"\\'");

  const EXAM_SUBJECTS = {
    "Delhi Police": ["GK & Current Affairs", "Reasoning", "Numerical Ability", "Computer"],
    "SSC CGL": ["General Intelligence & Reasoning", "General Awareness", "Quantitative Aptitude", "English Comprehension"],
    "SSC CHSL": ["General Intelligence & Reasoning", "General Awareness", "Quantitative Aptitude", "English Language"],
    "SSC GD": ["General Intelligence & Reasoning", "General Knowledge & GA", "Elementary Mathematics", "Hindi", "English"],
    "SSC MTS": ["Numerical & Mathematical Ability", "Reasoning Ability", "General Awareness", "English Language"],
    "Railway Exams": ["Mathematics", "General Intelligence & Reasoning", "General Awareness", "General Science"],
    "All": ["General Awareness", "Reasoning", "Quantitative Aptitude", "English Language", "Computer", "Hindi", "General Science", "Static GK", "Current Affairs"]
  };

  function showQuizToast(msg, bg = 'bg-slate-900') {
    let el = $('quiz-mini-toast');
    if (!el) {
      document.body.insertAdjacentHTML('beforeend', `<div id="quiz-mini-toast" class="hidden fixed top-16 left-1/2 -translate-x-1/2 px-4 py-2 rounded-full text-white text-xs font-extrabold shadow-2xl z-[75] whitespace-nowrap"></div>`);
      el = $('quiz-mini-toast');
    }
    el.className = `fixed top-16 left-1/2 -translate-x-1/2 px-4 py-2 rounded-full text-white text-xs font-extrabold shadow-2xl z-[75] whitespace-nowrap ${bg}`;
    el.innerText = msg;
    clearTimeout(el._tm);
    el._tm = setTimeout(() => el.classList.add('hidden'), 1800);
  }

  function pdfLogoHtml(m, isPrem = false) {
    if (m && m.thumb) {
      return `<img src="${m.thumb}" class="w-12 h-12 rounded-xl object-cover border ${isPrem?'border-purple-200':'border-red-100'} shrink-0 bg-slate-100 shadow-sm">`;
    }
    if (isPrem) {
      return `<div class="w-12 h-12 rounded-xl bg-purple-100 border border-purple-200 flex items-center justify-center shrink-0 shadow-sm"><svg viewBox="0 0 36 36" class="w-9 h-9"><path d="M8 4h14l8 8v20a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" fill="#7c3aed"/><path d="M22 4v8h8" fill="#c4b5fd"/><rect x="8" y="16" width="20" height="8" rx="2" fill="#fde047"/><text x="18" y="22.3" font-size="6.5" font-weight="900" text-anchor="middle" fill="#4c1d95">PDF</text><circle cx="28" cy="28" r="5" fill="#f59e0b"/><text x="28" y="30" font-size="6" text-anchor="middle" fill="#fff">★</text></svg></div>`;
    }
    return `<div class="w-12 h-12 rounded-xl bg-red-50 border border-red-200 flex items-center justify-center shrink-0 shadow-sm"><svg viewBox="0 0 36 36" class="w-9 h-9"><path d="M8 4h14l8 8v20a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" fill="#ef4444"/><path d="M22 4v8h8" fill="#fca5a5"/><rect x="8" y="17" width="20" height="8.5" rx="2" fill="#fff"/><text x="18" y="23.5" font-size="6.8" font-weight="900" text-anchor="middle" fill="#dc2626">PDF</text></svg></div>`;
  }

  function getLogoHtml(customUrl, sizeCls = 'w-12 h-12', isPaid = false) {
    const src = customUrl || appConfig.appLogo || '';
    const ring = isPaid ? 'border-amber-500 bg-amber-50' : 'border-[#1a2e8a] bg-rose-50';
    if (src) return `<div class="${sizeCls} rounded-full ${ring} border-2 overflow-hidden flex items-center justify-center shrink-0 shadow-sm bg-white"><img src="${src}" class="w-full h-full object-cover"></div>`;
    return `<div class="${sizeCls} rounded-full ${ring} border-2 flex items-center justify-center shrink-0 shadow-sm"><div class="w-[78%] h-[78%] rounded-full ${isPaid?'bg-gradient-to-br from-amber-500 to-orange-600':'rwa-header'} flex items-center justify-center text-white font-extrabold text-[8.5px] leading-tight text-center">SSC<br>MAP</div></div>`;
  }

  function folderLogoFrame(customUrl, isPaid = false) {
    const bg = isPaid ? 'from-amber-100 via-orange-50 to-amber-100 border-amber-200' : 'from-rose-100 via-slate-50 to-slate-200 border-slate-200';
    return `<div class="w-20 h-14 rounded-xl bg-gradient-to-r ${bg} border flex items-center justify-center shrink-0">${getLogoHtml(customUrl, 'w-11 h-11', isPaid)}</div>`;
  }

  function compressLogoImg(f, size = 240) {
    return new Promise((res, rej) => {
      const r = new FileReader();
      r.onload = e => {
        const img = new Image();
        img.onload = () => {
          const c = document.createElement('canvas'), sc = Math.min(1, size / Math.max(img.width, img.height));
          c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          let out = c.toDataURL('image/png');
          if (out.length > 180000) out = c.toDataURL('image/jpeg', 0.85);
          res(out);
        };
        img.src = e.target.result;
      };
      r.onerror = rej; r.readAsDataURL(f);
    });
  }

  function formatTestDate(ts) {
    const d = new Date(ts || Date.now()), months = ["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"];
    return `${String(d.getDate()).padStart(2,'0')} ${months[d.getMonth()]} ${d.getFullYear()} | ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
  }

  function formatHMS(sec) {
    sec = Math.max(0, Math.floor(sec || 0));
    return `${String(Math.floor(sec/3600)).padStart(2,'0')}:${String(Math.floor((sec%3600)/60)).padStart(2,'0')}:${String(sec%60).padStart(2,'0')}`;
  }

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
  if ($('rwa-grid')) $('rwa-grid').innerHTML = NEW_CARDS.map(x => `<button onclick="${x.fn}" class="bg-white card-ui rounded-2xl p-3 shadow-sm border border-slate-100 flex flex-col items-center gap-2"><div class="w-12 h-12 rounded-2xl ${x.c} flex items-center justify-center shadow-inner">${x.svg}</div><span class="text-xs font-extrabold text-center leading-tight">${x.t}</span></button>`).join('');
  if ($('home-greeting-name')) $('home-greeting-name').className = "font-extrabold text-base px-0.5";

  const _origAutoNotify = window.autoNotify;
  window.autoNotify = async function(tag, msg) { if (_origAutoNotify) await _origAutoNotify(tag, msg); try { callApi({ action: "push", title: `SSC MIND MAP • ${tag}`, body: msg }).catch(() => {}); } catch(_) {} };
  const _origAdmAddAlert = window.admAddAlert;
  window.admAddAlert = async function() { const tag = V('adm-a-title') || "UPDATE", msg = V('adm-a-msg'), isEdit = !!editIds.alert; await _origAdmAddAlert(); if (!isEdit && msg) try { callApi({ action: "push", title: `SSC MIND MAP • ${tag}`, body: msg }).catch(() => {}); } catch(_) {} };

  window.renderTopBatches = function() {
    const paid = liveBatches.filter(b => !b.isTestSeries && Number(b.price) > 0 && (selectedExam === 'All' || b.exam === selectedExam || b.exam === 'All'));
    $('top-batches-slider').innerHTML = paid.length ? paid.map(b => `<div onclick="openCourseModal('${b.id}')" class="w-full min-w-full snap-center bg-slate-900 rounded-2xl shadow-sm border overflow-hidden cursor-pointer">${b.thumb ? `<img src="${b.thumb}" class="w-full aspect-video object-contain bg-slate-900">` : `<div class="w-full aspect-video rwa-header flex flex-col items-center justify-center text-white p-4 text-center"><span class="text-[10px] bg-white/20 px-2.5 py-0.5 rounded-full mb-1">${b.exam}</span><b class="text-base">${b.title}</b><span class="mt-2 bg-orange-500 px-3 py-0.5 rounded-full text-xs font-extrabold">₹${b.price}</span></div>`}</div>`).join('') : `<div class="w-full bg-white card-ui border border-dashed rounded-2xl p-4 text-center text-xs text-slate-500">Admin se Paid Batch add karne par yahan Full HD Thumbnail dikhega.</div>`;
    $('top-batches-dots').innerHTML = paid.map(() => `<span class="w-1.5 h-1.5 rounded-full bg-indigo-300"></span>`).join('');
  };

  const isWeeklyFolder = b => b && b.isTestSeries && (b.seriesType === 'weekly' || (Number(b.price) === 0 && (b.title||'').toLowerCase().includes('weekly')));
  const isWeeklyTest = (t, wkIds) => t && ((t.tag||'').toLowerCase().includes('weekly') || (wkIds && wkIds.includes(t.batchId)));

  window.populateBatchDropdowns = function() {
    const vidBatches = liveBatches.filter(b => !b.isTestSeries);
    const weeklyFolders = liveBatches.filter(b => isWeeklyFolder(b));
    const freeSeries = liveBatches.filter(b => b.isTestSeries && !isWeeklyFolder(b) && Number(b.price) === 0);
    const paidSeries = liveBatches.filter(b => b.isTestSeries && Number(b.price) > 0);
    const foVid = `<option value="FREE">Free for All</option>` + vidBatches.map(b => `<option value="${b.id}">${b.title} (₹${b.price})</option>`).join('');
    if ($('adm-c-batch')) $('adm-c-batch').innerHTML = foVid;
    const foTest = `<option value="FREE">Free (Standalone / Default Exam Folder)</option>`
      + (weeklyFolders.length ? `<optgroup label="📅 Free Weekly Test Folders">` + weeklyFolders.map(b => `<option value="${b.id}">📅 ${b.title} (WEEKLY FREE)</option>`).join('') + `</optgroup>` : '')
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
  };const ICON_THEMES = [
    {bg:'bg-amber-50 border-amber-200', ic:'text-amber-500'},
    {bg:'bg-sky-50 border-sky-200', ic:'text-sky-600'},
    {bg:'bg-emerald-50 border-emerald-200', ic:'text-emerald-600'},
    {bg:'bg-indigo-50 border-indigo-200', ic:'text-indigo-600'}
  ];

  function testCardHtml(t, isFree, idx = 0) {
    const qLen = (t.questions||[]).length, pos = Number(t.posMarks ?? 2), maxM = Math.round(qLen * pos * 100) / 100;
    const o = hasBatchAccess(t.batchId);
    const th = isFree ? ICON_THEMES[idx % ICON_THEMES.length] : {bg:'bg-amber-50 border-amber-300', ic:'text-amber-600'};
    return `<div onclick="startTestById('${t.id}')" class="bg-white rounded-2xl border ${isFree?'border-slate-200':'border-amber-200'} shadow-sm overflow-hidden cursor-pointer active:scale-[0.99] transition">
      <div class="p-3.5 space-y-2.5">
        <div class="flex items-center gap-1.5 flex-wrap">
          <span class="text-[10px] font-extrabold px-2 py-0.5 rounded ${isFree?'bg-emerald-600 text-white':'bg-gradient-to-r from-amber-500 to-orange-500 text-white'}">${isFree?'FREE':'PAID'}</span>
          <span class="text-[10px] font-bold px-2 py-0.5 rounded border border-rose-300 text-rose-600 bg-rose-50">• LIVE</span>
          ${t.testMode==='subject' && t.subject ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">📚 ${esc(t.subject)}</span>` : ''}
          ${!isFree ? (o ? '<span class="text-[10px] font-bold text-emerald-600 ml-auto">✅ Unlocked</span>' : '<span class="text-[10px] font-bold text-orange-600 ml-auto">🔒 Premium</span>') : ''}
        </div>
        <div class="flex items-center justify-between gap-3">
          <div class="w-11 h-11 rounded-xl ${th.bg} border flex items-center justify-center shrink-0"><i data-lucide="file-text" class="w-5 h-5 ${th.ic}"></i></div>
          <h4 class="font-extrabold text-[15px] text-slate-900 flex-1 leading-snug">${esc(t.title)}</h4>
          <span class="w-7 h-7 rounded-full ${isFree?'bg-slate-800':'bg-amber-600'} text-white flex items-center justify-center text-sm font-bold shrink-0">›</span>
        </div>
      </div>
      <div class="${isFree?'bg-slate-100 text-slate-600':'bg-amber-50/80 text-amber-900'} px-3.5 py-2 text-xs font-semibold flex items-center gap-2.5">
        <span>${t.mins||60} min</span><span>•</span><span>${qLen} Qs</span><span>•</span><span>${maxM} marks</span>
      </div>
    </div>`;
  }

  if (!$('testTermsModal')) {
    document.body.insertAdjacentHTML('beforeend', `
      <div id="testTermsModal" class="hidden fixed inset-0 bg-black/55 z-50 flex flex-col justify-end">
        <div class="flex justify-center pb-3"><button onclick="goBack()" class="w-10 h-10 rounded-full bg-slate-800 text-white flex items-center justify-center text-sm font-bold shadow-xl border border-white/20">✕</button></div>
        <div class="bg-white w-full max-w-md mx-auto rounded-t-3xl p-5 space-y-4 max-h-[82%] overflow-y-auto shadow-2xl">
          <div class="flex items-center justify-between gap-2"><div class="flex items-center gap-1.5" id="tt-badges"></div><span id="tt-date" class="text-[10px] font-semibold text-slate-500"></span></div>
          <h3 id="tt-title" class="font-extrabold text-base text-slate-900"></h3>
          <div class="grid grid-cols-3 gap-2 bg-slate-50 border border-slate-200 rounded-2xl p-3 text-center">
            <div class="flex items-center justify-center gap-1.5"><span class="w-7 h-7 rounded-full bg-slate-200/80 flex items-center justify-center text-xs">🕒</span><div class="text-left"><b id="tt-mins" class="text-xs text-slate-900 block">60</b><span class="text-[10px] text-slate-500">Minutes</span></div></div>
            <div class="flex items-center justify-center gap-1.5"><span class="w-7 h-7 rounded-full bg-slate-200/80 flex items-center justify-center text-xs">❓</span><div class="text-left"><b id="tt-qs" class="text-xs text-slate-900 block">100</b><span class="text-[10px] text-slate-500">Questions</span></div></div>
            <div class="flex items-center justify-center gap-1.5"><span class="w-7 h-7 rounded-full bg-slate-200/80 flex items-center justify-center text-xs">🏅</span><div class="text-left"><b id="tt-marks" class="text-xs text-slate-900 block">200</b><span class="text-[10px] text-slate-500">Marks</span></div></div>
          </div>
          <div class="space-y-1.5 text-xs text-slate-600 leading-relaxed">
            <p class="font-extrabold text-sm text-slate-900">Terms & Conditions</p>
            <ul class="list-disc pl-4 space-y-1">
              <li>Ensure you have a stable internet connection before starting the test.</li>
              <li>You must attempt all the questions within the allotted time.</li>
              <li>Marking Scheme: <b id="tt-scheme" class="text-slate-800">+2.00 correct, -0.25 negative</b>.</li>
              <li>This test is setup as per the latest exam pattern and difficulty level.</li>
              <li>Make sure that you complete and submit the test before closing the app.</li>
            </ul>
          </div>
          <button id="tt-attempt-btn" class="w-full bg-[#3b5bdb] text-white py-3.5 rounded-xl text-sm font-extrabold shadow-lg">Attempt</button>
        </div>
      </div>

      <div id="testStartModal" class="hidden fixed inset-0 bg-black/65 z-50 flex items-center justify-center p-5">
        <div class="bg-white w-full max-w-sm rounded-2xl p-6 space-y-4 shadow-2xl">
          <h3 id="ts-title" class="font-extrabold text-base text-slate-900 leading-snug"></h3>
          <div class="space-y-2.5 text-xs text-slate-600 border-y py-3">
            <div class="flex justify-between"><span>Total Number of questions:</span><b id="ts-qs" class="text-slate-900"></b></div>
            <div class="flex justify-between"><span>Total time available:</span><b id="ts-mins" class="text-slate-900"></b></div>
            <div class="flex justify-between"><span>Maximum Marks:</span><b id="ts-marks" class="text-slate-900"></b></div>
          </div>
          <div class="flex flex-col items-center gap-2 pt-1">
            <button id="ts-start-btn" class="w-44 bg-[#3b5bdb] text-white py-2.5 rounded-xl text-sm font-extrabold shadow">Start test</button>
            <button onclick="goBack()" class="text-xs font-bold text-slate-400 py-1">Cancel</button>
          </div>
        </div>
      </div>

      <div id="rwaPaletteDrawer" class="hidden fixed inset-0 bg-black/45 z-[65] flex justify-end">
        <div class="flex-1" onclick="goBack()"></div>
        <div class="w-[82%] max-w-xs h-full bg-white shadow-2xl flex flex-col">
          <div class="px-4 py-3 border-b flex items-center justify-between"><h4 id="pal-sec-title" class="font-extrabold text-sm text-slate-800 truncate">Section</h4><button onclick="goBack()" class="w-8 h-8 rounded bg-rose-500 text-white font-bold text-sm flex items-center justify-center shrink-0">✕</button></div>
          <div id="pal-grid" class="p-3.5 grid grid-cols-6 gap-2 overflow-y-auto max-h-[48%]"></div>
          <div class="bg-slate-300/80 text-center py-2 font-bold text-xs text-slate-700">Analysis</div>
          <div id="pal-stats" class="p-4 space-y-2.5 text-xs text-slate-600 flex-1 overflow-y-auto"></div>
          <div id="pal-extra-info" class="hidden mx-3 mb-2 p-2.5 bg-slate-50 border rounded-xl text-[11px] text-slate-700 space-y-1"></div>
          <div class="border-t px-4 py-3 flex justify-around text-xs font-extrabold text-orange-600"><button onclick="togglePalInfo('inst')">INSTRUCTIONS</button><button onclick="togglePalInfo('sym')">SYMBOLS</button></div>
        </div>
      </div>

      <div id="rwaSubmitSummary" class="hidden fixed inset-0 bg-white z-[68] flex flex-col">
        <div class="px-4 py-3.5 border-b bg-white shrink-0"><h3 id="sub-sum-title" class="font-extrabold text-sm text-slate-900">Test Summary</h3></div>
        <div id="sub-sum-body" class="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50"></div>
        <div class="p-4 bg-white border-t shadow-lg text-center space-y-3 shrink-0">
          <p class="font-bold text-xs text-slate-800">Are you sure you want to submit the test ?</p>
          <div class="flex justify-center gap-3"><button onclick="confirmFinalSubmit()" class="px-8 py-2.5 bg-[#3b5bdb] text-white rounded-lg text-xs font-extrabold shadow">Yes</button><button onclick="goBack()" class="px-8 py-2.5 bg-white border border-slate-300 text-slate-700 rounded-lg text-xs font-extrabold">No</button></div>
        </div>
      </div>

      <div id="rwaSubmittedSheet" class="hidden fixed inset-0 bg-black/55 z-[69] flex items-end justify-center">
        <div class="bg-white w-full max-w-md rounded-t-3xl p-6 text-center space-y-3.5 shadow-2xl">
          <div class="w-12 h-12 mx-auto rounded-2xl bg-slate-100 flex items-center justify-center text-slate-700"><i data-lucide="file-text" class="w-7 h-7"></i></div>
          <h3 class="font-extrabold text-lg text-slate-900">Quiz Submitted</h3>
          <p class="text-xs text-slate-500">Your Quiz has ended. Please click below to view your detailed result & analysis.</p>
          <button onclick="openRwaResultView()" class="w-full bg-[#3b5bdb] text-white py-3.5 rounded-xl text-sm font-extrabold shadow-lg">View Result</button>
        </div>
      </div>
    `);
  }

  window.openWeeklyExamFolders = function(skip = false) {
    const customWeekly = liveBatches.filter(b => isWeeklyFolder(b));
    let html = customWeekly.map(s => {
      const cnt = liveTests.filter(t => t.batchId === s.id).length;
      return `<button onclick="openTestSeriesFolder('${s.id}', true)" class="w-full bg-white p-3.5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-3.5 text-left active:bg-slate-50">
        ${folderLogoFrame(s.logo, false)}
        <div class="flex-1 min-w-0"><p class="font-extrabold text-base text-slate-900 leading-snug">${esc(s.title)}</p><p class="text-xs text-emerald-700 font-semibold mt-0.5">🟢 FREE • ${cnt} Tests</p></div>
        <span class="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 font-bold shrink-0">›</span>
      </button>`;
    }).join('');
    html += EXAMS.map(ex => {
      const cnt = liveTests.filter(t => (t.tag||'').toLowerCase().includes('weekly') && (!t.batchId || t.batchId === 'FREE') && (t.exam === ex || t.exam === 'All' || !t.exam)).length;
      return `<button onclick="openExamWeeklyTests('${escJs(ex)}')" class="w-full bg-white p-3.5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-3.5 text-left active:bg-slate-50">
        ${folderLogoFrame('', false)}
        <div class="flex-1 min-w-0"><p class="font-extrabold text-base text-slate-900 leading-snug">${ex} 2026</p><p class="text-xs text-emerald-700 font-semibold mt-0.5">🟢 FREE • ${cnt} Weekly Tests</p></div>
        <span class="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 font-bold shrink-0">›</span>
      </button>`;
    }).join('');
    if (skip) { $('list-modal-title').innerText = "Free Weekly Test"; $('list-modal-body').innerHTML = html; $('list-modal-scroll').scrollTop = 0; }
    else openFreshPage("Free Weekly Test", html);
  };

  window.openExamWeeklyTests = function(ex) {
    const l = liveTests.filter(t => (t.tag||'').toLowerCase().includes('weekly') && (!t.batchId || t.batchId === 'FREE') && (t.exam === ex || t.exam === 'All' || !t.exam));
    openFreshPage(`${ex} 2026`, l.length ? l.map((t, i) => testCardHtml(t, true, i)).join('') : `<div class="bg-white p-6 rounded-xl border text-xs text-slate-400 text-center">${ex} ke liye abhi koi Free Weekly Test nahi hai.</div>`, () => openWeeklyExamFolders(true));
    lucide.createIcons();
  };

  if ($('tests-container') && !$('tests-tabs-bar')) $('tests-container').insertAdjacentHTML('beforebegin', `<div id="tests-tabs-bar" class="hidden flex gap-2"></div>`);

  window.openTestSeriesFolder = function(seriesId, fromWeekly = false, modeTab = 'full', subFilter = 'All', isUpdate = false) {
    const s = liveBatches.find(x => x.id === seriesId); if (!s) return;
    if (Number(s.price) > 0 && !hasBatchAccess(seriesId)) { buyBatchRazorpay(seriesId); return; }
    const tests = liveTests.filter(t => t.batchId === seriesId && (fromWeekly || !(t.tag||'').toLowerCase().includes('weekly')));
    const isFree = Number(s.price) === 0;
    const fullTests = tests.filter(t => t.testMode !== 'subject'), subTests = tests.filter(t => t.testMode === 'subject');
    let bodyHtml = '';
    if (!fromWeekly) {
      bodyHtml += `<div class="grid grid-cols-2 gap-2">
        <button onclick="openTestSeriesFolder('${seriesId}',false,'full','All',true)" class="py-2.5 rounded-xl text-xs font-extrabold ${modeTab==='full'?(isFree?'bg-emerald-600 text-white shadow':'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow'):'bg-white border text-slate-700'}">📝 Full Mock (${fullTests.length})</button>
        <button onclick="openTestSeriesFolder('${seriesId}',false,'subject','All',true)" class="py-2.5 rounded-xl text-xs font-extrabold ${modeTab==='subject'?(isFree?'bg-emerald-600 text-white shadow':'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow'):'bg-white border text-slate-700'}">📚 Subject-Wise (${subTests.length})</button>
      </div>`;
    }
    if (modeTab === 'subject' && !fromWeekly) {
      const presetSubs = EXAM_SUBJECTS[s.exam] || EXAM_SUBJECTS["All"];
      const usedSubs = [...new Set([...presetSubs, ...subTests.map(t => t.subject).filter(Boolean)])];
      const pills = ['All', ...usedSubs].map(sb => `<button onclick="openTestSeriesFolder('${seriesId}',false,'subject','${escJs(sb)}',true)" class="px-3 py-1.5 rounded-full text-[11px] font-bold shrink-0 ${sb===subFilter?(isFree?'bg-emerald-600 text-white':'bg-orange-500 text-white'):'bg-white border text-slate-700'}">${esc(sb)} (${sb==='All'?subTests.length:subTests.filter(t=>t.subject===sb).length})</button>`).join('');
      const filtered = subFilter === 'All' ? subTests : subTests.filter(t => t.subject === subFilter);
      bodyHtml += `<div class="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">${pills}</div>` + (filtered.length ? filtered.map((t, i) => testCardHtml(t, isFree, i)).join('') : `<div class="bg-white p-6 rounded-xl border text-xs text-slate-400 text-center">Is subject mein abhi koi Subject-Wise test nahi hai.</div>`);
    } else {
      const list = fromWeekly ? tests : fullTests;
      bodyHtml += list.length ? list.map((t, i) => testCardHtml(t, isFree, i)).join('') : `<div class="bg-white p-6 rounded-xl border text-xs text-slate-400 text-center">Admin ne abhi is folder mein koi mock test add nahi kiya hai.</div>`;
    }
    if (isUpdate) { $('list-modal-body').innerHTML = bodyHtml; $('list-modal-scroll').scrollTop = 0; }
    else openFreshPage(s.title, bodyHtml, fromWeekly ? () => openWeeklyExamFolders(true) : null);
    lucide.createIcons();
  };

  window.openTestsByTag = function(tag, subMode = 'folders') {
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

    const weeklyIds = liveBatches.filter(b => isWeeklyFolder(b)).map(b => b.id);

    if (tag === 'Paid Test Series') {
      $('tests-tab-title').innerText = 'Paid Test Series';
      const seriesFolders = liveBatches.filter(b => b.isTestSeries && Number(b.price) > 0), seriesIds = seriesFolders.map(b => b.id);
      const loosePaid = liveTests.filter(t => !seriesIds.includes(t.batchId) && !isWeeklyTest(t, weeklyIds) && (t.tag === 'Paid Test Series' || (t.batchId && t.batchId !== 'FREE' && Number((liveBatches.find(x=>x.id===t.batchId)||{}).price||0) > 0)));
      const allPaidSub = liveTests.filter(t => t.testMode === 'subject' && !isWeeklyTest(t, weeklyIds) && (seriesIds.includes(t.batchId) || t.tag === 'Paid Test Series'));
      let html = `<div class="grid grid-cols-2 gap-2"><button onclick="openTestsByTag('Paid Test Series','folders')" class="py-2 rounded-xl text-xs font-extrabold ${subMode==='folders'?'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow':'bg-white border text-slate-700'}">🏆 Test Series (${seriesFolders.length})</button><button onclick="openTestsByTag('Paid Test Series','subject')" class="py-2 rounded-xl text-xs font-extrabold ${subMode==='subject'?'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow':'bg-white border text-slate-700'}">📚 Subject-Wise (${allPaidSub.length})</button></div>`;
      if (subMode === 'subject') html += allPaidSub.length ? allPaidSub.map((t, i) => testCardHtml(t, false, i)).join('') : `<p class="text-xs text-slate-400 text-center py-8">Abhi koi Paid Subject-Wise Test nahi hai.</p>`;
      else {
        html += seriesFolders.map(s => {
          const o = hasBatchAccess(s.id), cnt = liveTests.filter(t => t.batchId === s.id && !(t.tag||'').toLowerCase().includes('weekly')).length;
          return `<div onclick="${o?`openTestSeriesFolder('${s.id}')`:`buyBatchRazorpay('${s.id}')`}" class="bg-white card-ui rounded-2xl border border-amber-200 shadow-sm p-3.5 flex items-center gap-3.5 cursor-pointer">${folderLogoFrame(s.logo, true)}<div class="flex-1 min-w-0"><div class="flex items-center gap-1.5 mb-0.5"><span class="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-gradient-to-r from-amber-500 to-orange-500 text-white">PAID</span><span class="text-[10px] font-bold text-slate-500">${s.exam||'All'}</span></div><h4 class="font-extrabold text-base text-slate-900 leading-snug truncate">${esc(s.title)}</h4><p class="text-xs text-slate-500 mt-0.5">${cnt} Tests • <b class="${o?'text-emerald-600':'text-orange-600'}">${o?'Unlocked ✅':'₹'+s.price}</b></p>${s.couponCode && !o?`<span class="inline-block mt-1 text-[10px] font-bold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded">Code: ${s.couponCode} → ₹${s.discountPrice}</span>`:''}</div><span class="px-3 py-1.5 rounded-xl text-xs font-extrabold shrink-0 ${o?'bg-emerald-600 text-white':'bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-sm'}">${o?'Open ›':`Buy ₹${s.price}`}</span></div>`;
        }).join('') + loosePaid.filter(t => t.testMode !== 'subject').map((t, i) => testCardHtml(t, false, i)).join('');
        if (!seriesFolders.length && !loosePaid.length) html += `<p class="text-xs text-slate-400 text-center py-8">Abhi koi Paid Test Series nahi hai.</p>`;
      }
      $('tests-container').innerHTML = html;
    } else {
      $('tests-tab-title').innerText = 'Free Test Series';
      const freeFolders = liveBatches.filter(b => b.isTestSeries && !isWeeklyFolder(b) && Number(b.price) === 0), freeIds = freeFolders.map(b => b.id);
      const looseFree = liveTests.filter(t => !freeIds.includes(t.batchId) && !isWeeklyTest(t, weeklyIds) && (!t.batchId || t.batchId === 'FREE') && t.tag !== 'Paid Test Series');
      const allFreeSub = liveTests.filter(t => t.testMode === 'subject' && !isWeeklyTest(t, weeklyIds) && t.tag !== 'Paid Test Series' && (freeIds.includes(t.batchId) || !t.batchId || t.batchId === 'FREE'));
      let html = `<div class="grid grid-cols-2 gap-2"><button onclick="openTestsByTag('Free Test Series','folders')" class="py-2 rounded-xl text-xs font-extrabold ${subMode==='folders'?'bg-emerald-600 text-white shadow':'bg-white border text-slate-700'}">🟢 Test Series (${freeFolders.length})</button><button onclick="openTestsByTag('Free Test Series','subject')" class="py-2 rounded-xl text-xs font-extrabold ${subMode==='subject'?'bg-emerald-600 text-white shadow':'bg-white border text-slate-700'}">📚 Subject-Wise (${allFreeSub.length})</button></div>`;
      if (subMode === 'subject') html += allFreeSub.length ? allFreeSub.map((t, i) => testCardHtml(t, true, i)).join('') : `<p class="text-xs text-slate-400 text-center py-8">Abhi koi Free Subject-Wise Test nahi hai.</p>`;
      else {
        html += freeFolders.map(s => {
          const cnt = liveTests.filter(t => t.batchId === s.id && !(t.tag||'').toLowerCase().includes('weekly')).length;
          return `<div onclick="openTestSeriesFolder('${s.id}')" class="bg-white card-ui rounded-2xl border border-slate-200 shadow-sm p-3.5 flex items-center gap-3.5 cursor-pointer">${folderLogoFrame(s.logo, false)}<div class="flex-1 min-w-0"><div class="flex items-center gap-1.5 mb-0.5"><span class="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-emerald-600 text-white">FREE</span><span class="text-[10px] font-bold text-slate-500">${s.exam||'All'}</span></div><h4 class="font-extrabold text-base text-slate-900 leading-snug truncate">${esc(s.title)}</h4><p class="text-xs text-emerald-700 font-semibold mt-0.5">${cnt} Free Tests</p></div><span class="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 font-bold shrink-0">›</span></div>`;
        }).join('') + looseFree.filter(t => t.testMode !== 'subject').map((t, i) => testCardHtml(t, true, i)).join('');
        if (!freeFolders.length && !looseFree.length) html += `<p class="text-xs text-slate-400 text-center py-8">Abhi koi Free Test Series nahi hai.</p>`;
      }
      $('tests-container').innerHTML = html;
    }
    lucide.createIcons();
  };let activeTestObj = null, reviewFlags = [], visitedFlags = [], submittedSections = new Set();
  let curPosMarks = 2, curNegMarks = 0.25, quizStartTime = 0, quizElapsedSecs = 0, wrongQs = [], lastRankInfo = { rank: 1, total: 1, percentile: 100 };

  function getLocalSavedQs() { try { return JSON.parse(localStorage.getItem('ssc_saved_qs') || '[]'); } catch(_) { return []; } }
  function getAllSavedQs() {
    const map = new Map();
    [...savedQuestionsList, ...getLocalSavedQs()].forEach(x => { if (x && x.q_en && !map.has(x.q_en)) map.set(x.q_en, x); });
    return Array.from(map.values()).sort((a,b) => (b.createdAt||0) - (a.createdAt||0));
  }
  function isQuestionSaved(q) { return !!(q && getAllSavedQs().some(x => x.q_en === q.q_en)); }

  window.saveCurrentQuestion = async function() {
    const q = activeQuestions[quizIdx];
    if (!q) return;
    if (isQuestionSaved(q)) { showQuizToast("✅ Pehle se Saved hai!", "bg-emerald-700"); return; }
    const item = {
      userId: currentUser ? currentUser.uid : 'local',
      q_en: q.q_en || '', q_hi: q.q_hi || '',
      opts_en: q.opts_en || [], ans: Number(q.ans ?? 0),
      section: q.section || 'General',
      answerText: (q.opts_en || [])[Number(q.ans)] || '',
      createdAt: Date.now()
    };
    const loc = getLocalSavedQs(); loc.unshift(item);
    localStorage.setItem('ssc_saved_qs', JSON.stringify(loc.slice(0, 150)));
    if (currentUser) {
      try { await db.collection('saved_questions').add(item); } catch (e) { console.log(e); }
    }
    showQuizToast("🔖 Question Saved!", "bg-emerald-600");
    renderRwaQuestion();
  };

  window.deleteSavedQuestion = async function(id, qEn) {
    const loc = getLocalSavedQs().filter(x => x.q_en !== qEn);
    localStorage.setItem('ssc_saved_qs', JSON.stringify(loc));
    if (id && id !== 'local') { try { await db.collection('saved_questions').doc(id).delete(); } catch(_) {} }
    savedQuestionsList = savedQuestionsList.filter(x => x.q_en !== qEn);
    openSavedQuestions(true);
  };

  window.openSavedQuestions = function(upd = false) {
    const list = getAllSavedQs();
    const html = list.length ? list.map((q, i) => `
      <div class="p-3.5 bg-white border border-slate-200 rounded-2xl text-xs space-y-2 shadow-sm">
        <div class="flex justify-between items-center gap-2">
          <span class="text-[10px] font-bold bg-purple-100 text-purple-800 px-2 py-0.5 rounded-full">🔖 ${esc(q.section||'Saved')}</span>
          <button onclick="deleteSavedQuestion('${q.id||'local'}','${escJs(q.q_en)}')" class="text-rose-600 font-bold text-[11px]">🗑 Delete</button>
        </div>
        <p class="font-bold text-slate-900 leading-relaxed">Q${i+1}. ${esc(q.q_en)}</p>
        ${q.q_hi && q.q_hi !== q.q_en ? `<p class="text-slate-700">${esc(q.q_hi)}</p>` : ''}
        ${(q.opts_en && q.opts_en.length) ? `<div class="grid grid-cols-1 gap-1 pt-1">${q.opts_en.map((o, oi) => `<div class="px-2.5 py-1.5 rounded-lg border ${Number(q.ans)===oi?'bg-emerald-50 border-emerald-300 text-emerald-800 font-bold':'bg-slate-50 border-slate-200 text-slate-600'}">${String.fromCharCode(65+oi)}) ${esc(o)} ${Number(q.ans)===oi?'✅':''}</div>`).join('')}</div>` : `<p class="text-emerald-700 font-bold">Ans: ${esc(q.answerText)}</p>`}
      </div>`).join('') : '<div class="bg-white p-6 rounded-xl border text-xs text-center text-slate-500">Koi saved question nahi hai. Test ke andar green Save button dabakar save karein.</div>';
    if (upd) { $('list-modal-body').innerHTML = html; $('list-modal-scroll').scrollTop = 0; }
    else openFreshPage("Saved Questions", html);
  };

  window.startTestById = function(id) {
    const t = liveTests.find(x => x.id === id); if (!t) return;
    if (!hasBatchAccess(t.batchId)) { buyBatchRazorpay(t.batchId); return; }
    const qs = t.questions || [];
    if (!qs.length) return alert("Is test mein abhi questions nahi hain!");
    const pos = Number(t.posMarks ?? 2), neg = Number(t.negMarks ?? 0.25), maxM = Math.round(qs.length * pos * 100) / 100;
    const batchObj = liveBatches.find(x => x.id === t.batchId);
    const isFree = !t.batchId || t.batchId === 'FREE' || Number((batchObj||{}).price || 0) === 0;
    $('tt-badges').innerHTML = `<span class="text-[10px] font-extrabold px-2 py-0.5 rounded ${isFree?'bg-emerald-600 text-white':'bg-gradient-to-r from-amber-500 to-orange-500 text-white'}">${isFree?'FREE':'PAID'}</span><span class="text-[10px] font-bold px-2 py-0.5 rounded border border-rose-300 text-rose-600 bg-rose-50">• LIVE</span>`;
    $('tt-date').innerText = formatTestDate(t.createdAt);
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

  function getTestSections() {
    const secs = [];
    activeQuestions.forEach(q => { const s = q.section || 'General'; if (!secs.includes(s)) secs.push(s); });
    return secs;
  }

  function launchRwaQuiz(test) {
    const qs = test.questions || []; if (!qs.length) return alert("Questions empty!");
    activeTestObj = test; activeQuestions = qs;
    userAnswers = new Array(qs.length).fill(null);
    reviewFlags = new Array(qs.length).fill(false);
    visitedFlags = new Array(qs.length).fill(false);
    submittedSections = new Set();
    visitedFlags[0] = true; quizIdx = 0; quizSubmitted = false;
    curPosMarks = Number(test.posMarks ?? 2); curNegMarks = Number(test.negMarks ?? 0.25);
    quizStartTime = Date.now(); quizElapsedSecs = 0;

    const batchObj = liveBatches.find(x => x.id === test.batchId);
    const isPaid = !!(batchObj && Number(batchObj.price) > 0);
    const logoSrc = (batchObj && batchObj.logo) || appConfig.appLogo || '';

    const hdr = $('quizModal').firstElementChild;
    hdr.className = "bg-white border-b px-3 py-2 flex items-center justify-between shrink-0";
    hdr.innerHTML = `<div class="flex items-center gap-2 min-w-0">
      <button onclick="confirmExitQuiz()" class="p-1 bg-slate-100 rounded-full text-slate-700 shrink-0"><i data-lucide="arrow-left" class="w-4 h-4"></i></button>
      ${getLogoHtml(logoSrc, 'w-9 h-9', isPaid)}
      <h3 id="quiz-title" class="font-bold text-xs text-slate-800 truncate">${esc(test.title)}</h3>
    </div>
    <div class="text-right shrink-0">
      <p class="text-[9px] text-slate-500 font-bold leading-none mb-0.5">Time Left</p>
      <span id="quiz-timer" class="bg-amber-200 text-slate-900 px-2.5 py-0.5 rounded text-xs font-mono font-extrabold">${formatHMS((test.mins||60)*60)}</span>
    </div>`;

    $('quiz-footer').className = "hidden";
    openPushModal('quizModal');
    renderRwaQuestion();

    clearInterval(quizTimerInterval);
    let secs = (test.mins || 60) * 60;
    quizTimerInterval = setInterval(() => {
      secs--; quizElapsedSecs++;
      if ($('quiz-timer')) $('quiz-timer').innerText = formatHMS(secs);
      if (secs <= 0) { clearInterval(quizTimerInterval); finalizeAndShowSubmitted(); }
    }, 1000);
    lucide.createIcons();
  }

  window.confirmExitQuiz = function() { if (quizSubmitted || confirm("Kya aap test beech mein band karna chahte hain?")) goBack(); };

  function renderRwaQuestion() {
    visitedFlags[quizIdx] = true;
    const q = activeQuestions[quizIdx], ch = userAnswers[quizIdx];
    const secs = getTestSections(), curSec = q.section || 'General';
    const isRev = !!reviewFlags[quizIdx], isSaved = isQuestionSaved(q);

    $('quiz-palette').className = "bg-white border-b px-2.5 py-2 space-y-2 shrink-0";
    $('quiz-palette').innerHTML = `
      <div class="flex gap-1.5 overflow-x-auto no-scrollbar">
        ${secs.map(s => `<button onclick="jumpToSection('${escJs(s)}')" class="px-3 py-1.5 rounded-md text-[11px] font-bold shrink-0 shadow-sm ${s===curSec?'bg-emerald-700 text-white':(submittedSections.has(s)?'bg-slate-600 text-white':'bg-[#3b5bdb] text-white')}">${submittedSections.has(s)?'✓ ':''}${esc(s)}</button>`).join('')}
      </div>
      <div class="grid grid-cols-5 gap-1">
        <button onclick="markReviewNext()" class="${isRev?'bg-purple-700':'bg-slate-800'} text-white py-1.5 px-1 rounded text-[9.5px] font-bold leading-tight">${isRev?'Unmark<br>Review':'Mark for<br>Review'}</button>
        <button onclick="saveNextRwa()" class="bg-slate-800 text-white py-1.5 px-1 rounded text-[9.5px] font-bold leading-tight">Save &<br>Next</button>
        <button onclick="clearRwaAns()" class="bg-slate-800 text-white py-1.5 px-1 rounded text-[9.5px] font-bold leading-tight">Clear</button>
        <button onclick="submitSectionRwa()" class="bg-slate-800 text-white py-1.5 px-1 rounded text-[9.5px] font-bold leading-tight">Submit<br>Section</button>
        <button onclick="openSubmitSummary()" class="bg-slate-900 text-white py-1.5 px-1 rounded text-[9.5px] font-bold leading-tight">Submit<br>Test</button>
      </div>
      <div class="flex justify-between items-center pt-0.5">
        <span class="text-[10.5px] font-semibold text-slate-600">Marks for correct answer: <b class="text-emerald-700">+${curPosMarks.toFixed(2)}</b> | Negative: <b class="text-rose-600">-${curNegMarks.toFixed(2)}</b></span>
        <button onclick="reportRwaQuestion()" class="bg-rose-500 text-white px-2.5 py-1 rounded text-[10px] font-bold shrink-0 shadow-sm">Report</button>
      </div>`;

    const optsEn = q.opts_en || [], optsHi = q.opts_hi || [];
    $('quiz-body').className = "flex-1 p-3.5 pb-24 overflow-y-auto space-y-3 bg-white relative";
    $('quiz-body').innerHTML = `
      <div class="flex items-center justify-between">
        <span class="text-xs font-semibold text-slate-600">Question No. : <b class="text-slate-900">${quizIdx+1}</b> <span class="text-slate-400">/ ${activeQuestions.length}</span></span>
        ${isRev ? `<span class="text-[10px] font-extrabold bg-purple-100 text-purple-800 px-2 py-0.5 rounded-full">🟣 Marked for Review</span>` : ''}
      </div>
      <div class="flex items-center justify-between border-y py-2">
        <span class="font-bold text-xs text-slate-800">${esc(curSec)}</span>
        <button onclick="saveCurrentQuestion()" class="${isSaved?'bg-teal-700':'bg-emerald-600'} text-white px-3 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 shadow-sm">${isSaved?'✅ Saved':'🔖 Save'}</button>
      </div>
      <div class="py-1 space-y-2">
        <p class="font-medium text-[14.5px] text-slate-900 leading-relaxed">${esc(q.q_en)}</p>
        ${q.q_hi && q.q_hi !== q.q_en ? `<p class="text-[14.5px] text-slate-800 leading-relaxed">${esc(q.q_hi)}</p>` : ''}
      </div>
      <div class="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-200">
        ${optsEn.map((o, i) => {
          const hi = optsHi[i] && optsHi[i] !== o ? ` / ${optsHi[i]}` : '', sel = ch === i;
          return `<button onclick="selectRwaOpt(${i})" class="w-full text-left flex items-stretch text-[13.5px] ${sel?'bg-indigo-50 font-bold text-[#1a2e8a]':'bg-white text-slate-800'}">
            <div class="w-12 flex items-center justify-center border-r border-slate-200 py-3.5 shrink-0"><span class="w-5 h-5 rounded-full border-2 flex items-center justify-center ${sel?'border-[#3b5bdb]':'border-[#3b5bdb]/80'}">${sel?'<span class="w-2.5 h-2.5 rounded-full bg-[#3b5bdb]"></span>':''}</span></div>
            <div class="flex-1 py-3.5 px-3.5 leading-snug flex items-center">${esc(o + hi)}</div>
          </button>`;
        }).join('')}
      </div>
      <div class="flex justify-between pt-2">
        <button onclick="prevRwa()" ${quizIdx===0?'disabled':''} class="px-4 py-2 bg-slate-100 border rounded-xl text-xs font-bold text-slate-700 disabled:opacity-40">← Previous</button>
        <button onclick="saveNextRwa()" class="px-5 py-2 bg-[#3b5bdb] text-white rounded-xl text-xs font-bold shadow">${quizIdx===activeQuestions.length-1?'Submit Test':'Save & Next →'}</button>
      </div>
      <button onclick="openRwaPalette()" aria-label="Question Palette" class="fixed bottom-5 right-4 w-14 h-14 rounded-full bg-[#4c6ef5] text-white shadow-2xl flex items-center justify-center z-[54] active:scale-95 border-2 border-white/40">
        <svg viewBox="0 0 24 24" class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="20" y2="17"/></svg>
      </button>`;
    lucide.createIcons();
  }

  window.jumpToSection = s => { const idx = activeQuestions.findIndex(q => (q.section || 'General') === s); if (idx >= 0) { quizIdx = idx; renderRwaQuestion(); } };
  window.jumpRwa = i => { quizIdx = i; renderRwaQuestion(); };
  window.prevRwa = () => { if (quizIdx > 0) { quizIdx--; renderRwaQuestion(); } };
  window.selectRwaOpt = i => { userAnswers[quizIdx] = i; reviewFlags[quizIdx] = false; renderRwaQuestion(); };
  window.clearRwaAns = () => { userAnswers[quizIdx] = null; reviewFlags[quizIdx] = false; showQuizToast("Answer Cleared", "bg-slate-700"); renderRwaQuestion(); };
  window.markReviewNext = () => {
    if (reviewFlags[quizIdx]) {
      reviewFlags[quizIdx] = false;
      showQuizToast(`⚪ Q.${quizIdx+1} Review Removed`, "bg-slate-700");
      renderRwaQuestion();
    } else {
      reviewFlags[quizIdx] = true;
      showQuizToast(`🟣 Q.${quizIdx+1} Marked for Review!`, "bg-purple-700");
      if (quizIdx < activeQuestions.length - 1) quizIdx++;
      renderRwaQuestion();
    }
  };
  window.saveNextRwa = () => { if (quizIdx < activeQuestions.length - 1) { quizIdx++; renderRwaQuestion(); } else openSubmitSummary(); };
  window.submitSectionRwa = () => {
    const secs = getTestSections(), curSec = activeQuestions[quizIdx].section || 'General';
    let tot = 0, ans = 0, rev = 0;
    activeQuestions.forEach((q, i) => { if ((q.section || 'General') === curSec) { tot++; if (userAnswers[i] !== null) ans++; if (reviewFlags[i]) rev++; } });
    if (!confirm(`Submit Section: "${curSec}"?\nAnswered: ${ans}/${tot} | Marked for Review: ${rev}`)) return;
    submittedSections.add(curSec);
    showQuizToast(`✅ ${curSec} Submitted!`, "bg-emerald-700");
    const nextSec = secs.find(s => !submittedSections.has(s));
    if (nextSec) jumpToSection(nextSec);
    else openSubmitSummary();
  };

  window.openRwaPalette = function() {
    const curSec = (activeQuestions[quizIdx] || {}).section || 'General';
    $('pal-sec-title').innerText = curSec;
    const secIndices = [];
    activeQuestions.forEach((q, i) => { if ((q.section || 'General') === curSec) secIndices.push(i); });
    let ansC = 0, notAnsC = 0, revC = 0, notVisC = 0;
    $('pal-grid').innerHTML = secIndices.map((gi, localIdx) => {
      let cls = 'bg-[#4c6ef5] text-white';
      if (reviewFlags[gi]) { cls = 'bg-purple-600 text-white'; revC++; }
      else if (userAnswers[gi] !== null) { cls = 'bg-emerald-600 text-white'; ansC++; }
      else if (visitedFlags[gi]) { cls = 'bg-amber-400 text-slate-900'; notAnsC++; }
      else { notVisC++; }
      return `<button onclick="goBack();jumpRwa(${gi})" class="h-8 rounded-md text-xs font-bold shadow-sm ${cls} ${gi===quizIdx?'ring-2 ring-slate-900':''}">${localIdx + 1}</button>`;
    }).join('');
    $('pal-stats').innerHTML = `
      <div class="flex justify-between items-center"><span>Answered</span><span class="min-w-[30px] text-center py-1 px-2 rounded bg-yellow-300 text-slate-900 font-extrabold">${String(ansC).padStart(2,'0')}</span></div>
      <div class="flex justify-between items-center"><span>Not Answered</span><span class="min-w-[30px] text-center py-1 px-2 rounded bg-yellow-300 text-slate-900 font-extrabold">${String(notAnsC + notVisC).padStart(2,'0')}</span></div>
      <div class="flex justify-between items-center"><span>Marked for Review</span><span class="min-w-[30px] text-center py-1 px-2 rounded bg-purple-200 text-purple-900 font-extrabold">${String(revC).padStart(2,'0')}</span></div>
      <div class="flex justify-between items-center"><span>Not Visited</span><span class="min-w-[30px] text-center py-1 px-2 rounded bg-indigo-100 text-indigo-900 font-extrabold">${String(notVisC).padStart(2,'0')}</span></div>`;
    $('pal-extra-info').classList.add('hidden');
    openPushModal('rwaPaletteDrawer');
  };

  window.togglePalInfo = function(mode) {
    const box = $('pal-extra-info'); box.classList.remove('hidden');
    box.innerHTML = mode === 'inst'
      ? `<b class="text-slate-900">Instructions:</b><p>• Correct: +${curPosMarks.toFixed(2)} | Negative: -${curNegMarks.toFixed(2)}</p><p>• Tap any number to jump directly.</p><p>• Click Submit Test when finished.</p>`
      : `<b class="text-slate-900">Color Symbols:</b><div class="grid grid-cols-2 gap-1 pt-1"><span><b class="text-emerald-600">■</b> Answered</span><span><b class="text-amber-500">■</b> Not Answered</span><span><b class="text-purple-600">■</b> Mark Review</span><span><b class="text-[#4c6ef5]">■</b> Not Visited</span></div>`;
  };window.openSubmitSummary = function() {
    if (quizSubmitted) return;
    $('sub-sum-title').innerText = (activeTestObj && activeTestObj.title) || 'Test Summary';
    const secs = getTestSections();
    $('sub-sum-body').innerHTML = secs.map((s, si) => {
      let tot = 0, ans = 0, rev = 0, notVis = 0;
      activeQuestions.forEach((q, i) => { if ((q.section || 'General') === s) { tot++; if (userAnswers[i] !== null) ans++; if (reviewFlags[i]) rev++; if (!visitedFlags[i]) notVis++; } });
      return `<div class="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5 shadow-sm">
        <div><p class="text-[10px] font-bold text-slate-400">Section ${si+1}</p><h4 class="font-extrabold text-sm text-slate-900">${esc(s)}</h4></div>
        <div class="space-y-2 text-xs text-slate-600 pt-1">
          <div class="flex justify-between items-center"><span class="flex items-center gap-2"><i data-lucide="help-circle" class="w-4 h-4 text-slate-400"></i> Number of Questions</span><b class="text-slate-900">${tot}</b></div>
          <div class="flex justify-between items-center"><span class="flex items-center gap-2"><i data-lucide="list-checks" class="w-4 h-4 text-emerald-500"></i> Answered Questions</span><b class="text-emerald-700">${ans}</b></div>
          <div class="flex justify-between items-center"><span class="flex items-center gap-2"><i data-lucide="bookmark" class="w-4 h-4 text-purple-500"></i> Marked For Review</span><b class="text-purple-700">${rev}</b></div>
          <div class="flex justify-between items-center"><span class="flex items-center gap-2"><i data-lucide="minus-circle" class="w-4 h-4 text-slate-400"></i> Not Visited</span><b class="text-slate-700">${notVis}</b></div>
        </div>
      </div>`;
    }).join('');
    openPushModal('rwaSubmitSummary');
    lucide.createIcons();
  };

  window.confirmFinalSubmit = function() { goBack(); finalizeAndShowSubmitted(); };

  async function finalizeAndShowSubmitted() {
    if (quizSubmitted) return;
    quizSubmitted = true; clearInterval(quizTimerInterval);
    quizElapsedSecs = Math.max(1, Math.round((Date.now() - quizStartTime) / 1000));
    let c = 0, w = 0, s = 0; wrongQs = [];
    activeQuestions.forEach((q, i) => {
      if (userAnswers[i] === null) { s++; wrongQs.push(q); }
      else if (Number(userAnswers[i]) === Number(q.ans)) c++;
      else { w++; wrongQs.push(q); }
    });
    const netMarks = Math.round(((c * curPosMarks) - (w * curNegMarks)) * 100) / 100;
    const acc = (c + w) > 0 ? Math.round((c / (c + w)) * 100) : 0;
    const hist = JSON.parse(localStorage.getItem('ssc_prog') || '[]');
    hist.unshift({ t: (activeTestObj && activeTestObj.title) || 'Test', c, tot: activeQuestions.length, acc, dt: new Date().toLocaleDateString() });
    localStorage.setItem('ssc_prog', JSON.stringify(hist.slice(0, 25)));

    lastRankInfo = { rank: 1, total: 1, percentile: activeQuestions.length ? Math.min(99.9, Math.max(1, Math.round((c / activeQuestions.length) * 1000) / 10)) : 0 };
    if (currentUser && activeTestObj && activeTestObj.id) {
      try {
        await db.collection('test_attempts').doc(`${activeTestObj.id}_${currentUser.uid}`).set({ testId: activeTestObj.id, userId: currentUser.uid, userName: userProfile.name || 'Student', score: netMarks, correct: c, wrong: w, skipped: s, timeSecs: quizElapsedSecs, createdAt: Date.now() });
        const snap = await db.collection('test_attempts').where('testId', '==', activeTestObj.id).get();
        const scores = snap.docs.map(d => Number(d.data().score || 0)).sort((a, b) => b - a);
        const total = Math.max(1, scores.length), rank = scores.findIndex(sc => sc <= netMarks) + 1 || total;
        const pct = total === 1 ? (c > 0 ? 100 : 0) : Math.round(((total - rank) / total) * 1000) / 10;
        lastRankInfo = { rank, total, percentile: pct };
      } catch (_) {}
    }
    $('rwaSubmittedSheet').classList.remove('hidden');
    lucide.createIcons();
  }

  window.submitQuiz = function(auto = false) { if (auto) finalizeAndShowSubmitted(); else openSubmitSummary(); };

  window.openRwaResultView = function(secFilter = 'Overall') {
    $('rwaSubmittedSheet').classList.add('hidden');
    const secs = getTestSections(), hdr = $('quizModal').firstElementChild;
    hdr.className = "rwa-header text-white px-4 py-3.5 flex items-center gap-3 shrink-0 shadow";
    hdr.innerHTML = `<button onclick="goBack()" class="p-1 bg-white/20 rounded-full"><i data-lucide="arrow-left" class="w-5 h-5"></i></button><h3 class="font-extrabold text-base">Results</h3>`;
    $('quiz-palette').className = "bg-white border-b px-3 py-2.5 flex gap-2 overflow-x-auto no-scrollbar shrink-0";
    $('quiz-palette').innerHTML = ['Overall', ...secs].map(t => `<button onclick="openRwaResultView('${escJs(t)}')" class="px-3.5 py-1.5 rounded-lg text-xs font-bold shrink-0 ${t===secFilter?'bg-slate-800 text-white shadow':'bg-slate-100 text-slate-600'}">${esc(t)}</button>`).join('');

    let tot = 0, c = 0, w = 0, s = 0;
    activeQuestions.forEach((q, i) => { if (secFilter !== 'Overall' && (q.section || 'General') !== secFilter) return; tot++; if (userAnswers[i] === null) s++; else if (Number(userAnswers[i]) === Number(q.ans)) c++; else w++; });
    const att = c + w, netMarks = Math.round(((c * curPosMarks) - (w * curNegMarks)) * 100) / 100;
    const maxMarks = Math.round((tot * curPosMarks) * 100) / 100, acc = att > 0 ? Math.round((c / att) * 100) : 0;
    const R = 42, C = 2 * Math.PI * R, cLen = tot ? (c / tot) * C : 0, wLen = tot ? (w / tot) * C : 0;

    $('quiz-body').className = "flex-1 p-4 pb-20 overflow-y-auto space-y-4 bg-[#f4f6fb]";
    $('quiz-body').innerHTML = `
      <div class="bg-white rounded-2xl border border-slate-200 p-4 space-y-4 shadow-sm">
        <h4 class="font-extrabold text-sm text-slate-900">${secFilter === 'Overall' ? 'Overall Performance Summary' : esc(secFilter) + ' Summary'}</h4>
        <div class="grid grid-cols-2 gap-3.5">
          <div class="flex items-center gap-2.5"><div class="w-10 h-10 rounded-full bg-rose-500 text-white flex items-center justify-center shrink-0 shadow-sm"><i data-lucide="award" class="w-5 h-5"></i></div><div><p class="font-extrabold text-sm text-slate-900">${lastRankInfo.rank} <span class="text-[11px] font-semibold text-slate-400">/ ${lastRankInfo.total}</span></p><p class="text-[11px] text-slate-500">Rank</p></div></div>
          <div class="flex items-center gap-2.5"><div class="w-10 h-10 rounded-full bg-purple-600 text-white flex items-center justify-center shrink-0 shadow-sm"><i data-lucide="star" class="w-5 h-5"></i></div><div><p class="font-extrabold text-sm text-slate-900">${netMarks} <span class="text-[11px] font-semibold text-slate-400">/ ${maxMarks}</span></p><p class="text-[11px] text-slate-500">Score</p></div></div>
          <div class="flex items-center gap-2.5"><div class="w-10 h-10 rounded-full bg-cyan-500 text-white flex items-center justify-center shrink-0 shadow-sm"><i data-lucide="clipboard-check" class="w-5 h-5"></i></div><div><p class="font-extrabold text-sm text-slate-900">${att} <span class="text-[11px] font-semibold text-slate-400">/ ${tot}</span></p><p class="text-[11px] text-slate-500">Attempted</p></div></div>
          <div class="flex items-center gap-2.5"><div class="w-10 h-10 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-sm"><i data-lucide="target" class="w-5 h-5"></i></div><div><p class="font-extrabold text-sm text-slate-900">${acc}%</p><p class="text-[11px] text-slate-500">Accuracy</p></div></div>
          <div class="flex items-center gap-2.5 col-span-2"><div class="w-10 h-10 rounded-full bg-indigo-500 text-white flex items-center justify-center shrink-0 shadow-sm"><i data-lucide="gauge" class="w-5 h-5"></i></div><div><p class="font-extrabold text-sm text-slate-900">${lastRankInfo.percentile}%</p><p class="text-[11px] text-slate-500">Percentile</p></div></div>
        </div>
        <div class="border-t pt-3 flex items-center justify-between text-xs text-slate-600"><span class="flex items-center gap-1.5 font-semibold"><i data-lucide="clock" class="w-4 h-4 text-slate-400"></i> Total Time Spent</span><b class="font-mono text-slate-900">${formatHMS(quizElapsedSecs)}</b></div>
      </div>
      <div class="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-sm">
        <h4 class="font-extrabold text-sm text-slate-900">Attempt Analysis (${esc(secFilter)})</h4>
        <div class="flex flex-col items-center py-2">
          <div class="relative w-36 h-36">
            <svg viewBox="0 0 100 100" class="w-full h-full"><circle cx="50" cy="50" r="${R}" fill="none" stroke="#e2e8f0" stroke-width="11"/>${cLen > 0 ? `<circle cx="50" cy="50" r="${R}" fill="none" stroke="#10b981" stroke-width="11" stroke-dasharray="${cLen} ${C}" transform="rotate(-90 50 50)"/>` : ''}${wLen > 0 ? `<circle cx="50" cy="50" r="${R}" fill="none" stroke="#ef4444" stroke-width="11" stroke-dasharray="${wLen} ${C}" stroke-dashoffset="${-cLen}" transform="rotate(-90 50 50)"/>` : ''}</svg>
            <div class="absolute inset-0 flex flex-col items-center justify-center"><span class="font-extrabold text-2xl text-slate-800">${tot}</span><span class="text-[10px] font-semibold text-slate-500">Total Qs</span></div>
          </div>
          <div class="grid grid-cols-3 gap-2 w-full pt-3 text-center text-xs">
            <div class="bg-emerald-50 border border-emerald-200 rounded-xl py-2"><b class="text-emerald-700 text-sm">${c}</b><p class="text-[10px] text-emerald-700 font-semibold">Correct</p></div>
            <div class="bg-rose-50 border border-rose-200 rounded-xl py-2"><b class="text-rose-600 text-sm">${w}</b><p class="text-[10px] text-rose-600 font-semibold">Wrong</p></div>
            <div class="bg-slate-100 border border-slate-200 rounded-xl py-2"><b class="text-slate-700 text-sm">${s}</b><p class="text-[10px] text-slate-600 font-semibold">Skipped</p></div>
          </div>
        </div>
      </div>
      ${wrongQs.length ? `<button id="ai-coach-btn" onclick="explainQuizMistakes()" class="w-full bg-gradient-to-r from-purple-600 to-indigo-600 text-white py-3 rounded-xl text-xs font-bold shadow">🤖 AI Weak-Topic Coach (Explain Mistakes)</button><div id="ai-coach-out" class="hidden bg-white border border-purple-200 rounded-xl p-3 text-xs text-slate-700 whitespace-pre-line"></div>` : ''}`;
    $('quiz-footer').className = "p-3 bg-white border-t shrink-0";
    $('quiz-footer').innerHTML = `<button onclick="openRwaSolutions('all')" class="w-full bg-[#3b5bdb] text-white py-3 rounded-xl text-sm font-extrabold shadow-md">View Solutions</button>`;
    lucide.createIcons();
  };

  window.openRwaSolutions = function(filter = 'all') {
    const hdr = $('quizModal').firstElementChild;
    hdr.className = "rwa-header text-white px-4 py-3.5 flex items-center gap-3 shrink-0 shadow";
    hdr.innerHTML = `<button onclick="openRwaResultView('Overall')" class="p-1 bg-white/20 rounded-full"><i data-lucide="arrow-left" class="w-5 h-5"></i></button><h3 class="font-extrabold text-base">Solutions & Answer Key</h3>`;
    $('quiz-palette').className = "bg-white border-b px-3 py-2 flex gap-2 overflow-x-auto no-scrollbar shrink-0";
    $('quiz-palette').innerHTML = [['all','All'],['correct','✅ Correct'],['wrong','❌ Wrong'],['skipped','⚪ Skipped']].map(([k,l]) => `<button onclick="openRwaSolutions('${k}')" class="px-3.5 py-1.5 rounded-lg text-xs font-bold shrink-0 ${filter===k?'bg-[#3b5bdb] text-white':'bg-slate-100 text-slate-700'}">${l}</button>`).join('');
    const cards = activeQuestions.map((q, i) => {
      const u = userAnswers[i], r = Number(q.ans), o = q.opts_en || [], ok = u !== null && Number(u) === r;
      if (filter === 'correct' && !ok) return ''; if (filter === 'wrong' && (u === null || ok)) return ''; if (filter === 'skipped' && u !== null) return '';
      return `<div class="bg-white p-3.5 rounded-2xl border text-xs space-y-1.5 shadow-sm ${u===null?'border-slate-200':(ok?'border-emerald-300 bg-emerald-50/40':'border-rose-300 bg-rose-50/40')}"><div class="flex justify-between items-center"><span class="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600">${esc(q.section||'General')}</span><span class="text-[10px] font-extrabold ${u===null?'text-slate-500':(ok?'text-emerald-700':'text-rose-600')}">${u===null?'Skipped (0)':(ok?`✅ +${curPosMarks}`:`❌ -${curNegMarks}`)}</span></div><p class="font-bold text-slate-900 leading-relaxed">Q${i+1}. ${esc(q.q_en)}</p>${q.q_hi && q.q_hi !== q.q_en ? `<p class="text-slate-700">${esc(q.q_hi)}</p>` : ''}${u!==null?`<p class="text-slate-700">Your Answer: <b class="${ok?'text-emerald-700':'text-rose-600'}">${String.fromCharCode(65+u)}) ${esc(o[u])}</b></p>`:''}<p class="text-emerald-700 font-semibold">Right Answer: <b>${String.fromCharCode(65+r)}) ${esc(o[r])}</b></p></div>`;
    }).filter(Boolean).join('');
    $('quiz-body').className = "flex-1 p-3.5 overflow-y-auto space-y-2.5 bg-[#f4f6fb]";
    $('quiz-body').innerHTML = cards || `<p class="text-xs text-slate-400 text-center py-10">Is filter mein koi question nahi hai.</p>`;
    $('quiz-footer').className = "p-3 bg-white border-t grid grid-cols-2 gap-2 shrink-0";
    $('quiz-footer').innerHTML = `<button onclick="openRwaResultView('Overall')" class="bg-slate-200 text-slate-800 py-2.5 rounded-xl text-xs font-bold">← Back to Result</button><button onclick="goBack()" class="bg-[#3b5bdb] text-white py-2.5 rounded-xl text-xs font-bold">Close Test</button>`;
    lucide.createIcons();
  };

  window.reportRwaQuestion = async () => {
    const q = activeQuestions[quizIdx]; if (!q || !currentUser) return alert("Login karein!");
    const note = prompt("Question mein kya galti hai? (Optional):"); if (note === null) return;
    await db.collection('doubts').add({ userId: currentUser.uid, userName: userProfile.name, subject: 'Reported Question', question: `[REPORT: ${activeTestObj?activeTestObj.title:'Test'} Q${quizIdx+1}] ${q.q_en} | Note: ${note}`, status: 'open', reply: '', createdAt: Date.now() });
    alert("✅ Question Admin ko report ho gaya!");
  };

  window.explainQuizMistakes = async function() {
    const b = $('ai-coach-btn'), out = $('ai-coach-out'); b.disabled = true; out.classList.remove('hidden'); out.innerText = "Checking mistakes... ⏳";
    try { out.innerText = await askGemini(`Explain these SSC questions briefly in Hinglish:\n` + wrongQs.slice(0,5).map((q,i)=>`${i+1}. ${q.q_en.slice(0,100)} (Ans: ${(q.opts_en||[])[Number(q.ans)]||''})`).join('\n')); } catch(e){out.innerText="❌ "+e.message;} finally{b.disabled=false;}
  };

  function hasSinglePdfAccess(pdfId) {
    if (userProfile.isPremium || (currentUser && (currentUser.email||'').toLowerCase() === ADMIN_EMAIL)) return true;
    return (userProfile.purchasedBatches || []).includes('PDF_' + pdfId);
  }
  window.openPremiumPdfs = function(sub = 'All', upd = false) {
    const pills = ['All',...SUBJECTS].map(s => `<button onclick="openPremiumPdfs('${s}',true)" class="px-3 py-1 rounded-full text-[11px] font-bold shrink-0 ${s===sub?'bg-purple-700 text-white':'bg-white border text-slate-700'}">${s}</button>`).join('');
    const items = [...livePaidPdfs.filter(m => !!m.isSinglePaid).map(m => ({...m, isPaidCol: true})), ...liveFreePdfs.filter(m => !!m.locked).map(m => ({...m, isPaidCol: false}))].filter(m => sub === 'All' || m.subject === sub);
    const lh = items.length ? items.map(m => {
      const needBuy = !hasSinglePdfAccess(m.id), pr = Number(m.price || 20);
      return `<div class="bg-white p-3.5 border border-purple-200 rounded-2xl flex justify-between items-center gap-3 shadow-sm"><div class="flex items-center gap-3 min-w-0">${pdfLogoHtml(m, true)}<div class="min-w-0"><span class="text-[10px] font-extrabold ${needBuy?'bg-purple-100 text-purple-800':'bg-emerald-100 text-emerald-700'} px-2 py-0.5 rounded-full">${needBuy?`🔒 PREMIUM ₹${pr}`:'UNLOCKED ✅'} • ${esc(m.subject)}</span><p class="font-extrabold text-sm text-slate-900 mt-1 leading-snug truncate">${esc(m.title)}</p></div></div><button onclick="openPdfItem(${m.isPaidCol},'${m.id}')" class="${needBuy?'bg-gradient-to-r from-amber-500 to-orange-500':'bg-purple-700'} text-white text-xs font-extrabold px-3.5 py-2 rounded-xl shrink-0 shadow-sm">${needBuy?`Buy ₹${pr}`:'Open PDF'}</button></div>`;
    }).join('') : '<div class="bg-white p-6 rounded-xl border text-xs text-slate-500 text-center">Abhi koi Single Premium PDF nahi hai.</div>';
    const fh = `<div class="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">${pills}</div>${lh}`;
    if (upd) { $('list-modal-body').innerHTML = fh; $('list-modal-scroll').scrollTop = 0; } else openFreshPage("Premium PDF", fh);
    lucide.createIcons();
  };
  function getAllCatPdfs(cat) {
    const f = liveFreePdfs.filter(m => cat === 'free_pdf' ? (m.category === 'free_pdf' || !m.category) : m.category === cat).map(m => ({...m, isPaidCol: false}));
    const p = livePaidPdfs.filter(m => !!m.isSinglePaid && (cat === 'free_pdf' ? (m.category === 'free_pdf' || m.category === 'paid_pdf') : m.category === cat)).map(m => ({...m, isPaidCol: true}));
    return [...p, ...f];
  }
  window.openFreePdfs = function(sub = 'All', upd = false) {
    const pills = ['All',...SUBJECTS].map(s => `<button onclick="openFreePdfs('${s}',true)" class="px-3 py-1 rounded-full text-[11px] font-bold shrink-0 ${s===sub?'bg-emerald-600 text-white':'bg-white border text-slate-700'}">${s}</button>`).join('');
    const items = getAllCatPdfs('free_pdf').filter(m => !m.locked && !m.isSinglePaid && (sub === 'All' || m.subject === sub));
    const lh = items.length ? items.map(m => `<div class="bg-white p-3.5 border rounded-2xl flex justify-between items-center gap-3 shadow-sm"><div class="flex items-center gap-3 min-w-0">${pdfLogoHtml(m, false)}<div class="min-w-0"><span class="text-[10px] font-bold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full">FREE • ${esc(m.subject)}</span><p class="font-extrabold text-sm text-slate-900 mt-1 truncate">${esc(m.title)}</p></div></div><button onclick="openPdfItem(false,'${m.id}')" class="bg-emerald-600 text-white text-xs font-bold px-3.5 py-2 rounded-xl shrink-0">Open PDF</button></div>`).join('') : '<div class="bg-white p-6 rounded-xl border text-xs text-slate-500 text-center">Abhi koi Free PDF nahi hai.</div>';
    const fh = `<div class="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">${pills}</div>${lh}`;
    if (upd) { $('list-modal-body').innerHTML = fh; $('list-modal-scroll').scrollTop = 0; } else openFreshPage("Free PDF", fh);
    lucide.createIcons();
  };
  window.openBooksPage = function(tab = 'All', upd = false) {
    const tabs = ['All','Free','Paid'].map(t => `<button onclick="openBooksPage('${t}',true)" class="px-4 py-1.5 rounded-xl text-xs font-bold ${t===tab?'bg-[#3b5bdb] text-white':'bg-white border text-slate-700'}">${t==='All'?'All Books':(t==='Free'?'Free E-Books':'Buy Books')}</button>`).join('');
    const allB = getAllCatPdfs('books'), list = tab === 'Free' ? allB.filter(m => !m.isPaidCol && !m.locked) : (tab === 'Paid' ? allB.filter(m => m.isPaidCol || m.locked) : allB);
    const cards = list.length ? list.map(m => {
      const needBuy = (m.isSinglePaid || m.locked) ? !hasSinglePdfAccess(m.id) : false, pr = Number(m.price || 50);
      return `<div class="bg-white rounded-2xl border shadow-sm overflow-hidden p-3 space-y-2.5">${m.thumb?`<div class="w-full h-44 bg-slate-100 rounded-xl flex items-center justify-center overflow-hidden"><img src="${m.thumb}" class="h-full w-full object-contain"></div>`:`<div class="w-full h-32 bg-amber-50 rounded-xl flex items-center justify-center">${pdfLogoHtml(m, needBuy)}</div>`}<div><span class="text-[10px] font-bold px-2 py-0.5 rounded-full ${needBuy?'bg-orange-100 text-orange-700':'bg-emerald-100 text-emerald-700'}">${m.isSinglePaid||m.locked?`BOOK ₹${pr}`:'FREE BOOK'} • ${esc(m.subject)}</span><h4 class="font-bold text-sm text-slate-900 mt-1">${esc(m.title)}</h4></div><button onclick="openPdfItem(${m.isPaidCol},'${m.id}')" class="w-full ${needBuy?'bg-orange-500':'bg-[#4c6ef5]'} text-white py-2.5 rounded-xl text-xs font-bold">${!needBuy?'Open Book PDF':`Buy Book ₹${pr} 🔒`}</button></div>`;
    }).join('') : '<div class="bg-white p-6 rounded-xl border text-xs text-slate-500 text-center">Abhi Books folder mein koi book nahi hai.</div>';
    const fh = `<div class="flex gap-2">${tabs}</div>${cards}`;
    if (upd) { $('list-modal-body').innerHTML = fh; $('list-modal-scroll').scrollTop = 0; } else openFreshPage("Books", fh);
    lucide.createIcons();
  };
  window.openMaterialCategory = function(cat, title) {
    const all = getAllCatPdfs(cat);
    openFreshPage(title, all.length ? all.map(m => {
      const needBuy = (m.isSinglePaid || m.locked) ? !hasSinglePdfAccess(m.id) : false, pr = Number(m.price || 20);
      return `<div class="bg-white p-3.5 border rounded-2xl flex justify-between items-center gap-3"><div class="flex items-center gap-3 min-w-0">${pdfLogoHtml(m, needBuy)}<div class="min-w-0"><span class="text-[9px] font-bold px-1.5 py-0.5 rounded ${needBuy?'bg-orange-100 text-orange-700':'bg-emerald-100 text-emerald-700'}">${needBuy?`🔒 ₹${pr}`:(m.isSinglePaid||m.locked?'UNLOCKED':'FREE')} • ${esc(m.subject)}</span><p class="font-extrabold text-sm text-slate-900 mt-1 truncate">${esc(m.title)}</p></div></div><button onclick="openPdfItem(${m.isPaidCol},'${m.id}')" class="${needBuy?'bg-orange-500':'bg-[#3b5bdb]'} text-white text-xs font-bold px-3.5 py-2 rounded-xl shrink-0">${!needBuy?'Open PDF':`Buy ₹${pr} 🔒`}</button></div>`;
    }).join('') : '<div class="bg-white p-6 rounded-xl border text-xs text-slate-500 text-center">Abhi is section mein koi PDF nahi hai.</div>');
    lucide.createIcons();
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
  window.buyBatchRazorpay = function(id) { if ($('rzp-coupon-box')) $('rzp-coupon-box').classList.remove('hidden'); _origBuyBatch(id); };if ($('adm-sec-payments') && !$('adm-logo-box')) {
    $('adm-sec-payments').insertAdjacentHTML('afterbegin', `<div id="adm-logo-box" class="bg-white p-3.5 rounded-2xl border-2 border-indigo-300 space-y-2.5"><div class="flex items-center justify-between"><h4 class="font-bold text-xs text-[#2740a8]">🖼 App & Test Series Logo (Apna Logo Lagayein)</h4><div id="adm-logo-preview"></div></div><input id="adm-app-logo-file" type="file" accept="image/*" class="w-full text-xs border rounded-xl p-1.5 bg-slate-50"><div class="grid grid-cols-2 gap-2"><button id="adm-save-logo-btn" onclick="admUploadAppLogo()" class="bg-[#2740a8] text-white py-2 rounded-xl text-xs font-bold shadow">Upload / Save Logo</button><button onclick="admRemoveAppLogo()" class="bg-slate-200 text-slate-700 py-2 rounded-xl text-xs font-bold">Remove Logo</button></div></div>`);
  }
  function refreshLogoPreview() { if ($('adm-logo-preview')) $('adm-logo-preview').innerHTML = getLogoHtml(appConfig.appLogo, 'w-11 h-11', false); }
  db.collection('app_config').doc('main').onSnapshot(() => refreshLogoPreview(), () => {});
  refreshLogoPreview();
  window.admUploadAppLogo = async function() { const f = $('adm-app-logo-file').files[0]; if (!f) return alert("Pehle apna Logo photo select karein!"); const b = $('adm-save-logo-btn'); b.disabled = true; b.innerText = "Uploading..."; try { await db.collection('app_config').doc('main').set({ appLogo: await compressLogoImg(f, 240) }, { merge: true }); $('adm-app-logo-file').value = ''; alert("✅ Logo Save Ho Gaya!"); } catch (e) { alert("❌ " + e.message); } finally { b.disabled = false; b.innerText = "Upload / Save Logo"; } };
  window.admRemoveAppLogo = async function() { if (!confirm("Default SSC MAP logo lagayein?")) return; await db.collection('app_config').doc('main').set({ appLogo: "" }, { merge: true }); alert("✅ Default Logo Restored!"); };

  if (!$('adm-series-logo-edit')) document.body.insertAdjacentHTML('beforeend', `<input id="adm-series-logo-edit" type="file" accept="image/*" class="hidden" onchange="handleSeriesLogoEdit(this)">`);
  let pendingSeriesLogoId = null;
  window.admEditSeriesLogo = function(id) { pendingSeriesLogoId = id; $('adm-series-logo-edit').click(); };
  window.handleSeriesLogoEdit = async function(inp) { const f = inp.files[0]; if (!f || !pendingSeriesLogoId) return; try { await db.collection('batches').doc(pendingSeriesLogoId).update({ logo: await compressLogoImg(f, 240) }); alert("✅ Folder Logo Updated!"); } catch (e) { alert("❌ " + e.message); } finally { inp.value = ''; pendingSeriesLogoId = null; } };

  if ($('adm-sec-tests') && !$('adm-ts-title')) {
    $('adm-sec-tests').insertAdjacentHTML('afterbegin', `<div class="bg-white p-3.5 rounded-2xl border-2 border-cyan-300 space-y-2"><h4 class="font-bold text-xs text-cyan-800">🏆 Create Test Series Folder (Paid / Free / Weekly)</h4><div class="grid grid-cols-2 gap-1.5"><select id="adm-ts-kind" onchange="const isP=this.value==='paid';$('adm-ts-price').value=(isP?'99':'0');$('adm-ts-paid-opts').classList.toggle('hidden',!isP)" class="border rounded-xl p-2 text-xs font-bold text-cyan-900"><option value="paid">🏆 Paid Test Series</option><option value="free">🟢 Free Test Series</option><option value="weekly">📅 Free Weekly Test Folder</option></select><select id="adm-ts-exam" class="border rounded-xl p-2 text-xs">${EXAMS.map(x=>`<option>${x}</option>`).join('')}<option value="All">All</option></select></div><input id="adm-ts-title" type="text" placeholder="Folder Name (e.g. Delhi Police 2026)" class="w-full border rounded-xl p-2 text-xs"><div class="grid grid-cols-2 gap-1.5"><input id="adm-ts-price" type="number" value="99" placeholder="Price ₹" class="border rounded-xl p-2 text-xs"><input id="adm-ts-valid" type="text" placeholder="Validity (6 Months)" class="border rounded-xl p-2 text-xs"></div><div class="bg-indigo-50 border border-indigo-200 rounded-xl p-2"><label class="block text-[11px] font-bold text-indigo-900">🖼 Folder Logo (Optional)</label><input id="adm-ts-logo" type="file" accept="image/*" class="w-full text-xs mt-1"></div><input id="adm-ts-desc" type="text" placeholder="Short Info" class="w-full border rounded-xl p-2 text-xs"><div id="adm-ts-paid-opts" class="space-y-2"><input id="adm-ts-rzp" type="url" placeholder="Razorpay Link (Optional)" class="w-full border rounded-xl p-2 text-xs"><div class="grid grid-cols-2 gap-1.5 bg-emerald-50 border border-emerald-200 rounded-xl p-2"><input id="adm-ts-coupon" type="text" placeholder="Coupon" class="border rounded-lg p-1.5 text-xs bg-white uppercase"><input id="adm-ts-dprice" type="number" placeholder="Offer Price ₹" class="border rounded-lg p-1.5 text-xs bg-white"></div></div><button id="adm-ts-btn" onclick="admAddTestSeries()" class="w-full bg-[#0891b2] text-white py-2 rounded-xl text-xs font-bold shadow">Create Test Series Folder</button><div id="adm-list-series" class="space-y-1.5 text-xs pt-1"></div></div>`);
  }

  if ($('adm-t-tag') && !$('adm-t-tag').querySelector('option[value="Free Test Series"]')) $('adm-t-tag').innerHTML = `<option value="Free Weekly Test">Free Weekly Test</option><option value="Free Test Series">Free Test Series</option><option value="Paid Test Series">Paid Test Series</option><option value="Daily Quiz">Daily Quiz</option>`;
  if ($('adm-t-batch') && !$('adm-t-pos')) $('adm-t-batch').insertAdjacentHTML('afterend', `<div class="grid grid-cols-2 gap-1.5"><select id="adm-t-mode" onchange="$('adm-t-sub-wrap').classList.toggle('hidden', this.value!=='subject')" class="border rounded-xl p-2 text-xs font-bold text-[#2740a8] bg-indigo-50"><option value="full">📝 Full Mock Test</option><option value="subject">📚 Subject-Wise Test</option></select><div id="adm-t-sub-wrap" class="hidden"><select id="adm-t-subject" class="w-full border rounded-xl p-2 text-xs font-bold text-emerald-800 bg-emerald-50"></select></div></div><div class="grid grid-cols-2 gap-1.5"><input id="adm-t-pos" type="number" step="0.5" value="2" placeholder="+Marks (2)" class="border rounded-xl p-2 text-xs"><input id="adm-t-neg" type="number" step="0.05" value="0.25" placeholder="-Negative (0.25)" class="border rounded-xl p-2 text-xs"></div><div id="adm-sec-summary" class="hidden bg-indigo-50 border border-indigo-200 rounded-xl p-2 text-[11px] font-bold text-indigo-900 flex flex-wrap gap-1.5"></div>`);
  if ($('adm-q-en') && !$('adm-q-section')) $('adm-q-en').insertAdjacentHTML('beforebegin', `<div class="space-y-1"><label class="text-[10px] font-bold text-[#2740a8]">Subject / Section (Exam ke hisaab se Auto-Load):</label><select id="adm-q-section" class="w-full border rounded-lg p-1.5 text-xs font-bold text-[#2740a8] bg-indigo-50"></select></div><input id="adm-q-hi" type="text" placeholder="Hindi Question (Optional)" class="w-full border rounded-lg p-1.5 text-xs">`);

  window.syncExamSections = function() {
    const ex = $('adm-t-exam') ? $('adm-t-exam').value : 'All', examList = EXAM_SUBJECTS[ex] || EXAM_SUBJECTS["All"], merged = [...new Set([...examList, ...SUBJECTS])];
    if ($('adm-q-section')) { const prev = $('adm-q-section').value; $('adm-q-section').innerHTML = `<optgroup label="⭐ ${ex} Pattern">` + examList.map(s => `<option value="${esc(s)}">${esc(s)}</option>`).join('') + `</optgroup><optgroup label="📚 Other">` + SUBJECTS.filter(s => !examList.includes(s)).map(s => `<option value="${esc(s)}">${esc(s)}</option>`).join('') + `</optgroup>`; if (merged.includes(prev)) $('adm-q-section').value = prev; }
    if ($('adm-t-subject')) { const prev2 = $('adm-t-subject').value; $('adm-t-subject').innerHTML = merged.map(s => `<option value="${esc(s)}">${esc(s)}</option>`).join(''); if (merged.includes(prev2)) $('adm-t-subject').value = prev2; }
  };
  if ($('adm-t-exam')) $('adm-t-exam').addEventListener('change', syncExamSections);
  syncExamSections();

  window.admAddOneQ = function() { const q = V('adm-q-en'), qh = $('adm-q-hi') ? V('adm-q-hi') : '', o = [0,1,2,3].map(i => V('adm-q-o'+i)); if (!q || o.some(x => !x)) return alert("Question aur 4 options bharein!"); const sec = $('adm-t-mode')?.value === 'subject' ? ($('adm-t-subject')?.value || 'General') : ($('adm-q-section')?.value || 'General Awareness'); admTempQs.push({ q_en: q, q_hi: qh, opts_en: o, ans: parseInt($('adm-q-ans').value), section: sec }); ['adm-q-en','adm-q-o0','adm-q-o1','adm-q-o2','adm-q-o3'].forEach(i => $(i).value = ''); if ($('adm-q-hi')) $('adm-q-hi').value = ''; renderAdmQPreview(); };
  const _origParseBlock = window.admParseBlock;
  window.admParseBlock = function() { const before = admTempQs.length; _origParseBlock(); const sec = $('adm-t-mode')?.value === 'subject' ? ($('adm-t-subject')?.value || 'General') : ($('adm-q-section')?.value || 'General Awareness'); for (let i = before; i < admTempQs.length; i++) if (!admTempQs[i].section) admTempQs[i].section = sec; renderAdmQPreview(); };
  window.renderAdmQPreview = function() {
    $('adm-q-count').innerText = admTempQs.length;
    const sumBox = $('adm-sec-summary');
    if (sumBox) { const counts = {}; admTempQs.forEach(q => { const s = q.section || 'General'; counts[s] = (counts[s] || 0) + 1; }); const ks = Object.keys(counts); sumBox.classList.toggle('hidden', !ks.length); sumBox.innerHTML = ks.map(k => `<span class="bg-white border border-indigo-200 px-2 py-0.5 rounded-lg">${esc(k)}: <b>${counts[k]}</b></span>`).join(''); }
    $('adm-q-preview').innerHTML = admTempQs.map((q, idx) => `<div class="bg-slate-50 border rounded-xl p-2 text-[11px] space-y-1"><div class="flex justify-between gap-1"><div><span class="inline-block text-[9px] bg-indigo-100 text-indigo-800 font-bold px-1.5 py-0.5 rounded mr-1">${esc(q.section||'General')}</span><b>Q${idx+1}. ${esc(q.q_en)}</b></div><button onclick="admTempQs.splice(${idx},1);renderAdmQPreview()" class="text-red-600 font-bold shrink-0">X</button></div><div class="grid grid-cols-2 gap-1">${(q.opts_en||[]).map((o,oi)=>`<button onclick="admTempQs[${idx}].ans=${oi};renderAdmQPreview()" class="text-left px-2 py-1 rounded border ${Number(q.ans)===oi?'bg-emerald-600 text-white font-bold':'bg-white'}">${String.fromCharCode(65+oi)}) ${esc(o)}</button>`).join('')}</div></div>`).join('');
  };

  window.admEditTest = function(id) { const d = liveTests.find(x => x.id === id); if (!d) return; editIds.test = id; $('adm-t-title').value = d.title||''; $('adm-t-tag').value = d.tag||'Free Weekly Test'; $('adm-t-exam').value = d.exam||'All'; syncExamSections(); $('adm-t-mins').value = d.mins||60; $('adm-t-batch').value = d.batchId||'FREE'; if ($('adm-t-mode')) { $('adm-t-mode').value = d.testMode||'full'; $('adm-t-sub-wrap').classList.toggle('hidden', d.testMode!=='subject'); } if ($('adm-t-subject') && d.subject) $('adm-t-subject').value = d.subject; if ($('adm-t-pos')) $('adm-t-pos').value = d.posMarks ?? 2; if ($('adm-t-neg')) $('adm-t-neg').value = d.negMarks ?? 0.25; admTempQs = JSON.parse(JSON.stringify(d.questions||[])); renderAdmQPreview(); $('adm-t-head').innerText = 'Edit Quiz'; $('adm-t-btn').innerText = 'Update Quiz'; $('adm-t-cancel').classList.remove('hidden'); $('adm-scroll').scrollTop = 0; };
  window.admPublishTest = async function() { const t = V('adm-t-title'); if (!t || !admTempQs.length) return alert("Title aur questions daalein!"); try { const mode = $('adm-t-mode') ? $('adm-t-mode').value : 'full', sub = mode === 'subject' && $('adm-t-subject') ? $('adm-t-subject').value : '', data = { title:t, tag:$('adm-t-tag').value, exam:$('adm-t-exam').value, mins:parseInt($('adm-t-mins').value)||60, batchId:$('adm-t-batch').value, testMode:mode, subject:sub, posMarks:parseFloat($('adm-t-pos')?.value)||2, negMarks:parseFloat($('adm-t-neg')?.value)||0.25, questions:admTempQs }; if (editIds.test) { await db.collection('tests').doc(editIds.test).update(data); cancelEdit('test'); alert("✅ Quiz Updated!"); } else { data.createdAt = Date.now(); await db.collection('tests').add(data); await autoNotify("NEW TEST", `${t} (${data.exam}) added!`); cancelEdit('test'); alert("✅ Quiz Published!"); } } catch (e) { alert("❌ " + e.message); } };

  window.admToggleSeriesType = async function(id) {
    const s = liveBatches.find(x => x.id === id); if (!s) return;
    const choice = prompt(`"${s.title}" kis folder mein dikhe?\n1 = 📅 Free Weekly Test\n2 = 🟢 Free Test Series\n3 = 🏆 Paid Test Series`, isWeeklyFolder(s) ? '1' : (Number(s.price)>0 ? '3' : '2'));
    if (choice === '1') await db.collection('batches').doc(id).update({ seriesType: 'weekly', price: 0 });
    else if (choice === '2') await db.collection('batches').doc(id).update({ seriesType: 'free', price: 0 });
    else if (choice === '3') { const p = parseInt(prompt("Paid Price ₹:", s.price || 99)) || 99; await db.collection('batches').doc(id).update({ seriesType: 'paid', price: p }); }
  };
  window.renderAdmSeries = function() {
    const box = $('adm-list-series'); if (!box) return;
    const sers = liveBatches.filter(b => b.isTestSeries);
    box.innerHTML = sers.length ? `<p class="font-bold text-[11px] text-cyan-800 pt-1">Test Series Folders (${sers.length}):</p>` + sers.map(s => {
      const badge = isWeeklyFolder(s) ? '📅 WEEKLY' : (Number(s.price) > 0 ? `🏆 ₹${s.price}` : '🟢 FREE');
      const bg = Number(s.price) > 0 ? 'bg-amber-50 border-amber-200' : 'bg-emerald-50 border-emerald-200';
      return `<div class="${bg} p-2 rounded-xl border flex justify-between items-center gap-1"><span class="truncate">${badge} • <b>${esc(s.title)}</b> (${liveTests.filter(t=>t.batchId===s.id).length})</span><div class="flex gap-1 shrink-0"><button onclick="admToggleSeriesType('${s.id}')" class="bg-white border px-1.5 py-0.5 rounded font-bold text-slate-700" title="Switch Folder">⇄</button><button onclick="admEditSeriesLogo('${s.id}')" class="bg-white border px-1.5 py-0.5 rounded font-bold text-indigo-700">🖼</button><button onclick="admEditSeriesPrice('${s.id}')" class="bg-white border px-1.5 py-0.5 rounded font-bold text-cyan-800">₹</button><button onclick="admDel('batches','${s.id}')" class="text-red-600 font-bold">Del</button></div></div>`;
    }).join('') : '';
  };
  db.collection('batches').onSnapshot(() => { if (window.renderAdmSeries) window.renderAdmSeries(); }, () => {});

  window.admAddTestSeries = async function() { const t = V('adm-ts-title'), kind = $('adm-ts-kind').value, price = kind === 'paid' ? (parseInt($('adm-ts-price').value) || 0) : 0; if (!t) return alert("Naam likhein!"); const b = $('adm-ts-btn'); b.disabled = true; b.innerText = "Creating..."; try { const lf = $('adm-ts-logo').files[0], logo = lf ? await compressLogoImg(lf, 240) : ''; await db.collection('batches').add({ title:t, exam:$('adm-ts-exam').value, price, seriesType:kind, logo, validity:V('adm-ts-valid')||'6 Months', desc:V('adm-ts-desc'), rzpLink1:kind==='paid'?V('adm-ts-rzp'):'', couponCode:kind==='paid'?V('adm-ts-coupon').toUpperCase():'', discountPrice:(kind==='paid'&&$('adm-ts-dprice').value!=='')?(parseInt($('adm-ts-dprice').value)||0):null, isTestSeries:true, createdAt:Date.now() }); ['adm-ts-title','adm-ts-valid','adm-ts-desc','adm-ts-rzp','adm-ts-coupon','adm-ts-dprice','adm-ts-logo'].forEach(i => $(i).value = ''); $('adm-ts-price').value = kind === 'paid' ? '99' : '0'; await autoNotify("NEW TEST SERIES", `${t} (${price > 0 ? '₹' + price : 'FREE'}) launched!`); alert(`✅ "${t}" Folder Ban Gaya!`); } catch (e) { alert("❌ " + e.message); } finally { b.disabled = false; b.innerText = "Create Test Series Folder"; } };
  window.admEditSeriesPrice = async function(id) { const s = liveBatches.find(x => x.id === id); if (!s) return; const np = prompt(`"${s.title}" ka naya Price ₹:`, s.price || 0); if (np !== null) { await db.collection('batches').doc(id).update({ price: Math.max(0, parseInt(np) || 0) }); alert("✅ Updated!"); } };
  window.admGrantTestSeries = async function(uid) { const sers = liveBatches.filter(b => b.isTestSeries && Number(b.price) > 0); if (!sers.length) return alert("Abhi koi Paid Test Series nahi hai!"); const n = parseInt(prompt("Series number:\n" + sers.map((s,i) => `${i+1}. ${s.title} (₹${s.price})`).join('\n'))); if (n && sers[n-1]) { await db.collection('users').doc(uid).update({ purchasedBatches: firebase.firestore.FieldValue.arrayUnion(sers[n-1].id) }); alert("✅ Unlocked!"); } };if ($('adm-sec-materials') && !$('adm-sp-title')) $('adm-sec-materials').insertAdjacentHTML('afterbegin', `<div class="bg-white p-3.5 rounded-2xl border-2 border-orange-300 space-y-2"><h4 class="font-bold text-xs text-orange-800">🔒 Sell Single Paid PDF (Premium PDF Folder)</h4><input id="adm-sp-title" type="text" placeholder="PDF Title" class="w-full border rounded-xl p-2 text-xs"><div class="grid grid-cols-3 gap-1.5"><select id="adm-sp-cat" class="border rounded-xl p-2 text-xs"><option value="free_pdf">Notes PDF</option><option value="books">Paid Book</option><option value="syllabus_pyq">Syllabus/PYQ</option></select><select id="adm-sp-subject" class="border rounded-xl p-2 text-xs">${SUBJECTS.map(s=>`<option>${s}</option>`).join('')}</select><input id="adm-sp-price" type="number" placeholder="Price ₹" class="border rounded-xl p-2 text-xs"></div><input id="adm-sp-rzp" type="url" placeholder="Razorpay Link (Optional)" class="w-full border rounded-xl p-2 text-xs"><div class="bg-amber-50 border border-amber-200 rounded-xl p-2"><label class="block text-[11px] font-bold text-amber-900">🖼 Cover / PDF Logo Photo (Optional)</label><input id="adm-sp-thumb" type="file" accept="image/*" class="w-full text-xs mt-1"></div><div class="bg-orange-50 border border-orange-200 rounded-xl p-2"><label class="block text-[11px] font-bold text-orange-900">Direct PDF (Max 20 MB)</label><input id="adm-sp-file" type="file" accept="application/pdf" class="w-full text-xs mt-1"><p id="adm-sp-prog" class="hidden text-[11px] font-bold text-orange-700"></p></div><input id="adm-sp-url" type="url" placeholder="Ya Google Drive PDF Link" class="w-full border rounded-xl p-2 text-xs"><button id="adm-sp-btn" onclick="admAddSinglePdf()" class="w-full bg-orange-500 text-white py-2.5 rounded-xl text-xs font-bold shadow">🔒 Publish Locked PDF</button><div id="adm-list-singlepdfs" class="space-y-1.5 text-xs pt-1"></div></div>`);
  window.renderAdmSinglePdfs = function() {
    const box = $('adm-list-singlepdfs'); if (!box) return;
    const singles = livePaidPdfs.filter(x => x.isSinglePaid);
    box.innerHTML = singles.length ? `<p class="font-bold text-[11px] text-orange-800 pt-1">Locked Single PDFs (${singles.length}):</p>` + singles.map(d => `<div class="bg-orange-50 p-2 rounded-xl border border-orange-200 flex justify-between items-center gap-1"><span class="truncate">🔒 <b>₹${d.price||20}</b> • ${esc(d.title)}</span><div class="flex gap-1 shrink-0"><button onclick="admTriggerEditThumb('paid_pdfs','${d.id}')" class="bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded font-bold">🖼</button>${d.thumb?`<button onclick="admRemoveThumb('paid_pdfs','${d.id}')" class="bg-slate-200 px-1.5 py-0.5 rounded font-bold">✕</button>`:''}<button onclick="admEditSinglePdfPrice('${d.id}')" class="bg-white border px-1.5 py-0.5 rounded font-bold text-orange-800">₹</button><button onclick="admDelPaidPdf('${d.id}','${d.batchId}')" class="text-red-600 font-bold">Del</button></div></div>`).join('') : '';
  };
  db.collection('paid_pdfs').onSnapshot(() => { if (window.renderAdmSinglePdfs) window.renderAdmSinglePdfs(); }, () => {});
  window.admAddSinglePdf = async function() { const t = V('adm-sp-title'), price = parseInt($('adm-sp-price').value) || 20, fIn = $('adm-sp-file'), u = V('adm-sp-url'), f = fIn.files[0], tf = $('adm-sp-thumb').files[0]; if (!t || (!f && !u)) return alert("Title aur PDF File ya Link daalein!"); if (f && f.size > 20*1024*1024) return alert("Max 20 MB."); const b = $('adm-sp-btn'), pr = $('adm-sp-prog'); b.disabled = true; b.innerText = "Publishing..."; try { const data = { title:t, category:$('adm-sp-cat').value, subject:$('adm-sp-subject').value, price, isSinglePaid:true, rzpLink:V('adm-sp-rzp'), hasEmbeddedPdf:!!f, createdAt:Date.now() }; if (tf) data.thumb = await compressImg(tf, 600); const ref = await db.collection('paid_pdfs').add(data), vbid = 'PDF_' + ref.id; await db.collection('paid_pdfs').doc(ref.id).update({ batchId: vbid }); if (f) { const ch = await readPdfChunks(f, pr); for (let i = 0; i < ch.length; i += 4) { pr.innerText = `Uploading ${Math.min(i+4,ch.length)}/${ch.length}...`; await Promise.all(ch.slice(i,i+4).map((dt,k) => db.collection('batches').doc(vbid).collection('paid_pdf_chunks').add({materialId:ref.id,index:i+k,data:dt}))); } } else await db.collection('paid_pdf_links').doc(ref.id).set({ batchId: vbid, url: u }); pr.classList.add('hidden'); ['adm-sp-title','adm-sp-price','adm-sp-rzp','adm-sp-url','adm-sp-file','adm-sp-thumb'].forEach(i => $(i).value = ''); await autoNotify("NEW PAID PDF", `${t} (Sirf ₹${price}) launched!`); alert(`✅ Locked PDF (₹${price}) Live Ho Gaya!`); } catch (e) { alert("❌ " + e.message); } finally { b.disabled = false; b.innerText = "🔒 Publish Locked PDF"; } };
  window.admEditSinglePdfPrice = async function(id) { const d = livePaidPdfs.find(x => x.id === id); if (!d) return; const np = prompt("Naya Price ₹:", d.price || 20); if (np !== null) { await db.collection('paid_pdfs').doc(id).update({ price: Math.max(0, parseInt(np) || 0) }); alert("✅ Updated!"); } };
  window.admToggleLockFreePdf = async function(id) { const d = liveFreePdfs.find(x => x.id === id); if (!d) return; const np = prompt(`"${d.title}" Lock Price ₹ (0 = Free):`, d.price || 20); if (np === null) return; const val = Math.max(0, parseInt(np) || 0); await db.collection('free_pdfs').doc(id).update({ locked: val > 0, price: val }); alert(val > 0 ? `🔒 ₹${val} Lock!` : "🟢 Free!"); };
  window.admGrantSinglePdf = async function(uid) { const allLocked = [...livePaidPdfs.filter(x => x.isSinglePaid).map(x => ({id:x.id,title:x.title,price:x.price||20})), ...liveFreePdfs.filter(x => x.locked).map(x => ({id:x.id,title:x.title,price:x.price||20}))]; if (!allLocked.length) return alert("Abhi koi Locked Single PDF nahi hai!"); const n = parseInt(prompt("PDF number:\n" + allLocked.map((p,i) => `${i+1}. ${p.title} (₹${p.price})`).join('\n'))); if (n && allLocked[n-1]) { await db.collection('users').doc(uid).update({ purchasedBatches: firebase.firestore.FieldValue.arrayUnion('PDF_' + allLocked[n-1].id) }); alert("✅ Unlocked!"); } };

  const _origAdmStart = window.startAdminListeners;
  window.startAdminListeners = function() {
    _origAdmStart(); refreshLogoPreview(); syncExamSections();
    if (window.renderAdmSinglePdfs) window.renderAdmSinglePdfs();
    if (window.renderAdmSeries) window.renderAdmSeries();
    adminUnsubs.push(db.collection('batches').onSnapshot(s => { $('adm-list-batches').innerHTML = s.docs.filter(d => !d.data().isTestSeries).map(doc => { const id = doc.id, d = doc.data(); return `<div class="bg-white p-2 rounded-xl border flex justify-between items-center gap-1"><div><b>${d.title} (₹${d.price})</b>${d.couponCode?`<br><span class="text-[10px] text-emerald-700 font-bold">🎟 Code: ${d.couponCode} → ₹${d.discountPrice}</span>`:''}</div><div class="flex gap-2 shrink-0"><button onclick="admEditBatch('${id}')" class="text-[#2740a8] font-bold">Edit</button><button onclick="admDel('batches','${id}')" class="text-red-600 font-bold">Del</button></div></div>`; }).join(''); }));
    adminUnsubs.push(db.collection('free_pdfs').onSnapshot(s => { $('adm-list-freepdfs').innerHTML = s.docs.map(doc => { const id = doc.id, d = doc.data(); return `<div class="bg-white p-2 rounded-xl border flex justify-between items-center gap-1"><span class="truncate">${d.locked?`🔒 ₹${d.price||20}`:'🟢'} ${d.title}</span><div class="flex gap-1 shrink-0"><button onclick="admToggleLockFreePdf('${id}')" class="bg-orange-100 text-orange-800 px-1.5 py-0.5 rounded font-bold">🔒 ₹</button><button onclick="admEditFreePdf('${id}')" class="text-[#2740a8] font-bold">Edit</button><button onclick="admTriggerEditThumb('free_pdfs','${id}')" class="bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded font-bold">🖼</button>${d.thumb?`<button onclick="admRemoveThumb('free_pdfs','${id}')" class="bg-slate-200 px-1.5 py-0.5 rounded font-bold">✕</button>`:''}<button onclick="admDelFreePdf('${id}')" class="text-red-600 font-bold">Del</button></div></div>`; }).join(''); }));
    adminUnsubs.push(db.collection('users').onSnapshot(s => { $('adm-list-users').innerHTML = s.docs.map(doc => { const id = doc.id, d = doc.data(); return `<div class="p-2 border rounded-xl flex justify-between items-center gap-1"><div><b>${d.name}</b> (${d.phone||''})<br><span class="text-slate-500">${d.email}</span></div><div class="flex gap-1 shrink-0"><button onclick="admGrantBatch('${id}')" class="bg-emerald-600 text-white px-1.5 py-1 rounded font-bold">+Batch</button><button onclick="admGrantTestSeries('${id}')" class="bg-cyan-600 text-white px-1.5 py-1 rounded font-bold">+Series</button><button onclick="admGrantSinglePdf('${id}')" class="bg-orange-500 text-white px-1.5 py-1 rounded font-bold">+PDF</button></div></div>`; }).join(''); }));
    adminUnsubs.push(db.collection('doubts').onSnapshot(s => { $('adm-list-doubts').innerHTML = s.docs.map(doc => { const id = doc.id, d = doc.data(); return `<div class="p-2 border rounded-xl space-y-1"><div><b>${d.userName}:</b> ${d.question}</div>${d.reply?`<p class="text-emerald-700">${d.reply}</p>`:`<div class="flex gap-1.5"><button onclick="admReplyDoubt('${id}')" class="bg-violet-600 text-white px-2 py-0.5 rounded font-bold">Reply</button><button onclick='admAiDraftDoubt("${id}", ${JSON.stringify(d.question||"")})' class="bg-indigo-600 text-white px-2 py-0.5 rounded font-bold">✨ AI Draft</button></div>`}</div>`; }).join(''); }));
  };
  if ($('adm-cfg-apk') && !$('adm-off-upd-btn')) $('adm-cfg-apk').insertAdjacentHTML('afterend', `<button id="adm-off-upd-btn" onclick="admDisableUpdatePopup()" class="w-full bg-slate-200 text-slate-800 py-2 rounded-xl text-xs font-bold mt-1">❌ Turn OFF Update Popup</button>`);
  window.admDisableUpdatePopup = async function() { try { await db.collection('app_config').doc('main').set({ latestApkVer: 0, forceUpdate: false }, { merge: true }); if ($('updateModal')) $('updateModal').classList.add('hidden'); alert("✅ Update Popup Band!"); } catch (e) { alert("❌ " + e.message); } };

  async function askGemini(prompt) { const r = await callApi({ action: "ai", prompt: prompt.slice(0, 3800) }); if (!r || !r.ok) throw new Error((r && r.msg) || "AI error"); return (r.text || "").trim(); }
  if ($('adm-scroll') && !$('adm-ai-cmd')) $('adm-scroll').insertAdjacentHTML('afterbegin', `<div class="bg-gradient-to-r from-[#1a2e8a] to-[#3b5bdb] text-white p-3.5 rounded-2xl shadow-md space-y-2"><div class="flex items-center justify-between"><p class="font-extrabold text-xs">🤖 AI Folder Command Center</p><span class="text-[9px] bg-white/20 px-2 py-0.5 rounded-full">Live Control</span></div><textarea id="adm-ai-cmd" rows="2" placeholder="Command dein..." class="w-full text-slate-900 rounded-xl p-2 text-xs"></textarea><button id="adm-ai-cmd-btn" onclick="admRunAiCmd()" class="w-full bg-orange-500 text-white py-2 rounded-xl text-xs font-bold shadow">⚡ Run AI Command</button></div>`);
  const tc = $('adm-sec-tests') ? $('adm-sec-tests').querySelectorAll('.bg-white')[1] || $('adm-sec-tests').firstElementChild : null;
  if (tc && !$('adm-ai-topic')) tc.insertAdjacentHTML('afterbegin', `<div class="bg-gradient-to-r from-indigo-50 to-purple-50 border-2 border-indigo-200 p-3 rounded-xl space-y-2 mb-2"><p class="font-extrabold text-xs text-indigo-900">✨ Deep AI Quiz Generator (Up to 100 Hard MCQs)</p><input id="adm-ai-topic" type="text" placeholder="Topic (e.g. Delhi Police Computer, Polity)" class="w-full bg-white border rounded-lg p-2 text-xs"><div class="grid grid-cols-3 gap-1.5"><select id="adm-ai-qcnt" class="bg-white border rounded-lg p-2 text-xs font-semibold"><option value="10">10 Qs</option><option value="25" selected>25 Qs</option><option value="50">50 Qs</option><option value="100">100 Qs</option></select><select id="adm-ai-diff" class="bg-white border rounded-lg p-2 text-xs font-semibold"><option value="Hard">Hard (Tier-2)</option><option value="Extreme">Extreme Hard</option><option value="Moderate">Moderate PYQ</option></select><select id="adm-ai-lang" class="bg-white border rounded-lg p-2 text-xs font-semibold"><option value="English">English</option><option value="Hindi">Hindi</option><option value="Bilingual">Bilingual</option></select></div><input id="adm-ai-focus" type="text" placeholder="Deep Focus (Optional)" class="w-full bg-white border rounded-lg p-2 text-xs"><button id="adm-ai-qbtn" onclick="admAiGenQuiz()" class="w-full bg-gradient-to-r from-[#3b5bdb] to-purple-600 text-white py-2.5 rounded-lg text-xs font-bold shadow">✨ Generate Deep MCQs with AI</button></div>`);
  if ($('adm-b-desc') && !$('adm-b-ai-btn')) $('adm-b-desc').insertAdjacentHTML('beforebegin', `<button id="adm-b-ai-btn" onclick="admAiBatchDesc()" class="w-full bg-indigo-50 border border-indigo-200 text-indigo-800 py-1.5 rounded-xl text-[11px] font-bold">✨ AI se Course Description Likhwao</button>`);
  if ($('adm-a-msg') && !$('adm-a-ai-btn')) $('adm-a-msg').insertAdjacentHTML('beforebegin', `<button id="adm-a-ai-btn" onclick="admAiAlertMsg()" class="w-full bg-indigo-50 border border-indigo-200 text-indigo-800 py-1.5 rounded-xl text-[11px] font-bold">✨ AI se Alert Message Likhwao</button>`);
  if ($('doubt-input') && !$('ai-doubt-btn')) $('doubt-input').insertAdjacentHTML('afterend', `<button id="ai-doubt-btn" onclick="askAiDoubt()" class="w-full bg-gradient-to-r from-purple-600 to-indigo-600 text-white py-2.5 rounded-xl text-xs font-bold shadow">🤖 Ask AI Tutor (2 Sec Solution)</button><div id="ai-doubt-ans" class="hidden bg-indigo-50 border border-indigo-200 rounded-xl p-3 text-xs text-slate-800 whitespace-pre-line max-h-56 overflow-y-auto"></div>`);

  async function genDeepMcqs(topic, total, diff, lang, focus, onProg) { let out = []; const rule = diff === 'Extreme' ? "Extreme Hard UPSC/SSC Tier-2: multi-statement, assertion-reason, chronology." : (diff === 'Hard' ? "Hard SSC CGL Tier-2 conceptual MCQs." : "SSC PYQ level MCQs."); const defaultSec = $('adm-t-mode')?.value === 'subject' ? ($('adm-t-subject')?.value || 'General') : ($('adm-q-section')?.value || 'General Awareness'); while (out.length < total) { const need = Math.min(20, total - out.length); if (onProg) onProg(out.length, total); const avoid = out.slice(-5).map(x => x.q_en.slice(0, 40)).join(" | "); const txt = await askGemini(`Generate exactly ${need} unique ${rule} MCQs on "${topic}" in ${lang}.${focus?' Focus: '+focus:''}${avoid?' Avoid: '+avoid:''} Return ONLY JSON array: [{"q_en":"...","q_hi":"...","opts_en":["A","B","C","D"],"ans":0,"section":"${defaultSec}"}]`); const m = txt.match(/\[[\s\S]*\]/); if (!m) break; const valid = JSON.parse(m[0]).map(it => ({q_en:String(it.q_en||it.q||'').trim(), q_hi:String(it.q_hi||'').trim(), opts_en:(it.opts_en||it.options||[it.a,it.b,it.c,it.d]).slice(0,4).map(String), ans:Math.min(3,Math.max(0,parseInt(it.ans??0)||0)), section:String(it.section||defaultSec).slice(0,30)})).filter(x => x.q_en && x.opts_en.length === 4); if (!valid.length) break; out = out.concat(valid); } return out.slice(0, total); }
  window.admAiGenQuiz = async function() { const topic = V('adm-ai-topic') || V('adm-t-title'), cnt = parseInt($('adm-ai-qcnt').value) || 25, diff = $('adm-ai-diff').value, lang = $('adm-ai-lang').value, focus = V('adm-ai-focus'); if (!topic) return alert("Pehle Topic likhein!"); const b = $('adm-ai-qbtn'); b.disabled = true; try { const qs = await genDeepMcqs(topic, cnt, diff, lang, focus, (d, t) => b.innerText = `Deep AI Generating: ${d}/${t}...`); if (!qs.length) throw new Error("Generate nahi hua!"); admTempQs = admTempQs.concat(qs); if (!V('adm-t-title')) $('adm-t-title').value = `${topic} (${diff})`; renderAdmQPreview(); alert(`✅ ${qs.length} Deep MCQs Load Ho Gaye!`); } catch (e) { alert("❌ " + e.message); } finally { b.disabled = false; b.innerText = "✨ Generate Deep MCQs with AI"; } };
  window.admRunAiCmd = async function() { const cmd = V('adm-ai-cmd'); if (!cmd) return alert("Command likhein!"); const b = $('adm-ai-cmd-btn'); b.disabled = true; b.innerText = "AI samajh raha hai..."; try { const ctx = { batches: liveBatches.filter(x=>!x.isTestSeries).map(x => ({id:x.id,title:x.title,price:x.price,exam:x.exam})), testSeries: liveBatches.filter(x=>x.isTestSeries).map(x => ({id:x.id,title:x.title,price:x.price})), tests: liveTests.slice(0,12).map(x => ({id:x.id,title:x.title,tag:x.tag})), freePdfs: liveFreePdfs.slice(0,12).map(x => ({id:x.id,title:x.title,price:x.price||0})), singlePdfs: livePaidPdfs.filter(x=>x.isSinglePaid).slice(0,12).map(x=>({id:x.id,title:x.title,price:x.price||20})) }; const txt = await askGemini(`Admin Assistant for SSC MIND MAP. Folders: ${JSON.stringify(ctx).slice(0,1800)}. Command: "${cmd}". Return ONLY ONE JSON: {"action":"update_batch|lock_pdf|create_batch|create_series|create_test|add_alert|add_vacancy|delete_doc","col":"...","docId":"...","price":20,"data":{},"topic":"...","count":20,"diff":"Hard","lang":"English","title":"...","tag":"Free Weekly Test","exam":"SSC CGL","batchId":"FREE","mins":30,"summary":"..."}`); const m = txt.match(/\{[\s\S]*\}/); if (!m) throw new Error("Command samajh nahi aaya!"); const plan = JSON.parse(m[0]); if (!confirm(`🤖 AI Plan:\n${plan.summary||plan.action}\n\nApply karein?`)) return; if (plan.action === 'update_batch' && plan.docId) await db.collection('batches').doc(plan.docId).update(plan.data||{}); else if (plan.action === 'lock_pdf' && plan.docId) { const pr = Math.max(0,parseInt(plan.price)||0); await db.collection(plan.col==='paid_pdfs'?'paid_pdfs':'free_pdfs').doc(plan.docId).update(plan.col==='paid_pdfs'?{price:pr}:{locked:pr>0,price:pr}); } else if (plan.action === 'create_batch') await db.collection('batches').add({...(plan.data||{}),isTestSeries:false,createdAt:Date.now()}); else if (plan.action === 'create_series') await db.collection('batches').add({...(plan.data||{}),isTestSeries:true,createdAt:Date.now()}); else if (plan.action === 'create_test') { const cnt = Math.min(100,parseInt(plan.count)||20), qs = await genDeepMcqs(plan.topic||plan.title,cnt,plan.diff||'Hard',plan.lang||'English','',(d,t)=>b.innerText=`Creating: ${d}/${t}...`); await db.collection('tests').add({title:plan.title||plan.topic,tag:plan.tag||'Free Weekly Test',exam:plan.exam||'All',mins:parseInt(plan.mins)||cnt,batchId:plan.batchId||'FREE',posMarks:2,negMarks:0.25,questions:qs,createdAt:Date.now()}); } else if (plan.action === 'add_alert') await db.collection('announcements').add({...(plan.data||{}),createdAt:Date.now()}); else if (plan.action === 'add_vacancy') await db.collection('vacancies').add({...(plan.data||{}),createdAt:Date.now()}); else if (plan.action === 'delete_doc' && plan.col && plan.docId) await db.collection(plan.col).doc(plan.docId).delete(); $('adm-ai-cmd').value = ''; alert("✅ Folder Updated Live!"); } catch (e) { alert("❌ " + e.message); } finally { b.disabled = false; b.innerText = "⚡ Run AI Command"; } };
  window.admAiBatchDesc = async function() { const b = $('adm-b-ai-btn'); b.disabled = true; try { $('adm-b-desc').value = await askGemini(`Write 4 short Hinglish bullets for SSC batch "${V('adm-b-title')||'Target Batch'}" (${$('adm-b-exam').value}, Rs ${V('adm-b-price')||199}).`); } catch(e){alert(e.message);} finally{b.disabled=false;} };
  window.admAiAlertMsg = async function() { const b = $('adm-a-ai-btn'); b.disabled = true; try { $('adm-a-msg').value = (await askGemini(`Write 1 exciting 1-line Hinglish notification for SSC app tag "${V('adm-a-title')||'UPDATE'}".`)).replace(/^["']|["']$/g,''); } catch(e){alert(e.message);} finally{b.disabled=false;} };
  window.admAiDraftDoubt = async function(id, q) { try { const r = await askGemini(`SSC teacher solution in Hinglish: "${q}"`), e = prompt("AI Reply:", r); if (e) await db.collection('doubts').doc(id).update({reply:e,status:'resolved'}); } catch(err){alert(err.message);} };
  window.askAiDoubt = async function() { const q = V('doubt-input'); if (!q) return alert("Sawaal likhein!"); const b = $('ai-doubt-btn'), out = $('ai-doubt-ans'); b.disabled = true; out.classList.remove('hidden'); out.innerText = "Soch raha hoon... ⏳"; try { out.innerText = await askGemini(`SSC ${$('doubt-subject').value} tutor solution in Hinglish with trick:\n${q}`); } catch(e){out.innerText="❌ "+e.message;} finally{b.disabled=false;} };
})();
