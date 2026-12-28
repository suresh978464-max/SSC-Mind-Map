(function() {
  // 1. 60FPS NATIVE-LIKE SMOOTH SCROLL & GPU ANIMATION CSS
  if (!document.getElementById('smooth-pro-css')) {
    const st = document.createElement('style');
    st.id = 'smooth-pro-css';
    st.textContent = `
      html, body { overscroll-behavior-y: contain; -webkit-font-smoothing: antialiased; }
      .overflow-y-auto, #main-scroll, #cm-scroll, #list-modal-scroll, #adm-scroll, #quiz-body, #ef-res-body {
        -webkit-overflow-scrolling: touch;
        scroll-behavior: smooth;
        overscroll-behavior: contain;
      }
      button, a, [onclick] { touch-action: manipulation; transition: transform 0.12s ease, opacity 0.12s ease; }
      button:active, [onclick]:active { transform: scale(0.975); }
      img { content-visibility: auto; }
      #rwa-grid button, #batches-container > div, #tests-container > div, #list-modal-body > div, #list-modal-body > button {
        will-change: transform;
      }
      @keyframes spFadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
      #rzpModal:not(.hidden) > div, #testStartModal:not(.hidden) > div, #policyViewModal:not(.hidden) > div {
        animation: spFadeIn 0.16s ease-out;
      }
    `;
    document.head.appendChild(st);
  }

  // 2. ENABLE FIRESTORE LOCAL CACHE FOR INSTANT LOAD ON SLOW NETWORKS
  try {
    if (typeof db !== 'undefined' && db && db.enablePersistence) {
      db.enablePersistence({ synchronizeTabs: true }).catch(() => {});
    }
  } catch (_) {}

  // 3. THROTTLE lucide.createIcons() SO IT NEVER FREEZES THE PHONE
  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    const _rawLucide = window.lucide.createIcons.bind(window.lucide);
    let lucideQueued = false;
    window.lucide.createIcons = function(opts) {
      if (opts) return _rawLucide(opts);
      if (lucideQueued) return;
      lucideQueued = true;
      requestAnimationFrame(() => {
        lucideQueued = false;
        try { _rawLucide(); } catch (_) {}
      });
    };
  }

  // 4. AUTO LAZY-LOAD & ASYNC DECODE ALL IMAGES FOR ZERO SCROLL JANK
  function optimizeImgs(root) {
    (root || document).querySelectorAll('img:not([data-sp-opt])').forEach(img => {
      img.dataset.spOpt = '1';
      img.loading = 'lazy';
      img.decoding = 'async';
    });
  }
  optimizeImgs(document);
  let imgTimer = null;
  if (window.MutationObserver) {
    new MutationObserver(() => {
      if (imgTimer) return;
      imgTimer = setTimeout(() => { imgTimer = null; optimizeImgs(document); }, 150);
    }).observe(document.body, { childList: true, subtree: true });
  }

  // 5. STUCK-PROOF ANDROID BACK BUTTON HANDLER (CLOSES EVERY OVERLAY CLEANLY)
  const _origAndroidBack = window.handleAndroidBack;
  window.handleAndroidBack = function() {
    const pol = $('policyViewModal');
    if (pol && !pol.classList.contains('hidden')) { pol.classList.add('hidden'); return true; }

    const subtd = $('efSubmittedOverlay');
    if (subtd && subtd.style.display === 'flex') {
      if (window.efShowFinalResult) window.efShowFinalResult();
      else subtd.style.display = 'none';
      return true;
    }

    const subOv = $('efSubmitOverlay');
    if (subOv && subOv.style.display === 'flex') {
      if (window.efCloseSubmitOverlay) window.efCloseSubmitOverlay();
      else subOv.style.display = 'none';
      return true;
    }

    const resOv = $('efResultOverlay');
    if (resOv && resOv.style.display === 'flex') {
      if (window.efCloseResultAll) window.efCloseResultAll();
      else resOv.style.display = 'none';
      return true;
    }

    const pal = $('rwaPaletteDrawer');
    if (pal && !pal.classList.contains('hidden')) {
      pal.classList.add('hidden');
      return true;
    }

    const rzp = $('rzpModal');
    if (rzp && !rzp.classList.contains('hidden')) {
      rzp.classList.add('hidden');
      return true;
    }

    return _origAndroidBack ? _origAndroidBack() : false;
  };

  // Clean stray overlays if user switches main tab
  const _origSwitchRaw = window.switchTabRaw;
  if (typeof _origSwitchRaw === 'function') {
    window.switchTabRaw = function(t) {
      ['efSubmitOverlay','efSubmittedOverlay','efResultOverlay'].forEach(id => { if ($(id)) $(id).style.display = 'none'; });
      return _origSwitchRaw(t);
    };
  }

  // 6. SMOOTH LAZY PDF RENDERER (NO RAM HANG ON 50-150 PAGE PDFs)
  const _origPdfSmooth = window.openPdfItem;
  window.openPdfItem = async function(isPaid, id) {
    const m = (isPaid ? livePaidPdfs : liveFreePdfs).find(x => x.id === id);
    if (!m || !m.hasEmbeddedPdf) return _origPdfSmooth(isPaid, id);
    const isAdmin = !!(currentUser && (currentUser.email||'').toLowerCase() === ADMIN_EMAIL);
    const hasSingle = !!(userProfile.isPremium || isAdmin || (userProfile.purchasedBatches || []).includes('PDF_' + m.id));
    if (!isPaid && m.locked && !hasSingle) return _origPdfSmooth(isPaid, id);
    if (isPaid && m.isSinglePaid && !hasSingle) return _origPdfSmooth(isPaid, id);
    if (isPaid && !m.isSinglePaid && !hasBatchAccess(m.batchId)) return _origPdfSmooth(isPaid, id);

    $('pdf-viewer-title').innerText = m.title || 'PDF Reader';
    const c = $('pdf-pages-container');
    c.innerHTML = '<p class="text-white text-xs py-10">PDF smooth load ho raha hai... ⏳</p>';
    openPushModal('pdfViewerModal');
    try {
      const s = isPaid
        ? await db.collection('batches').doc(m.batchId).collection('paid_pdf_chunks').where('materialId','==',m.id).get()
        : await db.collection('free_pdf_chunks').where('materialId','==',m.id).get();
      const b64 = s.docs.map(d => d.data()).sort((a,b) => a.index - b.index).map(x => x.data).join('');
      const bin = atob(b64), bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const pdf = await pdfjsLib.getDocument({ data: bytes, disableWorker: true }).promise;
      c.innerHTML = '';
      let nextPage = 1, rendering = false;
      const BATCH = 5;

      async function renderBatch() {
        if (rendering || nextPage > pdf.numPages) return;
        rendering = true;
        const end = Math.min(pdf.numPages, nextPage + BATCH - 1);
        const oldMore = $('pdf-load-more-btn'); if (oldMore) oldMore.remove();
        for (let p = nextPage; p <= end; p++) {
          const pg = await pdf.getPage(p);
          const baseVp = pg.getViewport({ scale: 1 });
          const sc = Math.min(1.5, Math.max(1.0, ((c.clientWidth || 360) - 24) / baseVp.width * 1.25));
          const vp = pg.getViewport({ scale: sc });
          const cv = document.createElement('canvas');
          cv.width = vp.width; cv.height = vp.height;
          cv.className = 'w-full rounded-lg bg-white shadow';
          c.appendChild(cv);
          await pg.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
          await new Promise(r => requestAnimationFrame(r));
        }
        nextPage = end + 1;
        if (nextPage <= pdf.numPages) {
          c.insertAdjacentHTML('beforeend', `<button id="pdf-load-more-btn" type="button" class="w-full py-2.5 bg-[#3b5bdb] text-white rounded-xl text-xs font-bold shadow">Load More Pages (${nextPage}/${pdf.numPages})</button>`);
          $('pdf-load-more-btn').onclick = renderBatch;
        }
        rendering = false;
      }

      c.onscroll = () => {
        if (!rendering && nextPage <= pdf.numPages && c.scrollTop + c.clientHeight >= c.scrollHeight - 400) renderBatch();
      };
      renderBatch();
    } catch (e) {
      c.innerHTML = `<p class="text-red-400 text-xs p-4">PDF Error: ${e.message}</p>`;
    }
  };

  // 7. LIVE OFFLINE / ONLINE STATUS BAR (NO MYSTERY FREEZES)
  function showNetPill(msg, bg, autoHide) {
    let el = $('sp-net-pill');
    if (!el) {
      document.body.insertAdjacentHTML('beforeend', `<div id="sp-net-pill" class="hidden fixed bottom-20 left-1/2 -translate-x-1/2 px-4 py-2 rounded-full text-white text-xs font-extrabold shadow-2xl z-[99999] whitespace-nowrap"></div>`);
      el = $('sp-net-pill');
    }
    el.className = `fixed bottom-20 left-1/2 -translate-x-1/2 px-4 py-2 rounded-full text-white text-xs font-extrabold shadow-2xl z-[99999] whitespace-nowrap ${bg}`;
    el.innerText = msg;
    clearTimeout(el._t);
    if (autoHide) el._t = setTimeout(() => el.classList.add('hidden'), 2500);
  }
  window.addEventListener('offline', () => showNetPill('📡 No Internet Connection', 'bg-rose-600', false));
  window.addEventListener('online', () => showNetPill('✅ Internet Connected!', 'bg-emerald-600', true));
})();
