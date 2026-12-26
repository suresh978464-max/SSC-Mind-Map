window.cleanExternalUrl = function(raw) {
  let s = String(raw || '').trim();
  if (!s) return '';
  const m = s.match(/https?:\/\/[^\s"'<>]+/i);
  if (m) s = m[0];
  else if (/^[a-z0-9.-]+\.[a-z]{2,}(\/|$)/i.test(s)) s = 'https://' + s;
  return s.replace(/[.,;)\]]+$/, '');
};
window.esc = function(s) { return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); };
window.escJs = function(s) { return String(s || '').replace(/\\/g,'\\\\').replace(/'/g,"\\'"); };
window.ALL_MOCK_SUBJECTS = ["GS (General Studies)","Mathematics (Maths)","Reasoning","English","Hindi","Computer","General Science","Current Affairs","Static GK","History","Geography","Polity","Economics"];
window.isWeeklyFolder = function(b) { return !!(b && b.isTestSeries && (b.seriesType === 'weekly' || (Number(b.price) === 0 && (b.title||'').toLowerCase().includes('weekly')))); };
window.getTestDest = function(t) {
  if (!t) return 'free_series';
  if (t.dest === 'weekly' || t.dest === 'free_series' || t.dest === 'paid_series' || t.dest === 'batch') return t.dest;
  const b = (typeof liveBatches !== 'undefined' ? liveBatches : []).find(x => x.id === t.batchId);
  if ((t.tag||'').toLowerCase().includes('weekly') || window.isWeeklyFolder(b)) return 'weekly';
  if ((b && b.isTestSeries && Number(b.price) > 0) || t.tag === 'Paid Test Series') return 'paid_series';
  if (b && !b.isTestSeries) return 'batch';
  return 'free_series';
};
window.showQuizToast = function(msg, bg) {
  let el = document.getElementById('quiz-mini-toast');
  if (!el) { document.body.insertAdjacentHTML('beforeend', '<div id="quiz-mini-toast" class="hidden fixed top-16 left-1/2 -translate-x-1/2 px-4 py-2 rounded-full text-white text-xs font-extrabold shadow-2xl z-[90] whitespace-nowrap"></div>'); el = document.getElementById('quiz-mini-toast'); }
  el.className = 'fixed top-16 left-1/2 -translate-x-1/2 px-4 py-2 rounded-full text-white text-xs font-extrabold shadow-2xl z-[90] whitespace-nowrap ' + (bg || 'bg-slate-900');
  el.innerText = msg; clearTimeout(el._tm); el._tm = setTimeout(() => el.classList.add('hidden'), 1800);
};
window.testCardHtml = function(t, isFree, idx) {
  idx = idx || 0;
  const qLen = (t.questions||[]).length, pos = Number(t.posMarks ?? 2), maxM = Math.round(qLen * pos * 100) / 100;
  const o = (typeof hasBatchAccess === 'function' ? hasBatchAccess(t.batchId) : true) && (isFree || (t.batchId && t.batchId !== 'FREE'));
  const ths = [{bg:'bg-amber-50 border-amber-200',ic:'text-amber-500'},{bg:'bg-sky-50 border-sky-200',ic:'text-sky-600'},{bg:'bg-emerald-50 border-emerald-200',ic:'text-emerald-600'},{bg:'bg-indigo-50 border-indigo-200',ic:'text-indigo-600'}];
  const th = isFree ? ths[idx % 4] : {bg:'bg-amber-50 border-amber-300', ic:'text-amber-600'};
  return `<div onclick="startTestById('${t.id}')" class="bg-white rounded-2xl border ${isFree?'border-slate-200':'border-amber-200'} shadow-sm overflow-hidden cursor-pointer active:scale-[0.99] transition"><div class="p-3.5 space-y-2.5"><div class="flex items-center gap-1.5 flex-wrap"><span class="text-[10px] font-extrabold px-2 py-0.5 rounded ${isFree?'bg-emerald-600 text-white':'bg-gradient-to-r from-amber-500 to-orange-500 text-white'}">${isFree?'FREE':'PAID'}</span><span class="text-[10px] font-bold px-2 py-0.5 rounded border border-rose-300 text-rose-600 bg-rose-50">• LIVE</span>${t.testMode==='subject'&&t.subject?`<span class="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">📚 ${window.esc(t.subject)}</span>`:''}${!isFree?(o?'<span class="text-[10px] font-bold text-emerald-600 ml-auto">✅ Unlocked</span>':'<span class="text-[10px] font-bold text-orange-600 ml-auto">🔒 Locked</span>'):''}</div><div class="flex items-center justify-between gap-3"><div class="w-11 h-11 rounded-xl ${th.bg} border flex items-center justify-center shrink-0"><i data-lucide="file-text" class="w-5 h-5 ${th.ic}"></i></div><h4 class="font-extrabold text-[15px] text-slate-900 flex-1 leading-snug">${window.esc(t.title)}</h4><span class="w-7 h-7 rounded-full ${isFree?'bg-slate-800':'bg-amber-600'} text-white flex items-center justify-center text-sm font-bold shrink-0">›</span></div></div><div class="${isFree?'bg-slate-100 text-slate-600':'bg-amber-50/80 text-amber-900'} px-3.5 py-2 text-xs font-semibold flex items-center gap-2.5"><span>${t.mins||60} min</span><span>•</span><span>${qLen} Qs</span><span>•</span><span>${maxM} marks</span></div></div>`;
};
};
(function() {
  document.querySelectorAll('[onclick*="aiNotesModal"]').forEach(el => el.remove());
  if ($('aiNotesModal')) $('aiNotesModal').remove();
  if ($('home-notif-box')) $('home-notif-box').remove();
  document.querySelectorAll('#adm-ai-cmd').forEach(el => { const c = el.closest('div.rounded-2xl'); if (c) c.remove(); });
  document.querySelectorAll('#adm-ai-topic').forEach(el => { const c = el.closest('div.rounded-xl'); if (c) c.remove(); });
  if ($('adm-q-en')) { const c = $('adm-q-en').closest('div.rounded-xl'); if (c) c.remove(); }

  const esc = s => String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const escJs = s => String(s || '').replace(/\\/g,'\\\\').replace(/'/g,"\\'");

  function cleanExternalUrl(raw) {
    let s = String(raw || '').trim();
    if (!s) return '';
    const m = s.match(/https?:\/\/[^\s"'<>]+/i);
    if (m) s = m[0];
    else if (/^[a-z0-9.-]+\.[a-z]{2,}(\/|$)/i.test(s)) s = 'https://' + s;
    return s.replace(/[.,;)\]]+$/, '');
  }

  window.openExternalUrl = function(u) {
    const clean = cleanExternalUrl(u);
    if (!/^https?:\/\//i.test(clean)) return alert("❌ Payment link sahi nahi hai! Admin se valid Razorpay link (https://rzp.io/...) lagwayein.");
    if (window.AndroidBridge && window.AndroidBridge.openExternal) window.AndroidBridge.openExternal(clean);
    else if (/SSCMindMapVer/i.test(navigator.userAgent)) window.location.href = clean;
    else window.open(clean, '_blank', 'noopener');
  };

  const ALL_MOCK_SUBJECTS = [
    "GS (General Studies)", "Mathematics (Maths)", "Reasoning", "English",
    "Hindi", "Computer", "General Science", "Current Affairs", "Static GK",
    "History", "Geography", "Polity", "Economics"
  ];
  const EXAM_PRESETS = {
    "Delhi Police": ["GS (General Studies)", "Reasoning", "Mathematics (Maths)", "Computer"],
    "SSC CGL": ["Reasoning", "GS (General Studies)", "Mathematics (Maths)", "English"],
    "SSC CHSL": ["Reasoning", "GS (General Studies)", "Mathematics (Maths)", "English"],
    "SSC GD": ["Reasoning", "GS (General Studies)", "Mathematics (Maths)", "Hindi"],
    "SSC MTS": ["Mathematics (Maths)", "Reasoning", "GS (General Studies)", "English"],
    "Railway Exams": ["Mathematics (Maths)", "Reasoning", "GS (General Studies)", "General Science"]
  };

  function showQuizToast(msg, bg = 'bg-slate-900') {
    let el = $('quiz-mini-toast');
    if (!el) {
      document.body.insertAdjacentHTML('beforeend', `<div id="quiz-mini-toast" class="hidden fixed top-16 left-1/2 -translate-x-1/2 px-4 py-2 rounded-full text-white text-xs font-extrabold shadow-2xl z-[75] whitespace-nowrap"></div>`);
      el = $('quiz-mini-toast');
    }
    el.className = `fixed top-16 left-1/2 -translate-x-1/2 px-4 py-2 rounded-full text-white text-xs font-extrabold shadow-2xl z-[75] whitespace-nowrap ${bg}`;
    el.innerText = msg; clearTimeout(el._tm); el._tm = setTimeout(() => el.classList.add('hidden'), 1800);
  }

  function pdfLogoHtml(m, isPrem = false) {
    if (m && m.thumb) return `<img src="${m.thumb}" class="w-12 h-12 rounded-xl object-cover border ${isPrem?'border-purple-200':'border-red-100'} shrink-0 bg-slate-100 shadow-sm">`;
    if (isPrem) return `<div class="w-12 h-12 rounded-xl bg-purple-100 border border-purple-200 flex items-center justify-center shrink-0 shadow-sm"><svg viewBox="0 0 36 36" class="w-9 h-9"><path d="M8 4h14l8 8v20a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" fill="#7c3aed"/><path d="M22 4v8h8" fill="#c4b5fd"/><rect x="8" y="16" width="20" height="8" rx="2" fill="#fde047"/><text x="18" y="22.3" font-size="6.5" font-weight="900" text-anchor="middle" fill="#4c1d95">PDF</text><circle cx="28" cy="28" r="5" fill="#f59e0b"/><text x="28" y="30" font-size="6" text-anchor="middle" fill="#fff">★</text></svg></div>`;
    return `<div class="w-12 h-12 rounded-xl bg-red-50 border border-red-200 flex items-center justify-center shrink-0 shadow-sm"><svg viewBox="0 0 36 36" class="w-9 h-9"><path d="M8 4h14l8 8v20a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" fill="#ef4444"/><path d="M22 4v8h8" fill="#fca5a5"/><rect x="8" y="17" width="20" height="8.5" rx="2" fill="#fff"/><text x="18" y="23.5" font-size="6.8" font-weight="900" text-anchor="middle" fill="#dc2626">PDF</text></svg></div>`;
  }

  function getLogoHtml(customUrl, sizeCls = 'w-12 h-12', style = 'free') {
    const src = customUrl || appConfig.appLogo || '';
    const ring = style === 'paid' ? 'border-amber-500 bg-amber-50' : (style === 'prem' ? 'border-purple-600 bg-purple-50' : 'border-[#1a2e8a] bg-rose-50');
    if (src) return `<div class="${sizeCls} rounded-full ${ring} border-2 overflow-hidden flex items-center justify-center shrink-0 shadow-sm bg-white"><img src="${src}" class="w-full h-full object-cover"></div>`;
    const inner = style === 'paid' ? 'bg-gradient-to-br from-amber-500 to-orange-600' : (style === 'prem' ? 'bg-gradient-to-br from-purple-600 to-indigo-700' : 'rwa-header');
    return `<div class="${sizeCls} rounded-full ${ring} border-2 flex items-center justify-center shrink-0 shadow-sm"><div class="w-[78%] h-[78%] rounded-full ${inner} flex items-center justify-center text-white font-extrabold text-[8.5px] leading-tight text-center">SSC<br>MAP</div></div>`;
  }

  function folderLogoFrame(customUrl, style = 'free') {
    const bg = style === 'paid' ? 'from-amber-100 via-orange-50 to-amber-100 border-amber-200' : (style === 'prem' ? 'from-purple-100 via-indigo-50 to-purple-100 border-purple-200' : 'from-rose-100 via-slate-50 to-slate-200 border-slate-200');
    return `<div class="w-20 h-14 rounded-xl bg-gradient-to-r ${bg} border flex items-center justify-center shrink-0">${getLogoHtml(customUrl, 'w-11 h-11', style)}</div>`;
  }

  function compressLogoImg(f, size = 240) {
    return new Promise((res, rej) => {
      const r = new FileReader();
      r.onload = e => { const img = new Image(); img.onload = () => { const c = document.createElement('canvas'), sc = Math.min(1, size / Math.max(img.width, img.height)); c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); let out = c.toDataURL('image/png'); if (out.length > 180000) out = c.toDataURL('image/jpeg', 0.85); res(out); }; img.src = e.target.result; };
      r.onerror = rej; r.readAsDataURL(f);
    });
  }

  function formatTestDate(ts) { const d = new Date(ts || Date.now()), m = ["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"]; return `${String(d.getDate()).padStart(2,'0')} ${m[d.getMonth()]} ${d.getFullYear()} | ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`; }
  function formatHMS(sec) { sec = Math.max(0, Math.floor(sec || 0)); return `${String(Math.floor(sec/3600)).padStart(2,'0')}:${String(Math.floor((sec%3600)/60)).padStart(2,'0')}:${String(sec%60).padStart(2,'0')}`; }

  const isWeeklyFolder = b => b && b.isTestSeries && (b.seriesType === 'weekly' || (Number(b.price) === 0 && (b.title||'').toLowerCase().includes('weekly')));
  function getTestDest(t) {
    if (!t) return 'free_series';
    if (t.dest === 'weekly' || t.dest === 'free_series' || t.dest === 'paid_series' || t.dest === 'batch') return t.dest;
    const b = liveBatches.find(x => x.id === t.batchId);
    if ((t.tag||'').toLowerCase().includes('weekly') || isWeeklyFolder(b)) return 'weekly';
    if ((b && b.isTestSeries && Number(b.price) > 0) || t.tag === 'Paid Test Series') return 'paid_series';
    if (b && !b.isTestSeries) return 'batch';
    return 'free_series';
  }const NEW_CARDS = [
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

  window.syncDestFolders = function() {
    const dest = $('adm-t-dest') ? $('adm-t-dest').value : 'weekly', sel = $('adm-t-batch'); if (!sel) return;
    const prev = sel.value;
    if (dest === 'weekly') {
      const wk = liveBatches.filter(b => isWeeklyFolder(b));
      sel.innerHTML = `<option value="FREE">📅 Default Exam Folder (SSC CGL / Delhi Police etc.)</option>` + wk.map(b => `<option value="${b.id}">📅 ${esc(b.title)}</option>`).join('');
      if ($('adm-t-tag')) $('adm-t-tag').value = 'Free Weekly Test';
    } else if (dest === 'free_series') {
      const fr = liveBatches.filter(b => b.isTestSeries && !isWeeklyFolder(b) && Number(b.price) === 0);
      sel.innerHTML = `<option value="FREE">🟢 Direct Free Test Series</option>` + fr.map(b => `<option value="${b.id}">🟢 ${esc(b.title)} (FREE)</option>`).join('');
      if ($('adm-t-tag')) $('adm-t-tag').value = 'Free Test Series';
    } else if (dest === 'paid_series') {
      const pd = liveBatches.filter(b => b.isTestSeries && Number(b.price) > 0);
      sel.innerHTML = pd.length ? pd.map(b => `<option value="${b.id}">🏆 ${esc(b.title)} (₹${b.price})</option>`).join('') : `<option value="FREE">⚠️ Pehle Paid Test Series Folder Banayein!</option>`;
      if ($('adm-t-tag')) $('adm-t-tag').value = 'Paid Test Series';
    } else {
      const vb = liveBatches.filter(b => !b.isTestSeries);
      sel.innerHTML = vb.length ? vb.map(b => `<option value="${b.id}">📚 ${esc(b.title)} (₹${b.price})</option>`).join('') : `<option value="FREE">Koi Video Batch nahi</option>`;
      if ($('adm-t-tag')) $('adm-t-tag').value = 'Paid Test Series';
    }
    if ([...sel.options].some(o => o.value === prev)) sel.value = prev;
  };

  window.populateBatchDropdowns = function() {
    const vidBatches = liveBatches.filter(b => !b.isTestSeries);
    const foVid = `<option value="FREE">Free for All</option>` + vidBatches.map(b => `<option value="${b.id}">${b.title} (₹${b.price})</option>`).join('');
    if ($('adm-c-batch')) $('adm-c-batch').innerHTML = foVid;
    const po = vidBatches.filter(b => Number(b.price) > 0), mp = $('adm-mp-batch');
    if (mp) mp.innerHTML = po.length ? po.map(b => `<option value="${b.id}">${b.title} (₹${b.price})</option>`).join('') : `<option value="">Pehle Paid Batch banayein!</option>`;
    const flt = `<option value="ALL">All Batches</option>` + foVid;
    document.querySelectorAll('.batch-filter-sel').forEach(el => { const cur = el.value || 'ALL'; el.innerHTML = flt; el.value = cur; });
    syncDestFolders();
  };
  renderTopBatches(); populateBatchDropdowns();window.openCoursesList = function(isFree, subTab = 'all') {
    switchTab('batches');
    $('batches-tab-title').innerText = isFree ? "Free Courses" : (subTab === 'my' ? "My Courses" : "Paid Classes");
    $('batches-tabs-bar').innerHTML = isFree ? '' : [['my','My Courses'],['all','All Courses']].map(([k,l]) => `<button onclick="openCoursesList(false,'${k}')" class="px-4 py-1.5 rounded-xl text-xs font-bold ${subTab===k?'bg-[#3b5bdb] text-white':'bg-white card-ui border text-slate-600'}">${l}</button>`).join('');
    let bs = liveBatches.filter(b => !b.isTestSeries && (selectedExam === 'All' || b.exam === selectedExam || b.exam === 'All'));
    if (isFree) bs = bs.filter(b => Number(b.price) === 0); else if (subTab === 'my') bs = bs.filter(b => Number(b.price) === 0 || hasBatchAccess(b.id)); else bs = bs.filter(b => Number(b.price) > 0);
    let h = bs.map(b => { const o = hasBatchAccess(b.id); return `<div class="bg-white card-ui rounded-2xl border shadow-sm overflow-hidden">${b.thumb?`<img onclick="openCourseModal('${b.id}')" src="${b.thumb}" class="w-full aspect-video object-contain bg-slate-900 cursor-pointer">`:''}<div class="p-4 space-y-2"><div class="flex gap-1.5"><span class="text-[10px] font-bold bg-indigo-50 text-indigo-700 px-2.5 py-0.5 rounded-full">${b.exam}</span><span class="text-[10px] font-bold bg-slate-100 text-slate-600 px-2.5 py-0.5 rounded-full">${b.validity||'12 Months'}</span>${b.couponCode?`<span class="text-[10px] font-bold bg-emerald-50 text-emerald-700 px-2.5 py-0.5 rounded-full">Code: ${b.couponCode}</span>`:''}</div><h4 onclick="openCourseModal('${b.id}')" class="font-bold text-sm cursor-pointer">${b.title}</h4><p class="font-extrabold text-base">${Number(b.price)>0?'₹ '+b.price:'FREE'}</p><button onclick="openCourseModal('${b.id}')" class="w-full ${o?'bg-emerald-600':'bg-[#4c6ef5]'} text-white py-2.5 rounded-xl text-xs font-bold shadow">${o?'Open Course ✅':'Buy Now'}</button></div></div>`; }).join('');
    if (isFree || subTab === 'my') h += liveClasses.filter(c => !c.batchId || c.batchId === 'FREE').map(c => `<div class="bg-white card-ui p-3.5 rounded-2xl border flex justify-between items-center"><div><span class="text-[10px] font-bold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full">FREE • ${c.subject}</span><h4 class="font-bold text-xs mt-1">${c.title}</h4></div><button onclick="openVideo('${c.id}')" class="bg-[#3b5bdb] text-white px-3.5 py-1.5 rounded-xl text-xs font-bold">Watch</button></div>`).join('');
    $('batches-container').innerHTML = h || '<p class="text-xs text-slate-400 text-center py-8">Abhi is section mein koi course nahi hai.</p>'; lucide.createIcons();
  };

  const ICON_THEMES = [{bg:'bg-amber-50 border-amber-200',ic:'text-amber-500'},{bg:'bg-sky-50 border-sky-200',ic:'text-sky-600'},{bg:'bg-emerald-50 border-emerald-200',ic:'text-emerald-600'},{bg:'bg-indigo-50 border-indigo-200',ic:'text-indigo-600'}];
  function testCardHtml(t, isFree, idx = 0) {
    const qLen = (t.questions||[]).length, pos = Number(t.posMarks ?? 2), maxM = Math.round(qLen * pos * 100) / 100, o = hasBatchAccess(t.batchId);
    const th = isFree ? ICON_THEMES[idx % ICON_THEMES.length] : {bg:'bg-amber-50 border-amber-300', ic:'text-amber-600'};
    return `<div onclick="startTestById('${t.id}')" class="bg-white rounded-2xl border ${isFree?'border-slate-200':'border-amber-200'} shadow-sm overflow-hidden cursor-pointer active:scale-[0.99] transition"><div class="p-3.5 space-y-2.5"><div class="flex items-center gap-1.5 flex-wrap"><span class="text-[10px] font-extrabold px-2 py-0.5 rounded ${isFree?'bg-emerald-600 text-white':'bg-gradient-to-r from-amber-500 to-orange-500 text-white'}">${isFree?'FREE':'PAID'}</span><span class="text-[10px] font-bold px-2 py-0.5 rounded border border-rose-300 text-rose-600 bg-rose-50">• LIVE</span>${t.testMode==='subject' && t.subject ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">📚 ${esc(t.subject)}</span>` : ''}${!isFree ? (o ? '<span class="text-[10px] font-bold text-emerald-600 ml-auto">✅ Unlocked</span>' : '<span class="text-[10px] font-bold text-orange-600 ml-auto">🔒 Premium</span>') : ''}</div><div class="flex items-center justify-between gap-3"><div class="w-11 h-11 rounded-xl ${th.bg} border flex items-center justify-center shrink-0"><i data-lucide="file-text" class="w-5 h-5 ${th.ic}"></i></div><h4 class="font-extrabold text-[15px] text-slate-900 flex-1 leading-snug">${esc(t.title)}</h4><span class="w-7 h-7 rounded-full ${isFree?'bg-slate-800':'bg-amber-600'} text-white flex items-center justify-center text-sm font-bold shrink-0">›</span></div></div><div class="${isFree?'bg-slate-100 text-slate-600':'bg-amber-50/80 text-amber-900'} px-3.5 py-2 text-xs font-semibold flex items-center gap-2.5"><span>${t.mins||60} min</span><span>•</span><span>${qLen} Qs</span><span>•</span><span>${maxM} marks</span></div></div>`;
  }

  if (!$('testTermsModal')) {
    document.body.insertAdjacentHTML('beforeend', `
      <div id="testTermsModal" class="hidden fixed inset-0 bg-black/55 z-50 flex flex-col justify-end"><div class="flex justify-center pb-3"><button onclick="goBack()" class="w-10 h-10 rounded-full bg-slate-800 text-white flex items-center justify-center text-sm font-bold shadow-xl border border-white/20">✕</button></div><div class="bg-white w-full max-w-md mx-auto rounded-t-3xl p-5 space-y-4 max-h-[82%] overflow-y-auto shadow-2xl"><div class="flex items-center justify-between gap-2"><div class="flex items-center gap-1.5" id="tt-badges"></div><span id="tt-date" class="text-[10px] font-semibold text-slate-500"></span></div><h3 id="tt-title" class="font-extrabold text-base text-slate-900"></h3><div class="grid grid-cols-3 gap-2 bg-slate-50 border border-slate-200 rounded-2xl p-3 text-center"><div class="flex items-center justify-center gap-1.5"><span class="w-7 h-7 rounded-full bg-slate-200/80 flex items-center justify-center text-xs">🕒</span><div class="text-left"><b id="tt-mins" class="text-xs text-slate-900 block">60</b><span class="text-[10px] text-slate-500">Minutes</span></div></div><div class="flex items-center justify-center gap-1.5"><span class="w-7 h-7 rounded-full bg-slate-200/80 flex items-center justify-center text-xs">❓</span><div class="text-left"><b id="tt-qs" class="text-xs text-slate-900 block">100</b><span class="text-[10px] text-slate-500">Questions</span></div></div><div class="flex items-center justify-center gap-1.5"><span class="w-7 h-7 rounded-full bg-slate-200/80 flex items-center justify-center text-xs">🏅</span><div class="text-left"><b id="tt-marks" class="text-xs text-slate-900 block">200</b><span class="text-[10px] text-slate-500">Marks</span></div></div></div><div class="space-y-1.5 text-xs text-slate-600 leading-relaxed"><p class="font-extrabold text-sm text-slate-900">Terms & Conditions</p><ul class="list-disc pl-4 space-y-1"><li>Ensure you have a stable internet connection before starting the test.</li><li>You must attempt all the questions within the allotted time.</li><li>Marking Scheme: <b id="tt-scheme" class="text-slate-800">+2.00 correct, -0.25 negative</b>.</li><li>This test is setup as per the latest exam pattern and difficulty level.</li><li>Make sure that you complete and submit the test before closing the app.</li></ul></div><button id="tt-attempt-btn" class="w-full bg-[#3b5bdb] text-white py-3.5 rounded-xl text-sm font-extrabold shadow-lg">Attempt</button></div></div>
      <div id="testStartModal" class="hidden fixed inset-0 bg-black/65 z-50 flex items-center justify-center p-5"><div class="bg-white w-full max-w-sm rounded-2xl p-6 space-y-4 shadow-2xl"><h3 id="ts-title" class="font-extrabold text-base text-slate-900 leading-snug"></h3><div class="space-y-2.5 text-xs text-slate-600 border-y py-3"><div class="flex justify-between"><span>Total Number of questions:</span><b id="ts-qs" class="text-slate-900"></b></div><div class="flex justify-between"><span>Total time available:</span><b id="ts-mins" class="text-slate-900"></b></div><div class="flex justify-between"><span>Maximum Marks:</span><b id="ts-marks" class="text-slate-900"></b></div></div><div class="flex flex-col items-center gap-2 pt-1"><button id="ts-start-btn" class="w-44 bg-[#3b5bdb] text-white py-2.5 rounded-xl text-sm font-extrabold shadow">Start test</button><button onclick="goBack()" class="text-xs font-bold text-slate-400 py-1">Cancel</button></div></div></div>
      <div id="rwaPaletteDrawer" class="hidden fixed inset-0 bg-black/45 z-[65] flex justify-end"><div class="flex-1" onclick="goBack()"></div><div class="w-[82%] max-w-xs h-full bg-white shadow-2xl flex flex-col"><div class="px-4 py-3 border-b flex items-center justify-between"><h4 id="pal-sec-title" class="font-extrabold text-sm text-slate-800 truncate">Section</h4><button onclick="goBack()" class="w-8 h-8 rounded bg-rose-500 text-white font-bold text-sm flex items-center justify-center shrink-0">✕</button></div><div id="pal-grid" class="p-3.5 grid grid-cols-6 gap-2 overflow-y-auto max-h-[48%]"></div><div class="bg-slate-300/80 text-center py-2 font-bold text-xs text-slate-700">Analysis</div><div id="pal-stats" class="p-4 space-y-2.5 text-xs text-slate-600 flex-1 overflow-y-auto"></div><div id="pal-extra-info" class="hidden mx-3 mb-2 p-2.5 bg-slate-50 border rounded-xl text-[11px] text-slate-700 space-y-1"></div><div class="border-t px-4 py-3 flex justify-around text-xs font-extrabold text-orange-600"><button onclick="togglePalInfo('inst')">INSTRUCTIONS</button><button onclick="togglePalInfo('sym')">SYMBOLS</button></div></div></div>
      <div id="rwaSubmitSummary" class="hidden fixed inset-0 bg-white z-[68] flex flex-col"><div class="px-4 py-3.5 border-b bg-white shrink-0"><h3 id="sub-sum-title" class="font-extrabold text-sm text-slate-900">Test Summary</h3></div><div id="sub-sum-body" class="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50"></div><div class="p-4 bg-white border-t shadow-lg text-center space-y-3 shrink-0"><p class="font-bold text-xs text-slate-800">Are you sure you want to submit the test ?</p><div class="flex justify-center gap-3"><button onclick="confirmFinalSubmit()" class="px-8 py-2.5 bg-[#3b5bdb] text-white rounded-lg text-xs font-extrabold shadow">Yes</button><button onclick="goBack()" class="px-8 py-2.5 bg-white border border-slate-300 text-slate-700 rounded-lg text-xs font-extrabold">No</button></div></div></div>
      <div id="rwaSubmittedSheet" class="hidden fixed inset-0 bg-black/55 z-[69] flex items-end justify-center"><div class="bg-white w-full max-w-md rounded-t-3xl p-6 text-center space-y-3.5 shadow-2xl"><div class="w-12 h-12 mx-auto rounded-2xl bg-slate-100 flex items-center justify-center text-slate-700"><i data-lucide="file-text" class="w-7 h-7"></i></div><h3 class="font-extrabold text-lg text-slate-900">Quiz Submitted</h3><p class="text-xs text-slate-500">Your Quiz has ended. Please click below to view your detailed result & analysis.</p><button onclick="openRwaResultView()" class="w-full bg-[#3b5bdb] text-white py-3.5 rounded-xl text-sm font-extrabold shadow-lg">View Result</button></div></div>`);
  }window.openWeeklyExamFolders = function(skip = false) {
    const customWeekly = liveBatches.filter(b => isWeeklyFolder(b)), wkTests = liveTests.filter(t => getTestDest(t) === 'weekly');
    let html = customWeekly.map(s => {
      const cnt = wkTests.filter(t => t.batchId === s.id).length;
      return `<button onclick="openTestSeriesFolder('${s.id}', true)" class="w-full bg-white p-3.5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-3.5 text-left active:bg-slate-50">${folderLogoFrame(s.logo, 'free')}<div class="flex-1 min-w-0"><p class="font-extrabold text-base text-slate-900 leading-snug">${esc(s.title)}</p><p class="text-xs text-emerald-700 font-semibold mt-0.5">🟢 FREE • ${cnt} Tests</p></div><span class="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 font-bold shrink-0">›</span></button>`;
    }).join('');
    html += EXAMS.map(ex => {
      const cnt = wkTests.filter(t => (!t.batchId || t.batchId === 'FREE') && (t.exam === ex || t.exam === 'All' || !t.exam)).length;
      return `<button onclick="openExamWeeklyTests('${escJs(ex)}')" class="w-full bg-white p-3.5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-3.5 text-left active:bg-slate-50">${folderLogoFrame('', 'free')}<div class="flex-1 min-w-0"><p class="font-extrabold text-base text-slate-900 leading-snug">${esc(ex)}</p><p class="text-xs text-emerald-700 font-semibold mt-0.5">🟢 FREE • ${cnt} Weekly Tests</p></div><span class="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 font-bold shrink-0">›</span></button>`;
    }).join('');
    if (skip) { $('list-modal-title').innerText = "Free Weekly Test"; $('list-modal-body').innerHTML = html; $('list-modal-scroll').scrollTop = 0; }
    else openFreshPage("Free Weekly Test", html);
  };

  window.openExamWeeklyTests = function(ex) {
    const l = liveTests.filter(t => getTestDest(t) === 'weekly' && (!t.batchId || t.batchId === 'FREE') && (t.exam === ex || t.exam === 'All' || !t.exam));
    openFreshPage(ex, l.length ? l.map((t, i) => testCardHtml(t, true, i)).join('') : `<div class="bg-white p-6 rounded-xl border text-xs text-slate-400 text-center">${ex} ke liye abhi koi Free Weekly Test nahi hai.</div>`, () => openWeeklyExamFolders(true));
    lucide.createIcons();
  };

  if ($('tests-container') && !$('tests-tabs-bar')) $('tests-container').insertAdjacentHTML('beforebegin', `<div id="tests-tabs-bar" class="hidden flex gap-2"></div>`);

  window.openTestSeriesFolder = function(seriesId, fromWeekly = false, modeTab = 'full', subFilter = 'All', isUpdate = false) {
    const s = liveBatches.find(x => x.id === seriesId); if (!s) return;
    if (Number(s.price) > 0 && !hasBatchAccess(seriesId)) { buyBatchRazorpay(seriesId); return; }
    const expectedDest = fromWeekly ? 'weekly' : (Number(s.price) > 0 ? 'paid_series' : 'free_series');
    const tests = liveTests.filter(t => t.batchId === seriesId && getTestDest(t) === expectedDest), isFree = Number(s.price) === 0;
    const fullTests = tests.filter(t => t.testMode !== 'subject'), subTests = tests.filter(t => t.testMode === 'subject');
    let bodyHtml = '';
    if (!fromWeekly) {
      bodyHtml += `<div class="grid grid-cols-2 gap-2"><button onclick="openTestSeriesFolder('${seriesId}',false,'full','All',true)" class="py-2.5 rounded-xl text-xs font-extrabold ${modeTab==='full'?(isFree?'bg-emerald-600 text-white shadow':'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow'):'bg-white border text-slate-700'}">📝 Full Mock (${fullTests.length})</button><button onclick="openTestSeriesFolder('${seriesId}',false,'subject','All',true)" class="py-2.5 rounded-xl text-xs font-extrabold ${modeTab==='subject'?(isFree?'bg-emerald-600 text-white shadow':'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow'):'bg-white border text-slate-700'}">📚 Subject-Wise (${subTests.length})</button></div>`;
    }
    if (modeTab === 'subject' && !fromWeekly) {
      const usedSubs = [...new Set([...ALL_MOCK_SUBJECTS, ...subTests.map(t => t.subject).filter(Boolean)])];
      const pills = ['All', ...usedSubs].map(sb => {
        const cnt = sb === 'All' ? subTests.length : subTests.filter(t => t.subject === sb).length;
        if (sb !== 'All' && cnt === 0 && !["GS (General Studies)","Mathematics (Maths)","Reasoning","English","Computer","Hindi"].includes(sb)) return '';
        return `<button onclick="openTestSeriesFolder('${seriesId}',false,'subject','${escJs(sb)}',true)" class="px-3 py-1.5 rounded-full text-[11px] font-bold shrink-0 ${sb===subFilter?(isFree?'bg-emerald-600 text-white':'bg-orange-500 text-white'):'bg-white border text-slate-700'}">${esc(sb)} (${cnt})</button>`;
      }).join('');
      const filtered = subFilter === 'All' ? subTests : subTests.filter(t => t.subject === subFilter);
      bodyHtml += `<div class="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">${pills}</div>` + (filtered.length ? filtered.map((t, i) => testCardHtml(t, isFree, i)).join('') : `<div class="bg-white p-6 rounded-xl border text-xs text-slate-400 text-center">Is subject mein abhi koi test nahi hai.</div>`);
    } else {
      const list = fromWeekly ? tests : fullTests;
      bodyHtml += list.length ? list.map((t, i) => testCardHtml(t, isFree, i)).join('') : `<div class="bg-white p-6 rounded-xl border text-xs text-slate-400 text-center">Abhi is folder mein koi mock test nahi hai.</div>`;
    }
    if (isUpdate) { $('list-modal-body').innerHTML = bodyHtml; $('list-modal-scroll').scrollTop = 0; }
    else openFreshPage(s.title, bodyHtml, fromWeekly ? () => openWeeklyExamFolders(true) : null);
    lucide.createIcons();
  };

  window.openTestsByTag = function(tag, subMode = 'folders', subFilter = 'All') {
    switchTab('tests');
    const bar = $('tests-tabs-bar');
    if (tag === 'All' || tag === 'tab_free' || tag === 'tab_paid') {
      const mode = tag === 'tab_paid' ? 'paid' : 'free';
      if (bar) { bar.classList.remove('hidden'); bar.innerHTML = [['tab_free','🟢 Free Test Series'],['tab_paid','🏆 Paid Test Series']].map(([k,l]) => `<button onclick="openTestsByTag('${k}')" class="flex-1 py-2 rounded-xl text-xs font-bold ${(mode==='free'&&k==='tab_free')||(mode==='paid'&&k==='tab_paid')?'bg-[#3b5bdb] text-white shadow':'bg-white card-ui border text-slate-600'}">${l}</button>`).join(''); }
      tag = mode === 'paid' ? 'Paid Test Series' : 'Free Test Series';
    } else if (bar) bar.classList.add('hidden');

    const isPaid = tag === 'Paid Test Series', destKey = isPaid ? 'paid_series' : 'free_series';
    $('tests-tab-title').innerText = isPaid ? 'Paid Test Series' : 'Free Test Series';
    const folders = liveBatches.filter(b => b.isTestSeries && (isPaid ? Number(b.price) > 0 : (!isWeeklyFolder(b) && Number(b.price) === 0))), folderIds = folders.map(b => b.id);
    const destTests = liveTests.filter(t => getTestDest(t) === destKey), allSubTests = destTests.filter(t => t.testMode === 'subject'), looseFull = destTests.filter(t => !folderIds.includes(t.batchId) && t.testMode !== 'subject');
    const activeBtn = isPaid ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow' : 'bg-emerald-600 text-white shadow';
    let html = `<div class="grid grid-cols-2 gap-2"><button onclick="openTestsByTag('${tag}','folders','All')" class="py-2 rounded-xl text-xs font-extrabold ${subMode==='folders'?activeBtn:'bg-white border text-slate-700'}">${isPaid?'🏆':'🟢'} Test Series (${folders.length})</button><button onclick="openTestsByTag('${tag}','subject','All')" class="py-2 rounded-xl text-xs font-extrabold ${subMode==='subject'?activeBtn:'bg-white border text-slate-700'}">📚 Subject-Wise (${allSubTests.length})</button></div>`;
    if (subMode === 'subject') {
      const usedSubs = [...new Set(["GS (General Studies)","Mathematics (Maths)","Reasoning","English","Hindi","Computer", ...allSubTests.map(t => t.subject).filter(Boolean)])];
      const pills = ['All', ...usedSubs].map(sb => `<button onclick="openTestsByTag('${tag}','subject','${escJs(sb)}')" class="px-3 py-1.5 rounded-full text-[11px] font-bold shrink-0 ${sb===subFilter?(isPaid?'bg-orange-500 text-white':'bg-emerald-600 text-white'):'bg-white border text-slate-700'}">${esc(sb)} (${sb==='All'?allSubTests.length:allSubTests.filter(t=>t.subject===sb).length})</button>`).join('');
      const filt = subFilter === 'All' ? allSubTests : allSubTests.filter(t => t.subject === subFilter);
      html += `<div class="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">${pills}</div>` + (filt.length ? filt.map((t, i) => testCardHtml(t, !isPaid, i)).join('') : `<p class="text-xs text-slate-400 text-center py-8">Is subject mein abhi koi ${isPaid?'Paid':'Free'} Subject-Wise Test nahi hai.</p>`);
    } else {
      html += folders.map(s => {
        const o = hasBatchAccess(s.id), cnt = destTests.filter(t => t.batchId === s.id).length;
        return `<div onclick="${(isPaid&&!o)?`buyBatchRazorpay('${s.id}')`:`openTestSeriesFolder('${s.id}')`}" class="bg-white card-ui rounded-2xl border ${isPaid?'border-amber-200':'border-slate-200'} shadow-sm p-3.5 flex items-center gap-3.5 cursor-pointer">${folderLogoFrame(s.logo, isPaid ? 'paid' : 'free')}<div class="flex-1 min-w-0"><div class="flex items-center gap-1.5 mb-0.5"><span class="text-[9px] font-extrabold px-1.5 py-0.5 rounded ${isPaid?'bg-gradient-to-r from-amber-500 to-orange-500':'bg-emerald-600'} text-white">${isPaid?'PAID':'FREE'}</span><span class="text-[10px] font-bold text-slate-500">${s.exam||'All'}</span></div><h4 class="font-extrabold text-base text-slate-900 leading-snug truncate">${esc(s.title)}</h4><p class="text-xs ${isPaid?'text-slate-500':'text-emerald-700 font-semibold'} mt-0.5">${cnt} Tests${isPaid?` • <b class="${o?'text-emerald-600':'text-orange-600'}">${o?'Unlocked ✅':'₹'+s.price}</b>`:''}</p></div>${isPaid ? `<span class="px-3 py-1.5 rounded-xl text-xs font-extrabold shrink-0 ${o?'bg-emerald-600 text-white':'bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-sm'}">${o?'Open ›':`Buy ₹${s.price}`}</span>` : `<span class="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 font-bold shrink-0">›</span>`}</div>`;
      }).join('') + looseFull.map((t, i) => testCardHtml(t, !isPaid, i)).join('');
      if (!folders.length && !looseFull.length) html += `<p class="text-xs text-slate-400 text-center py-8">Abhi koi ${isPaid?'Paid':'Free'} Test Series nahi hai.</p>`;
    }
    $('tests-container').innerHTML = html; lucide.createIcons();
  };let activeTestObj = null, reviewFlags = [], visitedFlags = [], submittedSections = new Set();
  let curPosMarks = 2, curNegMarks = 0.25, quizStartTime = 0, quizElapsedSecs = 0, wrongQs = [], lastRankInfo = { rank: 1, total: 1, percentile: 100 };

  function getLocalSavedQs() { try { return JSON.parse(localStorage.getItem('ssc_saved_qs') || '[]'); } catch(_) { return []; } }
  function getAllSavedQs() { const map = new Map(); [...savedQuestionsList, ...getLocalSavedQs()].forEach(x => { if (x && x.q_en && !map.has(x.q_en)) map.set(x.q_en, x); }); return Array.from(map.values()).sort((a,b) => (b.createdAt||0) - (a.createdAt||0)); }
  function isQuestionSaved(q) { return !!(q && getAllSavedQs().some(x => x.q_en === q.q_en)); }

  window.saveCurrentQuestion = async function() {
    const q = activeQuestions[quizIdx]; if (!q) return;
    if (isQuestionSaved(q)) { showQuizToast("✅ Pehle se Saved hai!", "bg-emerald-700"); return; }
    const item = { userId: currentUser ? currentUser.uid : 'local', q_en: q.q_en || '', q_hi: q.q_hi || '', opts_en: q.opts_en || [], ans: Number(q.ans ?? 0), section: q.section || 'General', answerText: (q.opts_en || [])[Number(q.ans)] || '', createdAt: Date.now() };
    const loc = getLocalSavedQs(); loc.unshift(item); localStorage.setItem('ssc_saved_qs', JSON.stringify(loc.slice(0, 150)));
    if (currentUser) { try { await db.collection('saved_questions').add(item); } catch(_) {} }
    showQuizToast("🔖 Question Saved!", "bg-emerald-600"); renderRwaQuestion();
  };
  window.deleteSavedQuestion = async function(id, qEn) { localStorage.setItem('ssc_saved_qs', JSON.stringify(getLocalSavedQs().filter(x => x.q_en !== qEn))); if (id && id !== 'local') { try { await db.collection('saved_questions').doc(id).delete(); } catch(_) {} } savedQuestionsList = savedQuestionsList.filter(x => x.q_en !== qEn); openSavedQuestions(true); };
  window.openSavedQuestions = function(upd = false) {
    const list = getAllSavedQs();
    const html = list.length ? list.map((q, i) => `<div class="p-3.5 bg-white border border-slate-200 rounded-2xl text-xs space-y-2 shadow-sm"><div class="flex justify-between items-center gap-2"><span class="text-[10px] font-bold bg-purple-100 text-purple-800 px-2 py-0.5 rounded-full">🔖 ${esc(q.section||'Saved')}</span><button onclick="deleteSavedQuestion('${q.id||'local'}','${escJs(q.q_en)}')" class="text-rose-600 font-bold text-[11px]">🗑 Delete</button></div><p class="font-bold text-slate-900 leading-relaxed">Q${i+1}. ${esc(q.q_en)}</p>${q.q_hi && q.q_hi !== q.q_en ? `<p class="text-slate-700">${esc(q.q_hi)}</p>` : ''}${(q.opts_en && q.opts_en.length) ? `<div class="grid grid-cols-1 gap-1 pt-1">${q.opts_en.map((o, oi) => `<div class="px-2.5 py-1.5 rounded-lg border ${Number(q.ans)===oi?'bg-emerald-50 border-emerald-300 text-emerald-800 font-bold':'bg-slate-50 border-slate-200 text-slate-600'}">${String.fromCharCode(65+oi)}) ${esc(o)} ${Number(q.ans)===oi?'✅':''}</div>`).join('')}</div>` : `<p class="text-emerald-700 font-bold">Ans: ${esc(q.answerText)}</p>`}</div>`).join('') : '<div class="bg-white p-6 rounded-xl border text-xs text-center text-slate-500">Koi saved question nahi hai. Test ke andar green Save button dabakar save karein.</div>';
    if (upd) { $('list-modal-body').innerHTML = html; $('list-modal-scroll').scrollTop = 0; } else openFreshPage("Saved Questions", html);
  };

  window.startTestById = function(id) {
    const t = liveTests.find(x => x.id === id); if (!t) return;
    if (!hasBatchAccess(t.batchId)) { buyBatchRazorpay(t.batchId); return; }
    const qs = t.questions || []; if (!qs.length) return alert("Is test mein abhi questions nahi hain!");
    const pos = Number(t.posMarks ?? 2), neg = Number(t.negMarks ?? 0.25), maxM = Math.round(qs.length * pos * 100) / 100;
    const isFree = getTestDest(t) !== 'paid_series' && (!t.batchId || t.batchId === 'FREE' || Number((liveBatches.find(x=>x.id===t.batchId)||{}).price || 0) === 0);
    $('tt-badges').innerHTML = `<span class="text-[10px] font-extrabold px-2 py-0.5 rounded ${isFree?'bg-emerald-600 text-white':'bg-gradient-to-r from-amber-500 to-orange-500 text-white'}">${isFree?'FREE':'PAID'}</span><span class="text-[10px] font-bold px-2 py-0.5 rounded border border-rose-300 text-rose-600 bg-rose-50">• LIVE</span>`;
    $('tt-date').innerText = formatTestDate(t.createdAt); $('tt-title').innerText = t.title; $('tt-mins').innerText = t.mins || 60; $('tt-qs').innerText = qs.length; $('tt-marks').innerText = maxM;
    $('tt-scheme').innerText = `+${pos.toFixed(2)} for correct, -${neg.toFixed(2)} negative`;
    $('tt-attempt-btn').onclick = () => { goBack(); $('ts-title').innerText = t.title; $('ts-qs').innerText = qs.length; $('ts-mins').innerText = `${t.mins || 60} mins`; $('ts-marks').innerText = maxM; $('ts-start-btn').onclick = () => { goBack(); launchRwaQuiz(t); }; openPushModal('testStartModal'); };
    openPushModal('testTermsModal');
  };

  function getTestSections() { const secs = []; activeQuestions.forEach(q => { const s = q.section || 'General'; if (!secs.includes(s)) secs.push(s); }); return secs; }

  function launchRwaQuiz(test) {
    const qs = test.questions || []; if (!qs.length) return alert("Questions empty!");
    activeTestObj = test; activeQuestions = qs; userAnswers = new Array(qs.length).fill(null); reviewFlags = new Array(qs.length).fill(false); visitedFlags = new Array(qs.length).fill(false);
    submittedSections = new Set(); visitedFlags[0] = true; quizIdx = 0; quizSubmitted = false;
    curPosMarks = Number(test.posMarks ?? 2); curNegMarks = Number(test.negMarks ?? 0.25); quizStartTime = Date.now(); quizElapsedSecs = 0;
    const batchObj = liveBatches.find(x => x.id === test.batchId), isPaid = !!(batchObj && Number(batchObj.price) > 0), logoSrc = (batchObj && batchObj.logo) || appConfig.appLogo || '';
    const hdr = $('quizModal').firstElementChild;
    hdr.className = "bg-white border-b px-3 py-2 flex items-center justify-between shrink-0";
    hdr.innerHTML = `<div class="flex items-center gap-2 min-w-0"><button onclick="confirmExitQuiz()" class="p-1 bg-slate-100 rounded-full text-slate-700 shrink-0"><i data-lucide="arrow-left" class="w-4 h-4"></i></button>${getLogoHtml(logoSrc, 'w-9 h-9', isPaid?'paid':'free')}<h3 id="quiz-title" class="font-bold text-xs text-slate-800 truncate">${esc(test.title)}</h3></div><div class="text-right shrink-0"><p class="text-[9px] text-slate-500 font-bold leading-none mb-0.5">Time Left</p><span id="quiz-timer" class="bg-amber-200 text-slate-900 px-2.5 py-0.5 rounded text-xs font-mono font-extrabold">${formatHMS((test.mins||60)*60)}</span></div>`;
    $('quiz-footer').className = "hidden"; openPushModal('quizModal'); renderRwaQuestion();
    clearInterval(quizTimerInterval); let secs = (test.mins || 60) * 60;
    quizTimerInterval = setInterval(() => { secs--; quizElapsedSecs++; if ($('quiz-timer')) $('quiz-timer').innerText = formatHMS(secs); if (secs <= 0) { clearInterval(quizTimerInterval); finalizeAndShowSubmitted(); } }, 1000);
    lucide.createIcons();
  }
  window.confirmExitQuiz = function() { if (quizSubmitted || confirm("Kya aap test beech mein band karna chahte hain?")) goBack(); };

  function renderRwaQuestion() {
    visitedFlags[quizIdx] = true;
    const q = activeQuestions[quizIdx], ch = userAnswers[quizIdx], secs = getTestSections(), curSec = q.section || 'General', isRev = !!reviewFlags[quizIdx], isSaved = isQuestionSaved(q);
    $('quiz-palette').className = "bg-white border-b px-2.5 py-2 space-y-2 shrink-0";
    $('quiz-palette').innerHTML = `
      <div class="flex gap-1.5 overflow-x-auto no-scrollbar">${secs.map(s => `<button onclick="jumpToSection('${escJs(s)}')" class="px-3 py-1.5 rounded-md text-[11px] font-bold shrink-0 shadow-sm ${s===curSec?'bg-emerald-700 text-white':(submittedSections.has(s)?'bg-slate-600 text-white':'bg-[#3b5bdb] text-white')}">${submittedSections.has(s)?'✓ ':''}${esc(s)}</button>`).join('')}</div>
      <div class="grid grid-cols-5 gap-1"><button onclick="markReviewNext()" class="${isRev?'bg-purple-700':'bg-slate-800'} text-white py-1.5 px-1 rounded text-[9.5px] font-bold leading-tight">${isRev?'Unmark<br>Review':'Mark for<br>Review'}</button><button onclick="saveNextRwa()" class="bg-slate-800 text-white py-1.5 px-1 rounded text-[9.5px] font-bold leading-tight">Save &<br>Next</button><button onclick="clearRwaAns()" class="bg-slate-800 text-white py-1.5 px-1 rounded text-[9.5px] font-bold leading-tight">Clear</button><button onclick="submitSectionRwa()" class="bg-slate-800 text-white py-1.5 px-1 rounded text-[9.5px] font-bold leading-tight">Submit<br>Section</button><button onclick="openSubmitSummary()" class="bg-slate-900 text-white py-1.5 px-1 rounded text-[9.5px] font-bold leading-tight">Submit<br>Test</button></div>
      <div class="flex justify-between items-center pt-0.5"><span class="text-[10.5px] font-semibold text-slate-600">Marks for correct answer: <b class="text-emerald-700">+${curPosMarks.toFixed(2)}</b> | Negative: <b class="text-rose-600">-${curNegMarks.toFixed(2)}</b></span><button onclick="reportRwaQuestion()" class="bg-rose-500 text-white px-2.5 py-1 rounded text-[10px] font-bold shrink-0 shadow-sm">Report</button></div>`;
    const optsEn = q.opts_en || [], optsHi = q.opts_hi || [];
    $('quiz-body').className = "flex-1 p-3.5 pb-24 overflow-y-auto space-y-3 bg-white relative";
    $('quiz-body').innerHTML = `
      <div class="flex items-center justify-between"><span class="text-xs font-semibold text-slate-600">Question No. : <b class="text-slate-900">${quizIdx+1}</b> <span class="text-slate-400">/ ${activeQuestions.length}</span></span>${isRev ? `<span class="text-[10px] font-extrabold bg-purple-100 text-purple-800 px-2 py-0.5 rounded-full">🟣 Marked for Review</span>` : ''}</div>
      <div class="flex items-center justify-between border-y py-2"><span class="font-bold text-xs text-slate-800">${esc(curSec)}</span><button onclick="saveCurrentQuestion()" class="${isSaved?'bg-teal-700':'bg-emerald-600'} text-white px-3 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 shadow-sm">${isSaved?'✅ Saved':'🔖 Save'}</button></div>
      <div class="py-1 space-y-2"><p class="font-medium text-[14.5px] text-slate-900 leading-relaxed">${esc(q.q_en)}</p>${q.q_hi && q.q_hi !== q.q_en ? `<p class="text-[14.5px] text-slate-800 leading-relaxed">${esc(q.q_hi)}</p>` : ''}</div>
      <div class="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-200">${optsEn.map((o, i) => { const hi = optsHi[i] && optsHi[i] !== o ? ` / ${optsHi[i]}` : '', sel = ch === i; return `<button onclick="selectRwaOpt(${i})" class="w-full text-left flex items-stretch text-[13.5px] ${sel?'bg-indigo-50 font-bold text-[#1a2e8a]':'bg-white text-slate-800'}"><div class="w-12 flex items-center justify-center border-r border-slate-200 py-3.5 shrink-0"><span class="w-5 h-5 rounded-full border-2 flex items-center justify-center ${sel?'border-[#3b5bdb]':'border-[#3b5bdb]/80'}">${sel?'<span class="w-2.5 h-2.5 rounded-full bg-[#3b5bdb]"></span>':''}</span></div><div class="flex-1 py-3.5 px-3.5 leading-snug flex items-center">${esc(o + hi)}</div></button>`; }).join('')}</div>
      <div class="flex justify-between pt-2"><button onclick="prevRwa()" ${quizIdx===0?'disabled':''} class="px-4 py-2 bg-slate-100 border rounded-xl text-xs font-bold text-slate-700 disabled:opacity-40">← Previous</button><button onclick="saveNextRwa()" class="px-5 py-2 bg-[#3b5bdb] text-white rounded-xl text-xs font-bold shadow">${quizIdx===activeQuestions.length-1?'Submit Test':'Save & Next →'}</button></div>
      <button onclick="openRwaPalette()" aria-label="Question Palette" class="fixed bottom-5 right-4 w-14 h-14 rounded-full bg-[#4c6ef5] text-white shadow-2xl flex items-center justify-center z-[54] active:scale-95 border-2 border-white/40"><svg viewBox="0 0 24 24" class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="20" y2="17"/></svg></button>`;
    lucide.createIcons();
  }window.jumpToSection = s => { const idx = activeQuestions.findIndex(q => (q.section || 'General') === s); if (idx >= 0) { quizIdx = idx; renderRwaQuestion(); } };
  window.jumpRwa = i => { quizIdx = i; renderRwaQuestion(); };
  window.prevRwa = () => { if (quizIdx > 0) { quizIdx--; renderRwaQuestion(); } };
  window.selectRwaOpt = i => { userAnswers[quizIdx] = i; reviewFlags[quizIdx] = false; renderRwaQuestion(); };
  window.clearRwaAns = () => { userAnswers[quizIdx] = null; reviewFlags[quizIdx] = false; showQuizToast("Answer Cleared", "bg-slate-700"); renderRwaQuestion(); };
  window.markReviewNext = () => { if (reviewFlags[quizIdx]) { reviewFlags[quizIdx] = false; showQuizToast(`⚪ Q.${quizIdx+1} Review Removed`, "bg-slate-700"); renderRwaQuestion(); } else { reviewFlags[quizIdx] = true; showQuizToast(`🟣 Q.${quizIdx+1} Marked for Review!`, "bg-purple-700"); if (quizIdx < activeQuestions.length - 1) quizIdx++; renderRwaQuestion(); } };
  window.saveNextRwa = () => { if (quizIdx < activeQuestions.length - 1) { quizIdx++; renderRwaQuestion(); } else openSubmitSummary(); };
  window.submitSectionRwa = () => { const secs = getTestSections(), curSec = activeQuestions[quizIdx].section || 'General'; let tot = 0, ans = 0, rev = 0; activeQuestions.forEach((q, i) => { if ((q.section || 'General') === curSec) { tot++; if (userAnswers[i] !== null) ans++; if (reviewFlags[i]) rev++; } }); if (!confirm(`Submit Section: "${curSec}"?\nAnswered: ${ans}/${tot} | Marked for Review: ${rev}`)) return; submittedSections.add(curSec); showQuizToast(`✅ ${curSec} Submitted!`, "bg-emerald-700"); const nextSec = secs.find(s => !submittedSections.has(s)); if (nextSec) jumpToSection(nextSec); else openSubmitSummary(); };

  window.openRwaPalette = function() {
    const curSec = (activeQuestions[quizIdx] || {}).section || 'General'; $('pal-sec-title').innerText = curSec;
    const secIndices = []; activeQuestions.forEach((q, i) => { if ((q.section || 'General') === curSec) secIndices.push(i); });
    let ansC = 0, notAnsC = 0, revC = 0, notVisC = 0;
    $('pal-grid').innerHTML = secIndices.map((gi, localIdx) => { let cls = 'bg-[#4c6ef5] text-white'; if (reviewFlags[gi]) { cls = 'bg-purple-600 text-white'; revC++; } else if (userAnswers[gi] !== null) { cls = 'bg-emerald-600 text-white'; ansC++; } else if (visitedFlags[gi]) { cls = 'bg-amber-400 text-slate-900'; notAnsC++; } else { notVisC++; } return `<button onclick="goBack();jumpRwa(${gi})" class="h-8 rounded-md text-xs font-bold shadow-sm ${cls} ${gi===quizIdx?'ring-2 ring-slate-900':''}">${localIdx + 1}</button>`; }).join('');
    $('pal-stats').innerHTML = `<div class="flex justify-between items-center"><span>Answered</span><span class="min-w-[30px] text-center py-1 px-2 rounded bg-yellow-300 text-slate-900 font-extrabold">${String(ansC).padStart(2,'0')}</span></div><div class="flex justify-between items-center"><span>Not Answered</span><span class="min-w-[30px] text-center py-1 px-2 rounded bg-yellow-300 text-slate-900 font-extrabold">${String(notAnsC + notVisC).padStart(2,'0')}</span></div><div class="flex justify-between items-center"><span>Marked for Review</span><span class="min-w-[30px] text-center py-1 px-2 rounded bg-purple-200 text-purple-900 font-extrabold">${String(revC).padStart(2,'0')}</span></div><div class="flex justify-between items-center"><span>Not Visited</span><span class="min-w-[30px] text-center py-1 px-2 rounded bg-indigo-100 text-indigo-900 font-extrabold">${String(notVisC).padStart(2,'0')}</span></div>`;
    $('pal-extra-info').classList.add('hidden'); openPushModal('rwaPaletteDrawer');
  };
  window.togglePalInfo = function(mode) { const box = $('pal-extra-info'); box.classList.remove('hidden'); box.innerHTML = mode === 'inst' ? `<b class="text-slate-900">Instructions:</b><p>• Correct: +${curPosMarks.toFixed(2)} | Negative: -${curNegMarks.toFixed(2)}</p><p>• Tap any number to jump directly.</p><p>• Click Submit Test when finished.</p>` : `<b class="text-slate-900">Color Symbols:</b><div class="grid grid-cols-2 gap-1 pt-1"><span><b class="text-emerald-600">■</b> Answered</span><span><b class="text-amber-500">■</b> Not Answered</span><span><b class="text-purple-600">■</b> Mark Review</span><span><b class="text-[#4c6ef5]">■</b> Not Visited</span></div>`; };

  window.openSubmitSummary = function() {
    if (quizSubmitted) return;
    $('sub-sum-title').innerText = (activeTestObj && activeTestObj.title) || 'Test Summary';
    const secs = getTestSections();
    $('sub-sum-body').innerHTML = secs.map((s, si) => {
      let tot = 0, ans = 0, rev = 0, notVis = 0;
      activeQuestions.forEach((q, i) => { if ((q.section || 'General') === s) { tot++; if (userAnswers[i] !== null) ans++; if (reviewFlags[i]) rev++; if (!visitedFlags[i]) notVis++; } });
      return `<div class="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5 shadow-sm"><div><p class="text-[10px] font-bold text-slate-400">Section ${si+1}</p><h4 class="font-extrabold text-sm text-slate-900">${esc(s)}</h4></div><div class="space-y-2 text-xs text-slate-600 pt-1"><div class="flex justify-between items-center"><span class="flex items-center gap-2"><i data-lucide="help-circle" class="w-4 h-4 text-slate-400"></i> Number of Questions</span><b class="text-slate-900">${tot}</b></div><div class="flex justify-between items-center"><span class="flex items-center gap-2"><i data-lucide="list-checks" class="w-4 h-4 text-emerald-500"></i> Answered Questions</span><b class="text-emerald-700">${ans}</b></div><div class="flex justify-between items-center"><span class="flex items-center gap-2"><i data-lucide="bookmark" class="w-4 h-4 text-purple-500"></i> Marked For Review</span><b class="text-purple-700">${rev}</b></div><div class="flex justify-between items-center"><span class="flex items-center gap-2"><i data-lucide="minus-circle" class="w-4 h-4 text-slate-400"></i> Not Visited</span><b class="text-slate-700">${notVis}</b></div></div></div>`;
    }).join('');
    openPushModal('rwaSubmitSummary'); lucide.createIcons();
  };

  window.confirmFinalSubmit = function() { goBack(); finalizeAndShowSubmitted(); };

  async function finalizeAndShowSubmitted() {
    if (quizSubmitted) return;
    quizSubmitted = true; clearInterval(quizTimerInterval);
    quizElapsedSecs = Math.max(1, Math.round((Date.now() - quizStartTime) / 1000));
    let c = 0, w = 0, s = 0; wrongQs = [];
    activeQuestions.forEach((q, i) => { if (userAnswers[i] === null) { s++; wrongQs.push(q); } else if (Number(userAnswers[i]) === Number(q.ans)) c++; else { w++; wrongQs.push(q); } });
    const netMarks = Math.round(((c * curPosMarks) - (w * curNegMarks)) * 100) / 100, acc = (c + w) > 0 ? Math.round((c / (c + w)) * 100) : 0;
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
        lastRankInfo = { rank, total, percentile: total === 1 ? (c > 0 ? 100 : 0) : Math.round(((total - rank) / total) * 1000) / 10 };
      } catch (_) {}
    }
    $('rwaSubmittedSheet').classList.remove('hidden'); lucide.createIcons();
  }
  window.submitQuiz = function(auto = false) { if (auto) finalizeAndShowSubmitted(); else openSubmitSummary(); };window.openRwaResultView = function(secFilter = 'Overall') {
    $('rwaSubmittedSheet').classList.add('hidden');
    const secs = getTestSections(), hdr = $('quizModal').firstElementChild;
    hdr.className = "rwa-header text-white px-4 py-3.5 flex items-center gap-3 shrink-0 shadow";
    hdr.innerHTML = `<button onclick="goBack()" class="p-1 bg-white/20 rounded-full"><i data-lucide="arrow-left" class="w-5 h-5"></i></button><h3 class="font-extrabold text-base">Results</h3>`;
    $('quiz-palette').className = "bg-white border-b px-3 py-2.5 flex gap-2 overflow-x-auto no-scrollbar shrink-0";
    $('quiz-palette').innerHTML = ['Overall', ...secs].map(t => `<button onclick="openRwaResultView('${escJs(t)}')" class="px-3.5 py-1.5 rounded-lg text-xs font-bold shrink-0 ${t===secFilter?'bg-slate-800 text-white shadow':'bg-slate-100 text-slate-600'}">${esc(t)}</button>`).join('');
    let tot = 0, c = 0, w = 0, s = 0;
    activeQuestions.forEach((q, i) => { if (secFilter !== 'Overall' && (q.section || 'General') !== secFilter) return; tot++; if (userAnswers[i] === null) s++; else if (Number(userAnswers[i]) === Number(q.ans)) c++; else w++; });
    const att = c + w, netMarks = Math.round(((c * curPosMarks) - (w * curNegMarks)) * 100) / 100, maxMarks = Math.round((tot * curPosMarks) * 100) / 100, acc = att > 0 ? Math.round((c / att) * 100) : 0;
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
          <div class="relative w-36 h-36"><svg viewBox="0 0 100 100" class="w-full h-full"><circle cx="50" cy="50" r="${R}" fill="none" stroke="#e2e8f0" stroke-width="11"/>${cLen > 0 ? `<circle cx="50" cy="50" r="${R}" fill="none" stroke="#10b981" stroke-width="11" stroke-dasharray="${cLen} ${C}" transform="rotate(-90 50 50)"/>` : ''}${wLen > 0 ? `<circle cx="50" cy="50" r="${R}" fill="none" stroke="#ef4444" stroke-width="11" stroke-dasharray="${wLen} ${C}" stroke-dashoffset="${-cLen}" transform="rotate(-90 50 50)"/>` : ''}</svg><div class="absolute inset-0 flex flex-col items-center justify-center"><span class="font-extrabold text-2xl text-slate-800">${tot}</span><span class="text-[10px] font-semibold text-slate-500">Total Qs</span></div></div>
          <div class="grid grid-cols-3 gap-2 w-full pt-3 text-center text-xs"><div class="bg-emerald-50 border border-emerald-200 rounded-xl py-2"><b class="text-emerald-700 text-sm">${c}</b><p class="text-[10px] text-emerald-700 font-semibold">Correct</p></div><div class="bg-rose-50 border border-rose-200 rounded-xl py-2"><b class="text-rose-600 text-sm">${w}</b><p class="text-[10px] text-rose-600 font-semibold">Wrong</p></div><div class="bg-slate-100 border border-slate-200 rounded-xl py-2"><b class="text-slate-700 text-sm">${s}</b><p class="text-[10px] text-slate-600 font-semibold">Skipped</p></div></div>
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

  window.reportRwaQuestion = async () => { const q = activeQuestions[quizIdx]; if (!q || !currentUser) return alert("Login karein!"); const note = prompt("Question mein kya galti hai? (Optional):"); if (note === null) return; await db.collection('doubts').add({ userId: currentUser.uid, userName: userProfile.name, subject: 'Reported Question', question: `[REPORT: ${activeTestObj?activeTestObj.title:'Test'} Q${quizIdx+1}] ${q.q_en} | Note: ${note}`, status: 'open', reply: '', createdAt: Date.now() }); alert("✅ Question Admin ko report ho gaya!"); };
  window.explainQuizMistakes = async function() { const b = $('ai-coach-btn'), out = $('ai-coach-out'); b.disabled = true; out.classList.remove('hidden'); out.innerText = "Checking mistakes... ⏳"; try { out.innerText = await askGemini(`Explain these SSC questions briefly in Hinglish:\n` + wrongQs.slice(0,5).map((q,i)=>`${i+1}. ${q.q_en.slice(0,100)} (Ans: ${(q.opts_en||[])[Number(q.ans)]||''})`).join('\n')); } catch(e){out.innerText="❌ "+e.message;} finally{b.disabled=false;} };function hasSinglePdfAccess(pdfId) { if (userProfile.isPremium || (currentUser && (currentUser.email||'').toLowerCase() === ADMIN_EMAIL)) return true; return (userProfile.purchasedBatches || []).includes('PDF_' + pdfId); }
  function getAllPremiumItems() { return [...livePaidPdfs.filter(m => !!m.isSinglePaid).map(m => ({...m, isPaidCol: true})), ...liveFreePdfs.filter(m => !!m.locked).map(m => ({...m, isPaidCol: false}))]; }

  window.openPremiumPdfs = function(skip = false) {
    const allPrem = getAllPremiumItems(), folders = [...EXAMS, "General / All Exams"];
    const html = folders.map(ex => {
      const cnt = ex === "General / All Exams" ? allPrem.filter(m => !m.exam || m.exam === 'All').length : allPrem.filter(m => m.exam === ex || m.exam === 'All').length;
      return `<button onclick="openExamPremiumPdfs('${escJs(ex)}')" class="w-full bg-white p-3.5 rounded-2xl border border-purple-200 shadow-sm flex items-center gap-3.5 text-left active:bg-purple-50/40">${folderLogoFrame('', 'prem')}<div class="flex-1 min-w-0"><div class="flex items-center gap-1.5 mb-0.5"><span class="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-purple-700 text-white">PREMIUM PDF</span></div><p class="font-extrabold text-base text-slate-900 leading-snug">${esc(ex)}</p><p class="text-xs text-purple-700 font-semibold mt-0.5">🔒 ${cnt} Premium PDFs</p></div><span class="w-7 h-7 rounded-full bg-purple-100 flex items-center justify-center text-purple-700 font-bold shrink-0">›</span></button>`;
    }).join('');
    if (skip) { $('list-modal-title').innerText = "Premium PDF"; $('list-modal-body').innerHTML = html; $('list-modal-scroll').scrollTop = 0; }
    else openFreshPage("Premium PDF", html);
    lucide.createIcons();
  };

  window.openExamPremiumPdfs = function(ex, sub = 'All', upd = false) {
    const allPrem = getAllPremiumItems(), exItems = ex === "General / All Exams" ? allPrem.filter(m => !m.exam || m.exam === 'All') : allPrem.filter(m => m.exam === ex || m.exam === 'All');
    const pills = ['All',...SUBJECTS].map(s => `<button onclick="openExamPremiumPdfs('${escJs(ex)}','${escJs(s)}',true)" class="px-3 py-1 rounded-full text-[11px] font-bold shrink-0 ${s===sub?'bg-purple-700 text-white':'bg-white border text-slate-700'}">${s}</button>`).join('');
    const items = exItems.filter(m => sub === 'All' || m.subject === sub);
    const lh = items.length ? items.map(m => { const needBuy = !hasSinglePdfAccess(m.id), pr = Number(m.price || 20); return `<div class="bg-white p-3.5 border border-purple-200 rounded-2xl flex justify-between items-center gap-3 shadow-sm"><div class="flex items-center gap-3 min-w-0">${pdfLogoHtml(m, true)}<div class="min-w-0"><span class="text-[10px] font-extrabold ${needBuy?'bg-purple-100 text-purple-800':'bg-emerald-100 text-emerald-700'} px-2 py-0.5 rounded-full">${needBuy?`🔒 ₹${pr}`:'UNLOCKED ✅'} • ${esc(m.subject)}</span><p class="font-extrabold text-sm text-slate-900 mt-1 leading-snug truncate">${esc(m.title)}</p></div></div><button onclick="openPdfItem(${m.isPaidCol},'${m.id}')" class="${needBuy?'bg-gradient-to-r from-amber-500 to-orange-500':'bg-purple-700'} text-white text-xs font-extrabold px-3.5 py-2 rounded-xl shrink-0 shadow-sm">${needBuy?`Buy ₹${pr}`:'Open PDF'}</button></div>`; }).join('') : `<div class="bg-white p-6 rounded-xl border text-xs text-slate-500 text-center">${esc(ex)} mein abhi koi Premium PDF nahi hai.</div>`;
    const fh = `<div class="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">${pills}</div>${lh}`;
    if (upd) { $('list-modal-body').innerHTML = fh; $('list-modal-scroll').scrollTop = 0; }
    else openFreshPage(`${ex} — Premium PDF`, fh, () => openPremiumPdfs(true));
    lucide.createIcons();
  };

  function getAllCatPdfs(cat) { const f = liveFreePdfs.filter(m => cat === 'free_pdf' ? (m.category === 'free_pdf' || !m.category) : m.category === cat).map(m => ({...m, isPaidCol: false})); const p = livePaidPdfs.filter(m => !!m.isSinglePaid && (cat === 'free_pdf' ? (m.category === 'free_pdf' || m.category === 'paid_pdf') : m.category === cat)).map(m => ({...m, isPaidCol: true})); return [...p, ...f]; }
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
    const cards = list.length ? list.map(m => { const needBuy = (m.isSinglePaid || m.locked) ? !hasSinglePdfAccess(m.id) : false, pr = Number(m.price || 50); return `<div class="bg-white rounded-2xl border shadow-sm overflow-hidden p-3 space-y-2.5">${m.thumb?`<div class="w-full h-44 bg-slate-100 rounded-xl flex items-center justify-center overflow-hidden"><img src="${m.thumb}" class="h-full w-full object-contain"></div>`:`<div class="w-full h-32 bg-amber-50 rounded-xl flex items-center justify-center">${pdfLogoHtml(m, needBuy)}</div>`}<div><span class="text-[10px] font-bold px-2 py-0.5 rounded-full ${needBuy?'bg-orange-100 text-orange-700':'bg-emerald-100 text-emerald-700'}">${m.isSinglePaid||m.locked?`BOOK ₹${pr}`:'FREE BOOK'} • ${esc(m.subject)}</span><h4 class="font-bold text-sm text-slate-900 mt-1">${esc(m.title)}</h4></div><button onclick="openPdfItem(${m.isPaidCol},'${m.id}')" class="w-full ${needBuy?'bg-orange-500':'bg-[#4c6ef5]'} text-white py-2.5 rounded-xl text-xs font-bold">${!needBuy?'Open Book PDF':`Buy Book ₹${pr} 🔒`}</button></div>`; }).join('') : '<div class="bg-white p-6 rounded-xl border text-xs text-slate-500 text-center">Abhi Books folder mein koi book nahi hai.</div>';
    const fh = `<div class="flex gap-2">${tabs}</div>${cards}`;
    if (upd) { $('list-modal-body').innerHTML = fh; $('list-modal-scroll').scrollTop = 0; } else openFreshPage("Books", fh);
    lucide.createIcons();
  };
  window.openMaterialCategory = function(cat, title) {
    const all = getAllCatPdfs(cat);
    openFreshPage(title, all.length ? all.map(m => { const needBuy = (m.isSinglePaid || m.locked) ? !hasSinglePdfAccess(m.id) : false, pr = Number(m.price || 20); return `<div class="bg-white p-3.5 border rounded-2xl flex justify-between items-center gap-3"><div class="flex items-center gap-3 min-w-0">${pdfLogoHtml(m, needBuy)}<div class="min-w-0"><span class="text-[9px] font-bold px-1.5 py-0.5 rounded ${needBuy?'bg-orange-100 text-orange-700':'bg-emerald-100 text-emerald-700'}">${needBuy?`🔒 ₹${pr}`:(m.isSinglePaid||m.locked?'UNLOCKED':'FREE')} • ${esc(m.subject)}</span><p class="font-extrabold text-sm text-slate-900 mt-1 truncate">${esc(m.title)}</p></div></div><button onclick="openPdfItem(${m.isPaidCol},'${m.id}')" class="${needBuy?'bg-orange-500':'bg-[#3b5bdb]'} text-white text-xs font-bold px-3.5 py-2 rounded-xl shrink-0">${!needBuy?'Open PDF':`Buy ₹${pr} 🔒`}</button></div>`; }).join('') : '<div class="bg-white p-6 rounded-xl border text-xs text-slate-500 text-center">Abhi is section mein koi PDF nahi hai.</div>');
    lucide.createIcons();
  };
  const _origPdf = window.openPdfItem;
  window.openPdfItem = async function(isPaid, id) { const m = (isPaid ? livePaidPdfs : liveFreePdfs).find(x => x.id === id); if (!m) return; if (!isPaid && m.locked && !hasSinglePdfAccess(m.id)) { window.buySinglePdfModal(false, m.id); return; } if (isPaid && m.isSinglePaid && !hasSinglePdfAccess(m.id)) { window.buySinglePdfModal(true, m.id); return; } return _origPdf(isPaid, id); };
  window.buySinglePdfModal = function(isPaidCol, id) {
    const m = (isPaidCol ? livePaidPdfs : liveFreePdfs).find(x => x.id === id); if (!m) return;
    const price = Number(m.price || 20);
    if ($('rzp-coupon-box')) $('rzp-coupon-box').classList.add('hidden'); if ($('rzp-coupon-msg')) $('rzp-coupon-msg').classList.add('hidden');
    $('rzp-batch-title').innerText = `📄 PDF: ${m.title}`; $('rzp-batch-price').innerHTML = `₹${price}`;
    const rzp = cleanExternalUrl(m.rzpLink || appConfig.rzpLink1 || ''), qr = m.qrImg || appConfig.qrImg || '';
    let h = '';
    if (rzp) h += `<button onclick="openExternalUrl('${escJs(rzp)}')" class="w-full bg-[#3b5bdb] text-white py-3.5 rounded-xl text-sm font-extrabold shadow-lg">💳 Pay ₹${price} via Razorpay</button>`;
    if (qr) h += `<div class="bg-amber-50 border border-amber-200 rounded-xl p-3 text-center space-y-2"><p class="text-xs font-bold text-amber-900">📷 Scan QR Code & Pay ₹${price}</p><img src="${qr}" class="w-48 h-48 mx-auto rounded-xl border bg-white p-1 object-contain"><p class="text-[10px] text-slate-600">Payment ke baad screenshot Support par bhejein—Admin turant ye PDF unlock kar denge.</p></div>`;
    if (!h) h = `<div class="p-3 bg-slate-50 border rounded-xl text-xs text-slate-500">Admin ne abhi Razorpay Link ya QR Code add nahi kiya hai.</div>`;
    $('rzp-options-body').innerHTML = h; openPushModal('rzpModal');
  };
  const _origBuyBatch = window.buyBatchRazorpay;
  window.buyBatchRazorpay = function(id) {
    const b = liveBatches.find(x => x.id === id);
    if (b && b.isTestSeries) {
      activeBuyBatchId = id;
      if ($('rzp-coupon-box')) $('rzp-coupon-box').classList.add('hidden');
      if ($('rzp-coupon-msg')) $('rzp-coupon-msg').classList.add('hidden');
      const price = Number(b.price || 0);
      $('rzp-batch-title').innerText = `🏆 ${b.title}`; $('rzp-batch-price').innerHTML = `₹${price}`;
      const rzp = cleanExternalUrl(b.rzpLink1 || appConfig.rzpLink1 || ''), qr = b.qrImg || appConfig.qrImg || '';
      let h = '';
      if (rzp) h += `<button onclick="openExternalUrl('${escJs(rzp)}')" class="w-full bg-[#3b5bdb] text-white py-3.5 rounded-xl text-sm font-extrabold shadow-lg">💳 Pay ₹${price} via Razorpay</button>`;
      if (qr) h += `<div class="bg-amber-50 border border-amber-200 rounded-xl p-3 text-center space-y-2"><p class="text-xs font-bold text-amber-900">📷 Ya QR Scan Karke ₹${price} Pay Karein</p><img src="${qr}" class="w-48 h-48 mx-auto rounded-xl border bg-white p-1 object-contain"><p class="text-[10px] text-slate-600">Payment ke baad screenshot Support par bhejein—Admin turant unlock kar denge.</p></div>`;
      if (!h) h = `<div class="p-3 bg-slate-50 border rounded-xl text-xs text-slate-500">Admin ne abhi Razorpay Payment Link add nahi kiya hai.</div>`;
      $('rzp-options-body').innerHTML = h; openPushModal('rzpModal'); return;
    }
    if ($('rzp-coupon-box')) $('rzp-coupon-box').classList.remove('hidden');
    _origBuyBatch(id);
  };if ($('adm-sec-payments') && !$('adm-logo-box')) $('adm-sec-payments').insertAdjacentHTML('afterbegin', `<div id="adm-logo-box" class="bg-white p-3.5 rounded-2xl border-2 border-indigo-300 space-y-2.5"><div class="flex items-center justify-between"><h4 class="font-bold text-xs text-[#2740a8]">🖼 App & Test Series Logo</h4><div id="adm-logo-preview"></div></div><input id="adm-app-logo-file" type="file" accept="image/*" class="w-full text-xs border rounded-xl p-1.5 bg-slate-50"><div class="grid grid-cols-2 gap-2"><button id="adm-save-logo-btn" onclick="admUploadAppLogo()" class="bg-[#2740a8] text-white py-2 rounded-xl text-xs font-bold shadow">Upload / Save Logo</button><button onclick="admRemoveAppLogo()" class="bg-slate-200 text-slate-700 py-2 rounded-xl text-xs font-bold">Remove Logo</button></div></div>`);
  function refreshLogoPreview() { if ($('adm-logo-preview')) $('adm-logo-preview').innerHTML = getLogoHtml(appConfig.appLogo, 'w-11 h-11', 'free'); }
  db.collection('app_config').doc('main').onSnapshot(() => refreshLogoPreview(), () => {});
  refreshLogoPreview();
  window.admUploadAppLogo = async function() { const f = $('adm-app-logo-file').files[0]; if (!f) return alert("Logo photo select karein!"); const b = $('adm-save-logo-btn'); b.disabled = true; b.innerText = "Uploading..."; try { await db.collection('app_config').doc('main').set({ appLogo: await compressLogoImg(f, 240) }, { merge: true }); $('adm-app-logo-file').value = ''; alert("✅ Logo Saved!"); } catch (e) { alert("❌ " + e.message); } finally { b.disabled = false; b.innerText = "Upload / Save Logo"; } };
  window.admRemoveAppLogo = async function() { if (!confirm("Default logo lagayein?")) return; await db.collection('app_config').doc('main').set({ appLogo: "" }, { merge: true }); alert("✅ Restored!"); };

  if (!$('adm-series-logo-edit')) document.body.insertAdjacentHTML('beforeend', `<input id="adm-series-logo-edit" type="file" accept="image/*" class="hidden" onchange="handleSeriesLogoEdit(this)">`);
  let pendingSeriesLogoId = null;
  window.admEditSeriesLogo = function(id) { pendingSeriesLogoId = id; $('adm-series-logo-edit').click(); };
  window.handleSeriesLogoEdit = async function(inp) { const f = inp.files[0]; if (!f || !pendingSeriesLogoId) return; try { await db.collection('batches').doc(pendingSeriesLogoId).update({ logo: await compressLogoImg(f, 240) }); alert("✅ Updated!"); } catch (e) { alert("❌ " + e.message); } finally { inp.value = ''; pendingSeriesLogoId = null; } };

  if ($('adm-sec-tests') && !$('adm-ts-title')) $('adm-sec-tests').insertAdjacentHTML('afterbegin', `<div class="bg-white p-3.5 rounded-2xl border-2 border-cyan-300 space-y-2"><h4 class="font-bold text-xs text-cyan-800">🏆 Create Test Series Folder (Paid / Free / Weekly)</h4><div class="grid grid-cols-2 gap-1.5"><select id="adm-ts-kind" onchange="const isP=this.value==='paid';$('adm-ts-price').value=(isP?'99':'0');$('adm-ts-paid-opts').classList.toggle('hidden',!isP)" class="border rounded-xl p-2 text-xs font-bold text-cyan-900"><option value="paid">🏆 Paid Test Series</option><option value="free">🟢 Free Test Series</option><option value="weekly">📅 Free Weekly Test Folder</option></select><select id="adm-ts-exam" class="border rounded-xl p-2 text-xs">${EXAMS.map(x=>`<option>${x}</option>`).join('')}<option value="All">All</option></select></div><input id="adm-ts-title" type="text" placeholder="Folder Name (e.g. Delhi Police / SSC CGL)" class="w-full border rounded-xl p-2 text-xs"><div class="grid grid-cols-2 gap-1.5"><input id="adm-ts-price" type="number" value="99" placeholder="Price ₹" class="border rounded-xl p-2 text-xs"><input id="adm-ts-valid" type="text" placeholder="Validity (6 Months)" class="border rounded-xl p-2 text-xs"></div><div class="bg-indigo-50 border border-indigo-200 rounded-xl p-2"><label class="block text-[11px] font-bold text-indigo-900">🖼 Folder Logo (Optional)</label><input id="adm-ts-logo" type="file" accept="image/*" class="w-full text-xs mt-1"></div><input id="adm-ts-desc" type="text" placeholder="Short Info" class="w-full border rounded-xl p-2 text-xs"><div id="adm-ts-paid-opts" class="bg-amber-50 border border-amber-200 rounded-xl p-2 space-y-1"><label class="block text-[11px] font-bold text-amber-900">💳 Razorpay Payment Link (Direct Pay)</label><input id="adm-ts-rzp" type="url" placeholder="https://rzp.io/l/... ya https://pages.razorpay.com/..." class="w-full bg-white border rounded-lg p-2 text-xs"></div><button id="adm-ts-btn" onclick="admAddTestSeries()" class="w-full bg-[#0891b2] text-white py-2 rounded-xl text-xs font-bold shadow">Create Test Series Folder</button><div id="adm-list-series" class="space-y-1.5 text-xs pt-1"></div></div>`);

  let selectedMultiSubs = ["GS (General Studies)", "Reasoning", "Mathematics (Maths)", "English"], activeBuildSec = "GS (General Studies)", admTestListFilter = 'all', showAllPreviewQs = false;
  if ($('adm-t-tag')) { $('adm-t-tag').innerHTML = `<option value="Free Weekly Test">Free Weekly Test</option><option value="Free Test Series">Free Test Series</option><option value="Paid Test Series">Paid Test Series</option>`; $('adm-t-tag').classList.add('hidden'); }
  if ($('adm-t-title') && !$('adm-t-dest')) {
    $('adm-t-title').insertAdjacentHTML('afterend', `<div class="bg-indigo-50 border border-indigo-200 rounded-xl p-2.5 space-y-2"><label class="block text-[11px] font-extrabold text-[#1a2e8a]">1️⃣ Kis Folder Mein Publish Karna Hai?</label><select id="adm-t-dest" onchange="syncDestFolders()" class="w-full bg-white border-2 border-[#3b5bdb] rounded-xl p-2 text-xs font-extrabold text-[#1a2e8a]"><option value="weekly">📅 Free Weekly Test (Sirf Free Weekly)</option><option value="free_series">🟢 Free Test Series (Sirf Free Series)</option><option value="paid_series">🏆 Paid Test Series (Sirf Paid Series)</option><option value="batch">📚 Paid Video Batch ke andar</option></select><label class="block text-[11px] font-extrabold text-[#1a2e8a]">2️⃣ Test Type Chunein</label><select id="adm-t-mode" onchange="toggleQuizModeUI()" class="w-full bg-white border rounded-xl p-2 text-xs font-extrabold text-emerald-800"><option value="full">📝 Multi-Subject Full Mock (4–5 Subjects tick karein)</option><option value="subject">📚 Single Subject Test (e.g. Akela GS 100 Qs / Maths)</option></select><div id="adm-single-sub-box" class="hidden space-y-1"><select id="adm-t-subject" onchange="setActiveBuildSec(this.value)" class="w-full bg-white border border-emerald-400 rounded-xl p-2 text-xs font-extrabold text-emerald-900">${ALL_MOCK_SUBJECTS.map(s=>`<option value="${esc(s)}">${esc(s)}</option>`).join('')}</select></div><div id="adm-multi-sub-box" class="space-y-2"><div class="flex flex-wrap gap-1">${Object.keys(EXAM_PRESETS).map(k => `<button type="button" onclick="applyExamPreset('${escJs(k)}')" class="px-2 py-1 rounded-lg bg-white border border-indigo-200 text-[10px] font-bold text-indigo-800">⚡ ${k}</button>`).join('')}</div><p class="text-[10px] font-bold text-slate-600">Subjects tick karein (jis ticked naam par click karoge, pasted Qs usi mein jayenge):</p><div id="adm-sub-checks" class="grid grid-cols-2 gap-1.5 text-[11px]"></div></div></div>`);
  }
  if ($('adm-t-batch') && !$('adm-t-pos')) $('adm-t-batch').insertAdjacentHTML('afterend', `<div class="grid grid-cols-2 gap-1.5"><input id="adm-t-pos" type="number" step="0.5" value="2" placeholder="+Marks (2)" class="border rounded-xl p-2 text-xs"><input id="adm-t-neg" type="number" step="0.05" value="0.25" placeholder="-Negative (0.25)" class="border rounded-xl p-2 text-xs"></div>`);
  if ($('adm-q-block')) { $('adm-q-block').rows = 6; $('adm-q-block').removeAttribute('maxlength'); $('adm-q-block').placeholder = "Yahan 100–500 questions ek saath paste karein (Text, Hindi/Eng, JSON, ya Answer Key — sab auto-detect hoga)..."; }
  const loadBtn = document.querySelector('button[onclick="admParseBlock()"]'); if (loadBtn) loadBtn.id = 'adm-load-q-btn';
  if ($('adm-list-tests') && !$('adm-test-filter-bar')) $('adm-list-tests').insertAdjacentHTML('beforebegin', `<div id="adm-test-filter-bar" class="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">${[['all','All'],['weekly','📅 Weekly'],['free_series','🟢 Free Series'],['paid_series','🏆 Paid Series']].map(([k,l])=>`<button onclick="admTestListFilter='${k}';renderAdmTestsList()" class="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white border text-slate-700 shrink-0">${l}</button>`).join('')}</div>`);

  function updateLoadBtnText() { if ($('adm-load-q-btn')) $('adm-load-q-btn').innerText = `📥 Load Questions → [${activeBuildSec}]`; }
  window.setActiveBuildSec = function(s) { activeBuildSec = s; renderSubCheckboxes(); updateLoadBtnText(); };
  window.applyExamPreset = function(ex) { selectedMultiSubs = [...(EXAM_PRESETS[ex] || EXAM_PRESETS["SSC CGL"])]; activeBuildSec = selectedMultiSubs[0]; if ($('adm-t-exam') && [...$('adm-t-exam').options].some(o=>o.value===ex)) $('adm-t-exam').value = ex; renderSubCheckboxes(); updateLoadBtnText(); };
  window.toggleMultiSub = function(sub, checked) { if (checked) { if (!selectedMultiSubs.includes(sub)) selectedMultiSubs.push(sub); activeBuildSec = sub; } else { selectedMultiSubs = selectedMultiSubs.filter(s => s !== sub); if (!selectedMultiSubs.length) selectedMultiSubs = [ALL_MOCK_SUBJECTS[0]]; if (!selectedMultiSubs.includes(activeBuildSec)) activeBuildSec = selectedMultiSubs[0]; } renderSubCheckboxes(); updateLoadBtnText(); };
  function renderSubCheckboxes() {
    const box = $('adm-sub-checks'); if (!box) return;
    box.innerHTML = ALL_MOCK_SUBJECTS.map(s => { const ck = selectedMultiSubs.includes(s), active = ck && s === activeBuildSec, cnt = admTempQs.filter(q => (q.section || 'General') === s).length; return `<div class="flex items-center gap-1.5 bg-white px-2 py-1.5 rounded-lg border ${active?'border-2 border-[#3b5bdb] bg-indigo-50 font-extrabold text-[#1a2e8a]':(ck?'border-emerald-500 bg-emerald-50 font-bold text-emerald-900':'border-slate-200 text-slate-600')}"><input type="checkbox" ${ck?'checked':''} onchange="toggleMultiSub('${escJs(s)}',this.checked)" class="accent-emerald-600 shrink-0"><span onclick="setActiveBuildSec('${escJs(s)}')" class="truncate flex-1 cursor-pointer">${esc(s)}${cnt?` (${cnt})`:''}</span></div>`; }).join('');
    updateLoadBtnText();
  }
  window.toggleQuizModeUI = function() { const isSub = $('adm-t-mode') && $('adm-t-mode').value === 'subject'; if ($('adm-single-sub-box')) $('adm-single-sub-box').classList.toggle('hidden', !isSub); if ($('adm-multi-sub-box')) $('adm-multi-sub-box').classList.toggle('hidden', isSub); activeBuildSec = isSub ? ($('adm-t-subject')?.value || ALL_MOCK_SUBJECTS[0]) : (selectedMultiSubs[0] || ALL_MOCK_SUBJECTS[0]); renderSubCheckboxes(); updateLoadBtnText(); };
  renderSubCheckboxes(); toggleQuizModeUI(); syncDestFolders();

  function smartResolveAns(ra, opts) {
    if (ra === null || ra === undefined || ra === '') return null;
    const lm = { a:0, b:1, c:2, d:3, 'अ':0, 'ब':1, 'स':2, 'द':3, 'क':0, 'ख':1, 'ग':2, 'घ':3 };
    let c = String(ra).replace(/[*_`~✅✔☑✓👉⭐•]/g, ' ').trim();
    c = c.replace(/^(?:ans(?:wer)?|correct(?:\s*answer|\s*option)?|right(?:\s*answer)?|sahi\s*uttar|सही\s*उत्तर|उत्तर|option|opt|is|है|हैं)\s*[:\-=\.\s]*/gi, '').trim();
    c = c.replace(/^[\(\[\{\s]+/, '').replace(/[\)\]\}\.\s]+$/, '').trim();
    const lw = c.toLowerCase();
    if (lm.hasOwnProperty(lw)) return lm[lw];
    const mLet = c.match(/^([a-dA-Dअ-दक-घ])(?:[\)\.\:\-\s]|$)/);
    if (mLet && lm.hasOwnProperty(mLet[1].toLowerCase())) return lm[mLet[1].toLowerCase()];
    const cleanOpts = (opts || []).map(o => String(o || '').replace(/[*_`~✅✔☑✓]/g, '').trim().toLowerCase());
    const exactIdx = cleanOpts.findIndex(o => o && o === lw); if (exactIdx >= 0) return exactIdx;
    const mNum = c.match(/^([0-4])$/); if (mNum) { const n = parseInt(mNum[1]); return n === 0 ? 0 : n - 1; }
    const partIdx = cleanOpts.findIndex(o => o && lw.length >= 2 && (o.includes(lw) || lw.includes(o)));
    return partIdx >= 0 ? partIdx : null;
  }

  window.renderAdmQPreview = function() {
    $('adm-q-count').innerText = admTempQs.length; renderSubCheckboxes();
    const slice = showAllPreviewQs ? admTempQs : admTempQs.slice(0, 25);
    let html = slice.map((q, idx) => `<div class="bg-slate-50 border rounded-xl p-2 text-[11px] space-y-1"><div class="flex justify-between gap-1"><div><span class="inline-block text-[9px] bg-indigo-100 text-indigo-800 font-bold px-1.5 py-0.5 rounded mr-1">${esc(q.section||'General')}</span><b>Q${idx+1}. ${esc(q.q_en)}</b></div><button onclick="admTempQs.splice(${idx},1);renderAdmQPreview()" class="text-red-600 font-bold shrink-0">X</button></div><div class="grid grid-cols-2 gap-1">${(q.opts_en||[]).map((o,oi)=>`<button onclick="admTempQs[${idx}].ans=${oi};renderAdmQPreview()" class="text-left px-2 py-1 rounded border ${Number(q.ans)===oi?'bg-emerald-600 text-white font-bold':'bg-white'}">${String.fromCharCode(65+oi)}) ${esc(o)}</button>`).join('')}</div></div>`).join('');
    if (!showAllPreviewQs && admTempQs.length > 25) html += `<button onclick="showAllPreviewQs=true;renderAdmQPreview()" class="w-full py-2 bg-indigo-50 border border-indigo-200 rounded-xl text-xs font-bold text-[#2740a8]">👇 Show All ${admTempQs.length} Questions</button>`;
    $('adm-q-preview').innerHTML = html;
  };window.admParseBlock = function() {
    let raw = ($('adm-q-block') ? $('adm-q-block').value : '').replace(/\r\n?/g, '\n').trim();
    if (!raw) return alert("Questions paste karein!");
    const targetSec = ($('adm-t-mode')?.value === 'subject') ? ($('adm-t-subject')?.value || activeBuildSec) : activeBuildSec;
    let parsed = [];
    const lm = { a:0, b:1, c:2, d:3, '1':0, '2':1, '3':2, '4':3, 'अ':0, 'ब':1, 'स':2, 'द':3, 'क':0, 'ख':1, 'ग':2, 'घ':3 };
    try {
      const jsonMatch = raw.match(/\[[\s\S]*\]/);
      if (jsonMatch && /^\s*(?:```(?:json)?\s*)?\[/.test(raw)) {
        const arr = JSON.parse(jsonMatch[0]);
        const nums = arr.map(it => it.ans ?? it.answer ?? it.correct ?? it.correct_answer ?? it.correctAnswer ?? it.right ?? it.rightAnswer ?? it.correctOption).filter(v => typeof v === 'number');
        const isOneBased = nums.length > 0 && !nums.includes(0) && nums.includes(4);
        arr.forEach(it => {
          const opts = (it.opts_en || it.options || it.opts || it.choices || [it.a??it.A??it.optA??it.option1, it.b??it.B??it.optB??it.option2, it.c??it.C??it.optC??it.option3, it.d??it.D??it.optD??it.option4]).slice(0,4).map(v => String(v || '').trim());
          const qText = String(it.q_en || it.q || it.question || it.ques || '').trim(), qHi = String(it.q_hi || it.question_hi || it.hindi || '').trim();
          const ra = it.ans ?? it.answer ?? it.correct ?? it.correct_answer ?? it.correctAnswer ?? it.right ?? it.rightAnswer ?? it.correctOption ?? it.key;
          let ansIdx = 0;
          if (typeof ra === 'number') ansIdx = Math.min(3, Math.max(0, isOneBased ? ra - 1 : ra));
          else { const r = smartResolveAns(ra, opts); if (r !== null) ansIdx = r; }
          if (qText && opts.filter(Boolean).length === 4) parsed.push({ q_en: qText, q_hi: qHi, opts_en: opts, ans: ansIdx, section: it.section || targetSec });
        });
      } else {
        const nonEmpty = raw.split('\n').map(l => l.trim()).filter(Boolean), pipeLines = nonEmpty.filter(l => (l.match(/\|/g) || []).length >= 5);
        if (pipeLines.length >= Math.max(2, nonEmpty.length * 0.5)) {
          pipeLines.forEach(l => { const x = l.split('|').map(v => v.trim()), opts = [x[1], x[2], x[3], x[4]], r = smartResolveAns(x[5], opts); if (x[0] && opts.every(Boolean)) parsed.push({ q_en: x[0], q_hi: '', opts_en: opts, ans: r !== null ? r : 0, section: targetSec }); });
        } else {
          raw = raw.replace(/[ \t]+(?=(?:\([A-Da-d]\)|[A-Da-d][\.\)]\s|(?:Ans(?:wer)?|Correct(?:\s*Answer)?|Right\s*Answer|Sahi\s*Uttar|सही\s*उत्तर|उत्तर)\s*[:\-=\.]))/gi, '\n');
          let cur = null;
          const flush = () => { if (cur && cur.q_en && cur.opts_en.filter(Boolean).length === 4) parsed.push({ q_en: cur.q_en, q_hi: cur.q_hi || '', opts_en: cur.opts_en, ans: cur.ans !== null ? cur.ans : 0, section: targetSec }); cur = null; };
          const tickRx = /(\s*(?:✅|✔|☑|✓|\((?:correct|right|ans|सही|उत्तर)\)|\[(?:correct|right|ans)\]))\s*$/i;
          raw.split('\n').map(l => l.trim()).filter(Boolean).forEach(ln => {
            const hasBoldWrap = /^\*\*[^*]+\*\*$/.test(ln);
            const cl = ln.replace(/^[\s✅✔☑✓👉⭐•\-\–—]+/, '').replace(/\*\*/g, '').replace(/__/g, '').trim();
            if (!cl || /^answer\s*key\s*:?$/i.test(cl)) return;
            const keyMatches = [...cl.matchAll(/(\d+)\s*[\.\-\):]\s*\(?([A-Da-dअ-दक-घ])\)?(?=[\s,;]|$)/g)];
            if (keyMatches.length >= 1 && cl.replace(/(\d+)\s*[\.\-\):]\s*\(?([A-Da-dअ-दक-घ])\)?[\s,;]*/g, '').trim() === '') {
              flush(); keyMatches.forEach(m => { const idx = parseInt(m[1]) - 1, av = lm[m[2].toLowerCase()]; if (parsed[idx] && av !== undefined) parsed[idx].ans = av; }); return;
            }
            const am = cl.match(/^(?:[\[\(])?(?:Ans(?:wer)?|Correct(?:\s*Answer|\s*Option)?|Right\s*Answer|Sahi\s*Uttar|सही\s*उत्तर|उत्तर)\s*(?:is|है|हैं)?\s*[:\-=\.\s]+(.+?)[\]\)]?$/i);
            const om = cl.match(/^\(?([A-Da-dअ-दक-घ])\)?[\.\)\:\-]\s*(.+)/);
            const omNum = (!om && cur && cur.opts_en.length < 4) ? cl.match(/^\(([1-4])\)\s*(.+)/) : null;
            const qm = cl.match(/^(?:Q(?:ues(?:tion)?)?\.?\s*\d+|प्रश्न\s*\d+|\d+)\s*[\.\)\:\-]\s*(.+)/i);
            if (am && cur) { const r = smartResolveAns(am[1], cur.opts_en); if (r !== null) cur.ans = r; if (cur.opts_en.filter(Boolean).length === 4) flush(); }
            else if ((om || omNum) && cur) { const m = om || omNum, oi = lm[m[1].toLowerCase()]; let ot = m[2].trim(); if (tickRx.test(ln) || tickRx.test(ot) || hasBoldWrap) { cur.ans = oi; ot = ot.replace(tickRx, '').trim(); } cur.opts_en[oi] = ot; }
            else if (qm && !(cur && cur.opts_en.length > 0 && cur.opts_en.length < 4 && parseInt(cl) <= 4)) { flush(); cur = { q_en: qm[1].trim(), q_hi: '', opts_en: [], ans: null }; }
            else if (cur && cur.opts_en.length === 0) { if (/[\u0900-\u097F]/.test(cl) && !/[\u0900-\u097F]/.test(cur.q_en)) cur.q_hi = (cur.q_hi ? cur.q_hi + ' ' : '') + cl; else cur.q_en += ' ' + cl; }
          });
          flush();
        }
      }
    } catch (e) { return alert("❌ Parse Error: " + e.message); }
    if (!parsed.length) return alert("❌ Questions parse nahi hue! Format check karein (Q1. ... A) ... B) ... C) ... D) ... Ans: B).");
    admTempQs = admTempQs.concat(parsed); $('adm-q-block').value = ''; showAllPreviewQs = false; renderAdmQPreview();
    const dist = [0, 0, 0, 0]; parsed.forEach(q => dist[Number(q.ans) || 0]++);
    alert(`✅ ${parsed.length} Questions "${targetSec}" mein Load Ho Gaye!\n\nAnswers Detected:\nA: ${dist[0]} | B: ${dist[1]} | C: ${dist[2]} | D: ${dist[3]}`);
  };

  window.admEditTest = function(id) { const d = liveTests.find(x => x.id === id); if (!d) return; editIds.test = id; $('adm-t-title').value = d.title||''; if ($('adm-t-dest')) { $('adm-t-dest').value = getTestDest(d); syncDestFolders(); } $('adm-t-exam').value = d.exam||'All'; $('adm-t-mins').value = d.mins||60; $('adm-t-batch').value = d.batchId||'FREE'; if ($('adm-t-mode')) $('adm-t-mode').value = d.testMode||'full'; if ($('adm-t-subject') && d.subject) $('adm-t-subject').value = d.subject; const fs = [...new Set((d.questions||[]).map(q => q.section).filter(Boolean))]; if (d.testMode !== 'subject' && fs.length) selectedMultiSubs = fs; if ($('adm-t-pos')) $('adm-t-pos').value = d.posMarks ?? 2; if ($('adm-t-neg')) $('adm-t-neg').value = d.negMarks ?? 0.25; admTempQs = JSON.parse(JSON.stringify(d.questions||[])); renderSubCheckboxes(); toggleQuizModeUI(); renderAdmQPreview(); $('adm-t-head').innerText = 'Edit Quiz'; $('adm-t-btn').innerText = 'Update Quiz'; $('adm-t-cancel').classList.remove('hidden'); $('adm-scroll').scrollTop = 0; };
  window.admPublishTest = async function() { const t = V('adm-t-title'); if (!t || !admTempQs.length) return alert("Title aur questions daalein!"); try { const dest = $('adm-t-dest') ? $('adm-t-dest').value : 'weekly', tagMap = { weekly: 'Free Weekly Test', free_series: 'Free Test Series', paid_series: 'Paid Test Series', batch: 'Paid Test Series' }, mode = $('adm-t-mode') ? $('adm-t-mode').value : 'full', sub = mode === 'subject' ? ($('adm-t-subject')?.value || activeBuildSec) : '', qsFinal = mode === 'subject' ? admTempQs.map(q => ({...q, section: sub})) : admTempQs; const data = { title:t, dest, tag:tagMap[dest]||'Free Test Series', exam:$('adm-t-exam').value, mins:parseInt($('adm-t-mins').value)||60, batchId:$('adm-t-batch').value, testMode:mode, subject:sub, posMarks:parseFloat($('adm-t-pos')?.value)||2, negMarks:parseFloat($('adm-t-neg')?.value)||0.25, questions:qsFinal }; if (editIds.test) { await db.collection('tests').doc(editIds.test).update(data); cancelEdit('test'); alert("✅ Quiz Updated!"); } else { data.createdAt = Date.now(); await db.collection('tests').add(data); await autoNotify("NEW TEST", `${t} added!`); cancelEdit('test'); alert("✅ Quiz Published!"); } } catch (e) { alert("❌ " + e.message); } };
  window.renderAdmTestsList = function() { const box = $('adm-list-tests'); if (!box) return; const list = admTestListFilter === 'all' ? liveTests : liveTests.filter(t => getTestDest(t) === admTestListFilter), badge = { weekly: '📅 WEEKLY', free_series: '🟢 FREE SERIES', paid_series: '🏆 PAID SERIES', batch: '📚 BATCH' }; box.innerHTML = list.map(d => `<div class="bg-white p-2 rounded-xl border flex justify-between items-center gap-1"><div class="min-w-0"><span class="text-[9px] font-extrabold bg-slate-100 px-1.5 py-0.5 rounded">${badge[getTestDest(d)]}</span> ${d.testMode==='subject'&&d.subject?`<span class="text-[9px] font-bold bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded">${esc(d.subject)}</span>`:''}<p class="font-bold truncate mt-0.5">${esc(d.title)} (${(d.questions||[]).length} Qs)</p></div><div class="flex gap-2 shrink-0"><button onclick="admEditTest('${d.id}')" class="text-[#2740a8] font-bold">Edit</button><button onclick="admDel('tests','${d.id}')" class="text-red-600 font-bold">Del</button></div></div>`).join('') || '<p class="text-slate-400">Koi test nahi hai.</p>'; };
  db.collection('tests').onSnapshot(() => { if ($('adm-list-tests')) renderAdmTestsList(); }, () => {});

  window.admToggleSeriesType = async function(id) { const s = liveBatches.find(x => x.id === id); if (!s) return; const c = prompt(`"${s.title}" kis folder mein dikhe?\n1 = 📅 Free Weekly Test\n2 = 🟢 Free Test Series\n3 = 🏆 Paid Test Series`, isWeeklyFolder(s) ? '1' : (Number(s.price)>0 ? '3' : '2')); if (c === '1') await db.collection('batches').doc(id).update({ seriesType: 'weekly', price: 0 }); else if (c === '2') await db.collection('batches').doc(id).update({ seriesType: 'free', price: 0 }); else if (c === '3') { const p = parseInt(prompt("Paid Price ₹:", s.price || 99)) || 99; await db.collection('batches').doc(id).update({ seriesType: 'paid', price: p }); } };
  window.admEditSeriesLink = async function(id) { const s = liveBatches.find(x => x.id === id); if (!s) return; const nl = prompt(`"${s.title}" ka Razorpay Payment Link daalein (https://rzp.io/...):`, s.rzpLink1 || ''); if (nl === null) return; const cleaned = nl.trim() ? cleanExternalUrl(nl) : ''; await db.collection('batches').doc(id).update({ rzpLink1: cleaned, couponCode: '', discountPrice: null }); alert(cleaned ? `✅ Link Saved:\n${cleaned}` : "✅ Link Cleared!"); };
  window.renderAdmSeries = function() { const box = $('adm-list-series'); if (!box) return; const sers = liveBatches.filter(b => b.isTestSeries); box.innerHTML = sers.length ? `<p class="font-bold text-[11px] text-cyan-800 pt-1">Test Series Folders (${sers.length}):</p>` + sers.map(s => { const b = isWeeklyFolder(s) ? '📅 WEEKLY' : (Number(s.price) > 0 ? `🏆 ₹${s.price}` : '🟢 FREE'); return `<div class="${Number(s.price)>0?'bg-amber-50 border-amber-200':'bg-emerald-50 border-emerald-200'} p-2 rounded-xl border flex justify-between items-center gap-1"><span class="truncate">${b} • <b>${esc(s.title)}</b> (${liveTests.filter(t=>t.batchId===s.id).length})</span><div class="flex gap-1 shrink-0"><button onclick="admToggleSeriesType('${s.id}')" class="bg-white border px-1.5 py-0.5 rounded font-bold text-slate-700">⇄</button><button onclick="admEditSeriesLogo('${s.id}')" class="bg-white border px-1.5 py-0.5 rounded font-bold text-indigo-700">🖼</button>${Number(s.price)>0?`<button onclick="admEditSeriesLink('${s.id}')" class="bg-white border px-1.5 py-0.5 rounded font-bold text-emerald-700">🔗</button>`:''}<button onclick="admEditSeriesPrice('${s.id}')" class="bg-white border px-1.5 py-0.5 rounded font-bold text-cyan-800">₹</button><button onclick="admDel('batches','${s.id}')" class="text-red-600 font-bold">Del</button></div></div>`; }).join('') : ''; };
  db.collection('batches').onSnapshot(() => { if (window.renderAdmSeries) window.renderAdmSeries(); }, () => {});
  window.admAddTestSeries = async function() { const t = V('adm-ts-title'), kind = $('adm-ts-kind').value, price = kind === 'paid' ? (parseInt($('adm-ts-price').value) || 0) : 0; if (!t) return alert("Naam likhein!"); const cleanRzp = kind === 'paid' && $('adm-ts-rzp') ? cleanExternalUrl(V('adm-ts-rzp')) : ''; const b = $('adm-ts-btn'); b.disabled = true; b.innerText = "Creating..."; try { const lf = $('adm-ts-logo').files[0], logo = lf ? await compressLogoImg(lf, 240) : ''; await db.collection('batches').add({ title:t, exam:$('adm-ts-exam').value, price, seriesType:kind, logo, validity:V('adm-ts-valid')||'6 Months', desc:V('adm-ts-desc'), rzpLink1:cleanRzp, couponCode:'', discountPrice:null, isTestSeries:true, createdAt:Date.now() }); ['adm-ts-title','adm-ts-valid','adm-ts-desc','adm-ts-logo'].forEach(i => { if ($(i)) $(i).value = ''; }); if ($('adm-ts-rzp')) $('adm-ts-rzp').value = ''; $('adm-ts-price').value = kind === 'paid' ? '99' : '0'; await autoNotify("NEW TEST SERIES", `${t} launched!`); alert(`✅ "${t}" Folder Ban Gaya!`); } catch (e) { alert("❌ " + e.message); } finally { b.disabled = false; b.innerText = "Create Test Series Folder"; } };
  window.admEditSeriesPrice = async function(id) { const s = liveBatches.find(x => x.id === id); if (!s) return; const np = prompt(`"${s.title}" Price ₹:`, s.price || 0); if (np !== null) { await db.collection('batches').doc(id).update({ price: Math.max(0, parseInt(np) || 0) }); alert("✅ Updated!"); } };
  window.admGrantTestSeries = async function(uid) { const sers = liveBatches.filter(b => b.isTestSeries && Number(b.price) > 0); if (!sers.length) return alert("Paid Test Series nahi hai!"); const n = parseInt(prompt("Series number:\n" + sers.map((s,i) => `${i+1}. ${s.title} (₹${s.price})`).join('\n'))); if (n && sers[n-1]) { await db.collection('users').doc(uid).update({ purchasedBatches: firebase.firestore.FieldValue.arrayUnion(sers[n-1].id) }); alert("✅ Unlocked!"); } };

  if ($('adm-sec-materials') && !$('adm-sp-title')) $('adm-sec-materials').insertAdjacentHTML('afterbegin', `<div class="bg-white p-3.5 rounded-2xl border-2 border-purple-300 space-y-2"><h4 class="font-bold text-xs text-purple-800">🔒 Upload Premium PDF (Exam Folder Wise — ₹20 / ₹50)</h4><input id="adm-sp-title" type="text" placeholder="PDF Title" class="w-full border rounded-xl p-2 text-xs"><div class="grid grid-cols-2 gap-1.5"><select id="adm-sp-exam" class="border rounded-xl p-2 text-xs font-bold text-purple-900 bg-purple-50">${EXAMS.map(x=>`<option>${x}</option>`).join('')}<option value="All">All Exams (General)</option></select><select id="adm-sp-subject" class="border rounded-xl p-2 text-xs">${SUBJECTS.map(s=>`<option>${s}</option>`).join('')}</select></div><div class="grid grid-cols-2 gap-1.5"><select id="adm-sp-cat" class="border rounded-xl p-2 text-xs"><option value="free_pdf">Premium Notes PDF</option><option value="books">Paid Book</option><option value="syllabus_pyq">Syllabus/PYQ</option></select><input id="adm-sp-price" type="number" placeholder="Price ₹ (20)" class="border rounded-xl p-2 text-xs"></div><input id="adm-sp-rzp" type="url" placeholder="Razorpay Link (Optional)" class="w-full border rounded-xl p-2 text-xs"><div class="bg-amber-50 border border-amber-200 rounded-xl p-2"><label class="block text-[11px] font-bold text-amber-900">🖼 Cover / PDF Logo Photo (Optional)</label><input id="adm-sp-thumb" type="file" accept="image/*" class="w-full text-xs mt-1"></div><div class="bg-orange-50 border border-orange-200 rounded-xl p-2"><label class="block text-[11px] font-bold text-orange-900">Direct PDF (Max 20 MB)</label><input id="adm-sp-file" type="file" accept="application/pdf" class="w-full text-xs mt-1"><p id="adm-sp-prog" class="hidden text-[11px] font-bold text-orange-700"></p></div><input id="adm-sp-url" type="url" placeholder="Ya Google Drive PDF Link" class="w-full border rounded-xl p-2 text-xs"><button id="adm-sp-btn" onclick="admAddSinglePdf()" class="w-full bg-purple-700 text-white py-2.5 rounded-xl text-xs font-bold shadow">🔒 Publish Premium PDF</button><div id="adm-list-singlepdfs" class="space-y-1.5 text-xs pt-1"></div></div>`);
  window.renderAdmSinglePdfs = function() { const box = $('adm-list-singlepdfs'); if (!box) return; const singles = livePaidPdfs.filter(x => x.isSinglePaid); box.innerHTML = singles.length ? `<p class="font-bold text-[11px] text-purple-800 pt-1">Premium PDFs (${singles.length}):</p>` + singles.map(d => `<div class="bg-purple-50 p-2 rounded-xl border border-purple-200 flex justify-between items-center gap-1"><span class="truncate">🔒 <b>₹${d.price||20}</b> • [${esc(d.exam||'All')}] ${esc(d.title)}</span><div class="flex gap-1 shrink-0"><button onclick="admTriggerEditThumb('paid_pdfs','${d.id}')" class="bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded font-bold">🖼</button>${d.thumb?`<button onclick="admRemoveThumb('paid_pdfs','${d.id}')" class="bg-slate-200 px-1.5 py-0.5 rounded font-bold">✕</button>`:''}<button onclick="admEditSinglePdfPrice('${d.id}')" class="bg-white border px-1.5 py-0.5 rounded font-bold text-purple-800">₹</button><button onclick="admDelPaidPdf('${d.id}','${d.batchId}')" class="text-red-600 font-bold">Del</button></div></div>`).join('') : ''; };
  db.collection('paid_pdfs').onSnapshot(() => { if (window.renderAdmSinglePdfs) window.renderAdmSinglePdfs(); }, () => {});
  window.admAddSinglePdf = async function() { const t = V('adm-sp-title'), price = parseInt($('adm-sp-price').value) || 20, fIn = $('adm-sp-file'), u = V('adm-sp-url'), f = fIn.files[0], tf = $('adm-sp-thumb').files[0]; if (!t || (!f && !u)) return alert("Title aur PDF daalein!"); if (f && f.size > 20*1024*1024) return alert("Max 20 MB."); const b = $('adm-sp-btn'), pr = $('adm-sp-prog'); b.disabled = true; b.innerText = "Publishing..."; try { const data = { title:t, exam:$('adm-sp-exam')?$('adm-sp-exam').value:'All', category:$('adm-sp-cat').value, subject:$('adm-sp-subject').value, price, isSinglePaid:true, rzpLink:cleanExternalUrl(V('adm-sp-rzp')), hasEmbeddedPdf:!!f, createdAt:Date.now() }; if (tf) data.thumb = await compressImg(tf, 600); const ref = await db.collection('paid_pdfs').add(data), vbid = 'PDF_' + ref.id; await db.collection('paid_pdfs').doc(ref.id).update({ batchId: vbid }); if (f) { const ch = await readPdfChunks(f, pr); for (let i = 0; i < ch.length; i += 4) { pr.innerText = `Uploading ${Math.min(i+4,ch.length)}/${ch.length}...`; await Promise.all(ch.slice(i,i+4).map((dt,k) => db.collection('batches').doc(vbid).collection('paid_pdf_chunks').add({materialId:ref.id,index:i+k,data:dt}))); } } else await db.collection('paid_pdf_links').doc(ref.id).set({ batchId: vbid, url: u }); pr.classList.add('hidden'); ['adm-sp-title','adm-sp-price','adm-sp-rzp','adm-sp-url','adm-sp-file','adm-sp-thumb'].forEach(i => $(i).value = ''); await autoNotify("NEW PREMIUM PDF", `${t} (${data.exam}) ₹${price} launched!`); alert(`✅ Premium PDF Live!`); } catch (e) { alert("❌ " + e.message); } finally { b.disabled = false; b.innerText = "🔒 Publish Premium PDF"; } };
  window.admEditSinglePdfPrice = async function(id) { const d = livePaidPdfs.find(x => x.id === id); if (!d) return; const np = prompt("Price ₹:", d.price || 20); if (np !== null) { await db.collection('paid_pdfs').doc(id).update({ price: Math.max(0, parseInt(np) || 0) }); alert("✅ Updated!"); } };
  window.admToggleLockFreePdf = async function(id) { const d = liveFreePdfs.find(x => x.id === id); if (!d) return; const np = prompt(`"${d.title}" Lock Price ₹ (0 = Free):`, d.price || 20); if (np === null) return; const val = Math.max(0, parseInt(np) || 0); await db.collection('free_pdfs').doc(id).update({ locked: val > 0, price: val }); alert(val > 0 ? `🔒 ₹${val} Lock!` : "🟢 Free!"); };
  window.admGrantSinglePdf = async function(uid) { const allLocked = [...livePaidPdfs.filter(x => x.isSinglePaid).map(x => ({id:x.id,title:x.title,price:x.price||20})), ...liveFreePdfs.filter(x => x.locked).map(x => ({id:x.id,title:x.title,price:x.price||20}))]; if (!allLocked.length) return alert("Koi Locked PDF nahi!"); const n = parseInt(prompt("PDF number:\n" + allLocked.map((p,i) => `${i+1}. ${p.title} (₹${p.price})`).join('\n'))); if (n && allLocked[n-1]) { await db.collection('users').doc(uid).update({ purchasedBatches: firebase.firestore.FieldValue.arrayUnion('PDF_' + allLocked[n-1].id) }); alert("✅ Unlocked!"); } };

  const _origAdmStart = window.startAdminListeners;
  window.startAdminListeners = function() {
    _origAdmStart(); refreshLogoPreview(); syncDestFolders(); renderAdmTestsList();
    if (window.renderAdmSinglePdfs) window.renderAdmSinglePdfs();
    if (window.renderAdmSeries) window.renderAdmSeries();
    adminUnsubs.push(db.collection('batches').onSnapshot(s => { $('adm-list-batches').innerHTML = s.docs.filter(d => !d.data().isTestSeries).map(doc => { const id = doc.id, d = doc.data(); return `<div class="bg-white p-2 rounded-xl border flex justify-between items-center gap-1"><div><b>${d.title} (₹${d.price})</b>${d.couponCode?`<br><span class="text-[10px] text-emerald-700 font-bold">🎟 Code: ${d.couponCode} → ₹${d.discountPrice}</span>`:''}</div><div class="flex gap-2 shrink-0"><button onclick="admEditBatch('${id}')" class="text-[#2740a8] font-bold">Edit</button><button onclick="admDel('batches','${id}')" class="text-red-600 font-bold">Del</button></div></div>`; }).join(''); }));
    adminUnsubs.push(db.collection('free_pdfs').onSnapshot(s => { $('adm-list-freepdfs').innerHTML = s.docs.map(doc => { const id = doc.id, d = doc.data(); return `<div class="bg-white p-2 rounded-xl border flex justify-between items-center gap-1"><span class="truncate">${d.locked?`🔒 ₹${d.price||20}`:'🟢'} ${d.title}</span><div class="flex gap-1 shrink-0"><button onclick="admToggleLockFreePdf('${id}')" class="bg-orange-100 text-orange-800 px-1.5 py-0.5 rounded font-bold">🔒 ₹</button><button onclick="admEditFreePdf('${id}')" class="text-[#2740a8] font-bold">Edit</button><button onclick="admTriggerEditThumb('free_pdfs','${id}')" class="bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded font-bold">🖼</button>${d.thumb?`<button onclick="admRemoveThumb('free_pdfs','${id}')" class="bg-slate-200 px-1.5 py-0.5 rounded font-bold">✕</button>`:''}<button onclick="admDelFreePdf('${id}')" class="text-red-600 font-bold">Del</button></div></div>`; }).join(''); }));
    adminUnsubs.push(db.collection('users').onSnapshot(s => { $('adm-list-users').innerHTML = s.docs.map(doc => { const id = doc.id, d = doc.data(); return `<div class="p-2 border rounded-xl flex justify-between items-center gap-1"><div><b>${d.name}</b> (${d.phone||''})<br><span class="text-slate-500">${d.email}</span></div><div class="flex gap-1 shrink-0"><button onclick="admGrantBatch('${id}')" class="bg-emerald-600 text-white px-1.5 py-1 rounded font-bold">+Batch</button><button onclick="admGrantTestSeries('${id}')" class="bg-cyan-600 text-white px-1.5 py-1 rounded font-bold">+Series</button><button onclick="admGrantSinglePdf('${id}')" class="bg-orange-500 text-white px-1.5 py-1 rounded font-bold">+PDF</button></div></div>`; }).join(''); }));
    adminUnsubs.push(db.collection('doubts').onSnapshot(s => { $('adm-list-doubts').innerHTML = s.docs.map(doc => { const id = doc.id, d = doc.data(); return `<div class="p-2 border rounded-xl space-y-1"><div><b>${d.userName}:</b> ${d.question}</div>${d.reply?`<p class="text-emerald-700">${d.reply}</p>`:`<div class="flex gap-1.5"><button onclick="admReplyDoubt('${id}')" class="bg-violet-600 text-white px-2 py-0.5 rounded font-bold">Reply</button><button onclick='admAiDraftDoubt("${id}", ${JSON.stringify(d.question||"")})' class="bg-indigo-600 text-white px-2 py-0.5 rounded font-bold">✨ AI Draft</button></div>`}</div>`; }).join(''); }));
  };
  if ($('adm-cfg-apk') && !$('adm-off-upd-btn')) $('adm-cfg-apk').insertAdjacentHTML('afterend', `<button id="adm-off-upd-btn" onclick="admDisableUpdatePopup()" class="w-full bg-slate-200 text-slate-800 py-2 rounded-xl text-xs font-bold mt-1">❌ Turn OFF Update Popup</button>`);
  window.admDisableUpdatePopup = async function() { try { await db.collection('app_config').doc('main').set({ latestApkVer: 0, forceUpdate: false }, { merge: true }); if ($('updateModal')) $('updateModal').classList.add('hidden'); alert("✅ Popup Band!"); } catch (e) { alert("❌ " + e.message); } };

  async function askGemini(prompt) { const r = await callApi({ action: "ai", prompt: prompt.slice(0, 3800) }); if (!r || !r.ok) throw new Error((r && r.msg) || "AI error"); return (r.text || "").trim(); }
  if ($('adm-b-desc') && !$('adm-b-ai-btn')) $('adm-b-desc').insertAdjacentHTML('beforebegin', `<button id="adm-b-ai-btn" onclick="admAiBatchDesc()" class="w-full bg-indigo-50 border border-indigo-200 text-indigo-800 py-1.5 rounded-xl text-[11px] font-bold">✨ AI se Course Description Likhwao</button>`);
  if ($('adm-a-msg') && !$('adm-a-ai-btn')) $('adm-a-msg').insertAdjacentHTML('beforebegin', `<button id="adm-a-ai-btn" onclick="admAiAlertMsg()" class="w-full bg-indigo-50 border border-indigo-200 text-indigo-800 py-1.5 rounded-xl text-[11px] font-bold">✨ AI se Alert Message Likhwao</button>`);
  if ($('doubt-input') && !$('ai-doubt-btn')) $('doubt-input').insertAdjacentHTML('afterend', `<button id="ai-doubt-btn" onclick="askAiDoubt()" class="w-full bg-gradient-to-r from-purple-600 to-indigo-600 text-white py-2.5 rounded-xl text-xs font-bold shadow">🤖 Ask AI Tutor (2 Sec Solution)</button><div id="ai-doubt-ans" class="hidden bg-indigo-50 border border-indigo-200 rounded-xl p-3 text-xs text-slate-800 whitespace-pre-line max-h-56 overflow-y-auto"></div>`);
  window.admAiBatchDesc = async function() { const b = $('adm-b-ai-btn'); b.disabled = true; try { $('adm-b-desc').value = await askGemini(`Write 4 short Hinglish bullets for SSC batch "${V('adm-b-title')||'Target Batch'}" (${$('adm-b-exam').value}, Rs ${V('adm-b-price')||199}).`); } catch(e){alert(e.message);} finally{b.disabled=false;} };
  window.admAiAlertMsg = async function() { const b = $('adm-a-ai-btn'); b.disabled = true; try { $('adm-a-msg').value = (await askGemini(`Write 1 exciting 1-line Hinglish notification for SSC app tag "${V('adm-a-title')||'UPDATE'}".`)).replace(/^["']|["']$/g,''); } catch(e){alert(e.message);} finally{b.disabled=false;} };
  window.admAiDraftDoubt = async function(id, q) { try { const r = await askGemini(`SSC teacher solution in Hinglish: "${q}"`), e = prompt("AI Reply:", r); if (e) await db.collection('doubts').doc(id).update({reply:e,status:'resolved'}); } catch(err){alert(err.message);} };
  window.askAiDoubt = async function() { const q = V('doubt-input'); if (!q) return alert("Sawaal likhein!"); const b = $('ai-doubt-btn'), out = $('ai-doubt-ans'); b.disabled = true; out.classList.remove('hidden'); out.innerText = "Soch raha hoon... ⏳"; try { out.innerText = await askGemini(`SSC ${$('doubt-subject').value} tutor solution in Hinglish with trick:\n${q}`); } catch(e){out.innerText="❌ "+e.message;} finally{b.disabled=false;} };
})();// === FIX: NO QR IN PAID SERIES + NO BOOKS TAB IN COURSE + MULTI-SECTION AUTO-SPLIT + EXACT ANSWER PARSER ===
  const _origBuyNoQr = window.buyBatchRazorpay;
  window.buyBatchRazorpay = function(id) {
    const b = liveBatches.find(x => x.id === id);
    if (b && b.isTestSeries) {
      activeBuyBatchId = id;
      if ($('rzp-coupon-box')) $('rzp-coupon-box').classList.add('hidden');
      if ($('rzp-coupon-msg')) $('rzp-coupon-msg').classList.add('hidden');
      const price = Number(b.price || 0);
      $('rzp-batch-title').innerText = `🏆 ${b.title}`;
      $('rzp-batch-price').innerHTML = `₹${price}`;
      const rzp = cleanExternalUrl(b.rzpLink1 || appConfig.rzpLink1 || '');
      $('rzp-options-body').innerHTML = rzp
        ? `<button onclick="openExternalUrl('${escJs(rzp)}')" class="w-full bg-[#3b5bdb] text-white py-3.5 rounded-xl text-sm font-extrabold shadow-lg">💳 Pay ₹${price} via Razorpay</button><p class="text-[11px] text-slate-500 text-center pt-1">Payment complete hone ke baad screenshot Support par bhej dein — Test Series turant unlock ho jayegi.</p>`
        : `<div class="p-3 bg-slate-50 border rounded-xl text-xs text-slate-500">Admin ne abhi Razorpay Payment Link add nahi kiya hai.</div>`;
      openPushModal('rzpModal');
      return;
    }
    _origBuyNoQr(id);
  };

  const _origCourseModalNoBooks = window.openCourseModal;
  window.openCourseModal = function(id, tab = 'details', upd = false) {
    _origCourseModalNoBooks(id, tab === 'books' ? 'details' : tab, upd);
    document.querySelectorAll('#cm-tabs button').forEach(btn => { if (btn.textContent.trim().toLowerCase() === 'books') btn.remove(); });
  };

  if ($('adm-q-preview') && !$('adm-split-bar')) {
    $('adm-q-preview').insertAdjacentHTML('beforebegin', `<div id="adm-split-bar" class="bg-amber-50 border border-amber-200 rounded-xl p-2 space-y-1.5"><p class="text-[10px] font-extrabold text-amber-900">✂️ 100 Qs ko Subject Sections Mein Baantein (1-Click):</p><div class="flex flex-wrap gap-1"><button type="button" onclick="autoSplitMock('dp')" class="px-2 py-1 rounded-lg bg-white border border-amber-300 text-[10px] font-bold text-amber-900">Delhi Police (50-25-15-10)</button><button type="button" onclick="autoSplitMock('ssc')" class="px-2 py-1 rounded-lg bg-white border border-amber-300 text-[10px] font-bold text-amber-900">SSC CGL/CHSL (25×4)</button><button type="button" onclick="autoSplitMock('gd')" class="px-2 py-1 rounded-lg bg-white border border-amber-300 text-[10px] font-bold text-amber-900">SSC GD (20×4)</button><button type="button" onclick="autoSplitMock('custom')" class="px-2 py-1 rounded-lg bg-[#2740a8] text-white text-[10px] font-bold">⚙ Custom Split</button></div></div>`);
  }

  window.autoSplitMock = function(type) {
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
    plan.forEach(([secName, count]) => {
      for (let k = 0; k < count && idx < admTempQs.length; k++, idx++) admTempQs[idx].section = secName;
    });
    if (idx < admTempQs.length) { const lastSec = plan[plan.length - 1][0]; while (idx < admTempQs.length) admTempQs[idx++].section = lastSec; }
    selectedMultiSubs = [...new Set(admTempQs.map(q => q.section))];
    renderAdmQPreview();
    alert("✅ Sections Auto-Split Ho Gaye!\n" + plan.map(([n,c]) => `• ${n}: ${admTempQs.filter(q=>q.section===n).length} Qs`).join('\n'));
  };

  function detectHeadingSec(cl) {
    if (!cl || cl.length > 65 || /\?$/.test(cl)) return null;
    if (/^(?:Q\.?\s*\d+|प्रश्न\s*\d+|\d+[\.\)\:]|\(?[A-Da-d]\)?[\.\)\:]|Ans|Answer|Correct|उत्तर|सही)/i.test(cl)) return null;
    const low = cl.toLowerCase().replace(/[#=\-*_:\[\]()]/g, ' ').trim();
    const isExplicit = /^(?:section|part|subject|विषय|खण्ड|भाग)\b/i.test(low) || /^[#=\-]{2,}/.test(cl);
    const map = [
      [/\b(?:gk|g\.k\.|gs|g\.s\.|general\s*knowledge|general\s*awareness|general\s*studies)\b|सामान्य\s*ज्ञान|सामान्य\s*अध्ययन/, "GS (General Studies)"],
      [/\b(?:math|maths|mathematics|numerical|quant|quantitative|arithmetic)\b|गणित|संख्यात्मक/, "Mathematics (Maths)"],
      [/\b(?:reason|reasoning|intelligence|mental\s*ability)\b|तर्कशक्ति|रीजनिंग/, "Reasoning"],
      [/\b(?:computer|ms\s*excel|ms\s*word)\b|कंप्यूटर/, "Computer"],
      [/\b(?:english|comprehension)\b|अंग्रेजी/, "English"],
      [/\b(?:hindi)\b|हिंदी|हिन्दी/, "Hindi"],
      [/\b(?:general\s*science|science)\b|विज्ञान/, "General Science"],
      [/\b(?:current\s*affairs)\b|करंट\s*अफेयर्स/, "Current Affairs"]
    ];
    for (const [rx, label] of map) { if (rx.test(low) && (isExplicit || low.length <= 42)) return label; }
    return null;
  }

  function ultraResolveAns(ra, opts) {
    if (ra === null || ra === undefined || ra === '') return null;
    const lm = { a:0, b:1, c:2, d:3, 'अ':0, 'ब':1, 'स':2, 'द':3, 'क':0, 'ख':1, 'ग':2, 'घ':3 };
    let c = String(ra).replace(/[*_`~✅✔☑✓👉⭐•]/g, ' ').trim();
    c = c.replace(/^(?:ans(?:wer)?|correct(?:\s*answer|\s*option)?|right(?:\s*answer)?|key|sol(?:ution)?|sahi\s*uttar|sahi\s*jawab|सही\s*उत्तर|सही\s*जवाब|उत्तर|जवाब|विकल्प|option|opt|is|है|हैं)\s*[:\-–—=>→\.\s]*/gi, '').trim();
    c = c.replace(/^[\(\[\{\s]+/, '').replace(/[\)\]\}\.\s]+$/, '').trim();
    const lw = c.toLowerCase();
    if (lm.hasOwnProperty(lw)) return lm[lw];
    const mLet = c.match(/^([a-dA-Dअकबखसगदघ])(?:[\)\.\:\-–—\s]|$)/);
    if (mLet && lm.hasOwnProperty(mLet[1].toLowerCase())) return lm[mLet[1].toLowerCase()];
    const cleanOpts = (opts || []).map(o => String(o || '').replace(/[*_`~✅✔☑✓]/g, '').trim().toLowerCase());
    const exactIdx = cleanOpts.findIndex(o => o && o === lw); if (exactIdx >= 0) return exactIdx;
    const mNum = c.match(/^([0-4])$/); if (mNum) { const n = parseInt(mNum[1]); return n === 0 ? 0 : n - 1; }
    const partIdx = cleanOpts.findIndex(o => o && lw.length >= 2 && (o.includes(lw) || lw.includes(o)));
    return partIdx >= 0 ? partIdx : null;
  }

  window.admParseBlock = function() {
    let raw = ($('adm-q-block') ? $('adm-q-block').value : '').replace(/\r\n?/g, '\n').trim();
    if (!raw) return alert("Questions paste karein!");
    const isSingle = $('adm-t-mode')?.value === 'subject';
    let curSec = isSingle ? ($('adm-t-subject')?.value || activeBuildSec) : activeBuildSec;
    let parsed = [];
    const lm = { a:0, b:1, c:2, d:3, '1':0, '2':1, '3':2, '4':3, 'अ':0, 'ब':1, 'स':2, 'द':3, 'क':0, 'ख':1, 'ग':2, 'घ':3 };

    try {
      const jsonMatch = raw.match(/\[[\s\S]*\]/);
      if (jsonMatch && /^\s*(?:```(?:json)?\s*)?\[/.test(raw)) {
        const arr = JSON.parse(jsonMatch[0]);
        const nums = arr.map(it => it.ans ?? it.answer ?? it.correct ?? it.correct_answer ?? it.correctAnswer ?? it.right ?? it.rightAnswer ?? it.correctOption).filter(v => typeof v === 'number');
        const isOneBased = nums.length > 0 && !nums.includes(0) && nums.includes(4);
        arr.forEach(it => {
          const opts = (it.opts_en || it.options || it.opts || it.choices || [it.a??it.A??it.optA??it.option1, it.b??it.B??it.optB??it.option2, it.c??it.C??it.optC??it.option3, it.d??it.D??it.optD??it.option4]).slice(0,4).map(v => String(v || '').trim());
          const qText = String(it.q_en || it.q || it.question || it.ques || '').trim(), qHi = String(it.q_hi || it.question_hi || it.hindi || '').trim();
          const ra = it.ans ?? it.answer ?? it.correct ?? it.correct_answer ?? it.correctAnswer ?? it.right ?? it.rightAnswer ?? it.correctOption ?? it.key;
          let ansIdx = 0;
          if (typeof ra === 'number') ansIdx = Math.min(3, Math.max(0, isOneBased ? ra - 1 : ra));
          else { const r = ultraResolveAns(ra, opts); if (r !== null) ansIdx = r; }
          const sec = isSingle ? curSec : (it.section || it.subject || curSec);
          if (qText && opts.filter(Boolean).length === 4) parsed.push({ q_en: qText, q_hi: qHi, opts_en: opts, ans: ansIdx, section: sec });
        });
      } else {
        const nonEmpty = raw.split('\n').map(l => l.trim()).filter(Boolean), pipeLines = nonEmpty.filter(l => (l.match(/\|/g) || []).length >= 5);
        if (pipeLines.length >= Math.max(2, nonEmpty.length * 0.5)) {
          pipeLines.forEach(l => { const x = l.split('|').map(v => v.trim()), opts = [x[1], x[2], x[3], x[4]], r = ultraResolveAns(x[5], opts); if (x[0] && opts.every(Boolean)) parsed.push({ q_en: x[0], q_hi: '', opts_en: opts, ans: r !== null ? r : 0, section: x[6] && !isSingle ? x[6] : curSec }); });
        } else {
          raw = raw.replace(/[ \t]+(?=(?:\([A-Da-d]\)|[A-Da-d][\.\)]\s|[\(\[]?(?:Ans(?:wer)?|Correct(?:\s*Answer)?|Right\s*Answer|Sahi\s*Uttar|सही\s*उत्तर|सही\s*जवाब|उत्तर|जवाब)\s*[:\-–—=>→\.]))/gi, '\n');
          let cur = null;
          const flush = () => { if (cur && cur.q_en && cur.opts_en.filter(Boolean).length === 4) parsed.push({ q_en: cur.q_en, q_hi: cur.q_hi || '', opts_en: cur.opts_en, ans: cur.ans !== null ? cur.ans : 0, section: cur.section || curSec }); cur = null; };
          const tickRx = /(\s*(?:✅|✔|☑|✓|\((?:correct|right|ans|सही|उत्तर)\)|\[(?:correct|right|ans)\]))\s*$/i;

          raw.split('\n').map(l => l.trim()).filter(Boolean).forEach(ln => {
            const hasBoldAns = /^\*\*[^*]+\*\*$/.test(ln) || /\*\*[^*]{2,}\*\*/.test(ln.replace(/^\*?\*?\(?[A-Da-d1-4अकबखसगदघ]\)?[\.\)\:\-–—]?\*?\*?\s*/, ''));
            const cl = ln.replace(/^[\s✅✔☑✓👉⭐•\-\–—]+/, '').replace(/\*\*/g, '').replace(/__/g, '').trim();
            if (!cl || /^answer\s*key\s*:?$/i.test(cl)) return;

            if (!isSingle) {
              const detSec = detectHeadingSec(cl);
              if (detSec) { flush(); curSec = detSec; if (!selectedMultiSubs.includes(detSec)) selectedMultiSubs.push(detSec); return; }
            }

            const keyMatches = [...cl.matchAll(/(?:Q\.?\s*)?(\d+)\s*[\.\-\–—\):=→]+\s*(?:Option\s*)?\(?([A-Da-dअकबखसगदघ])\)?(?=[\s,;.)]|$)/gi)];
            if (keyMatches.length >= 1 && cl.replace(/(?:Q\.?\s*)?(\d+)\s*[\.\-\–—\):=→]+\s*(?:Option\s*)?\(?([A-Da-dअकबखसगदघ])\)?[\s,;.)]*/gi, '').trim() === '') {
              flush(); keyMatches.forEach(m => { const idx = parseInt(m[1]) - 1, av = lm[m[2].toLowerCase()]; if (parsed[idx] && av !== undefined) parsed[idx].ans = av; }); return;
            }

            const am = cl.match(/^[\[\(]?(?:Ans(?:wer)?|Correct(?:\s*Answer|\s*Option)?|Right\s*Answer|Key|Sol(?:ution)?|Sahi\s*Uttar|Sahi\s*Jawab|सही\s*उत्तर|सही\s*जवाब|उत्तर|जवाब|विकल्प)\s*(?:is|है|हैं)?\s*[:\-–—=>→\.\s]+(.+?)[\]\)]?$/i);
            const soloAns = (cur && cur.opts_en.filter(Boolean).length === 4 && cur.ans === null) ? cl.match(/^(?:Option\s*)?\(?([A-Da-dअकबखसगदघ])\)?\.?$/i) : null;
            const om = cl.match(/^\(?([A-Da-dअकबखसगदघ])\)?[\.\)\:\-–—]\s*(.+)/);
            const omNum = (!om && cur && cur.opts_en.filter(Boolean).length < 4) ? cl.match(/^\(?([1-4])\)?[\.\)]\s*(.+)/) : null;
            const qm = cl.match(/^(?:Q(?:ues(?:tion)?)?\.?\s*\d+|प्रश्न\s*\d+|\d+)\s*[\.\)\:\-–—]\s*(.+)/i);

            if ((am || soloAns) && cur) {
              const r = ultraResolveAns(am ? am[1] : soloAns[1], cur.opts_en);
              if (r !== null) cur.ans = r;
              if (cur.opts_en.filter(Boolean).length === 4) flush();
            } else if ((om || omNum) && cur) {
              const m = om || omNum, oi = lm[m[1].toLowerCase()];
              let ot = m[2].trim();
              if (tickRx.test(ln) || tickRx.test(ot) || hasBoldAns) { cur.ans = oi; ot = ot.replace(tickRx, '').trim(); }
              cur.opts_en[oi] = ot;
            } else if (qm && !(cur && cur.opts_en.length > 0 && cur.opts_en.length < 4 && parseInt(cl) <= 4)) {
              flush(); cur = { q_en: qm[1].trim(), q_hi: '', opts_en: [], ans: null, section: curSec };
            } else if (cur && cur.opts_en.length === 0) {
              if (/[\u0900-\u097F]/.test(cl) && !/[\u0900-\u097F]/.test(cur.q_en)) cur.q_hi = (cur.q_hi ? cur.q_hi + ' ' : '') + cl;
              else cur.q_en += ' ' + cl;
            }
          });
          flush();
        }
      }
    } catch (e) { return alert("❌ Parse Error: " + e.message); }
    if (!parsed.length) return alert("❌ Questions parse nahi hue!");
    admTempQs = admTempQs.concat(parsed); $('adm-q-block').value = ''; showAllPreviewQs = false; renderAdmQPreview();
    const dist = [0, 0, 0, 0], secCnt = {};
    parsed.forEach(q => { dist[Number(q.ans) || 0]++; secCnt[q.section] = (secCnt[q.section] || 0) + 1; });
    alert(`✅ ${parsed.length} Questions Loaded!\n\nAnswers: A:${dist[0]} | B:${dist[1]} | C:${dist[2]} | D:${dist[3]}\n\nSections:\n` + Object.keys(secCnt).map(k => `• ${k}: ${secCnt[k]} Qs`).join('\n'));
  };// === FIX: PAID SERIES PAYMENT OPENING ON ALL PHONES + NO QR ANYWHERE + PREMIUM PDF FULL EDIT ===
  if ($('rzpModal')) $('rzpModal').style.zIndex = '70';
  if ($('adm-b-qr-file')) { const b = $('adm-b-qr-file').closest('div.rounded-xl'); if (b) b.classList.add('hidden'); }
  if ($('adm-cfg-qr-file')) { const b = $('adm-cfg-qr-file').closest('div.rounded-xl'); if (b) b.classList.add('hidden'); }

  window.openExternalUrl = function(u) {
    const clean = cleanExternalUrl(u);
    if (!/^https?:\/\//i.test(clean)) return alert("❌ Payment link sahi nahi hai! Admin se valid Razorpay link (https://rzp.io/...) lagwayein.");
    if (window.AndroidBridge && window.AndroidBridge.openExternal) { window.AndroidBridge.openExternal(clean); return; }
    const isWebView = /wv\)|;\s*wv|Android.*Version\/|SSCMindMapVer/i.test(navigator.userAgent);
    if (isWebView) { window.location.href = clean; return; }
    const w = window.open(clean, '_blank', 'noopener');
    if (!w) window.location.href = clean;
  };

  window.copyPayLink = function(u) {
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(u).then(() => alert("✅ Payment Link Copy Ho Gaya! Chrome mein paste karke pay karein.")).catch(() => prompt("Copy Payment Link:", u));
    else prompt("Copy Payment Link:", u);
  };

  function payLinkOnlyHtml(rzpRaw, price, itemLabel) {
    const rzp = cleanExternalUrl(rzpRaw || '');
    if (!rzp) return `<div class="p-3 bg-slate-50 border rounded-xl text-xs text-slate-500">Admin ne abhi Razorpay Payment Link add nahi kiya hai.</div>`;
    return `<a href="${esc(rzp)}" onclick="event.preventDefault();openExternalUrl('${escJs(rzp)}')" class="block w-full text-center bg-[#3b5bdb] text-white py-3.5 rounded-xl text-sm font-extrabold shadow-lg">💳 Pay ₹${price} via Razorpay</a>
      <button type="button" onclick="copyPayLink('${escJs(rzp)}')" class="w-full bg-slate-100 border border-slate-200 text-slate-700 py-2 rounded-xl text-xs font-bold">📋 Copy Payment Link</button>
      <p class="text-[11px] text-slate-500 text-center">Payment ke baad screenshot Support par bhejein — Admin turant ${esc(itemLabel)} unlock kar denge.</p>`;
  }

  window.buyBatchRazorpay = function(id) {
    const b = liveBatches.find(x => x.id === id); if (!b) return;
    activeBuyBatchId = id;
    const isSeries = !!b.isTestSeries;
    if ($('rzp-coupon-box')) $('rzp-coupon-box').classList.toggle('hidden', isSeries || !b.couponCode);
    if ($('rzp-coupon-msg')) $('rzp-coupon-msg').classList.add('hidden');
    if ($('rzp-coupon-in')) $('rzp-coupon-in').value = '';
    const price = Number(b.price || 0);
    $('rzp-batch-title').innerText = isSeries ? `🏆 ${b.title}` : b.title;
    $('rzp-batch-price').innerHTML = `₹${price}`;
    $('rzp-options-body').innerHTML = payLinkOnlyHtml(b.rzpLink1 || appConfig.rzpLink1 || '', price, isSeries ? 'Test Series' : 'Batch');
    openPushModal('rzpModal');
  };

  window.renderRzpModalBody = function(b, discounted) {
    const finalPrice = discounted ? Number(b.discountPrice) : Number(b.price);
    $('rzp-batch-title').innerText = b.title;
    $('rzp-batch-price').innerHTML = discounted ? `<span class="line-through text-slate-400 text-sm mr-1.5">₹${b.price}</span><span class="text-emerald-600">₹${finalPrice}</span>` : `₹${finalPrice}`;
    const rzp = (discounted && b.rzpDiscountLink) ? b.rzpDiscountLink : (b.rzpLink1 || appConfig.rzpLink1 || '');
    $('rzp-options-body').innerHTML = finalPrice === 0
      ? `<div class="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 font-semibold">🎉 100% Discount Applied (₹0)! Support par screenshot bhejein.</div>`
      : payLinkOnlyHtml(rzp, finalPrice, 'Batch');
  };

  window.buySinglePdfModal = function(isPaidCol, id) {
    const m = (isPaidCol ? livePaidPdfs : liveFreePdfs).find(x => x.id === id); if (!m) return;
    const price = Number(m.price || 20);
    if ($('rzp-coupon-box')) $('rzp-coupon-box').classList.add('hidden');
    if ($('rzp-coupon-msg')) $('rzp-coupon-msg').classList.add('hidden');
    $('rzp-batch-title').innerText = `📄 PDF: ${m.title}`;
    $('rzp-batch-price').innerHTML = `₹${price}`;
    $('rzp-options-body').innerHTML = payLinkOnlyHtml(m.rzpLink || appConfig.rzpLink1 || '', price, 'Premium PDF');
    openPushModal('rzpModal');
  };

  // PREMIUM PDF FULL EDIT SUPPORT
  let editSinglePdfId = null;
  if ($('adm-sp-title') && !$('adm-sp-cancel')) {
    const h4 = $('adm-sp-title').previousElementSibling;
    if (h4) {
      h4.id = 'adm-sp-head';
      h4.outerHTML = `<div class="flex justify-between items-center"><h4 id="adm-sp-head" class="font-bold text-xs text-purple-800">🔒 Upload Premium PDF (Exam Folder Wise)</h4><button id="adm-sp-cancel" type="button" onclick="cancelEditSinglePdf()" class="hidden text-[11px] font-bold text-red-600">Cancel Edit</button></div>`;
    }
  }

  window.cancelEditSinglePdf = function() {
    editSinglePdfId = null;
    ['adm-sp-title','adm-sp-price','adm-sp-rzp','adm-sp-url','adm-sp-file','adm-sp-thumb'].forEach(i => { if ($(i)) $(i).value = ''; });
    if ($('adm-sp-head')) $('adm-sp-head').innerText = '🔒 Upload Premium PDF (Exam Folder Wise)';
    if ($('adm-sp-btn')) $('adm-sp-btn').innerText = '🔒 Publish Premium PDF';
    if ($('adm-sp-cancel')) $('adm-sp-cancel').classList.add('hidden');
  };

  window.admEditSinglePdf = async function(id) {
    const d = livePaidPdfs.find(x => x.id === id); if (!d) return;
    editSinglePdfId = id;
    $('adm-sp-title').value = d.title || '';
    if ($('adm-sp-exam')) $('adm-sp-exam').value = d.exam || 'All';
    if ($('adm-sp-subject')) $('adm-sp-subject').value = d.subject || 'History';
    if ($('adm-sp-cat')) $('adm-sp-cat').value = d.category || 'free_pdf';
    if ($('adm-sp-price')) $('adm-sp-price').value = d.price || 20;
    if ($('adm-sp-rzp')) $('adm-sp-rzp').value = d.rzpLink || '';
    if ($('adm-sp-url')) {
      $('adm-sp-url').value = '';
      try { const ld = await db.collection('paid_pdf_links').doc(id).get(); if (ld.exists) $('adm-sp-url').value = ld.data().url || ''; } catch(_) {}
    }
    if ($('adm-sp-head')) $('adm-sp-head').innerText = '✏️ Edit Premium PDF';
    if ($('adm-sp-btn')) $('adm-sp-btn').innerText = 'Update Premium PDF';
    if ($('adm-sp-cancel')) $('adm-sp-cancel').classList.remove('hidden');
    if ($('adm-scroll')) $('adm-scroll').scrollTop = 0;
  };

  window.renderAdmSinglePdfs = function() {
    const box = $('adm-list-singlepdfs'); if (!box) return;
    const singles = livePaidPdfs.filter(x => x.isSinglePaid);
    box.innerHTML = singles.length ? `<p class="font-bold text-[11px] text-purple-800 pt-1">Premium PDFs (${singles.length}):</p>` + singles.map(d => `<div class="bg-purple-50 p-2 rounded-xl border border-purple-200 flex justify-between items-center gap-1"><span class="truncate">🔒 <b>₹${d.price||20}</b> • [${esc(d.exam||'All')}] ${esc(d.title)}</span><div class="flex gap-1.5 shrink-0"><button onclick="admEditSinglePdf('${d.id}')" class="text-[#2740a8] font-bold">Edit</button><button onclick="admTriggerEditThumb('paid_pdfs','${d.id}')" class="bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded font-bold">🖼</button>${d.thumb?`<button onclick="admRemoveThumb('paid_pdfs','${d.id}')" class="bg-slate-200 px-1.5 py-0.5 rounded font-bold">✕</button>`:''}<button onclick="admDelPaidPdf('${d.id}','${d.batchId}')" class="text-red-600 font-bold">Del</button></div></div>`).join('') : '';
  };
  if (window.renderAdmSinglePdfs) renderAdmSinglePdfs();

  window.admAddSinglePdf = async function() {
    const t = V('adm-sp-title'), price = parseInt($('adm-sp-price').value) || 20, fIn = $('adm-sp-file'), u = V('adm-sp-url'), f = fIn.files[0], tf = $('adm-sp-thumb').files[0];
    if (!t || (!f && !u && !editSinglePdfId)) return alert("Title aur PDF File ya Link daalein!");
    if (f && f.size > 20*1024*1024) return alert("Max 20 MB.");
    const b = $('adm-sp-btn'), pr = $('adm-sp-prog'); b.disabled = true; b.innerText = "Saving...";
    try {
      const data = { title:t, exam:$('adm-sp-exam')?$('adm-sp-exam').value:'All', category:$('adm-sp-cat').value, subject:$('adm-sp-subject').value, price, isSinglePaid:true, rzpLink:cleanExternalUrl(V('adm-sp-rzp')) };
      if (tf) data.thumb = await compressImg(tf, 600);
      if (editSinglePdfId) {
        const docId = editSinglePdfId, vbid = 'PDF_' + docId;
        if (f) {
          data.hasEmbeddedPdf = true;
          const old = await db.collection('batches').doc(vbid).collection('paid_pdf_chunks').where('materialId','==',docId).get();
          for (const x of old.docs) await x.ref.delete();
          const ch = await readPdfChunks(f, pr);
          for (let i = 0; i < ch.length; i += 4) { pr.innerText = `Uploading ${Math.min(i+4,ch.length)}/${ch.length}...`; await Promise.all(ch.slice(i,i+4).map((dt,k) => db.collection('batches').doc(vbid).collection('paid_pdf_chunks').add({materialId:docId,index:i+k,data:dt}))); }
        } else if (u) {
          data.hasEmbeddedPdf = false;
          await db.collection('paid_pdf_links').doc(docId).set({ batchId: vbid, url: u });
        }
        await db.collection('paid_pdfs').doc(docId).update(data);
        pr.classList.add('hidden'); cancelEditSinglePdf(); alert("✅ Premium PDF Updated!");
      } else {
        data.hasEmbeddedPdf = !!f; data.createdAt = Date.now();
        const ref = await db.collection('paid_pdfs').add(data), vbid = 'PDF_' + ref.id;
        await db.collection('paid_pdfs').doc(ref.id).update({ batchId: vbid });
        if (f) { const ch = await readPdfChunks(f, pr); for (let i = 0; i < ch.length; i += 4) { pr.innerText = `Uploading ${Math.min(i+4,ch.length)}/${ch.length}...`; await Promise.all(ch.slice(i,i+4).map((dt,k) => db.collection('batches').doc(vbid).collection('paid_pdf_chunks').add({materialId:ref.id,index:i+k,data:dt}))); } }
        else await db.collection('paid_pdf_links').doc(ref.id).set({ batchId: vbid, url: u });
        pr.classList.add('hidden'); cancelEditSinglePdf();
        await autoNotify("NEW PREMIUM PDF", `${t} (${data.exam}) ₹${price} launched!`);
        alert("✅ Premium PDF Live!");
      }
    } catch (e) { alert("❌ " + e.message); } finally { b.disabled = false; b.innerText = editSinglePdfId ? "Update Premium PDF" : "🔒 Publish Premium PDF"; }
  };// === FIX: SERIES FOLDER PICKER + "+Test" BUTTON + PAID SERIES LOCK & PAYMENT SYSTEM ===
  if ($('adm-t-dest') && $('adm-t-batch') && !$('adm-t-batch-label')) {
    const lbl = document.createElement('label');
    lbl.id = 'adm-t-batch-label';
    lbl.className = 'block text-[11px] font-extrabold text-orange-800 pt-1';
    lbl.innerText = '📂 Kaunsi Series / Folder Ke Andar Dalna Hai?';
    $('adm-t-dest').insertAdjacentElement('afterend', lbl);
    lbl.insertAdjacentElement('afterend', $('adm-t-batch'));
    $('adm-t-batch').className = 'w-full bg-white border-2 border-orange-400 rounded-xl p-2 text-xs font-extrabold text-slate-900';
  }

  window.admSelectSeriesForTest = function(seriesId) {
    const s = liveBatches.find(x => x.id === seriesId); if (!s) return;
    const dest = isWeeklyFolder(s) ? 'weekly' : (Number(s.price) > 0 ? 'paid_series' : 'free_series');
    if ($('adm-t-dest')) $('adm-t-dest').value = dest;
    syncDestFolders();
    if ($('adm-t-batch')) $('adm-t-batch').value = seriesId;
    if ($('adm-t-exam') && s.exam && [...$('adm-t-exam').options].some(o => o.value === s.exam)) $('adm-t-exam').value = s.exam;
    if ($('adm-t-title')) { $('adm-t-title').focus(); $('adm-t-title').scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    showQuizToast(`✅ Selected: ${s.title}`, 'bg-emerald-700');
  };

  window.renderAdmSeries = function() {
    const box = $('adm-list-series'); if (!box) return;
    const sers = liveBatches.filter(b => b.isTestSeries);
    box.innerHTML = sers.length ? `<p class="font-bold text-[11px] text-cyan-800 pt-1">Test Series Folders (${sers.length}):</p>` + sers.map(s => {
      const b = isWeeklyFolder(s) ? '📅 WEEKLY' : (Number(s.price) > 0 ? `🏆 ₹${s.price}` : '🟢 FREE');
      const cnt = liveTests.filter(t => t.batchId === s.id).length;
      return `<div class="${Number(s.price)>0?'bg-amber-50 border-amber-200':'bg-emerald-50 border-emerald-200'} p-2 rounded-xl border space-y-1.5">
        <div class="flex justify-between items-center gap-1"><span class="truncate text-xs">${b} • <b>${esc(s.title)}</b> (${cnt} Tests)</span><button onclick="admDel('batches','${s.id}')" class="text-red-600 font-bold text-[11px] shrink-0">Del</button></div>
        <div class="flex flex-wrap gap-1">
          <button onclick="admSelectSeriesForTest('${s.id}')" class="bg-[#2740a8] text-white px-2 py-1 rounded-lg font-bold text-[10px]">+ Test Dalein</button>
          <button onclick="admToggleSeriesType('${s.id}')" class="bg-white border px-2 py-1 rounded-lg font-bold text-[10px] text-slate-700">⇄ Type</button>
          <button onclick="admEditSeriesLogo('${s.id}')" class="bg-white border px-2 py-1 rounded-lg font-bold text-[10px] text-indigo-700">🖼 Logo</button>
          ${Number(s.price)>0?`<button onclick="admEditSeriesLink('${s.id}')" class="bg-white border px-2 py-1 rounded-lg font-bold text-[10px] text-emerald-700">🔗 Link</button><button onclick="admEditSeriesPrice('${s.id}')" class="bg-white border px-2 py-1 rounded-lg font-bold text-[10px] text-cyan-800">₹ Price</button>`:''}
        </div>
      </div>`;
    }).join('') : '';
  };
  if (window.renderAdmSeries) renderAdmSeries();

  function hasTestAccess(t) {
    if (!t) return false;
    if (userProfile.isPremium || (currentUser && (currentUser.email||'').toLowerCase() === ADMIN_EMAIL)) return true;
    if (getTestDest(t) === 'paid_series') {
      if (!t.batchId || t.batchId === 'FREE') return false;
      const b = liveBatches.find(x => x.id === t.batchId);
      if (b && Number(b.price) === 0) return true;
      return (userProfile.purchasedBatches || []).includes(t.batchId);
    }
    return hasBatchAccess(t.batchId);
  }

  function setRzpHeader(txt) {
    const h = $('rzpModal') ? $('rzpModal').querySelector('h3') : null;
    if (h) h.innerText = txt;
  }

  window.openPaidTestPayPopup = function(testOrSeries, isSeries = false) {
    const b = isSeries ? testOrSeries : liveBatches.find(x => x.id === (testOrSeries && testOrSeries.batchId));
    const title = b ? b.title : ((testOrSeries && testOrSeries.title) || 'Paid Test Series');
    const price = b ? Number(b.price || 99) : 99;
    const rzp = cleanExternalUrl((b && b.rzpLink1) || appConfig.rzpLink1 || '');
    if ($('rzp-coupon-box')) $('rzp-coupon-box').classList.add('hidden');
    if ($('rzp-coupon-msg')) $('rzp-coupon-msg').classList.add('hidden');
    setRzpHeader('🔒 Unlock Paid Test Series');
    $('rzp-batch-title').innerText = `🏆 ${title}`;
    $('rzp-batch-price').innerHTML = `₹${price}`;
    $('rzp-options-body').innerHTML = `<div class="bg-amber-50 border border-amber-200 rounded-xl p-2.5 text-xs text-amber-900 font-semibold">🔒 Ye Paid Test Series abhi <b>Locked</b> hai. Niche Razorpay se payment karke unlock karein.</div>` + payLinkOnlyHtml(rzp, price, 'Paid Test Series');
    openPushModal('rzpModal');
  };

  const _origBuyBatchV2 = window.buyBatchRazorpay;
  window.buyBatchRazorpay = function(id) {
    const b = liveBatches.find(x => x.id === id);
    if (b && b.isTestSeries) { openPaidTestPayPopup(b, true); return; }
    setRzpHeader('Buy Batch');
    _origBuyBatchV2(id);
  };

  const _origBuyPdfV2 = window.buySinglePdfModal;
  window.buySinglePdfModal = function(isPaidCol, id) { setRzpHeader('🔒 Unlock Premium PDF'); _origBuyPdfV2(isPaidCol, id); };

  const _origStartTestV2 = window.startTestById;
  window.startTestById = function(id) {
    const t = liveTests.find(x => x.id === id); if (!t) return;
    if (!hasTestAccess(t)) { openPaidTestPayPopup(t, false); return; }
    _origStartTestV2(id);
  };

  window.openTestSeriesFolder = function(seriesId, fromWeekly = false, modeTab = 'full', subFilter = 'All', isUpdate = false) {
    const s = liveBatches.find(x => x.id === seriesId); if (!s) return;
    const isFree = Number(s.price) === 0, unlocked = isFree || hasBatchAccess(seriesId);
    const expectedDest = fromWeekly ? 'weekly' : (isFree ? 'free_series' : 'paid_series');
    const tests = liveTests.filter(t => t.batchId === seriesId && getTestDest(t) === expectedDest);
    const fullTests = tests.filter(t => t.testMode !== 'subject'), subTests = tests.filter(t => t.testMode === 'subject');
    let bodyHtml = '';
    if (!isFree) {
      bodyHtml += unlocked
        ? `<div class="bg-emerald-50 border border-emerald-200 rounded-2xl p-3 text-xs font-extrabold text-emerald-800 flex items-center justify-between"><span>✅ Series Unlocked — Sabhi Tests Active Hain</span><span>₹${s.price}</span></div>`
        : `<div class="bg-gradient-to-r from-amber-50 to-orange-50 border-2 border-amber-300 rounded-2xl p-3.5 space-y-2 shadow-sm"><div class="flex items-center justify-between"><span class="font-extrabold text-xs text-amber-900">🔒 Ye Paid Test Series Locked Hai</span><span class="font-extrabold text-sm text-orange-600">₹${s.price}</span></div><p class="text-[11px] text-slate-600">Sabhi ${tests.length} Tests unlock karne ke liye niche Pay button par click karein.</p><button onclick="openPaidTestPayPopup(liveBatches.find(x=>x.id==='${s.id}'), true)" class="w-full bg-[#3b5bdb] text-white py-2.5 rounded-xl text-xs font-extrabold shadow">💳 Pay ₹${s.price} & Unlock Series</button></div>`;
    }
    if (!fromWeekly) {
      bodyHtml += `<div class="grid grid-cols-2 gap-2"><button onclick="openTestSeriesFolder('${seriesId}',false,'full','All',true)" class="py-2.5 rounded-xl text-xs font-extrabold ${modeTab==='full'?(isFree?'bg-emerald-600 text-white shadow':'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow'):'bg-white border text-slate-700'}">📝 Full Mock (${fullTests.length})</button><button onclick="openTestSeriesFolder('${seriesId}',false,'subject','All',true)" class="py-2.5 rounded-xl text-xs font-extrabold ${modeTab==='subject'?(isFree?'bg-emerald-600 text-white shadow':'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow'):'bg-white border text-slate-700'}">📚 Subject-Wise (${subTests.length})</button></div>`;
    }
    if (modeTab === 'subject' && !fromWeekly) {
      const usedSubs = [...new Set([...ALL_MOCK_SUBJECTS, ...subTests.map(t => t.subject).filter(Boolean)])];
      const pills = ['All', ...usedSubs].map(sb => { const cnt = sb === 'All' ? subTests.length : subTests.filter(t => t.subject === sb).length; if (sb !== 'All' && cnt === 0 && !["GS (General Studies)","Mathematics (Maths)","Reasoning","English","Computer","Hindi"].includes(sb)) return ''; return `<button onclick="openTestSeriesFolder('${seriesId}',false,'subject','${escJs(sb)}',true)" class="px-3 py-1.5 rounded-full text-[11px] font-bold shrink-0 ${sb===subFilter?(isFree?'bg-emerald-600 text-white':'bg-orange-500 text-white'):'bg-white border text-slate-700'}">${esc(sb)} (${cnt})</button>`; }).join('');
      const filtered = subFilter === 'All' ? subTests : subTests.filter(t => t.subject === subFilter);
      bodyHtml += `<div class="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">${pills}</div>` + (filtered.length ? filtered.map((t, i) => testCardHtml(t, isFree, i)).join('') : `<div class="bg-white p-6 rounded-xl border text-xs text-slate-400 text-center">Is subject mein abhi koi test nahi hai.</div>`);
    } else {
      const list = fromWeekly ? tests : fullTests;
      bodyHtml += list.length ? list.map((t, i) => testCardHtml(t, isFree, i)).join('') : `<div class="bg-white p-6 rounded-xl border text-xs text-slate-400 text-center">Abhi is folder mein koi mock test nahi hai.</div>`;
    }
    if (isUpdate) { $('list-modal-body').innerHTML = bodyHtml; $('list-modal-scroll').scrollTop = 0; }
    else openFreshPage(s.title, bodyHtml, fromWeekly ? () => openWeeklyExamFolders(true) : null);
    lucide.createIcons();
  };

  const _origOpenTagV2 = window.openTestsByTag;
  window.openTestsByTag = function(tag, subMode = 'folders', subFilter = 'All') {
    _origOpenTagV2(tag, subMode, subFilter);
    if (tag === 'Paid Test Series' || tag === 'tab_paid') {
      liveBatches.filter(b => b.isTestSeries && Number(b.price) > 0).forEach(s => {
        const el = document.querySelector(`#tests-container [onclick*="buyBatchRazorpay('${s.id}')"]`);
        if (el) {
          el.setAttribute('onclick', `openTestSeriesFolder('${s.id}')`);
          const buySp = el.querySelector('span:last-child');
          if (buySp && !hasBatchAccess(s.id)) buySp.setAttribute('onclick', `event.stopPropagation();buyBatchRazorpay('${s.id}')`);
        }
      });
    }
  };
