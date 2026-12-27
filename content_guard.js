(function() {
  const esc = s => String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const isAdm = () => !!(currentUser && (currentUser.email || '').toLowerCase() === ADMIN_EMAIL);

  // 1. GLOBAL CSS: BLOCK PRINT-TO-PDF, LONG-PRESS SAVE, TEXT SELECT ON PAID CONTENT
  const st = document.createElement('style');
  st.textContent = `
    @media print { body { display: none !important; } }
    #pdfViewerModal canvas, #secureVideoModal video, #secureVideoModal iframe { -webkit-touch-callout: none !important; user-select: none !important; -webkit-user-select: none !important; }
    .cg-wm-layer { pointer-events: none; position: fixed; inset: 0; z-index: 60; overflow: hidden; display: flex; flex-wrap: wrap; align-content: space-around; justify-content: space-around; opacity: 0.14; }
    .cg-wm-txt { transform: rotate(-28deg); font-size: 13px; font-weight: 800; color: #1e293b; white-space: nowrap; padding: 26px 14px; }
    #secureVideoModal .cg-wm-txt { color: #ffffff; text-shadow: 0 1px 3px rgba(0,0,0,0.8); }
  `;
  document.head.appendChild(st);

  // 2. BLOCK RIGHT-CLICK, COPY, SAVE, PRINT FOR STUDENTS (ADMIN & INPUTS ALLOWED)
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

  function wmText() {
    const nm = (userProfile && userProfile.name) || 'Student';
    const ph = (userProfile && userProfile.phone) || (currentUser && currentUser.email) || '';
    return `${nm} • ${ph}`;
  }
  function wmOverlayHtml() {
    const txt = esc(wmText());
    return `<div class="cg-wm-layer">${Array(12).fill(`<span class="cg-wm-txt">${txt}</span>`).join('')}</div>`;
  }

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

  // 3. IN-APP PROTECTED VIDEO PLAYER MODAL (NO LINK SHARE, NO DOWNLOAD)
  if (!$('secureVideoModal')) {
    document.body.insertAdjacentHTML('beforeend', `
      <div id="secureVideoModal" class="hidden fixed inset-0 bg-black z-[80] flex flex-col">
        <div class="rwa-header text-white px-3.5 py-3 flex items-center justify-between gap-2 shrink-0">
          <div class="flex items-center gap-2 min-w-0">
            <button onclick="closeSecureVideo()" class="p-1.5 bg-white/20 rounded-full shrink-0"><i data-lucide="arrow-left" class="w-4 h-4"></i></button>
            <h3 id="sv-title" class="font-bold text-sm truncate">Protected Class</h3>
          </div>
          <span class="text-[10px] font-extrabold bg-rose-500 px-2 py-0.5 rounded-full shrink-0">🔒 NO SHARE</span>
        </div>
        <div id="sv-body" class="flex-1 relative flex items-center justify-center bg-black overflow-hidden"></div>
      </div>`);
  }

  window.closeSecureVideo = function() {
    if ($('sv-body')) $('sv-body').innerHTML = '';
    goBack();
  };

  function openProtectedVideoPlayer(title, url) {
    $('sv-title').innerText = title || 'Paid Class';
    const yt = parseYtId(url), dr = parseDriveIdSafe(url);
    let playerHtml = '';
    if (yt) {
      playerHtml = `<div class="relative w-full aspect-video bg-black">
        <iframe src="https://www.youtube-nocookie.com/embed/${yt}?rel=0&modestbranding=1&iv_load_policy=3&playsinline=1" class="w-full h-full border-0" allow="autoplay; encrypted-media; fullscreen" allowfullscreen></iframe>
        <div class="absolute top-0 inset-x-0 h-14 z-10" title="Protected"></div>
      </div>`;
    } else if (dr) {
      playerHtml = `<div class="relative w-full h-full bg-black">
        <iframe src="https://drive.google.com/file/d/${dr}/preview" class="w-full h-full border-0" allow="autoplay; fullscreen" allowfullscreen></iframe>
        <div class="absolute top-0 right-0 w-20 h-16 bg-black z-10"></div>
      </div>`;
    } else {
      playerHtml = `<video src="${esc(url)}" controls controlsList="nodownload noplaybackrate" disablePictureInPicture oncontextmenu="return false" class="w-full max-h-full bg-black"></video>`;
    }
    $('sv-body').innerHTML = playerHtml + wmOverlayHtml();
    openPushModal('secureVideoModal');
    lucide.createIcons();
  }

  // 4. OVERRIDE VIDEO WATCH / DOWNLOAD & REMOVE DOWNLOAD BUTTON ON PAID BATCHES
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

  // 5. PROTECT PAID & PREMIUM PDFs (IN-APP VIEWER + WATERMARK + NO RAW DRIVE LINK)
  const _origPdfCg = window.openPdfItem;
  window.openPdfItem = async function(isPaid, id) {
    const m = (isPaid ? livePaidPdfs : liveFreePdfs).find(x => x.id === id); if (!m) return;
    const isProtected = isPaid || !!m.locked || !!m.isSinglePaid;
    if (!isProtected) return _origPdfCg(isPaid, id);

    // Check access first
    const unlocked = isAdm() || userProfile.isPremium || (m.isSinglePaid || m.locked ? (userProfile.purchasedBatches || []).includes('PDF_' + m.id) : hasBatchAccess(m.batchId));
    if (!unlocked) return _origPdfCg(isPaid, id);

    if (m.hasEmbeddedPdf) {
      await _origPdfCg(isPaid, id);
      const pm = $('pdfViewerModal');
      if (pm && !pm.querySelector('.cg-wm-layer')) pm.insertAdjacentHTML('beforeend', wmOverlayHtml());
      return;
    }

    // Paid Drive / External PDF -> Open INSIDE Protected In-App Viewer (NEVER leak link to Chrome!)
    try {
      let u = m.url || '';
      if (isPaid) { const ld = await db.collection('paid_pdf_links').doc(m.id).get(); u = ld.exists ? ld.data().url : u; }
      if (!u) return alert("PDF link missing.");
      const dr = parseDriveIdSafe(u);
      const embedUrl = dr ? `https://drive.google.com/file/d/${dr}/preview` : `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(u)}`;
      $('pdf-viewer-title').innerText = `🔒 ${m.title}`;
      const c = $('pdf-pages-container');
      c.className = "flex-1 relative w-full h-full bg-slate-900 overflow-hidden";
      c.innerHTML = `<iframe src="${embedUrl}" class="w-full h-full border-0 bg-white"></iframe><div class="absolute top-0 right-0 w-20 h-16 bg-slate-900/95 z-20 flex items-center justify-center text-white text-[10px] font-extrabold">🔒</div>${wmOverlayHtml()}`;
      openPushModal('pdfViewerModal');
    } catch (e) {
      alert("🔒 Access Denied: " + e.message);
    }
  };
})();
