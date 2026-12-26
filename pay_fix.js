(function() {
  const esc = s => String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const escJs = s => String(s || '').replace(/\\/g,'\\\\').replace(/'/g,"\\'");
  const SUBS_LIST = ["GS (General Studies)","Mathematics (Maths)","Reasoning","English","Hindi","Computer","General Science","Current Affairs","Static GK","History","Geography","Polity","Economics"];

  function cleanUrl(raw) {
    let s = String(raw || '').trim();
    if (!s) return '';
    const m = s.match(/https?:\/\/[^\s"'<>]+/i);
    if (m) s = m[0];
    else if (/^[a-z0-9.-]+\.[a-z]{2,}(\/|$)/i.test(s)) s = 'https://' + s;
    return s.replace(/[.,;)\]]+$/, '');
  }
  window.cleanExternalUrl = cleanUrl;

  window.openExternalUrl = function(u) {
    const clean = cleanUrl(u);
    if (!/^https?:\/\//i.test(clean)) return alert("❌ Payment link sahi nahi hai! Admin se valid Razorpay link (https://rzp.io/...) lagwayein.");
    if (window.AndroidBridge && window.AndroidBridge.openExternal) { window.AndroidBridge.openExternal(clean); return; }
    if (/wv\)|;\s*wv|Android.*Version\/|SSCMindMapVer/i.test(navigator.userAgent)) { window.location.href = clean; return; }
    const w = window.open(clean, '_blank', 'noopener');
    if (!w) window.location.href = clean;
  };

  window.copyPayLink = function(u) {
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(u).then(() => alert("✅ Payment Link Copy Ho Gaya! Chrome mein paste karke pay karein.")).catch(() => prompt("Copy Payment Link:", u));
    else prompt("Copy Payment Link:", u);
  };

  function isWeekly(b) { return !!(b && b.isTestSeries && (b.seriesType === 'weekly' || (Number(b.price) === 0 && (b.title||'').toLowerCase().includes('weekly')))); }
  function getDest(t) {
    if (!t) return 'free_series';
    if (t.dest === 'weekly' || t.dest === 'free_series' || t.dest === 'paid_series' || t.dest === 'batch') return t.dest;
    const b = liveBatches.find(x => x.id === t.batchId);
    if ((t.tag||'').toLowerCase().includes('weekly') || isWeekly(b)) return 'weekly';
    if ((b && b.isTestSeries && Number(b.price) > 0) || t.tag === 'Paid Test Series') return 'paid_series';
    if (b && !b.isTestSeries) return 'batch';
    return 'free_series';
  }
  function isAdminUser() { return !!(currentUser && (currentUser.email||'').toLowerCase() === ADMIN_EMAIL); }
  function hasPdfAccess(pdfId) { return !!(userProfile.isPremium || isAdminUser() || (userProfile.purchasedBatches || []).includes('PDF_' + pdfId)); }
  function hasTestAccess(t) {
    if (!t) return false;
    if (userProfile.isPremium || isAdminUser()) return true;
    if (getDest(t) === 'paid_series') {
      if (!t.batchId || t.batchId === 'FREE') return false;
      const b = liveBatches.find(x => x.id === t.batchId);
      if (b && Number(b.price) === 0) return true;
      return (userProfile.purchasedBatches || []).includes(t.batchId);
    }
    return hasBatchAccess(t.batchId);
  }

  function showRzp(headTxt) {
    const m = $('rzpModal'); if (!m) return;
    m.style.zIndex = '9999';
    const h = m.querySelector('h3'); if (h) h.innerText = headTxt;
    if (m.classList.contains('hidden')) openPushModal('rzpModal');
    else lucide.createIcons();
  }

  function payLinkHtml(rzpRaw, price, label) {
    const rzp = cleanUrl(rzpRaw || '');
    if (!rzp) return `<div class="p-3 bg-slate-50 border rounded-xl text-xs text-slate-600">Admin ne abhi Razorpay Payment Link add nahi kiya hai.</div>`;
    return `<a href="${esc(rzp)}" onclick="event.preventDefault();openExternalUrl('${escJs(rzp)}')" class="block w-full text-center bg-[#3b5bdb] text-white py-3.5 rounded-xl text-sm font-extrabold shadow-lg">💳 Pay ₹${price} via Razorpay</a>
      <button type="button" onclick="copyPayLink('${escJs(rzp)}')" class="w-full bg-slate-100 border border-slate-200 text-slate-700 py-2 rounded-xl text-xs font-bold">📋 Copy Payment Link</button>
      <p class="text-[11px] text-slate-500 text-center">Payment complete hone ke baad screenshot Support par bhej dein — Admin turant ${esc(label)} unlock kar denge.</p>`;
  }

  function cardHtml(t, isFree, idx) {
    const qLen = (t.questions||[]).length, pos = Number(t.posMarks ?? 2), maxM = Math.round(qLen * pos * 100) / 100, ok = isFree || hasTestAccess(t);
    const ths = [{bg:'bg-amber-50 border-amber-200',ic:'text-amber-500'},{bg:'bg-sky-50 border-sky-200',ic:'text-sky-600'},{bg:'bg-emerald-50 border-emerald-200',ic:'text-emerald-600'},{bg:'bg-indigo-50 border-indigo-200',ic:'text-indigo-600'}];
    const th = isFree ? ths[(idx||0)%4] : {bg:'bg-amber-50 border-amber-300', ic:'text-amber-600'};
    return `<div onclick="startTestById('${t.id}')" class="bg-white rounded-2xl border ${isFree?'border-slate-200':'border-amber-200'} shadow-sm overflow-hidden cursor-pointer active:scale-[0.99] transition"><div class="p-3.5 space-y-2.5"><div class="flex items-center gap-1.5 flex-wrap"><span class="text-[10px] font-extrabold px-2 py-0.5 rounded ${isFree?'bg-emerald-600 text-white':'bg-gradient-to-r from-amber-500 to-orange-500 text-white'}">${isFree?'FREE':'PAID'}</span><span class="text-[10px] font-bold px-2 py-0.5 rounded border border-rose-300 text-rose-600 bg-rose-50">• LIVE</span>${t.testMode==='subject'&&t.subject?`<span class="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">📚 ${esc(t.subject)}</span>`:''}${!isFree?(ok?'<span class="text-[10px] font-bold text-emerald-600 ml-auto">✅ Unlocked</span>':'<span class="text-[10px] font-bold text-orange-600 ml-auto">🔒 Locked</span>'):''}</div><div class="flex items-center justify-between gap-3"><div class="w-11 h-11 rounded-xl ${th.bg} border flex items-center justify-center shrink-0"><i data-lucide="file-text" class="w-5 h-5 ${th.ic}"></i></div><h4 class="font-extrabold text-[15px] text-slate-900 flex-1 leading-snug">${esc(t.title)}</h4><span class="w-7 h-7 rounded-full ${isFree?'bg-slate-800':'bg-amber-600'} text-white flex items-center justify-center text-sm font-bold shrink-0">›</span></div></div><div class="${isFree?'bg-slate-100 text-slate-600':'bg-amber-50/80 text-amber-900'} px-3.5 py-2 text-xs font-semibold flex items-center gap-2.5"><span>${t.mins||60} min</span><span>•</span><span>${qLen} Qs</span><span>•</span><span>${maxM} marks</span></div></div>`;
  }

  window.openPaidTestPayPopup = function(obj, isSeries) {
    try {
      const b = isSeries ? obj : liveBatches.find(x => x.id === (obj && obj.batchId));
      const title = b ? b.title : ((obj && obj.title) || 'Paid Test Series'), price = b ? Number(b.price || 49) : 49;
      if ($('rzp-coupon-box')) $('rzp-coupon-box').classList.add('hidden');
      if ($('rzp-coupon-msg')) $('rzp-coupon-msg').classList.add('hidden');
      $('rzp-batch-title').innerText = `🏆 ${title}`;
      $('rzp-batch-price').innerHTML = `₹${price}`;
      $('rzp-options-body').innerHTML = `<div class="bg-amber-50 border border-amber-200 rounded-xl p-2.5 text-xs text-amber-900 font-semibold">🔒 Ye Paid Test Series abhi <b>Locked</b> hai. Niche Razorpay link se payment karke unlock karein.</div>` + payLinkHtml((b && b.rzpLink1) || appConfig.rzpLink1 || '', price, 'Paid Test Series');
      showRzp('🔒 Unlock Paid Test Series');
    } catch (e) { alert("Error: " + e.message); }
  };

  window.buyBatchRazorpay = function(id) {
    try {
      const b = liveBatches.find(x => x.id === id);
      if (!b) { openPaidTestPayPopup({ title: 'Paid Test Series' }, false); return; }
      if (b.isTestSeries) { openPaidTestPayPopup(b, true); return; }
      activeBuyBatchId = id;
      if ($('rzp-coupon-box')) $('rzp-coupon-box').classList.toggle('hidden', !b.couponCode);
      if ($('rzp-coupon-msg')) $('rzp-coupon-msg').classList.add('hidden');
      if ($('rzp-coupon-in')) $('rzp-coupon-in').value = '';
      window.renderRzpModalBody(b, false);
      showRzp('Buy Batch');
    } catch (e) { alert("Error: " + e.message); }
  };

  window.renderRzpModalBody = function(b, discounted) {
    const p = discounted ? Number(b.discountPrice) : Number(b.price);
    $('rzp-batch-title').innerText = b.title;
    $('rzp-batch-price').innerHTML = discounted ? `<span class="line-through text-slate-400 text-sm mr-1.5">₹${b.price}</span><span class="text-emerald-600">₹${p}</span>` : `₹${p}`;
    const rzp = (discounted && b.rzpDiscountLink) ? b.rzpDiscountLink : (b.rzpLink1 || appConfig.rzpLink1 || '');
    $('rzp-options-body').innerHTML = p === 0
      ? `<div class="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 font-semibold">🎉 100% Discount Applied (₹0)! Support par screenshot bhejein.</div>`
      : payLinkHtml(rzp, p, 'Batch');
  };

  window.buySinglePdfModal = function(isPaidCol, id) {
    try {
      const m = (isPaidCol ? livePaidPdfs : liveFreePdfs).find(x => x.id === id);
      if (!m) return alert("PDF details load ho rahi hain, dubara try karein.");
      const price = Number(m.price || 20);
      if ($('rzp-coupon-box')) $('rzp-coupon-box').classList.add('hidden');
      if ($('rzp-coupon-msg')) $('rzp-coupon-msg').classList.add('hidden');
      $('rzp-batch-title').innerText = `📄 ${m.title}`;
      $('rzp-batch-price').innerHTML = `₹${price}`;
      $('rzp-options-body').innerHTML = `<div class="bg-purple-50 border border-purple-200 rounded-xl p-2.5 text-xs text-purple-900 font-semibold">🔒 Ye Premium PDF abhi <b>Locked</b> hai. Niche Razorpay link se payment karke unlock karein.</div>` + payLinkHtml(m.rzpLink || appConfig.rzpLink1 || '', price, 'Premium PDF');
      showRzp('🔒 Unlock Premium PDF');
    } catch (e) { alert("Error: " + e.message); }
  };

  const _origPdfOpen = window.openPdfItem;
  window.openPdfItem = async function(isPaid, id) {
    const m = (isPaid ? livePaidPdfs : liveFreePdfs).find(x => x.id === id); if (!m) return;
    if (!isPaid && m.locked && !hasPdfAccess(m.id)) { window.buySinglePdfModal(false, m.id); return; }
    if (isPaid && m.isSinglePaid && !hasPdfAccess(m.id)) { window.buySinglePdfModal(true, m.id); return; }
    return _origPdfOpen(isPaid, id);
  };

  const _origStart = window.startTestById;
  window.startTestById = function(id) {
    const t = liveTests.find(x => x.id === id); if (!t) return;
    if (!hasTestAccess(t)) { window.openPaidTestPayPopup(t, false); return; }
    return _origStart(id);
  };window.openTestSeriesFolder = function(seriesId, fromWeekly = false, modeTab = 'full', subFilter = 'All', isUpdate = false) {
    const s = liveBatches.find(x => x.id === seriesId); if (!s) return;
    const isFree = Number(s.price) === 0, unlocked = isFree || hasBatchAccess(seriesId);
    const expectedDest = fromWeekly ? 'weekly' : (isFree ? 'free_series' : 'paid_series');
    const tests = liveTests.filter(t => t.batchId === seriesId && getDest(t) === expectedDest);
    const fullTests = tests.filter(t => t.testMode !== 'subject'), subTests = tests.filter(t => t.testMode === 'subject');
    let bodyHtml = '';
    if (!isFree) {
      bodyHtml += unlocked
        ? `<div class="bg-emerald-50 border border-emerald-200 rounded-2xl p-3 text-xs font-extrabold text-emerald-800 flex items-center justify-between"><span>✅ Series Unlocked — Sabhi Tests Active Hain</span><span>₹${s.price}</span></div>`
        : `<div class="bg-gradient-to-r from-amber-50 to-orange-50 border-2 border-amber-300 rounded-2xl p-3.5 space-y-2 shadow-sm"><div class="flex items-center justify-between"><span class="font-extrabold text-xs text-amber-900">🔒 Ye Paid Test Series Locked Hai</span><span class="font-extrabold text-sm text-orange-600">₹${s.price}</span></div><p class="text-[11px] text-slate-600">Sabhi ${tests.length} Tests unlock karne ke liye niche Pay button par click karein.</p><button onclick="buyBatchRazorpay('${s.id}')" class="w-full bg-[#3b5bdb] text-white py-2.5 rounded-xl text-xs font-extrabold shadow">💳 Pay ₹${s.price} & Unlock Series</button></div>`;
    }
    if (!fromWeekly) {
      bodyHtml += `<div class="grid grid-cols-2 gap-2"><button onclick="openTestSeriesFolder('${seriesId}',false,'full','All',true)" class="py-2.5 rounded-xl text-xs font-extrabold ${modeTab==='full'?(isFree?'bg-emerald-600 text-white shadow':'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow'):'bg-white border text-slate-700'}">📝 Full Mock (${fullTests.length})</button><button onclick="openTestSeriesFolder('${seriesId}',false,'subject','All',true)" class="py-2.5 rounded-xl text-xs font-extrabold ${modeTab==='subject'?(isFree?'bg-emerald-600 text-white shadow':'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow'):'bg-white border text-slate-700'}">📚 Subject-Wise (${subTests.length})</button></div>`;
    }
    if (modeTab === 'subject' && !fromWeekly) {
      const usedSubs = [...new Set([...SUBS_LIST, ...subTests.map(t => t.subject).filter(Boolean)])];
      const pills = ['All', ...usedSubs].map(sb => { const cnt = sb === 'All' ? subTests.length : subTests.filter(t => t.subject === sb).length; if (sb !== 'All' && cnt === 0 && !["GS (General Studies)","Mathematics (Maths)","Reasoning","English","Computer","Hindi"].includes(sb)) return ''; return `<button onclick="openTestSeriesFolder('${seriesId}',false,'subject','${escJs(sb)}',true)" class="px-3 py-1.5 rounded-full text-[11px] font-bold shrink-0 ${sb===subFilter?(isFree?'bg-emerald-600 text-white':'bg-orange-500 text-white'):'bg-white border text-slate-700'}">${esc(sb)} (${cnt})</button>`; }).join('');
      const filtered = subFilter === 'All' ? subTests : subTests.filter(t => t.subject === subFilter);
      bodyHtml += `<div class="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">${pills}</div>` + (filtered.length ? filtered.map((t, i) => cardHtml(t, isFree, i)).join('') : `<div class="bg-white p-6 rounded-xl border text-xs text-slate-400 text-center">Is subject mein abhi koi test nahi hai.</div>`);
    } else {
      const list = fromWeekly ? tests : fullTests;
      bodyHtml += list.length ? list.map((t, i) => cardHtml(t, isFree, i)).join('') : `<div class="bg-white p-6 rounded-xl border text-xs text-slate-400 text-center">Abhi is folder mein koi mock test nahi hai.</div>`;
    }
    if (isUpdate) { $('list-modal-body').innerHTML = bodyHtml; $('list-modal-scroll').scrollTop = 0; }
    else openFreshPage(s.title, bodyHtml, fromWeekly ? () => openWeeklyExamFolders(true) : null);
    lucide.createIcons();
  };

  const _origOpenTests = window.openTestsByTag;
  window.openTestsByTag = function(tag, subMode, subFilter) {
    _origOpenTests(tag, subMode, subFilter);
    if (tag === 'Paid Test Series' || tag === 'tab_paid') {
      liveBatches.filter(b => b.isTestSeries && Number(b.price) > 0).forEach(s => {
        const el = document.querySelector(`#tests-container [onclick*="'${s.id}'"]`);
        if (el) {
          el.setAttribute('onclick', `openTestSeriesFolder('${s.id}')`);
          const buySp = el.querySelector('span:last-child');
          if (buySp && !hasBatchAccess(s.id)) buySp.setAttribute('onclick', `event.stopPropagation();buyBatchRazorpay('${s.id}')`);
        }
      });
    }
  };

  const _origCourseModal = window.openCourseModal;
  window.openCourseModal = function(id, tab = 'details', upd = false) {
    _origCourseModal(id, tab === 'books' ? 'details' : tab, upd);
    document.querySelectorAll('#cm-tabs button').forEach(btn => { if (btn.textContent.trim().toLowerCase() === 'books') btn.remove(); });
  };

  // ADMIN: HIDE QR + MOVE FOLDER PICKER UP + "+ Test Dalein" + PREMIUM PDF EDIT
  if ($('adm-b-qr-file')) { const b = $('adm-b-qr-file').closest('div.rounded-xl'); if (b) b.classList.add('hidden'); }
  if ($('adm-cfg-qr-file')) { const b = $('adm-cfg-qr-file').closest('div.rounded-xl'); if (b) b.classList.add('hidden'); }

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
    if ($('adm-t-dest')) $('adm-t-dest').value = isWeekly(s) ? 'weekly' : (Number(s.price) > 0 ? 'paid_series' : 'free_series');
    if (window.syncDestFolders) syncDestFolders();
    if ($('adm-t-batch')) $('adm-t-batch').value = seriesId;
    if ($('adm-t-exam') && s.exam && [...$('adm-t-exam').options].some(o => o.value === s.exam)) $('adm-t-exam').value = s.exam;
    if ($('adm-t-title')) { $('adm-t-title').focus(); $('adm-t-title').scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    alert(`✅ Folder Selected: ${s.title}\nAb niche Test Title aur Questions dalkar Publish karein!`);
  };

  window.admEditSeriesLink = async function(id) {
    const s = liveBatches.find(x => x.id === id); if (!s) return;
    const nl = prompt(`"${s.title}" ka Razorpay Payment Link daalein (https://rzp.io/...):`, s.rzpLink1 || '');
    if (nl === null) return;
    const cleaned = nl.trim() ? cleanUrl(nl) : '';
    await db.collection('batches').doc(id).update({ rzpLink1: cleaned, couponCode: '', discountPrice: null });
    alert(cleaned ? `✅ Link Saved:\n${cleaned}` : "✅ Link Cleared!");
  };

  window.renderAdmSeries = function() {
    const box = $('adm-list-series'); if (!box) return;
    const sers = liveBatches.filter(b => b.isTestSeries);
    box.innerHTML = sers.length ? `<p class="font-bold text-[11px] text-cyan-800 pt-1">Test Series Folders (${sers.length}):</p>` + sers.map(s => {
      const b = isWeekly(s) ? '📅 WEEKLY' : (Number(s.price) > 0 ? `🏆 ₹${s.price}` : '🟢 FREE');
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

  let editSpId = null;
  if ($('adm-sp-title') && !$('adm-sp-cancel')) {
    const h4 = $('adm-sp-title').previousElementSibling;
    if (h4) h4.outerHTML = `<div class="flex justify-between items-center"><h4 id="adm-sp-head" class="font-bold text-xs text-purple-800">🔒 Upload Premium PDF (Exam Folder Wise)</h4><button id="adm-sp-cancel" type="button" onclick="cancelEditSinglePdf()" class="hidden text-[11px] font-bold text-red-600">Cancel Edit</button></div>`;
  }
  window.cancelEditSinglePdf = function() {
    editSpId = null;
    ['adm-sp-title','adm-sp-price','adm-sp-rzp','adm-sp-url','adm-sp-file','adm-sp-thumb'].forEach(i => { if ($(i)) $(i).value = ''; });
    if ($('adm-sp-head')) $('adm-sp-head').innerText = '🔒 Upload Premium PDF (Exam Folder Wise)';
    if ($('adm-sp-btn')) $('adm-sp-btn').innerText = '🔒 Publish Premium PDF';
    if ($('adm-sp-cancel')) $('adm-sp-cancel').classList.add('hidden');
  };
  window.admEditSinglePdf = async function(id) {
    const d = livePaidPdfs.find(x => x.id === id); if (!d) return;
    editSpId = id; $('adm-sp-title').value = d.title || '';
    if ($('adm-sp-exam')) $('adm-sp-exam').value = d.exam || 'All';
    if ($('adm-sp-subject')) $('adm-sp-subject').value = d.subject || 'History';
    if ($('adm-sp-cat')) $('adm-sp-cat').value = d.category || 'free_pdf';
    if ($('adm-sp-price')) $('adm-sp-price').value = d.price || 20;
    if ($('adm-sp-rzp')) $('adm-sp-rzp').value = d.rzpLink || '';
    if ($('adm-sp-url')) { $('adm-sp-url').value = ''; try { const ld = await db.collection('paid_pdf_links').doc(id).get(); if (ld.exists) $('adm-sp-url').value = ld.data().url || ''; } catch(_) {} }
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
    if (!t || (!f && !u && !editSpId)) return alert("Title aur PDF daalein!");
    if (f && f.size > 20*1024*1024) return alert("Max 20 MB.");
    const b = $('adm-sp-btn'), pr = $('adm-sp-prog'); b.disabled = true; b.innerText = "Saving...";
    try {
      const data = { title:t, exam:$('adm-sp-exam')?$('adm-sp-exam').value:'All', category:$('adm-sp-cat').value, subject:$('adm-sp-subject').value, price, isSinglePaid:true, rzpLink:cleanUrl(V('adm-sp-rzp')) };
      if (tf) data.thumb = await compressImg(tf, 600);
      if (editSpId) {
        const docId = editSpId, vbid = 'PDF_' + docId;
        if (f) { data.hasEmbeddedPdf = true; const old = await db.collection('batches').doc(vbid).collection('paid_pdf_chunks').where('materialId','==',docId).get(); for (const x of old.docs) await x.ref.delete(); const ch = await readPdfChunks(f, pr); for (let i = 0; i < ch.length; i += 4) { pr.innerText = `Uploading ${Math.min(i+4,ch.length)}/${ch.length}...`; await Promise.all(ch.slice(i,i+4).map((dt,k) => db.collection('batches').doc(vbid).collection('paid_pdf_chunks').add({materialId:docId,index:i+k,data:dt}))); } }
        else if (u) { data.hasEmbeddedPdf = false; await db.collection('paid_pdf_links').doc(docId).set({ batchId: vbid, url: u }); }
        await db.collection('paid_pdfs').doc(docId).update(data);
        pr.classList.add('hidden'); cancelEditSinglePdf(); alert("✅ Premium PDF Updated!");
      } else {
        data.hasEmbeddedPdf = !!f; data.createdAt = Date.now();
        const ref = await db.collection('paid_pdfs').add(data), vbid = 'PDF_' + ref.id;
        await db.collection('paid_pdfs').doc(ref.id).update({ batchId: vbid });
        if (f) { const ch = await readPdfChunks(f, pr); for (let i = 0; i < ch.length; i += 4) { pr.innerText = `Uploading ${Math.min(i+4,ch.length)}/${ch.length}...`; await Promise.all(ch.slice(i,i+4).map((dt,k) => db.collection('batches').doc(vbid).collection('paid_pdf_chunks').add({materialId:ref.id,index:i+k,data:dt}))); } }
        else await db.collection('paid_pdf_links').doc(ref.id).set({ batchId: vbid, url: u });
        pr.classList.add('hidden'); cancelEditSinglePdf();
        await autoNotify("NEW PREMIUM PDF", `${t} (${data.exam}) ₹${price} launched!`); alert("✅ Premium PDF Live!");
      }
    } catch (e) { alert("❌ " + e.message); } finally { b.disabled = false; b.innerText = editSpId ? "Update Premium PDF" : "🔒 Publish Premium PDF"; }
  };
})();
