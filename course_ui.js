(function() {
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
