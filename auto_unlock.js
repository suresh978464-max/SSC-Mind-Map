(function() {
  const esc = s => String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const escJs = s => String(s || '').replace(/\\/g,'\\\\').replace(/'/g,"\\'");

  // Load Razorpay Checkout JS automatically
  if (!window.Razorpay && !document.querySelector('script[src*="checkout.razorpay.com"]')) {
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    document.head.appendChild(s);
  }

  let curPayItem = null, payReqUnsub = null;

  function buildAutoPayUI(itemKey, title, price, rzpLink, label) {
    curPayItem = { itemKey, title, price: Number(price || 0), rzpLink: cleanExternalUrl(rzpLink || ''), label };
    return `
      <button id="au-inst-btn" type="button" onclick="auPayInstant()" class="w-full bg-gradient-to-r from-emerald-600 to-teal-600 text-white py-3.5 rounded-xl text-sm font-extrabold shadow-lg">⚡ Pay ₹${price} (Instant Auto-Unlock)</button>
      ${curPayItem.rzpLink ? `<a href="${esc(curPayItem.rzpLink)}" onclick="event.preventDefault();openExternalUrl('${escJs(curPayItem.rzpLink)}')" class="block w-full text-center bg-[#3b5bdb] text-white py-2.5 rounded-xl text-xs font-extrabold shadow">💳 Pay via Razorpay Link</a>` : ''}
      <div class="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2">
        <p class="text-[11px] font-extrabold text-slate-800">✅ Already Paid? Self-Unlock Request Bhejein:</p>
        <input id="au-utr-in" type="text" placeholder="UTR / Razorpay Payment ID (e.g. pay_... ya 12-digit UTR)" class="w-full bg-white border rounded-lg p-2 text-xs">
        <button id="au-utr-btn" type="button" onclick="auSubmitUtr()" class="w-full bg-slate-900 text-white py-2 rounded-lg text-xs font-bold">Submit Payment ID for Unlock</button>
      </div>`;
  }

  window.auPayInstant = async function() {
    if (!currentUser) return alert("Pehle Login karein!");
    if (!curPayItem || curPayItem.price <= 0) return;
    const b = $('au-inst-btn'); b.disabled = true; b.innerText = "Connecting to Razorpay...";
    try {
      const ord = await callApi({ action: "createOrder", amount: curPayItem.price }, 25000);
      if (!ord || !ord.ok || !ord.orderId) throw new Error((ord && ord.msg) || "Razorpay keys set nahi hain");
      if (!window.Razorpay) throw new Error("Razorpay load ho raha hai, 2 second baad dubara click karein!");
      const rzp = new window.Razorpay({
        key: ord.key,
        amount: ord.amount,
        currency: "INR",
        name: "SSC MIND MAP",
        description: curPayItem.title,
        order_id: ord.orderId,
        prefill: { name: userProfile.name || "", email: currentUser.email || "", contact: userProfile.phone || "" },
        theme: { color: "#2740a8" },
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
            if (!$('tab-tests').classList.contains('hidden')) openTestsByTag('Paid Test Series');
            if (!$('tab-batches').classList.contains('hidden')) openCoursesList(false, 'my');
          } catch (ve) {
            alert("Payment ho gaya lekin auto-unlock mein error aaya: " + ve.message + "\nApna Payment ID niche submit kar dein: " + resp.razorpay_payment_id);
          } finally { b.disabled = false; b.innerText = `⚡ Pay ₹${curPayItem.price} (Instant Auto-Unlock)`; }
        }
      });
      rzp.open();
    } catch (e) {
      if (curPayItem.rzpLink) {
        openExternalUrl(curPayItem.rzpLink);
      } else {
        alert("❌ " + e.message + "\n(Admin ko Code.gs mein Razorpay Key ID & Secret daalna hoga.)");
      }
    } finally {
      b.disabled = false; b.innerText = `⚡ Pay ₹${curPayItem.price} (Instant Auto-Unlock)`;
    }
  };

  window.auSubmitUtr = async function() {
    if (!currentUser || !curPayItem) return alert("Login karein!");
    const utr = V('au-utr-in');
    if (utr.length < 6) return alert("Sahi UTR Number ya Razorpay Payment ID (pay_...) daalein!");
    const b = $('au-utr-btn'); b.disabled = true; b.innerText = "Submitting...";
    try {
      await db.collection('payment_requests').add({
        userId: currentUser.uid,
        userName: userProfile.name || 'Student',
        phone: userProfile.phone || '',
        email: currentUser.email || '',
        itemKey: curPayItem.itemKey,
        itemTitle: curPayItem.title,
        price: curPayItem.price,
        utr, status: 'pending', createdAt: Date.now()
      });
      $('au-utr-in').value = '';
      alert("✅ Payment ID Submit Ho Gayi! Admin turant verify karke unlock kar denge.");
    } catch (e) { alert("❌ " + e.message); }
    finally { b.disabled = false; b.innerText = "Submit Payment ID for Unlock"; }
  };

  // Hook Payment Modals to include Instant Auto-Unlock + UTR Self-Submit
  const _origPaidPop = window.openPaidTestPayPopup;
  window.openPaidTestPayPopup = function(obj, isSeries) {
    _origPaidPop(obj, isSeries);
    const b = isSeries ? obj : liveBatches.find(x => x.id === (obj && obj.batchId));
    const key = b ? b.id : ((obj && obj.batchId && obj.batchId !== 'FREE') ? obj.batchId : '');
    const title = b ? b.title : ((obj && obj.title) || 'Paid Test Series');
    const price = b ? Number(b.price || 49) : 49;
    const rzp = (b && b.rzpLink1) || appConfig.rzpLink1 || '';
    if (key) $('rzp-options-body').innerHTML = `<div class="bg-amber-50 border border-amber-200 rounded-xl p-2.5 text-xs text-amber-900 font-semibold">🔒 Ye Paid Test Series abhi <b>Locked</b> hai. Pay karte hi turant unlock ho jayegi.</div>` + buildAutoPayUI(key, title, price, rzp, 'Paid Test Series');
  };

  const _origRzpBody = window.renderRzpModalBody;
  window.renderRzpModalBody = function(b, discounted) {
    _origRzpBody(b, discounted);
    const p = discounted ? Number(b.discountPrice) : Number(b.price);
    const rzp = (discounted && b.rzpDiscountLink) ? b.rzpDiscountLink : (b.rzpLink1 || appConfig.rzpLink1 || '');
    if (p > 0) $('rzp-options-body').innerHTML = buildAutoPayUI(b.id, b.title, p, rzp, 'Batch');
  };

  const _origPdfPop = window.buySinglePdfModal;
  window.buySinglePdfModal = function(isPaidCol, id) {
    _origPdfPop(isPaidCol, id);
    const m = (isPaidCol ? livePaidPdfs : liveFreePdfs).find(x => x.id === id); if (!m) return;
    const price = Number(m.price || 20);
    $('rzp-options-body').innerHTML = `<div class="bg-purple-50 border border-purple-200 rounded-xl p-2.5 text-xs text-purple-900 font-semibold">🔒 Ye Premium PDF abhi <b>Locked</b> hai. Pay karte hi turant unlock ho jayegi.</div>` + buildAutoPayUI('PDF_' + m.id, m.title, price, m.rzpLink || appConfig.rzpLink1 || '', 'Premium PDF');
  };

  // ADMIN PANEL: PENDING PAYMENT APPROVALS (1-CLICK APPROVE & UNLOCK)
  window.auApprovePay = async function(reqId, uid, itemKey, uName, title) {
    if (!confirm(`Approve karein?\nStudent: ${uName}\nItem: ${title}`)) return;
    try {
      await db.collection('users').doc(uid).update({ purchasedBatches: firebase.firestore.FieldValue.arrayUnion(itemKey) });
      await db.collection('payment_requests').doc(reqId).update({ status: 'approved', approvedAt: Date.now() });
      alert(`✅ "${title}" ${uName} ke liye UNLOCK ho gaya!`);
    } catch (e) { alert("❌ " + e.message); }
  };
  window.auRejectPay = async function(reqId) {
    if (!confirm("Is request ko Reject/Delete karein?")) return;
    await db.collection('payment_requests').doc(reqId).delete();
  };

  function startPayReqListener() {
    const sec = $('adm-sec-payments');
    if (sec && !$('adm-pay-reqs-box')) {
      sec.insertAdjacentHTML('afterbegin', `<div id="adm-pay-reqs-box" class="bg-white p-3.5 rounded-2xl border-2 border-amber-400 space-y-2 shadow-sm"><div class="flex items-center justify-between"><h4 class="font-extrabold text-xs text-amber-900">🔔 Payment Unlock Requests (1-Tap Approve)</h4><span id="au-pend-cnt" class="bg-rose-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">0</span></div><div id="adm-pay-reqs-list" class="space-y-2 text-xs max-h-64 overflow-y-auto"></div></div>`);
    }
    if (payReqUnsub) payReqUnsub();
    payReqUnsub = db.collection('payment_requests').onSnapshot(s => {
      const docs = s.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      const pend = docs.filter(d => d.status === 'pending');
      if ($('au-pend-cnt')) $('au-pend-cnt').innerText = pend.length;
      if ($('adm-pay-reqs-list')) {
        $('adm-pay-reqs-list').innerHTML = docs.length ? docs.slice(0, 30).map(d => `
          <div class="p-2.5 rounded-xl border ${d.status==='pending'?'bg-amber-50 border-amber-300':'bg-slate-50 border-slate-200'} space-y-1.5">
            <div class="flex justify-between items-start gap-2">
              <div class="min-w-0"><b>${esc(d.userName)}</b> (${esc(d.phone||d.email)})<br><span class="text-[#2740a8] font-bold">${esc(d.itemTitle)} • ₹${d.price||0}</span><br><span class="text-[11px] font-mono text-slate-700">UTR/ID: <b>${esc(d.utr)}</b></span></div>
              ${d.status === 'pending'
                ? `<div class="flex flex-col gap-1 shrink-0"><button onclick="auApprovePay('${d.id}','${d.userId}','${escJs(d.itemKey)}','${escJs(d.userName)}','${escJs(d.itemTitle)}')" class="bg-emerald-600 text-white px-2.5 py-1 rounded-lg font-extrabold text-[11px]">✅ Unlock</button><button onclick="auRejectPay('${d.id}')" class="bg-rose-100 text-rose-700 px-2.5 py-0.5 rounded-lg font-bold text-[10px]">✕ Reject</button></div>`
                : `<span class="text-[10px] font-extrabold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full shrink-0">Approved ✅</span>`}
            </div>
          </div>`).join('') : '<p class="text-slate-400 text-center py-2">Abhi koi payment request nahi hai.</p>';
      }
    }, () => {});
  }

  const _origAdmAu = window.startAdminListeners;
  window.startAdminListeners = function() {
    if (_origAdmAu) _origAdmAu();
    startPayReqListener();
  };
})();
