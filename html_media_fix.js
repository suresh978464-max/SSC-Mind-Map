(function() {
  const MEDIA_TAG_RX = /<(?:img|svg|br|b|strong|i|u|sup|sub|table)\b/i;

  function toDirectImgUrl(u) {
    const s = String(u || '').trim();
    const m1 = s.match(/\/file\/d\/([a-zA-Z0-9_-]+)/), m2 = s.match(/[?&]id=([a-zA-Z0-9_-]+)/);
    const did = m1 ? m1[1] : (m2 ? m2[1] : null);
    return (s.includes('drive.google.com') && did) ? `https://lh3.googleusercontent.com/d/${did}` : s;
  }

  function sanitizeMediaHtml(html) {
    return String(html || '')
      .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
      .replace(/\son\w+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
      .replace(/javascript:/gi, '')
      .replace(/<img\b/gi, '<img style="max-width:100%;max-height:240px;border-radius:10px;margin:6px 0;display:block;object-fit:contain;background:#fff;"')
      .replace(/<svg\b/gi, '<svg style="max-width:100%;height:auto;display:inline-block;margin:6px 0;"');
  }

  function renderHtmlInElement(root) {
    if (!root) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    let n;
    while ((n = walker.nextNode())) {
      if (n.parentElement && n.parentElement.tagName !== 'TEXTAREA' && n.parentElement.tagName !== 'SCRIPT' && MEDIA_TAG_RX.test(n.nodeValue)) {
        nodes.push(n);
      }
    }
    nodes.forEach(tn => {
      const span = document.createElement('span');
      span.innerHTML = sanitizeMediaHtml(tn.nodeValue);
      if (tn.parentNode) tn.parentNode.replaceChild(span, tn);
    });
  }

  // Convert separate "img" / "image" field in JSON into <img> inside q_en before parsing
  const _origParse = window.admParseBlock;
  if (typeof _origParse === 'function') {
    window.admParseBlock = function() {
      const el = document.getElementById('adm-q-block');
      if (el && el.value && el.value.trim().startsWith('[')) {
        try {
          const arr = JSON.parse(el.value);
          if (Array.isArray(arr)) {
            let changed = false;
            arr.forEach(it => {
              const imgUrl = it.img || it.image || it.q_img;
              if (imgUrl && typeof it.q_en === 'string' && !it.q_en.includes('<img')) {
                it.q_en += `<br><img src='${toDirectImgUrl(imgUrl)}'>`;
                changed = true;
              }
            });
            if (changed) el.value = JSON.stringify(arr);
          }
        } catch (_) {}
      }
      return _origParse.apply(this, arguments);
    };
  }

  ['quiz-body', 'adm-q-preview'].forEach(id => {
    const box = document.getElementById(id);
    if (box) {
      renderHtmlInElement(box);
      new MutationObserver(() => renderHtmlInElement(box)).observe(box, { childList: true, subtree: true });
    }
  });
})();
