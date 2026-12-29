(function() {
  const esc = s => String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const escJs = s => String(s || '').replace(/\\/g,'\\\\').replace(/'/g,"\\'");

  function cleanTgUrl(raw) {
    let s = String(raw || '').trim();
    if (!s) return '';
    if (typeof window.cleanExternalUrl === 'function') return window.cleanExternalUrl(s);
    if (!/^https?:\/\//i.test(s)) s = 'https://' + s;
    return s;
  }

  // 1. ADD TELEGRAM DOUBT GROUP INPUT INSIDE ADMIN -> 1. BATCHES
  if ($('adm-b-btn') && !$('adm-b-tg-group')) {
    $('adm-b-btn').insertAdjacentHTML('beforebegin', `
      <div class="bg-sky-50 border border-sky-200 rounded-xl p-2 space-y-1">
        <label class="block text-[11px] font-bold text-sky-900">✈️ Telegram Doubt Group Link (Is Batch ke Students ke liye)</label>
        <input id="adm-b-tg-group" type="url" placeholder="https://t.me/+... (Telegram Group Invite Link)" class="w-full bg-white border rounded-lg p-2 text-xs">
      </div>`);
  }

  // 2. HOOK EDIT, CANCEL & PUBLISH BATCH TO SAVE tgGroup
  const _origEditBatchTg = window.admEditBatch;
  window.admEditBatch = function(id) {
    if (_origEditBatchTg) _origEditBatchTg(id);
    const d = liveBatches.find(x => x.id === id);
    if ($('adm-b-tg-group')) $('adm-b-tg-group').value = (d && d.tgGroup) || '';
  };

  const _origCancelEditTg = window.cancelEdit;
  window.cancelEdit = function(type) {
    if (_origCancelEditTg) _origCancelEditTg(type);
    if (type === 'batch' && $('adm-b-tg-group')) $('adm-b-tg-group').value = '';
  };

  window.admAddBatch = async function() {
    const t = V('adm-b-title'); if (!t) return alert("Batch Name likhein!");
    const b = $('adm-b-btn'); b.disabled = true; b.innerText = "Saving...";
    try {
      const data = {
        title: t, exam: $('adm-b-exam').value, price: parseInt($('adm-b-price').value) || 0,
        validity: V('adm-b-valid') || '12 Months', desc: V('adm-b-desc'),
        rzpLink1: cleanTgUrl(V('adm-b-rzp1')),
        couponCode: V('adm-b-coupon').toUpperCase(),
        discountPrice: $('adm-b-dprice').value !== '' ? (parseInt($('adm-b-dprice').value) || 0) : null,
        rzpDiscountLink: cleanTgUrl(V('adm-b-rzp2')),
        tgGroup: $('adm-b-tg-group') ? cleanTgUrl(V('adm-b-tg-group')) : ''
      };
      const f = $('adm-b-thumb-file').files[0], tu = V('adm-b-thumb-url'), qf = $('adm-b-qr-file') && $('adm-b-qr-file').files[0];
      if (f) data.thumb = await compressImg(f, 900); else if (tu) data.thumb = tu;
      if (qf) data.qrImg = await compressImg(qf, 420);
      if (editIds.batch) {
        await db.collection('batches').doc(editIds.batch).update(data);
        cancelEdit('batch'); alert("✅ Batch Updated!");
      } else {
        data.createdAt = Date.now();
        await db.collection('batches').add(data);
        await autoNotify("NEW BATCH", `${t} (${data.exam}) launched!`);
        cancelEdit('batch'); alert("✅ Batch Published!");
      }
    } catch (e) { alert("❌ " + e.message); }
    finally { b.disabled = false; b.innerText = editIds.batch ? "Update Batch" : "Publish Batch"; }
  };

  // 3. ADD 1-CLICK "✈️ TG" BUTTON ON EVERY EXISTING BATCH ROW IN ADMIN
  window.admEditBatchTg = async function(id) {
    const d = liveBatches.find(x => x.id === id); if (!d) return;
    const nl = prompt(`"${d.title}" ka Telegram Doubt Group Link daalein (https://t.me/...):`, d.tgGroup || '');
    if (nl === null) return;
    const cleaned = nl.trim() ? cleanTgUrl(nl) : '';
    await db.collection('batches').doc(id).update({ tgGroup: cleaned });
    alert(cleaned ? `✅ Telegram Doubt Group Link Saved!` : "✅ Telegram Link Removed!");
  };

  function injectTgBtnsOnBatchList() {
    const box = $('adm-list-batches'); if (!box) return;
    box.querySelectorAll('button[onclick^="admEditBatch("]').forEach(btn => {
      if (btn.parentElement && btn.parentElement.querySelector('.adm-tg-btn')) return;
      const m = (btn.getAttribute('onclick') || '').match(/admEditBatch\('([^']+)'\)/);
      if (!m) return;
      const d = liveBatches.find(x => x.id === m[1]);
      const hasTg = !!(d && d.tgGroup);
      btn.insertAdjacentHTML('beforebegin', `<button type="button" onclick="admEditBatchTg('${m[1]}')" class="adm-tg-btn ${hasTg?'bg-sky-600 text-white':'bg-sky-100 text-sky-800'} px-1.5 py-0.5 rounded font-bold text-[10px]">✈️ TG</button>`);
    });
  }
  if ($('adm-list-batches') && window.MutationObserver) {
    new MutationObserver(() => injectTgBtnsOnBatchList()).observe($('adm-list-batches'), { childList: true });
  }
  injectTgBtnsOnBatchList();

  // 4. SHOW TELEGRAM DOUBT GROUP CARD INSIDE OPENED BATCH (FOR ENROLLED STUDENTS)
  const _origCourseTg = window.openCourseModal;
  window.openCourseModal = function(id, tab = 'details', upd = false) {
    _origCourseTg(id, tab, upd);
    const b = liveBatches.find(x => x.id === id);
    const scr = $('cm-scroll');
    if (!b || !b.tgGroup || !scr) return;
    const oldCard = $('batch-tg-card'); if (oldCard) oldCard.remove();

    const unlocked = hasBatchAccess(id);
    if (unlocked) {
      const link = cleanTgUrl(b.tgGroup);
      scr.insertAdjacentHTML('afterbegin', `
        <div id="batch-tg-card" class="bg-gradient-to-r from-sky-50 to-blue-50 border-2 border-sky-300 rounded-2xl p-3.5 flex items-center justify-between gap-3 shadow-sm">
          <div class="flex items-center gap-2.5 min-w-0">
            <div class="w-10 h-10 rounded-xl bg-[#229ED9] text-white flex items-center justify-center shrink-0 shadow">
              <svg viewBox="0 0 24 24" class="w-5 h-5" fill="currentColor"><path d="M9.78 18.65l.28-4.23 7.68-6.92c.34-.31-.07-.46-.52-.19L7.74 13.3 3.64 12c-.88-.25-.89-.86.2-1.3l15.97-6.16c.73-.33 1.43.18 1.15 1.3l-2.72 12.81c-.19.91-.74 1.13-1.5.71L12.6 16.3l-1.99 1.93c-.23.23-.42.42-.83.42z"/></svg>
            </div>
            <div class="min-w-0">
              <p class="font-extrabold text-xs text-sky-950">Telegram Doubt Group</p>
              <p class="text-[10.5px] text-sky-800 leading-tight">Doubts &amp; daily updates ke liye group join karein</p>
            </div>
          </div>
          <a href="${esc(link)}" onclick="event.preventDefault();openExternalUrl('${escJs(link)}')" class="bg-[#229ED9] text-white px-3.5 py-2 rounded-xl text-xs font-extrabold shrink-0 shadow">Join ✈️</a>
        </div>`);
    } else if (tab === 'details') {
      scr.insertAdjacentHTML('beforeend', `
        <div id="batch-tg-card" class="bg-sky-50 border border-sky-200 rounded-2xl p-3 flex items-center gap-2.5 text-xs text-sky-900 font-semibold">
          <span class="text-base">✈️</span>
          <span>Is batch ke saath <b>Private Telegram Doubt Group</b> included hai (Buy karne par unlock hoga).</span>
        </div>`);
    }
  };
})();
