// =========================================================================
// BUNDLE #4: pdf_quiz.js + parse_fix.js + pdf_viewer_pro.js
// =========================================================================

// --- 1. pdf_quiz.js ---
;(function() {
  const quizAnchor = $('adm-t-title');
  if (quizAnchor && !$('adm-pdfq-file')) {
    quizAnchor.insertAdjacentHTML('beforebegin', `
      <div class="bg-gradient-to-r from-emerald-50 to-teal-50 border-2 border-emerald-300 p-3 rounded-xl space-y-2 mb-2">
        <p class="font-extrabold text-xs text-emerald-900">📄 PYQ PDF → Direct Mock Test Banayein</p>
        <input id="adm-pdfq-file" type="file" accept="application/pdf" class="w-full bg-white border rounded-lg p-1.5 text-xs">
        <button id="adm-pdfq-btn" onclick="admPdfToQuiz()" class="w-full bg-emerald-600 text-white py-2 rounded-lg text-xs font-bold shadow">⚡ PDF se Same Mock Test Banayein</button>
        <p id="adm-pdfq-prog" class="hidden text-[11px] font-bold text-emerald-800 text-center"></p>
      </div>
    `);
  }

  window.admPdfToQuiz = async function() {
    const f = $('adm-pdfq-file')?.files[0];
    if (!f) return alert("Pehle koi PYQ PDF file chunein!");
    if (!window.pdfjsLib) return alert("PDF reader load nahi hua, page refresh karein!");

    const b = $('adm-pdfq-btn'), pr = $('adm-pdfq-prog');
    b.disabled = true; b.innerText = "PDF padha ja raha hai...";
    pr.classList.remove('hidden'); pr.innerText = "PDF pages extract ho rahe hain... ⏳";

    try {
      const buf = await f.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buf), disableWorker: true }).promise;
      let fullText = '';

      for (let p = 1; p <= pdf.numPages; p++) {
        pr.innerText = `PDF Page ${p}/${pdf.numPages} padh raha hoon...`;
        const page = await pdf.getPage(p);
        const tc = await page.getTextContent();
        let lastY = null, pageStr = '';
        for (const it of tc.items) {
          const y = it.transform ? Math.round(it.transform[5]) : null;
          if (lastY !== null && y !== null && Math.abs(y - lastY) > 4) pageStr += '\n';
          else if (pageStr && !pageStr.endsWith('\n') && !pageStr.endsWith(' ')) pageStr += ' ';
          pageStr += it.str;
          lastY = y;
        }
        fullText += '\n' + pageStr;
      }

      fullText = fullText.replace(/\n{3,}/g, '\n\n').trim();
      if (fullText.length < 50) {
        throw new Error("Is PDF mein selectable text nahi mila (ye Scanned Photo PDF lag rahi hai). Text-based PDF upload karein!");
      }

      const ansMap = {}, lm = { a:0, b:1, c:2, d:3 };
      const tail = fullText.slice(-3000);
      let km; const keyRx = /(?:^|\s)(\d{1,3})\s*[\.\-\):]\s*\(?([A-Da-d])\)?(?=\s|$)/g;
      while ((km = keyRx.exec(tail)) !== null) ansMap[parseInt(km[1]) - 1] = lm[km[2].toLowerCase()];

      const lines = fullText.split('\n'), chunks = [];
      let cur = '';
      for (const ln of lines) {
        if ((cur + '\n' + ln).length > 2100 && cur) { chunks.push(cur); cur = ln; }
        else cur += (cur ? '\n' : '') + ln;
      }
      if (cur) chunks.push(cur);

      let extracted = [];
      for (let i = 0; i < chunks.length; i++) {
        pr.innerText = `AI Mock Test bana raha hai: Part ${i + 1}/${chunks.length} (${extracted.length} Qs ready)...`;
        try {
          const prompt = `Extract ALL MCQ questions EXACTLY as written from this SSC PYQ PDF text (keep both English and Hindi if present; do NOT invent new questions). Skip headers/footers. Return ONLY a valid JSON array with no markdown: [{"q_en":"...","q_hi":"...","opts_en":["A","B","C","D"],"ans":0,"section":"PYQ"}]. Use 0-3 for ans if shown, else 0.\n\nTEXT:\n${chunks[i]}`;
          const res = await callApi({ action: "ai", prompt: prompt.slice(0, 3800) }, 50000);
          if (res && res.ok && res.text) {
            const m = res.text.match(/\[[\s\S]*\]/);
            if (m) {
              const valid = JSON.parse(m[0]).map(it => ({
                q_en: String(it.q_en || it.q || '').trim(),
                q_hi: String(it.q_hi || '').trim(),
                opts_en: (it.opts_en || it.options || [it.a, it.b, it.c, it.d]).slice(0, 4).map(String),
                ans: Math.min(3, Math.max(0, parseInt(it.ans ?? 0) || 0)),
                section: String(it.section || 'PYQ').slice(0, 25)
              })).filter(x => x.q_en && x.opts_en.length === 4);
              extracted = extracted.concat(valid);
            }
          }
        } catch (_) {}
      }

      if (!extracted.length) throw new Error("PDF se questions extract nahi ho paye!");

      if (Object.keys(ansMap).length >= 3) {
        extracted.forEach((q, idx) => { if (ansMap[idx] !== undefined) q.ans = ansMap[idx]; });
      }

      admTempQs = admTempQs.concat(extracted);
      if (!V('adm-t-title')) $('adm-t-title').value = f.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ');
      renderAdmQPreview();
      $('adm-pdfq-file').value = '';
      pr.innerText = `✅ ${extracted.length} Questions PDF se Load Ho Gaye!`;
      alert(`✅ PDF se ${extracted.length} Questions Same-to-Same Mock Test mein load ho gaye! Niche check karke 'Publish Quiz' dabayein.`);
    } catch (e) {
      pr.innerText = "❌ " + e.message;
      alert("❌ " + e.message);
    } finally {
      b.disabled = false; b.innerText = "⚡ PDF se Same Mock Test Banayein";
    }
  };
})();

