(function() {
  function getUserEmail() {
    if (typeof currentUser !== 'undefined' && currentUser && currentUser.email) return currentUser.email.toLowerCase();
    const el = document.getElementById('pd-email');
    return (el && el.innerText && el.innerText.includes('@')) ? el.innerText.trim().toLowerCase() : '';
  }

  function cleanEmailWatermarks() {
    const email = getUserEmail();
    if (!email) return;
    const pdfMod = document.getElementById('pdfViewerModal');
    if (pdfMod) {
      const pagesBox = document.getElementById('pdf-pages-container');
      pdfMod.querySelectorAll('div, span, p').forEach(el => {
        if (el === pagesBox || (pagesBox && el.contains(pagesBox))) return;
        if ((el.textContent || '').toLowerCase().includes(email)) el.remove();
      });
    }
    document.querySelectorAll('body > div').forEach(el => {
      if (el.id === 'ssc-wm-layer') return;
      if (el.style && el.style.pointerEvents === 'none' && (el.textContent || '').toLowerCase().includes(email)) {
        el.remove();
      }
    });
  }

  ['fillText', 'strokeText'].forEach(fn => {
    const orig = CanvasRenderingContext2D.prototype[fn];
    CanvasRenderingContext2D.prototype[fn] = function(text) {
      const email = getUserEmail();
      if (email && String(text || '').toLowerCase().includes(email)) return;
      return orig.apply(this, arguments);
    };
  });

  if (!document.getElementById('ssc-wm-layer')) {
    const wm = document.createElement('div');
    wm.id = 'ssc-wm-layer';
    wm.setAttribute('aria-hidden', 'true');
    wm.style.cssText = 'position:fixed;inset:0;z-index:55;pointer-events:none;user-select:none;overflow:hidden;display:flex;flex-direction:column;justify-content:space-around;align-items:center;padding:8vh 0;';
    const s = 'font-family:Inter,sans-serif;font-weight:900;font-size:26px;letter-spacing:4px;color:rgba(100,116,139,0.12);transform:rotate(-24deg);white-space:nowrap;';
    wm.innerHTML = `<div style="${s}">SSCMINDMAP</div><div style="${s}">SSCMINDMAP</div><div style="${s}">SSCMINDMAP</div>`;
    document.body.appendChild(wm);
  }

  setInterval(cleanEmailWatermarks, 600);
})();
