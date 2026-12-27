(function() {
  if (document.getElementById('ssc-wm-layer')) return;
  const wm = document.createElement('div');
  wm.id = 'ssc-wm-layer';
  wm.setAttribute('aria-hidden', 'true');
  wm.style.cssText = 'position:fixed;inset:0;z-index:55;pointer-events:none;user-select:none;overflow:hidden;display:flex;flex-direction:column;justify-content:space-around;align-items:center;padding:8vh 0;';
  const s = 'font-family:Inter,sans-serif;font-weight:900;font-size:26px;letter-spacing:4px;color:rgba(100,116,139,0.12);transform:rotate(-24deg);white-space:nowrap;';
  wm.innerHTML = `<div style="${s}">SSCMINDMAP</div><div style="${s}">SSCMINDMAP</div><div style="${s}">SSCMINDMAP</div>`;
  document.body.appendChild(wm);
})();
