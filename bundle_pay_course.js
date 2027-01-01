// =========================================================================
// BUNDLE #8: pay_fix.js + batch_students.js + auto_unlock.js + policies.js + content_guard.js + course_ui.js
// =========================================================================

// --- 1. pay_fix.js ---
;(function() {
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
  };

  window.openTestSeriesFolder = function(seriesId, fromWeekly = false, modeTab = 'full', subFilter = 'All', isUpdate = false) {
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

// --- 2. batch_students.js ---
;(function() {
  const esc = s => String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const escJs = s => String(s || '').replace(/\\/g,'\\\\').replace(/'/g,"\\'");

  let admAllUsers = [], folderKind = 'batch', openFolder = null, addSearchQ = '', allUserSearchQ = '', showAddBox = false, bsUnsub = null;

  function getFoldersByKind(kind) {
    if (kind === 'batch') return liveBatches.filter(b => !b.isTestSeries).map(b => ({ key: b.id, title: b.title, sub: `${b.exam||'All'} • ₹${b.price||0}`, icon: '📚', col: 'indigo' }));
    if (kind === 'series') return liveBatches.filter(b => b.isTestSeries && Number(b.price) > 0).map(b => ({ key: b.id, title: b.title, sub: `${b.exam||'All'} • ₹${b.price||0}`, icon: '🏆', col: 'amber' }));
    return livePaidPdfs.filter(p => !!p.isSinglePaid).map(p => ({ key: 'PDF_' + p.id, title: p.title, sub: `${p.exam||'All'} • ₹${p.price||20}`, icon: '🔒', col: 'purple' }));
  }

  function getItemTitleByKey(key) {
    if (String(key).startsWith('PDF_')) {
      const p = livePaidPdfs.find(x => 'PDF_' + x.id === key);
      return p ? `📄 ${p.title}` : '📄 PDF';
    }
    const b = liveBatches.find(x => x.id === key);
    return b ? (b.isTestSeries ? `🏆 ${b.title}` : `📚 ${b.title}`) : null;
  }

  function ensureFolderBox() {
    const paySec = $('adm-sec-payments');
    if (!paySec || $('adm-student-folders')) return;
    const boxHtml = `
      <div id="adm-student-folders" class="bg-white p-3.5 rounded-2xl border-2 border-emerald-300 space-y-2.5 shadow-sm">
        <div class="flex items-center justify-between">
          <h4 class="font-extrabold text-xs text-emerald-900">📁 Batch-Wise Students Folders (Add / Remove)</h4>
          <span id="bs-total-users" class="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">0 Users</span>
        </div>
        <div id="bs-kind-tabs" class="grid grid-cols-3 gap-1.5"></div>
        <div id="bs-folder-body" class="space-y-2 text-xs"></div>
      </div>`;
    const logoBox = $('adm-logo-box');
    if (logoBox) logoBox.insertAdjacentHTML('afterend', boxHtml);
    else paySec.insertAdjacentHTML('afterbegin', boxHtml);

    if ($('adm-list-users') && !$('adm-user-search')) {
      $('adm-list-users').insertAdjacentHTML('beforebegin', `<input id="adm-user-search" oninput="bsSetAllUserSearch(this.value)" type="text" placeholder="🔍 Student search karein (Name / Phone / Email)..." class="w-full border rounded-xl p-2 text-xs bg-slate-50 mb-2">`);
    }
  }

  window.bsSwitchKind = function(k) { folderKind = k; openFolder = null; showAddBox = false; addSearchQ = ''; renderStudentFolders(); };
  window.bsOpenFolder = function(key, title) { openFolder = { key, title }; showAddBox = false; addSearchQ = ''; renderStudentFolders(); };
  window.bsCloseFolder = function() { openFolder = null; showAddBox = false; addSearchQ = ''; renderStudentFolders(); };
  window.bsToggleAddBox = function() { showAddBox = !showAddBox; addSearchQ = ''; renderStudentFolders(); };
  window.bsSetAddSearch = function(val) { addSearchQ = val.trim().toLowerCase(); renderAddStudentList(); };
  window.bsSetAllUserSearch = function(val) { allUserSearchQ = val.trim().toLowerCase(); renderUpgradedUsersList(); };

  window.bsAddStudent = async function(uid, key, uName, fTitle) {
    try {
      await db.collection('users').doc(uid).update({ purchasedBatches: firebase.firestore.FieldValue.arrayUnion(key) });
      alert(`✅ ${uName} ko "${fTitle}" mein Add kar diya!`);
    } catch (e) { alert("❌ " + e.message); }
  };

  window.bsRemoveStudent = async function(uid, key, uName, fTitle) {
    if (!confirm(`Kya aap ${uName} ko "${fTitle}" se Remove karna chahte hain?`)) return;
    try {
      await db.collection('users').doc(uid).update({ purchasedBatches: firebase.firestore.FieldValue.arrayRemove(key) });
      alert(`✅ ${uName} ko "${fTitle}" se Remove kar diya!`);
    } catch (e) { alert("❌ " + e.message); }
  };

  function renderAddStudentList() {
    const box = $('bs-add-list'); if (!box || !openFolder) return;
    const key = openFolder.key;
    const notIn = admAllUsers.filter(u => !(u.purchasedBatches || []).includes(key)).filter(u => {
      if (!addSearchQ) return true;
      return `${u.name||''} ${u.phone||''} ${u.email||''}`.toLowerCase().includes(addSearchQ);
    });
    box.innerHTML = notIn.length ? notIn.slice(0, 30).map(u => `
      <div class="bg-white p-2 rounded-xl border border-emerald-200 flex justify-between items-center gap-2">
        <div class="min-w-0"><p class="font-bold text-slate-900 truncate">${esc(u.name||'Student')} <span class="font-normal text-slate-500">(${esc(u.phone||'-')})</span></p><p class="text-[10px] text-slate-500 truncate">${esc(u.email||'')}</p></div>
        <button onclick="bsAddStudent('${u.id}','${escJs(key)}','${escJs(u.name||'Student')}','${escJs(openFolder.title)}')" class="bg-emerald-600 text-white px-2.5 py-1 rounded-lg text-[11px] font-extrabold shrink-0">+ Add</button>
      </div>`).join('') : `<p class="text-[11px] text-slate-400 text-center py-2">Koi bacha nahi mila (ya sab already add hain).</p>`;
  }

  function renderStudentFolders() {
    ensureFolderBox();
    const tabs = $('bs-kind-tabs'), body = $('bs-folder-body');
    if (!tabs || !body) return;
    if ($('bs-total-users')) $('bs-total-users').innerText = `${admAllUsers.length} Total`;

    tabs.innerHTML = [['batch','📚 Batches'],['series','🏆 Test Series'],['pdf','🔒 Premium PDF']].map(([k,l]) =>
      `<button onclick="bsSwitchKind('${k}')" class="py-1.5 rounded-xl text-[11px] font-extrabold ${folderKind===k?'bg-[#2740a8] text-white shadow':'bg-slate-100 text-slate-700'}">${l}</button>`
    ).join('');

    if (openFolder) {
      const key = openFolder.key;
      const enrolled = admAllUsers.filter(u => (u.purchasedBatches || []).includes(key));
      body.innerHTML = `
        <div class="bg-emerald-50 border border-emerald-200 rounded-xl p-2.5 flex items-center justify-between gap-2">
          <div class="flex items-center gap-2 min-w-0">
            <button onclick="bsCloseFolder()" class="bg-white border px-2 py-1 rounded-lg font-extrabold text-slate-700 shrink-0">← Back</button>
            <div class="min-w-0"><p class="font-extrabold text-xs text-emerald-950 truncate">${esc(openFolder.title)}</p><p class="text-[10px] font-bold text-emerald-700">👥 ${enrolled.length} Enrolled Students</p></div>
          </div>
          <button onclick="bsToggleAddBox()" class="${showAddBox?'bg-slate-700':'bg-emerald-600'} text-white px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold shrink-0">${showAddBox?'Close':'+ Add Student'}</button>
        </div>
        ${showAddBox ? `<div class="bg-slate-50 border-2 border-emerald-300 rounded-xl p-2.5 space-y-2"><input oninput="bsSetAddSearch(this.value)" value="${esc(addSearchQ)}" type="text" placeholder="🔍 Student search karein (Name / Phone / Email)..." class="w-full bg-white border rounded-xl p-2 text-xs"><div id="bs-add-list" class="space-y-1.5 max-h-52 overflow-y-auto"></div></div>` : ''}
        <div class="space-y-1.5 max-h-64 overflow-y-auto">
          ${enrolled.length ? enrolled.map((u, i) => `
            <div class="bg-white p-2.5 rounded-xl border border-slate-200 flex justify-between items-center gap-2">
              <div class="min-w-0"><p class="font-bold text-slate-900 truncate">${i+1}. ${esc(u.name||'Student')} <span class="font-normal text-slate-500">(${esc(u.phone||'-')})</span></p><p class="text-[10px] text-slate-500 truncate">${esc(u.email||'')}</p></div>
              <button onclick="bsRemoveStudent('${u.id}','${escJs(key)}','${escJs(u.name||'Student')}','${escJs(openFolder.title)}')" class="bg-rose-50 border border-rose-200 text-rose-600 px-2.5 py-1 rounded-lg text-[11px] font-extrabold shrink-0">✕ Remove</button>
            </div>`).join('') : `<div class="p-4 text-center text-slate-400 border border-dashed rounded-xl">Is folder mein abhi koi bacha add nahi hai.<br>Upar <b>+ Add Student</b> dabakar bache jodein!</div>`}
        </div>`;
      if (showAddBox) renderAddStudentList();
    } else {
      const list = getFoldersByKind(folderKind);
      body.innerHTML = list.length ? list.map(f => {
        const cnt = admAllUsers.filter(u => (u.purchasedBatches || []).includes(f.key)).length;
        return `<button onclick="bsOpenFolder('${escJs(f.key)}','${escJs(f.title)}')" class="w-full bg-slate-50 hover:bg-indigo-50/60 p-2.5 rounded-xl border border-slate-200 flex items-center justify-between gap-2 text-left">
          <div class="flex items-center gap-2.5 min-w-0">
            <span class="w-9 h-9 rounded-xl bg-white border flex items-center justify-center text-base shrink-0 shadow-sm">${f.icon}</span>
            <div class="min-w-0"><p class="font-extrabold text-xs text-slate-900 truncate">${esc(f.title)}</p><p class="text-[10px] text-slate-500">${esc(f.sub)}</p></div>
          </div>
          <div class="flex items-center gap-1.5 shrink-0">
            <span class="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full text-[10px] font-extrabold">👥 ${cnt}</span>
            <span class="text-slate-400 font-bold">›</span>
          </div>
        </button>`;
      }).join('') : `<p class="text-center text-slate-400 py-4">Is category mein abhi koi folder nahi bana hai.</p>`;
    }
  }

  function renderUpgradedUsersList() {
    const box = $('adm-list-users'); if (!box) return;
    const filt = admAllUsers.filter(u => !allUserSearchQ || `${u.name||''} ${u.phone||''} ${u.email||''}`.toLowerCase().includes(allUserSearchQ));
    box.innerHTML = filt.map(d => {
      const chips = (d.purchasedBatches || []).map(k => {
        const nm = getItemTitleByKey(k); if (!nm) return '';
        return `<span class="inline-flex items-center gap-1 bg-emerald-50 border border-emerald-200 text-emerald-800 px-2 py-0.5 rounded-full text-[10px] font-bold">${esc(nm)} <button onclick="bsRemoveStudent('${d.id}','${escJs(k)}','${escJs(d.name||'Student')}','${escJs(nm)}')" class="text-rose-600 font-extrabold ml-0.5">✕</button></span>`;
      }).filter(Boolean).join('');
      return `<div class="p-2.5 border rounded-xl space-y-1.5 bg-white">
        <div class="flex justify-between items-center gap-1">
          <div class="min-w-0"><b class="truncate block">${esc(d.name||'Student')}</b><span class="text-[10px] text-slate-500">${esc(d.phone||'')} • ${esc(d.email||'')}</span></div>
          <div class="flex gap-1 shrink-0">
            <button onclick="admGrantBatch('${d.id}')" class="bg-emerald-600 text-white px-1.5 py-1 rounded font-bold text-[10px]">+Batch</button>
            <button onclick="admGrantTestSeries('${d.id}')" class="bg-cyan-600 text-white px-1.5 py-1 rounded font-bold text-[10px]">+Series</button>
            <button onclick="admGrantSinglePdf('${d.id}')" class="bg-orange-500 text-white px-1.5 py-1 rounded font-bold text-[10px]">+PDF</button>
          </div>
        </div>
        ${chips ? `<div class="flex flex-wrap gap-1 pt-1 border-t">${chips}</div>` : ''}
      </div>`;
    }).join('') || '<p class="text-slate-400 text-center py-3">Koi student nahi mila.</p>';
  }

  function startBsSync() {
    ensureFolderBox();
    if (bsUnsub) bsUnsub();
    bsUnsub = db.collection('users').onSnapshot(s => {
      admAllUsers = s.docs.map(doc => ({ id: doc.id, ...doc.data() })).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      renderStudentFolders();
      renderUpgradedUsersList();
    }, () => {});
  }

  const _origStartAdmBs = window.startAdminListeners;
  window.startAdminListeners = function() {
    if (_origStartAdmBs) _origStartAdmBs();
    startBsSync();
  };
  db.collection('batches').onSnapshot(() => { if (admAllUsers.length) renderStudentFolders(); }, () => {});
  db.collection('paid_pdfs').onSnapshot(() => { if (admAllUsers.length) renderStudentFolders(); }, () => {});
})();

// --- 3. auto_unlock.js ---
;(function() {
  const esc = s => String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const escJs = s => String(s || '').replace(/\\/g,'\\\\').replace(/'/g,"\\'");

  if (!window.Razorpay && !document.querySelector('script[src*="checkout.razorpay.com"]')) {
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    document.head.appendChild(s);
  }

  let curPayItem = null, payReqUnsub = null;

  function buildAutoPayUI(itemKey, title, price, label) {
    curPayItem = { itemKey, title, price: Number(price || 0), label };
    return `
      <button id="au-inst-btn" type="button" onclick="auPayInstant()" class="w-full bg-[#3b5bdb] text-white py-3.5 rounded-xl text-sm font-extrabold shadow-lg">💳 Pay ₹${price} & Unlock Instantly</button>
      <p class="text-[11px] text-emerald-700 font-semibold text-center">⚡ GPay • PhonePe • Paytm • UPI — Payment ke 1 sec mein Auto-Unlock!</p>
      <div class="pt-1 text-center">
        <button type="button" onclick="$('au-utr-wrap').classList.toggle('hidden')" class="text-[11px] font-bold text-slate-400 underline">Already paid & not unlocked? Click here ▾</button>
      </div>
      <div id="au-utr-wrap" class="hidden bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2">
        <p class="text-[11px] font-bold text-slate-700">Payment ID / UTR bhejein (Support Help):</p>
        <input id="au-utr-in" type="text" placeholder="Payment ID (pay_...) ya 12-digit UTR" class="w-full bg-white border rounded-lg p-2 text-xs">
        <button id="au-utr-btn" type="button" onclick="auSubmitUtr()" class="w-full bg-slate-900 text-white py-2 rounded-lg text-xs font-bold">Submit for Support Unlock</button>
      </div>`;
  }

  window.auPayInstant = async function() {
    if (!currentUser) return alert("Pehle Login karein!");
    if (!curPayItem || curPayItem.price <= 0) return;
    const b = $('au-inst-btn'); b.disabled = true; b.innerText = "Opening Razorpay...";
    try {
      const ord = await callApi({ action: "createOrder", amount: curPayItem.price }, 25000);
      if (!ord || !ord.ok || !ord.orderId) throw new Error((ord && ord.msg) || "Order create nahi hua!");
      if (!window.Razorpay) throw new Error("Razorpay load ho raha hai, 2 second baad dubara click karein!");
      const rzp = new window.Razorpay({
        key: ord.key,
        amount: ord.amount,
        currency: "INR",
        name: "SSC MIND MAP",
        description: curPayItem.title,
        order_id: ord.orderId,
        webview_intent: true,
        method: { upi: true, card: true, netbanking: true, wallet: true },
        prefill: { name: userProfile.name || "", email: currentUser.email || "", contact: userProfile.phone || "" },
        theme: { color: "#2740a8" },
        modal: {
          ondismiss: function() {
            b.disabled = false;
            b.innerText = `💳 Pay ₹${curPayItem.price} & Unlock Instantly`;
          }
        },
        handler: async function(resp) {
          b.disabled = true; b.innerText = "Verifying & Unlocking...";
          try {
            const ver = await callApi({
              action: "verifyPayment",
              orderId: resp.razorpay_order_id,
              paymentId: resp.razorpay_payment_id,
              signature: resp.razorpay_signature,
              uid: currentUser.uid,
              batchId: curPayItem.itemKey
            }, 30000);
            if (!ver || !ver.ok) throw new Error((ver && ver.msg) || "Verification failed");
            if (!userProfile.purchasedBatches) userProfile.purchasedBatches = [];
            if (!userProfile.purchasedBatches.includes(curPayItem.itemKey)) userProfile.purchasedBatches.push(curPayItem.itemKey);
            goBack();
            alert(`🎉 Payment Successful!\n"${curPayItem.title}" turant UNLOCK ho gaya hai!`);
            if (window.renderTopBatches) renderTopBatches();
            if ($('listModal') && !$('listModal').classList.contains('hidden')) goBack();
            if ($('courseModal') && !$('courseModal').classList.contains('hidden')) openCourseModal(curPayItem.itemKey, 'content', true);
            else if ($('tab-tests') && !$('tab-tests').classList.contains('hidden')) openTestsByTag('Paid Test Series');
            else if ($('tab-batches') && !$('tab-batches').classList.contains('hidden')) openCoursesList(false, 'my');
          } catch (ve) {
            alert("Payment ho gaya lekin auto-unlock mein error aaya: " + ve.message + "\nPayment ID: " + resp.razorpay_payment_id);
          } finally { b.disabled = false; b.innerText = `💳 Pay ₹${curPayItem.price} & Unlock Instantly`; }
        }
      });
      rzp.open();
    } catch (e) {
      alert("❌ " + e.message);
    } finally {
      b.disabled = false; b.innerText = `💳 Pay ₹${curPayItem.price} & Unlock Instantly`;
    }
  };

  window.auSubmitUtr = async function() {
    if (!currentUser || !curPayItem) return alert("Login karein!");
    const utr = V('au-utr-in');
    if (utr.length < 6) return alert("Sahi UTR Number ya Razorpay Payment ID (pay_...) daalein!");
    const b = $('au-utr-btn'); b.disabled = true; b.innerText = "Submitting...";
    try {
      await db.collection('payment_requests').add({
        userId: currentUser.uid, userName: userProfile.name || 'Student',
        phone: userProfile.phone || '', email: currentUser.email || '',
        itemKey: curPayItem.itemKey, itemTitle: curPayItem.title,
        price: curPayItem.price, utr, status: 'pending', createdAt: Date.now()
      });
      $('au-utr-in').value = '';
      alert("✅ Payment ID Submit Ho Gayi! Admin turant verify karke unlock kar denge.");
    } catch (e) { alert("❌ " + e.message); }
    finally { b.disabled = false; b.innerText = "Submit for Support Unlock"; }
  };

  const _origPaidPop = window.openPaidTestPayPopup;
  window.openPaidTestPayPopup = function(obj, isSeries) {
    _origPaidPop(obj, isSeries);
    const b = isSeries ? obj : liveBatches.find(x => x.id === (obj && obj.batchId));
    const key = b ? b.id : ((obj && obj.batchId && obj.batchId !== 'FREE') ? obj.batchId : '');
    const title = b ? b.title : ((obj && obj.title) || 'Paid Test Series');
    const price = b ? Number(b.price || 49) : 49;
    if (key) $('rzp-options-body').innerHTML = `<div class="bg-amber-50 border border-amber-200 rounded-xl p-2.5 text-xs text-amber-900 font-semibold">🔒 Ye Paid Test Series abhi <b>Locked</b> hai. Pay karte hi turant unlock ho jayegi.</div>` + buildAutoPayUI(key, title, price, 'Paid Test Series');
  };

  const _origRzpBody = window.renderRzpModalBody;
  window.renderRzpModalBody = function(b, discounted) {
    _origRzpBody(b, discounted);
    const p = discounted ? Number(b.discountPrice) : Number(b.price);
    if (p > 0) $('rzp-options-body').innerHTML = buildAutoPayUI(b.id, b.title, p, 'Batch');
  };

  const _origPdfPop = window.buySinglePdfModal;
  window.buySinglePdfModal = function(isPaidCol, id) {
    _origPdfPop(isPaidCol, id);
    const m = (isPaidCol ? livePaidPdfs : liveFreePdfs).find(x => x.id === id); if (!m) return;
    const price = Number(m.price || 20);
    $('rzp-options-body').innerHTML = `<div class="bg-purple-50 border border-purple-200 rounded-xl p-2.5 text-xs text-purple-900 font-semibold">🔒 Ye Premium PDF abhi <b>Locked</b> hai. Pay karte hi turant unlock ho jayegi.</div>` + buildAutoPayUI('PDF_' + m.id, m.title, price, 'Premium PDF');
  };

  window.auApprovePay = async function(reqId, uid, itemKey, uName, title) {
    if (!confirm(`Approve karein?\nStudent: ${uName}\nItem: ${title}`)) return;
    try {
      await db.collection('users').doc(uid).update({ purchasedBatches: firebase.firestore.FieldValue.arrayUnion(itemKey) });
      await db.collection('payment_requests').doc(reqId).update({ status: 'approved', approvedAt: Date.now() });
      alert(`✅ "${title}" ${uName} ke liye UNLOCK ho gaya!`);
    } catch (e) { alert("❌ " + e.message); }
  };
  window.auRejectPay = async function(reqId) { if (confirm("Reject/Delete karein?")) await db.collection('payment_requests').doc(reqId).delete(); };

  function startPayReqListener() {
    const sec = $('adm-sec-payments');
    if (sec && !$('adm-pay-reqs-box')) {
      sec.insertAdjacentHTML('afterbegin', `<div id="adm-pay-reqs-box" class="bg-white p-3.5 rounded-2xl border-2 border-amber-400 space-y-2 shadow-sm"><div class="flex items-center justify-between"><h4 class="font-extrabold text-xs text-amber-900">🔔 Payment Unlock Requests (1-Tap Approve)</h4><span id="au-pend-cnt" class="bg-rose-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">0</span></div><div id="adm-pay-reqs-list" class="space-y-2 text-xs max-h-64 overflow-y-auto"></div></div>`);
    }
    if (payReqUnsub) payReqUnsub();
    payReqUnsub = db.collection('payment_requests').onSnapshot(s => {
      const docs = s.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      if ($('au-pend-cnt')) $('au-pend-cnt').innerText = docs.filter(d => d.status === 'pending').length;
      if ($('adm-pay-reqs-list')) {
        $('adm-pay-reqs-list').innerHTML = docs.length ? docs.slice(0, 30).map(d => `<div class="p-2.5 rounded-xl border ${d.status==='pending'?'bg-amber-50 border-amber-300':'bg-slate-50 border-slate-200'} flex justify-between items-start gap-2"><div class="min-w-0"><b>${esc(d.userName)}</b> (${esc(d.phone||d.email)})<br><span class="text-[#2740a8] font-bold">${esc(d.itemTitle)} • ₹${d.price||0}</span><br><span class="text-[11px] font-mono text-slate-700">UTR/ID: <b>${esc(d.utr)}</b></span></div>${d.status === 'pending' ? `<div class="flex flex-col gap-1 shrink-0"><button onclick="auApprovePay('${d.id}','${d.userId}','${escJs(d.itemKey)}','${escJs(d.userName)}','${escJs(d.itemTitle)}')" class="bg-emerald-600 text-white px-2.5 py-1 rounded-lg font-extrabold text-[11px]">✅ Unlock</button><button onclick="auRejectPay('${d.id}')" class="bg-rose-100 text-rose-700 px-2.5 py-0.5 rounded-lg font-bold text-[10px]">✕ Reject</button></div>` : `<span class="text-[10px] font-extrabold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full shrink-0">Approved ✅</span>`}</div>`).join('') : '<p class="text-slate-400 text-center py-2">Abhi koi payment request nahi hai.</p>';
      }
    }, () => {});
  }

  const _origAdmAu = window.startAdminListeners;
  window.startAdminListeners = function() { if (_origAdmAu) _origAdmAu(); startPayReqListener(); };
})();

// --- 4. policies.js ---
;(function() {
  const POLICIES = {
    contact: {
      title: "Contact Us",
      body: `<p><b>Brand / Platform:</b> SSC MIND MAP (Online Competitive Exam Coaching)</p>
        <p><b>Owner / Legal Name:</b> Suresh Choudhary</p>
        <p><b>Support Email:</b> <a href="mailto:suresh978464@gmail.com" class="text-[#3b5bdb] font-bold underline">suresh978464@gmail.com</a></p>
        <p><b>Address:</b> Rajasthan, India</p>
        <p><b>Website:</b> https://suresh978464-max.github.io/SSC-Mind-Map/</p>
        <p><b>Support Timings:</b> Monday to Saturday, 9:00 AM – 7:00 PM IST</p>
        <p class="pt-1 text-slate-500">For any course access, payment, or technical query, please email us with your registered email address and Razorpay Payment ID.</p>`
    },
    terms: {
      title: "Terms & Conditions",
      body: `<p>Welcome to <b>SSC MIND MAP</b>. By accessing or purchasing any course, test series, or PDF study material on our platform, you agree to the following terms:</p>
        <ul class="list-disc pl-4 space-y-1.5">
          <li>All video lectures, PDF notes, books, and online mock tests are digital educational resources intended for personal exam preparation (SSC CGL, CHSL, GD, Delhi Police, MTS, Railway).</li>
          <li>Each account is strictly for single-student use. Sharing credentials, redistributing PDFs, or recording/reselling content is strictly prohibited and may lead to account termination.</li>
          <li>All prices are displayed clearly in Indian Rupees (INR ₹) prior to checkout.</li>
          <li>Course validity is mentioned on each batch/series card (typically 6 to 12 months from activation).</li>
          <li>We reserve the right to update course schedules, pricing, or platform features to improve student experience.</li>
        </ul>`
    },
    privacy: {
      title: "Privacy Policy",
      body: `<p><b>SSC MIND MAP</b> respects your privacy and protects your personal data:</p>
        <ul class="list-disc pl-4 space-y-1.5">
          <li><b>Information Collected:</b> We collect your Name, Email Address, Mobile Number, State/City, and Target Exam solely to create your learning account, deliver courses, and generate exam rank/progress reports.</li>
          <li><b>Payment Security:</b> All online payments are processed securely via <b>Razorpay</b>. We do not store your credit/debit card numbers, CVV, UPI PIN, or net-banking credentials on our servers.</li>
          <li><b>Data Usage:</b> Your data is used only for login verification (OTP), order unlocking, and important exam notifications. We never sell or rent user data to third parties.</li>
          <li><b>Data Deletion:</b> You may request account or data deletion anytime by emailing <b>suresh978464@gmail.com</b>.</li>
        </ul>`
    },
    refund: {
      title: "Cancellation & Refund Policy",
      body: `<p>All products on <b>SSC MIND MAP</b> (Paid Batches, Paid Test Series, and Premium PDFs) are digital educational goods delivered instantly upon purchase:</p>
        <ul class="list-disc pl-4 space-y-1.5">
          <li><b>No Cancellation After Access:</b> Once a digital batch, test series, or PDF is unlocked in your account, the purchase cannot be cancelled or refunded.</li>
          <li><b>Duplicate / Failed Transaction Refund:</b> If an amount is deducted twice or debited without unlocking your course due to a technical error, please email <b>suresh978464@gmail.com</b> within 48 hours with your Razorpay Payment ID / UTR.</li>
          <li><b>Refund Timeline:</b> Verified duplicate/failed payment refunds will be credited back to the original payment source within <b>5–7 working days</b>.</li>
        </ul>`
    },
    shipping: {
      title: "Digital Delivery Policy",
      body: `<p><b>SSC MIND MAP</b> delivers 100% digital educational content (Online Classes, Mock Tests, and E-Books/PDFs). No physical shipping is required.</p>
        <ul class="list-disc pl-4 space-y-1.5">
          <li><b>Delivery Mode:</b> Purchased courses, test series, and PDFs are unlocked digitally inside your registered SSC MIND MAP account.</li>
          <li><b>Delivery Time:</b> Instant activation upon successful payment via Razorpay (or within 2 hours for manually verified payments).</li>
          <li><b>Support:</b> If your purchase does not appear in "My Courses" or "Paid Test Series", contact <b>suresh978464@gmail.com</b>.</li>
        </ul>`
    }
  };

  if (!document.getElementById('policyViewModal')) {
    document.body.insertAdjacentHTML('beforeend', `
      <div id="policyViewModal" class="hidden fixed inset-0 bg-black/60 z-[95] flex items-center justify-center p-4">
        <div class="bg-white w-full max-w-md rounded-2xl p-5 space-y-3 max-h-[82%] flex flex-col shadow-2xl">
          <div class="flex items-center justify-between border-b pb-2.5 shrink-0">
            <h3 id="pol-title" class="font-extrabold text-base text-[#1a2e8a]">Policy</h3>
            <button type="button" onclick="document.getElementById('policyViewModal').classList.add('hidden')" class="w-8 h-8 rounded-full bg-slate-100 text-slate-700 font-bold text-xs flex items-center justify-center">✕</button>
          </div>
          <div id="pol-body" class="flex-1 overflow-y-auto text-xs text-slate-700 leading-relaxed space-y-2.5 pr-1"></div>
          <button type="button" onclick="document.getElementById('policyViewModal').classList.add('hidden')" class="w-full bg-[#3b5bdb] text-white py-2.5 rounded-xl text-xs font-bold shrink-0">Close</button>
        </div>
      </div>`);
  }

  window.openPolicyModal = function(key) {
    const p = POLICIES[key]; if (!p) return;
    document.getElementById('pol-title').innerText = p.title;
    document.getElementById('pol-body').innerHTML = p.body;
    document.getElementById('policyViewModal').classList.remove('hidden');
  };

  const linksHtml = `
    <div id="rzp-policy-footer" class="pt-4 border-t border-slate-200 text-center space-y-1.5">
      <div class="flex flex-wrap justify-center gap-x-2.5 gap-y-1 text-[11px] font-semibold text-slate-500">
        <button type="button" onclick="openPolicyModal('contact')" class="hover:text-[#3b5bdb] underline">Contact Us</button>
        <span>•</span>
        <button type="button" onclick="openPolicyModal('terms')" class="hover:text-[#3b5bdb] underline">Terms & Conditions</button>
        <span>•</span>
        <button type="button" onclick="openPolicyModal('privacy')" class="hover:text-[#3b5bdb] underline">Privacy Policy</button>
        <span>•</span>
        <button type="button" onclick="openPolicyModal('refund')" class="hover:text-[#3b5bdb] underline">Refund Policy</button>
        <span>•</span>
        <button type="button" onclick="openPolicyModal('shipping')" class="hover:text-[#3b5bdb] underline">Delivery Policy</button>
      </div>
      <p class="text-[10px] text-slate-400">© 2026 SSC MIND MAP • Support: suresh978464@gmail.com</p>
    </div>`;

  const gateWrap = document.querySelector('#auth-gate > div');
  if (gateWrap && !document.getElementById('rzp-policy-footer')) {
    gateWrap.insertAdjacentHTML('beforeend', linksHtml);
  }

  const drawerFooter = document.querySelector('#sideDrawer .border-t');
  if (drawerFooter && !document.getElementById('drawer-policy-btn')) {
    drawerFooter.insertAdjacentHTML('afterbegin', `<button id="drawer-policy-btn" type="button" onclick="openPolicyModal('contact')" class="w-full py-2 rounded-xl bg-slate-100 text-slate-700 font-bold text-xs">📄 Policies & Contact Us</button>`);
  }
})();

// --- 5. content_guard.js (v2: Fullscreen + No Watermark) ---
;(function() {
  const esc = s => String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const isAdm = () => !!(currentUser && (currentUser.email || '').toLowerCase() === ADMIN_EMAIL);

  const st = document.createElement('style');
  st.textContent = `
    @media print { body { display: none !important; } }
    #pdfViewerModal canvas, #secureVideoModal video, #secureVideoModal iframe {
      -webkit-touch-callout: none !important;
      user-select: none !important;
      -webkit-user-select: none !important;
    }
    #secureVideoModal { width: 100vw; height: 100vh; height: 100dvh; background: #000; }
    #sv-body { width: 100%; height: 100%; min-height: 0; }
    .sv-yt-wrap { position: relative; width: 100%; aspect-ratio: 16 / 9; max-height: 100%; background: #000; }
    .sv-float-ctrl { display: none; }
    #secureVideoModal.sv-fs #sv-header,
    #secureVideoModal:fullscreen #sv-header,
    #secureVideoModal:-webkit-full-screen #sv-header { display: none !important; }
    #secureVideoModal.sv-fs .sv-yt-wrap,
    #secureVideoModal:fullscreen .sv-yt-wrap,
    #secureVideoModal:-webkit-full-screen .sv-yt-wrap { width: 100% !important; height: 100% !important; aspect-ratio: auto !important; }
    #secureVideoModal.sv-fs .sv-float-ctrl,
    #secureVideoModal:fullscreen .sv-float-ctrl,
    #secureVideoModal:-webkit-full-screen .sv-float-ctrl { display: flex !important; }
    @media (orientation: landscape) and (max-height: 600px) {
      #secureVideoModal #sv-header { display: none !important; }
      #secureVideoModal .sv-yt-wrap { width: 100% !important; height: 100% !important; aspect-ratio: auto !important; }
      #secureVideoModal .sv-float-ctrl { display: flex !important; }
    }
  `;
  document.head.appendChild(st);

  const allowTarget = el => isAdm() || (el && el.closest && el.closest('input, textarea, #adminModal'));
  document.addEventListener('contextmenu', e => { if (!allowTarget(e.target)) e.preventDefault(); });
  document.addEventListener('copy', e => { if (!allowTarget(e.target)) { e.preventDefault(); alert("🔒 Content copy/share karna mana hai!"); } });
  document.addEventListener('cut', e => { if (!allowTarget(e.target)) e.preventDefault(); });
  document.addEventListener('dragstart', e => { if (!allowTarget(e.target)) e.preventDefault(); });
  document.addEventListener('keydown', e => {
    if (allowTarget(e.target)) return;
    const k = (e.key || '').toLowerCase();
    if ((e.ctrlKey || e.metaKey) && ['c','s','p','u','a'].includes(k)) { e.preventDefault(); alert("🔒 Download / Copy / Print disabled hai!"); }
    if (e.key === 'PrintScreen') { e.preventDefault(); alert("🔒 Screenshot disabled hai!"); }
  });

  function parseYtId(u) {
    const m = String(u || '').match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|live\/|shorts\/))([a-zA-Z0-9_-]{11})/);
    return m ? m[1] : null;
  }
  function parseDriveIdSafe(u) {
    const m1 = String(u || '').match(/\/file\/d\/([a-zA-Z0-9_-]+)/), m2 = String(u || '').match(/[?&]id=([a-zA-Z0-9_-]+)/);
    return m1 ? m1[1] : (m2 ? m2[1] : null);
  }
  function isPaidBatchId(bid) {
    if (!bid || bid === 'FREE') return false;
    const b = liveBatches.find(x => x.id === bid);
    return !b || Number(b.price) > 0;
  }

  if (!$('secureVideoModal')) {
    document.body.insertAdjacentHTML('beforeend', `
      <div id="secureVideoModal" class="hidden fixed inset-0 bg-black z-[80] flex flex-col">
        <div id="sv-header" class="rwa-header text-white px-3.5 py-3 flex items-center justify-between gap-2 shrink-0">
          <div class="flex items-center gap-2 min-w-0">
            <button onclick="closeSecureVideo()" class="p-1.5 bg-white/20 rounded-full shrink-0"><i data-lucide="arrow-left" class="w-4 h-4"></i></button>
            <h3 id="sv-title" class="font-bold text-sm truncate">Protected Class</h3>
          </div>
          <button onclick="toggleSecureFs()" class="text-[11px] font-extrabold bg-white/20 hover:bg-white/30 px-2.5 py-1 rounded-lg shrink-0 flex items-center gap-1">⛶ Full</button>
        </div>
        <div class="sv-float-ctrl fixed top-2 left-2 z-[95] items-center gap-1.5">
          <button onclick="closeSecureVideo()" class="bg-black/55 text-white px-2.5 py-1.5 rounded-full text-[11px] font-bold backdrop-blur border border-white/20 flex items-center gap-1">← Back</button>
          <button onclick="toggleSecureFs()" class="bg-black/55 text-white px-2.5 py-1.5 rounded-full text-[11px] font-bold backdrop-blur border border-white/20">⛶ Exit Full</button>
        </div>
        <div id="sv-body" class="flex-1 relative flex items-center justify-center bg-black overflow-hidden"></div>
      </div>`);
  }

  function exitNativeFs() {
    const modal = $('secureVideoModal');
    if (modal) modal.classList.remove('sv-fs');
    try {
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      else if (document.webkitFullscreenElement) document.webkitExitFullscreen();
    } catch (_) {}
    try { if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch (_) {}
  }

  window.toggleSecureFs = async function() {
    const modal = $('secureVideoModal');
    if (!modal) return;
    const isFs = !!(document.fullscreenElement || document.webkitFullscreenElement || modal.classList.contains('sv-fs'));
    if (isFs) {
      exitNativeFs();
    } else {
      modal.classList.add('sv-fs');
      try {
        if (modal.requestFullscreen) await modal.requestFullscreen();
        else if (modal.webkitRequestFullscreen) modal.webkitRequestFullscreen();
      } catch (_) {}
      try { if (screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape'); } catch (_) {}
    }
  };

  document.addEventListener('fullscreenchange', () => {
    const modal = $('secureVideoModal');
    if (!document.fullscreenElement && modal) {
      modal.classList.remove('sv-fs');
      try { if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch (_) {}
    }
  });

  window.closeSecureVideo = function() {
    exitNativeFs();
    if ($('sv-body')) $('sv-body').innerHTML = '';
    goBack();
  };

  const _origCloseModalCg = window.closeModal;
  if (_origCloseModalCg) {
    window.closeModal = function(id) {
      if (id === 'secureVideoModal') {
        exitNativeFs();
        if ($('sv-body')) $('sv-body').innerHTML = '';
      }
      return _origCloseModalCg(id);
    };
  }

  function openProtectedVideoPlayer(title, url) {
    $('sv-title').innerText = title || 'Paid Class';
    const yt = parseYtId(url), dr = parseDriveIdSafe(url);
    let playerHtml = '';
    if (yt) {
      playerHtml = `<div class="sv-yt-wrap">
        <iframe src="https://www.youtube-nocookie.com/embed/${yt}?rel=0&modestbranding=1&iv_load_policy=3&playsinline=1&fs=1" class="w-full h-full border-0" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen webkitallowfullscreen mozallowfullscreen></iframe>
        <div class="absolute top-0 inset-x-0 h-11 z-10" title="Protected"></div>
      </div>`;
    } else if (dr) {
      playerHtml = `<div class="relative w-full h-full bg-black">
        <iframe src="https://drive.google.com/file/d/${dr}/preview" class="w-full h-full border-0" allow="autoplay; fullscreen" allowfullscreen webkitallowfullscreen mozallowfullscreen></iframe>
        <div class="absolute top-0 right-0 w-16 h-14 bg-black z-10"></div>
      </div>`;
    } else {
      playerHtml = `<video src="${esc(url)}" controls playsinline controlsList="nodownload noplaybackrate" disablePictureInPicture oncontextmenu="return false" class="w-full h-full object-contain bg-black"></video>`;
    }
    $('sv-body').innerHTML = playerHtml;
    openPushModal('secureVideoModal');
    lucide.createIcons();
  }

  const _origBatchSub = window.openBatchSubject;
  window.openBatchSubject = function(id, sub) {
    _origBatchSub(id, sub);
    if (isPaidBatchId(id)) {
      document.querySelectorAll('#list-modal-body button[onclick*="downloadVideo"]').forEach(btn => btn.remove());
    }
  };

  window.downloadVideo = function(id) {
    const c = liveClasses.find(x => x.id === id); if (!c) return;
    if (isPaidBatchId(c.batchId)) return alert("🔒 Paid video download karna allowed nahi hai! Sirf app mein dekhein.");
    if (!hasBatchAccess(c.batchId)) return;
    const d = parseDriveIdSafe(c.url);
    openExternalUrl(d ? `https://drive.google.com/uc?export=download&id=${d}` : c.url);
  };

  const _origOpenVid = window.openVideo;
  window.openVideo = function(id) {
    const c = liveClasses.find(x => x.id === id); if (!c) return;
    if (!hasBatchAccess(c.batchId)) { buyBatchRazorpay(c.batchId); return; }
    if (!c.url) return alert("Video link missing.");
    if (isPaidBatchId(c.batchId)) { openProtectedVideoPlayer(c.title, c.url); return; }
    return _origOpenVid(id);
  };

  const _origPdfCg = window.openPdfItem;
  window.openPdfItem = async function(isPaid, id) {
    const m = (isPaid ? livePaidPdfs : liveFreePdfs).find(x => x.id === id); if (!m) return;
    const isProtected = isPaid || !!m.locked || !!m.isSinglePaid;
    if (!isProtected) return _origPdfCg(isPaid, id);

    const unlocked = isAdm() || userProfile.isPremium || (m.isSinglePaid || m.locked ? (userProfile.purchasedBatches || []).includes('PDF_' + m.id) : hasBatchAccess(m.batchId));
    if (!unlocked) return _origPdfCg(isPaid, id);

    if (m.hasEmbeddedPdf) {
      await _origPdfCg(isPaid, id);
      return;
    }

    try {
      let u = m.url || '';
      if (isPaid) { const ld = await db.collection('paid_pdf_links').doc(m.id).get(); u = ld.exists ? ld.data().url : u; }
      if (!u) return alert("PDF link missing.");
      const dr = parseDriveIdSafe(u);
      const embedUrl = dr ? `https://drive.google.com/file/d/${dr}/preview` : `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(u)}`;
      $('pdf-viewer-title').innerText = `🔒 ${m.title}`;
      const c = $('pdf-pages-container');
      c.className = "flex-1 relative w-full h-full bg-slate-900 overflow-hidden";
      c.innerHTML = `<iframe src="${embedUrl}" class="w-full h-full border-0 bg-white"></iframe><div class="absolute top-0 right-0 w-20 h-16 bg-slate-900/95 z-20 flex items-center justify-center text-white text-[10px] font-extrabold">🔒</div>`;
      openPushModal('pdfViewerModal');
    } catch (e) {
      alert("🔒 Access Denied: " + e.message);
    }
  };
})();

// --- 6. course_ui.js ---
;(function() {
  document.querySelectorAll('[onclick*="aiNotesModal"]').forEach(el => el.remove());
  if ($('aiNotesModal')) $('aiNotesModal').remove();

  const BRAND_LOGO = `<div class="w-11 h-11 rounded-full bg-gradient-to-br from-[#1a2e8a] to-[#0f1d5c] p-0.5 flex items-center justify-center shrink-0 shadow-sm border-2 border-amber-400"><div class="w-full h-full rounded-full bg-white flex flex-col items-center justify-center text-center leading-none"><span class="text-[7px] font-black text-[#1a2e8a] tracking-tighter">SSC</span><span class="text-[6px] font-extrabold text-orange-600 leading-none">MIND</span><span class="text-[6px] font-extrabold text-[#1a2e8a] leading-none">MAP</span></div></div>`;

  window.openCourseModal = function(id, tab = 'details', upd = false) {
    const b = liveBatches.find(x => x.id === id); if (!b) return;
    const o = hasBatchAccess(id);
    if (o && tab === 'details') tab = 'content';

    const hdrTitle = $('courseModal')?.firstElementChild?.querySelector('h3');
    if (hdrTitle) hdrTitle.innerText = o ? b.title : "Course";

    const tabList = o ? [['content','Subjects'],['books','Books']] : [['details','Details'],['content','Content'],['books','Books']];
    $('cm-tabs').innerHTML = tabList.map(([k,l]) => `<button onclick="openCourseModal('${id}','${k}',true)" class="px-4 py-1.5 rounded-xl text-xs font-bold ${tab===k?'bg-[#2740a8] text-white':'bg-slate-100 text-slate-700'}">${l}</button>`).join('');

    let body = '';
    if (tab === 'details') {
      body = `${b.thumb?`<img src="${b.thumb}" class="w-full aspect-video object-contain bg-slate-900 rounded-2xl shadow-sm">`:''}<div class="bg-white card-ui p-4 rounded-2xl border space-y-2"><span class="inline-flex items-center gap-1 text-[10px] font-bold text-slate-500 uppercase"><i data-lucide="calendar" class="w-3.5 h-3.5"></i> VALID FOR ${b.validity||'12 MONTHS'}</span><h3 class="font-bold text-base">${b.title}</h3><p class="font-extrabold text-lg text-[#2740a8]">${Number(b.price)>0?'₹ '+b.price:'FREE'}</p>${b.couponCode?`<p class="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl inline-block">🎟 Use Code <b>${b.couponCode}</b> for Offer Price ₹${b.discountPrice}</p>`:''}</div><div class="bg-white card-ui p-4 rounded-2xl border space-y-1.5"><h4 class="font-bold text-sm">Description</h4><p class="text-xs text-slate-600 leading-relaxed whitespace-pre-line">${b.desc||`${b.exam} ke sabhi 12 subjects ke Video Lectures, Paid PDF Notes, aur Online Test Series is batch mein milenge.`}</p></div>`;
    } else if (tab === 'content') {
      if (!o) {
        body = `<div class="bg-white p-5 rounded-2xl border border-amber-200 text-center space-y-2"><p class="font-bold text-sm">🔒 Paid Content Locked Hai</p><p class="text-xs text-slate-500">Niche Buy Now par click karke batch unlock karein.</p></div>`;
      } else {
        const subRows = SUBJECTS.map(s => {
          const vCnt = liveClasses.filter(c => c.batchId === id && c.subject === s).length;
          const pCnt = livePaidPdfs.filter(m => m.batchId === id && m.subject === s).length;
          return `<button onclick="openBatchSubject('${id}','${s}')" class="w-full bg-white card-ui p-3.5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between gap-3 text-left">
            ${BRAND_LOGO}
            <div class="flex-1 min-w-0">
              <p class="font-extrabold text-sm text-slate-900 truncate">${s}</p>
              <p class="text-[11px] font-semibold text-slate-500 mt-0.5">${vCnt} Videos • ${pCnt} PDFs</p>
            </div>
            <span class="text-slate-500 font-bold text-lg shrink-0">›</span>
          </button>`;
        }).join('');
        const batchTests = liveTests.filter(t => t.batchId === id).map(t => `
          <div onclick="startTestById('${t.id}')" class="w-full bg-white card-ui p-3.5 rounded-2xl border border-cyan-200 shadow-sm flex items-center justify-between gap-3 cursor-pointer">
            ${BRAND_LOGO}
            <div class="flex-1 min-w-0">
              <p class="font-extrabold text-sm text-slate-900 truncate">📝 ${t.title}</p>
              <p class="text-[11px] font-semibold text-cyan-700 mt-0.5">${(t.questions||[]).length} Questions • ${t.mins||60} Mins</p>
            </div>
            <span class="bg-emerald-600 text-white text-[11px] font-bold px-3 py-1.5 rounded-lg shrink-0">Start</span>
          </div>`).join('');
        body = `<div class="space-y-2.5">${subRows}${batchTests}</div>`;
      }
    } else {
      const bks = livePaidPdfs.filter(m => m.batchId === id && m.category === 'books');
      body = bks.length ? bks.map(m => `<div class="bg-white p-3.5 border rounded-xl flex justify-between items-center gap-2"><div class="flex items-center gap-2.5 min-w-0">${pdfThumbHtml(m)}<p class="font-extrabold text-xs truncate">${m.title}</p></div><button onclick="openPdfItem(true,'${m.id}')" class="${o?'bg-emerald-600':'bg-orange-500'} text-white text-[11px] font-bold px-3 py-1.5 rounded-lg shrink-0">${o?'Read':'Locked 🔒'}</button></div>`).join('') : '<div class="bg-white p-6 rounded-xl border text-xs text-slate-400 text-center">Is batch mein abhi koi book add nahi hui hai.</div>';
    }

    $('cm-scroll').innerHTML = body;
    $('cm-scroll').scrollTop = 0;
    if (o) {
      $('cm-footer').className = "hidden";
      $('cm-footer').innerHTML = "";
    } else {
      $('cm-footer').className = "p-3 bg-white border-t grid grid-cols-2 gap-3 shrink-0";
      $('cm-footer').innerHTML = `<button onclick="goBack();openCoursesList(true,'all')" class="bg-white border-2 border-[#4c6ef5] text-[#4c6ef5] py-3 rounded-xl text-sm font-bold">Demo</button><button onclick="buyBatchRazorpay('${b.id}')" class="bg-[#4c6ef5] text-white py-3 rounded-xl text-sm font-bold shadow">Buy Now</button>`;
    }
    if (!upd) openPushModal('courseModal'); else lucide.createIcons();
  };
})();