// --- 2. parse_fix.js ---
;(function() {
  const normKey = s => String(s || '')
    .replace(/<svg[\s\S]*?<\/svg>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

  function extractObjectsFromRaw(raw) {
    let s = String(raw || '').trim();
    if (!s) return null;

    const wm = s.match(/window\.QUESTIONS\s*=\s*(\[[\s\S]*?\])\s*;/i);
    if (wm && wm[1]) {
      const cleanedJs = wm[1].replace(/^\s*\/\/.*$/gm, '').replace(/,\s*([\}\]])/g, '$1');
      try {
        const arr = (new Function('return ' + cleanedJs))();
        if (Array.isArray(arr) && arr.length) return arr;
      } catch (_) {}
    }

    if (!s.includes('{') || (!s.includes('"q_en"') && !s.includes('"q"') && !s.includes('"question"') && !s.includes('"opts_en"'))) return null;
    s = s.replace(/```json/gi, '').replace(/```/g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\]\s*,?\s*\[/g, ',').trim();
    const qIdx = s.search(/"(?:q_en|q|question|opts_en)"/);
    const first = qIdx >= 0 ? s.lastIndexOf('[', qIdx) : s.indexOf('[');
    const last = s.lastIndexOf(']');
    if (first >= 0 && last > first) s = s.slice(first, last + 1);
    else if (!s.startsWith('[')) s = '[' + s + ']';
    s = s.replace(/,\s*([\}\]])/g, '$1');
    try {
      const parsed = JSON.parse(s);
      if (Array.isArray(parsed) && parsed.length) return parsed;
    } catch (_) {}

    const objs = [];
    let depth = 0, inStr = false, esc = false, start = -1;
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (esc) { esc = false; continue; }
      if (ch === '\\' && inStr) { esc = true; continue; }
      if (ch === '"') { inStr = !inStr; continue; }
      if (inStr) continue;
      if (ch === '{') { if (depth === 0) start = i; depth++; }
      else if (ch === '}') {
        depth--;
        if (depth === 0 && start >= 0) {
          try {
            const o = JSON.parse(s.slice(start, i + 1).replace(/,\s*\}/g, '}'));
            if (o && (o.q_en || o.q || o.question) && (o.opts_en || o.options || o.a)) objs.push(o);
          } catch (_) {}
          start = -1;
        }
      }
    }
    return objs.length ? objs : null;
  }

  const _origParse = window.admParseBlock;
  if (typeof _origParse === 'function') {
    window.admParseBlock = function() {
      const el = document.getElementById('adm-q-block');
      const rawBefore = el ? String(el.value || '') : '';
      const prevLen = (typeof admTempQs !== 'undefined') ? admTempQs.length : 0;
      const objs = extractObjectsFromRaw(rawBefore);
      if (el && objs && objs.length) {
        el.value = JSON.stringify(objs);
      }
      const ret = _origParse.apply(this, arguments);
      if (objs && objs.length && typeof admTempQs !== 'undefined' && admTempQs.length > prevLen) {
        const added = admTempQs.slice(prevLen);
        const extras = objs.map(it => ({
          k: normKey(it.q_en || it.q || it.question || ''),
          exp: String(it.exp ?? it.solution ?? it.explanation ?? it.sol ?? it.detail ?? '').trim(),
          alt: String(it.alternative ?? it.alt ?? it.alt_point ?? it.shortcut ?? it.trick ?? it.key_point ?? '').trim(),
          svg: String(it.svg || '').trim(),
          opts_svg: Array.isArray(it.opts_svg) ? it.opts_svg : null
        }));
        added.forEach((q, i) => {
          const qk = normKey(q.q_en || '');
          const m = extras.find(x => x.k && qk && (x.k === qk || qk.includes(x.k.slice(0, 35)) || x.k.includes(qk.slice(0, 35)))) || extras[i];
          if (!m) return;
          if (m.exp) { q.exp = m.exp; q.solution = m.exp; }
          if (m.alt) { q.alternative = m.alt; }
          if (m.svg && !q.svg && !String(q.q_en || '').includes('<svg')) { q.svg = m.svg; }
          if (m.opts_svg && !q.opts_svg) { q.opts_svg = m.opts_svg; }
        });
        if (window.renderAdmQPreview) window.renderAdmQPreview();
      }
      return ret;
    };
  }
})();

// --- 3. pdf_viewer_pro.js ---
;(function() {
  const byId = id => document.getElementById(id);

  let zoomPct = 100;
  let isFullScreen = false;
  let activePdfDoc = null;
  let pageObserver = null;
  let renderToken = 0;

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
