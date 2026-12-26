(function() {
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
