(function() {
  const PYQ_ICON = `<div class="w-11 h-11 rounded-full bg-amber-50 border-2 border-amber-600 flex items-center justify-center shrink-0 shadow-sm"><div class="w-8 h-8 rounded-full bg-amber-600 flex items-center justify-center text-white font-extrabold text-[9px]">PYQ</div></div>`;

  // 1. Add "Previous Year" option to Quiz Tag dropdown
  const tagSel = document.getElementById('adm-t-tag');
  if (tagSel && ![...tagSel.options].some(o => o.value === 'Previous Year')) {
    tagSel.insertAdjacentHTML('beforeend', `<option value="Previous Year">Previous Year</option>`);
  }

  // 2. Add PYQ Folder Creator inside Admin 4. Quiz
  const secTests = document.getElementById('adm-sec-tests');
  if (secTests && !document.getElementById('adm-pyq-title')) {
    secTests.insertAdjacentHTML('afterbegin', `
      <div class="bg-white p-3.5 rounded-2xl border-2 border-amber-400 space-y-2">
        <h4 class="font-bold text-xs text-amber-900">📜 Create Previous Year (PYQ) Folder</h4>
        <input id="adm-pyq-title" type="text" placeholder="PYQ Folder Name (e.g. Delhi Police PYQ 2025)" class="w-full border rounded-xl p-2 text-xs">
        <div class="grid grid-cols-2 gap-1.5">
          <select id="adm-pyq-exam" class="border rounded-xl p-2 text-xs">${EXAMS.map(x=>`<option>${x}</option>`).join('')}<option value="All">All Exams</option></select>
          <input id="adm-pyq-price" type="number" value="0" placeholder="Price ₹ (0 = Free)" class="border rounded-xl p-2 text-xs">
        </div>
        <input id="adm-pyq-desc" type="text" placeholder="Short Info (e.g. All Shifts Official PYQ Mock Tests)" class="w-full border rounded-xl p-2 text-xs">
        <button id="adm-pyq-btn" type="button" onclick="admAddPyqFolder()" class="w-full bg-amber-600 text-white py-2 rounded-xl text-xs font-bold shadow">📜 Create PYQ Folder</button>
        <div id="adm-list-pyq" class="space-y-1.5 text-xs pt-1"></div>
      </div>
    `);
  }

  window.admAddPyqFolder = async function() {
    const t = V('adm-pyq-title'), price = Math.max(0, parseInt($('adm-pyq-price').value) || 0);
    if (!t) return alert("PYQ Folder ka naam likhein!");
    const b = $('adm-pyq-btn'); b.disabled = true; b.innerText = "Creating...";
    try {
      await db.collection('batches').add({
        title: t, exam: $('adm-pyq-exam').value, price, validity: '12 Months',
        desc: V('adm-pyq-desc') || `${t} Official Previous Year Mock Tests`,
        isTestSeries: true, isPyq: true, createdAt: Date.now()
      });
      ['adm-pyq-title', 'adm-pyq-desc'].forEach(i => $(i).value = '');
      $('adm-pyq-price').value = '0';
      alert(`✅ PYQ Folder "${t}" Ban Gaya! Ab Quiz Builder dropdown se "${t}" chunkar tests publish karein.`);
    } catch (e) { alert("❌ " + e.message); }
    finally { b.disabled = false; b.innerText = "📜 Create PYQ Folder"; }
  };

  window.renderAdmPyqFolders = function() {
    const box = document.getElementById('adm-list-pyq'); if (!box) return;
    const pyqs = liveBatches.filter(b => b.isTestSeries && b.isPyq);
    box.innerHTML = pyqs.length ? `<p class="font-bold text-[11px] text-amber-900 pt-1">PYQ Folders (${pyqs.length}):</p>` + pyqs.map(s => `
      <div class="bg-amber-50 border border-amber-200 p-2 rounded-xl flex justify-between items-center gap-1">
        <span class="truncate">📜 ${Number(s.price)>0?'₹'+s.price:'FREE'} • <b>${s.title}</b> (${liveTests.filter(t=>t.batchId===s.id).length} Tests)</span>
        <div class="flex gap-1.5 shrink-0">
          <button onclick="admDel('batches','${s.id}')" class="text-red-600 font-bold">Del</button>
        </div>
      </div>`).join('') : '';
  };

  // 3. Keep PYQ Folders inside Quiz Builder dropdown cleanly
  const _origPop = window.populateBatchDropdowns;
  window.populateBatchDropdowns = function() {
    if (_origPop) _origPop();
    const tSel = document.getElementById('adm-t-batch');
    if (!tSel) return;
    const pyqList = liveBatches.filter(b => b.isTestSeries && b.isPyq);
    if (pyqList.length && !tSel.querySelector('optgroup[label*="Previous Year"]')) {
      tSel.insertAdjacentHTML('beforeend', `<optgroup label="📜 Previous Year (PYQ) Folders">${pyqList.map(b => `<option value="${b.id}">📜 ${b.title} (${Number(b.price)>0?'₹'+b.price:'FREE'})</option>`).join('')}</optgroup>`);
    }
  };
  db.collection('batches').onSnapshot(() => { if (window.renderAdmPyqFolders) renderAdmPyqFolders(); if (window.populateBatchDropdowns) populateBatchDropdowns(); }, () => {});

  function pyqTestCard(t) {
    const qLen = (t.questions||[]).length, pos = Number(t.posMarks || 2), maxM = Math.round(qLen * pos * 100) / 100;
    const isFree = !t.batchId || t.batchId === 'FREE' || Number((liveBatches.find(x=>x.id===t.batchId)||{}).price||0) === 0;
    return `<div onclick="startTestById('${t.id}')" class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden cursor-pointer">
      <div class="p-3.5 space-y-2">
        <div class="flex items-center gap-1.5">
          <span class="text-[10px] font-extrabold px-2 py-0.5 rounded ${isFree?'bg-emerald-600 text-white':'bg-orange-500 text-white'}">${isFree?'FREE':'PAID'}</span>
          <span class="text-[10px] font-bold px-2 py-0.5 rounded border border-amber-400 text-amber-800 bg-amber-50">• PYQ</span>
        </div>
        <div class="flex items-center justify-between gap-2.5">
          ${PYQ_ICON}
          <h4 class="font-bold text-xs text-slate-900 flex-1">${t.title}</h4>
          <span class="w-6 h-6 rounded-full bg-slate-800 text-white flex items-center justify-center text-xs shrink-0">›</span>
        </div>
      </div>
      <div class="bg-slate-100 px-3.5 py-2 text-[11px] font-semibold text-slate-600 flex items-center gap-3">
        <span>${t.mins||60} min</span><span>•</span><span>${qLen} Qs</span><span>•</span><span>${maxM} marks</span>
      </div>
    </div>`;
  }

  // 4. Open Previous Year (PYQ) Folder Page
  window.openPyqFolderPage = function() {
    switchTab('tests');
    const bar = document.getElementById('tests-tabs-bar');
    if (bar && !bar.classList.contains('hidden')) renderTestsNavBar('pyq');
    document.getElementById('tests-tab-title').innerText = 'Previous Year (PYQ)';

    const pyqFolders = liveBatches.filter(b => b.isTestSeries && b.isPyq);
    const pyqIds = pyqFolders.map(b => b.id);
    let html = pyqFolders.map(s => {
      const o = Number(s.price) === 0 || hasBatchAccess(s.id);
      const cnt = liveTests.filter(t => t.batchId === s.id).length;
      return `<div onclick="${o?`openTestSeriesFolder('${s.id}')`:`buyBatchRazorpay('${s.id}')`}" class="bg-white card-ui rounded-2xl border border-amber-300 shadow-sm p-3.5 flex items-center justify-between gap-3 cursor-pointer">
        ${PYQ_ICON}
        <div class="flex-1 min-w-0">
          <h4 class="font-extrabold text-sm text-slate-900 truncate">${s.title}</h4>
          <p class="text-[11px] text-slate-500 mt-0.5">${cnt} PYQ Tests • ${s.exam||'All'} • <b class="${Number(s.price)===0||o?'text-emerald-600':'text-amber-700'}">${Number(s.price)===0?'FREE':(o?'Unlocked ✅':'₹'+s.price)}</b></p>
        </div>
        <span class="px-3 py-1.5 rounded-xl text-[11px] font-bold shrink-0 ${o?'bg-amber-600 text-white':'bg-orange-500 text-white'}">${o?'Open ›':`Buy ₹${s.price}`}</span>
      </div>`;
    }).join('');

    const loosePyqs = liveTests.filter(t => !pyqIds.includes(t.batchId) && t.tag === 'Previous Year');
    html += loosePyqs.map(pyqTestCard).join('');
    document.getElementById('tests-container').innerHTML = html || `<div class="bg-white p-6 rounded-xl border text-xs text-slate-400 text-center">Admin ne abhi koi Previous Year (PYQ) Test add nahi kiya hai.</div>`;
    lucide.createIcons();
  };

  function renderTestsNavBar(activeKey) {
    const bar = document.getElementById('tests-tabs-bar');
    if (!bar) return;
    bar.classList.remove('hidden');
    bar.innerHTML = [
      ['tab_free', '🟢 Free Series'],
      ['tab_paid', '🏆 Paid Series'],
      ['tab_pyq', '📜 Previous Year']
    ].map(([k, l]) => `<button onclick="${k==='tab_pyq'?'openPyqFolderPage()':`openTestsByTag('${k}')`}" class="flex-1 py-2 rounded-xl text-[11px] font-bold ${(activeKey==='pyq'&&k==='tab_pyq')||(activeKey===k)?'bg-[#3b5bdb] text-white shadow':'bg-white card-ui border text-slate-600'}">${l}</button>`).join('');
  }

  // 5. Fixed: Forward ALL arguments (tag, subMode, subFilter) so Subject-Wise opens properly!
  const _origOpenTests = window.openTestsByTag;
  window.openTestsByTag = function(tag, subMode = 'folders', subFilter = 'All') {
    if (tag === 'Previous Year' || tag === 'tab_pyq') {
      window.openPyqFolderPage();
      return;
    }
    _origOpenTests.apply(this, arguments);
    if (tag === 'All' || tag === 'tab_free' || tag === 'tab_paid') {
      renderTestsNavBar(tag === 'tab_paid' ? 'tab_paid' : 'tab_free');
    }
    const cont = document.getElementById('tests-container');
    if (subMode !== 'subject' && cont && (tag === 'Paid Test Series' || tag === 'Free Test Series' || tag === 'All' || tag === 'tab_free' || tag === 'tab_paid')) {
      const pyqCount = liveBatches.filter(b => b.isTestSeries && b.isPyq).length + liveTests.filter(t => t.tag === 'Previous Year').length;
      const pyqBanner = `
        <div onclick="openPyqFolderPage()" class="bg-gradient-to-r from-amber-50 to-orange-50 rounded-2xl border-2 border-amber-300 shadow-sm p-3.5 flex items-center justify-between gap-3 cursor-pointer">
          ${PYQ_ICON}
          <div class="flex-1 min-w-0">
            <h4 class="font-extrabold text-sm text-amber-950">Previous Year (PYQ) Series</h4>
            <p class="text-[11px] text-amber-800 font-semibold mt-0.5">${pyqCount} PYQ Folders & Papers • Sabhi Exams</p>
          </div>
          <span class="px-3 py-1.5 rounded-xl bg-amber-600 text-white text-[11px] font-bold shrink-0">Open ›</span>
        </div>`;
      if (cont.innerHTML.includes('Abhi koi')) cont.innerHTML = pyqBanner;
      else cont.insertAdjacentHTML('afterbegin', pyqBanner);
    }
  };
})();
