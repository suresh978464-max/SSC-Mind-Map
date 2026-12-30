(function() {
  const byId = id => document.getElementById(id);

  let zoomPct = 100;
  let isFullScreen = false;
  let activePdfDoc = null;
  let pageObserver = null;
  let renderToken = 0;

  // Add crisp styles for HD PDF reading & horizontal+vertical scroll when zoomed
  if (!byId('ssc-pdf-pro-css')) {
    document.head.insertAdjacentHTML('beforeend', `<style id="ssc-pdf-pro-css">
      #pdfViewerModal.pdf-fs-mode #pdf-viewer-hdr { display: none !important; }
      #pdf-fs-exit-btn { display: none; }
      #pdfViewerModal.pdf-fs-mode #pdf-fs-exit-btn { display: flex !important; }
      #pdf-pages-container {
        display: block !important;
        overflow: auto !important;
        -webkit-overflow-scrolling: touch;
        padding: 10px !important;
      }
      #pdf-zoom-stage {
        margin: 0 auto;
        display: flex;
        flex-direction: column;
        gap: 12px;
        transition: width 0.12s ease-out;
      }
      .pdf-page-slot {
        width: 100%;
        background: #ffffff;
        border-radius: 10px;
        overflow: hidden;
        box-shadow: 0 4px 16px rgba(0, 0, 0, 0.35);
        position: relative;
      }
      .pdf-page-slot canvas {
        width: 100% !important;
        height: auto !important;
        display: block;
      }
      .pdf-page-num {
        position: absolute;
        bottom: 6px;
        right: 8px;
        background: rgba(15, 23, 42, 0.72);
        color: #fff;
        font-size: 10px;
        font-weight: 700;
        padding: 2px 7px;
        border-radius: 999px;
        pointer-events: none;
      }
    </style>`);
  }

  function ensureViewerControls() {
    const modal = byId('pdfViewerModal');
    if (!modal) return;

    const hdr = modal.firstElementChild;
    if (hdr && !hdr.id) hdr.id = 'pdf-viewer-hdr';

    if (hdr && !byId('pdf-ctrl-bar')) {
      hdr.insertAdjacentHTML('beforeend', `
        <div id="pdf-ctrl-bar" class="flex items-center gap-1 shrink-0">
          <button type="button" onclick="pdfZoomStep(-25)" title="Zoom Out (Mini)" class="w-8 h-8 rounded-lg bg-white/20 hover:bg-white/30 text-white font-extrabold text-base flex items-center justify-center">−</button>
          <button id="pdf-zoom-label" type="button" onclick="pdfZoomReset()" title="Reset 100%" class="px-2 h-8 rounded-lg bg-white/15 text-white text-[11px] font-extrabold min-w-[44px] text-center">100%</button>
          <button type="button" onclick="pdfZoomStep(25)" title="Zoom In (Maxi)" class="w-8 h-8 rounded-lg bg-white/20 hover:bg-white/30 text-white font-extrabold text-base flex items-center justify-center">+</button>
          <button type="button" onclick="pdfToggleFullscreen()" title="Maximize / Full Screen" class="w-8 h-8 rounded-lg bg-orange-500 text-white font-extrabold text-xs flex items-center justify-center ml-0.5">⛶</button>
        </div>
      `);
    }

    if (!byId('pdf-float-bar')) {
      modal.insertAdjacentHTML('beforeend', `
        <div id="pdf-float-bar" class="fixed bottom-4 right-4 z-[60] flex items-center gap-1.5 bg-slate-950/85 backdrop-blur border border-white/20 px-2.5 py-1.5 rounded-full shadow-2xl">
          <button type="button" onclick="pdfZoomStep(-25)" class="w-8 h-8 rounded-full bg-white/15 text-white font-extrabold text-base flex items-center justify-center">−</button>
          <button id="pdf-float-pct" type="button" onclick="pdfZoomReset()" class="text-white text-[11px] font-extrabold px-1.5">100%</button>
          <button type="button" onclick="pdfZoomStep(25)" class="w-8 h-8 rounded-full bg-white/15 text-white font-extrabold text-base flex items-center justify-center">+</button>
          <button id="pdf-fs-exit-btn" type="button" onclick="pdfToggleFullscreen()" class="px-2.5 h-8 rounded-full bg-orange-500 text-white text-[11px] font-extrabold items-center justify-center">Minimize</button>
        </div>
      `);
    }
  }

  function applyZoomUI() {
    const stage = byId('pdf-zoom-stage');
    if (stage) stage.style.width = zoomPct + '%';
    if (byId('pdf-zoom-label')) byId('pdf-zoom-label').innerText = zoomPct + '%';
    if (byId('pdf-float-pct')) byId('pdf-float-pct').innerText = zoomPct + '%';
  }

  window.pdfZoomStep = function(delta) {
    zoomPct = Math.min(300, Math.max(50, zoomPct + delta));
    applyZoomUI();
  };

  window.pdfZoomReset = function() {
    zoomPct = 100;
    const c = byId('pdf-pages-container');
    if (c) c.scrollLeft = 0;
    applyZoomUI();
  };

  window.pdfToggleFullscreen = function(force) {
    const modal = byId('pdfViewerModal');
    if (!modal) return;
    isFullScreen = (typeof force === 'boolean') ? force : !isFullScreen;
    modal.classList.toggle('pdf-fs-mode', isFullScreen);
  };

  // Pinch-to-Zoom support for touchscreens & Android APK
  function attachPinchZoom(container) {
    if (!container || container.dataset.pinchBound) return;
    container.dataset.pinchBound = '1';
    let startDist = 0, startZoom = 100;
    container.addEventListener('touchstart', e => {
      if (e.touches.length === 2) {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        startDist = Math.hypot(dx, dy);
        startZoom = zoomPct;
      }
    }, { passive: true });
    container.addEventListener('touchmove', e => {
      if (e.touches.length === 2 && startDist > 0) {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        const dist = Math.hypot(dx, dy);
        zoomPct = Math.min(300, Math.max(50, Math.round(startZoom * (dist / startDist))));
        applyZoomUI();
      }
    }, { passive: true });
    container.addEventListener('touchend', () => { startDist = 0; }, { passive: true });
  }

  async function renderSlotHD(slot, pdf, pageNum, token) {
    if (token !== renderToken || slot.dataset.rendered === '1' || slot.dataset.rendering === '1') return;
    slot.dataset.rendering = '1';
    try {
      const pg = await pdf.getPage(pageNum);
      if (token !== renderToken) return;

      // High-DPI scale: ~2.8x to 3.2x for razor-sharp text even when zoomed in
      const dpr = Math.max(2, Math.min(3, window.devicePixelRatio || 2));
      const baseVp = pg.getViewport({ scale: 1 });
      const targetScale = Math.min(3.2, Math.max(2.6, dpr * 1.4));
      const vp = pg.getViewport({ scale: targetScale });

      const cv = document.createElement('canvas');
      cv.width = Math.floor(vp.width);
      cv.height = Math.floor(vp.height);
      const ctx = cv.getContext('2d', { alpha: false });
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      await pg.render({ canvasContext: ctx, viewport: vp }).promise;
      if (token !== renderToken) return;

      slot.style.minHeight = '';
      slot.style.aspectRatio = `${baseVp.width} / ${baseVp.height}`;
      slot.innerHTML = '';
      slot.appendChild(cv);
      slot.insertAdjacentHTML('beforeend', `<span class="pdf-page-num">${pageNum} / ${pdf.numPages}</span>`);
      slot.dataset.rendered = '1';
    } catch (_) {
    } finally {
      delete slot.dataset.rendering;
    }
  }

  // Override openPdfItem with HD + Zoomable Viewer
  window.openPdfItem = async function(isPaid, id) {
    const m = (isPaid ? livePaidPdfs : liveFreePdfs).find(x => x.id === id);
    if (!m) return;
    if (isPaid && !hasBatchAccess(m.batchId)) { buyBatchRazorpay(m.batchId); return; }

    if (m.hasEmbeddedPdf) {
      ensureViewerControls();
      zoomPct = 100;
      pdfToggleFullscreen(false);
      applyZoomUI();

      if (byId('pdf-viewer-title')) byId('pdf-viewer-title').innerText = m.title || 'PDF Reader';
      const c = byId('pdf-pages-container');
      attachPinchZoom(c);
      c.innerHTML = '<p class="text-white text-xs text-center py-12 font-bold">HD PDF load ho raha hai... ⏳</p>';
      openPushModal('pdfViewerModal');

      const myToken = ++renderToken;
      if (pageObserver) { pageObserver.disconnect(); pageObserver = null; }

      try {
        const s = isPaid
          ? await db.collection('batches').doc(m.batchId).collection('paid_pdf_chunks').where('materialId', '==', m.id).get()
          : await db.collection('free_pdf_chunks').where('materialId', '==', m.id).get();
        if (myToken !== renderToken) return;

        const b64 = s.docs.map(d => d.data()).sort((a, b) => a.index - b.index).map(x => x.data).join('');
        const bin = atob(b64), bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);

        const pdf = await pdfjsLib.getDocument({ data: bytes, disableWorker: true }).promise;
        if (myToken !== renderToken) return;
        activePdfDoc = pdf;

        const firstPg = await pdf.getPage(1);
        const firstVp = firstPg.getViewport({ scale: 1 });
        const ratio = firstVp.width / firstVp.height;

        c.innerHTML = '<div id="pdf-zoom-stage" style="width:100%"></div>';
        const stage = byId('pdf-zoom-stage');

        const slots = [];
        for (let p = 1; p <= pdf.numPages; p++) {
          const slot = document.createElement('div');
          slot.className = 'pdf-page-slot';
          slot.style.aspectRatio = String(ratio);
          slot.innerHTML = `<div class="w-full h-full flex items-center justify-center text-slate-400 text-xs font-bold py-20">Page ${p} loading...</div>`;
          stage.appendChild(slot);
          slots.push({ slot, p });
        }

        // Lazy HD rendering as student scrolls (fast open + sharp quality)
        pageObserver = new IntersectionObserver(entries => {
          entries.forEach(en => {
            if (en.isIntersecting) {
              const pNum = Number(en.target.dataset.page);
              if (pNum) renderSlotHD(en.target, pdf, pNum, myToken);
            }
          });
        }, { root: c, rootMargin: '1200px 0px' });

        slots.forEach(({ slot, p }) => {
          slot.dataset.page = String(p);
          pageObserver.observe(slot);
        });

        // Render first 2 pages immediately
        await renderSlotHD(slots[0].slot, pdf, 1, myToken);
        if (slots[1]) renderSlotHD(slots[1].slot, pdf, 2, myToken);
      } catch (e) {
        c.innerHTML = `<p class="text-red-400 text-xs p-4 text-center">Access Denied: ${e.message}</p>`;
      }
    } else {
      try {
        let u = m.url || '';
        if (isPaid) {
          const ld = await db.collection('paid_pdf_links').doc(m.id).get();
          u = ld.exists ? ld.data().url : '';
        }
        if (u) openExternalUrl(u);
        else alert("PDF link missing.");
      } catch (e) {
        alert("Permission denied: Pehle Paid Batch unlock karein!");
      }
    }
  };

  // Free memory when closing PDF modal
  const _origCloseModal = window.closeModal;
  if (typeof _origCloseModal === 'function') {
    window.closeModal = function(id) {
      if (id === 'pdfViewerModal') {
        renderToken++;
        if (pageObserver) { pageObserver.disconnect(); pageObserver = null; }
        activePdfDoc = null;
        pdfToggleFullscreen(false);
        const c = byId('pdf-pages-container');
        if (c) c.innerHTML = '';
      }
      return _origCloseModal.apply(this, arguments);
    };
  }
})();
