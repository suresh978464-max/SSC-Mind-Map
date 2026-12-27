(function() {
  const MEDIA_TAG_RX = /<(?:img|svg|br|b|strong|i|u|sup|sub|table)\b/i;

  if (!document.getElementById('ssc-media-css')) {
    document.head.insertAdjacentHTML('beforeend', `<style id="ssc-media-css">#quiz-body svg,#adm-q-preview svg{max-width:100%;height:auto;display:inline-block;margin:6px 0}#quiz-body img,#adm-q-preview img{max-width:100%;max-height:240px;border-radius:10px;margin:6px 0;object-fit:contain;background:#fff}</style>`);
  }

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
      .replace(/javascript:/gi, '');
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

  // Visible HTML File / HTML Paste Box inside 4. Quiz
  const anchor = document.getElementById('adm-q-block')?.parentElement;
  if (anchor && !document.getElementById('adm-hq-card')) {
    anchor.insertAdjacentHTML('beforebegin', `
      <div id="adm-hq-card" class="bg-gradient-to-r from-amber-50 to-orange-50 border-2 border-orange-300 p-3 rounded-xl space-y-2">
        <p class="font-extrabold text-xs text-orange-900">🌐 HTML File / HTML Code → Mock Test (Images & SVG)</p>
        <input id="adm-hq-file" type="file" accept=".html,.htm,.txt,.json" onchange="admReadHtmlFile(this)" class="w-full bg-white border rounded-lg p-1.5 text-xs">
        <textarea id="adm-hq-text" rows="3" placeholder="Ya HTML file / HTML questions (<img> ya <svg> ke saath) yahan paste karein..." class="w-full bg-white border rounded-lg p-2 text-xs font-mono"></textarea>
        <button id="adm-hq-btn" type="button" onclick="admLoadHtmlQuiz()" class="w-full bg-orange-500 text-white py-2 rounded-lg text-xs font-bold shadow">⚡ HTML se Mock Test Load Karein</button>
      </div>
    `);
  }

  window.admReadHtmlFile = function(inp) {
    const f = inp.files[0]; if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      document.getElementById('adm-hq-text').value = r.result || '';
      if (!V('adm-t-title')) document.getElementById('adm-t-title').value = f.name.replace(/\.(html?|txt|json)$/i, '').replace(/[_-]+/g, ' ');
    };
    r.readAsText(f);
  };

  function normalizeJsonItem(it) {
    let q = String(it.q_en || it.q || it.question || '').trim();
    if (it.q_hi && String(it.q_hi).trim() && !q.includes(it.q_hi)) q += `<br>${String(it.q_hi).trim()}`;
    const imgUrl = it.img || it.image || it.q_img;
    if (imgUrl && !q.includes('<img')) q += `<br><img src='${toDirectImgUrl(imgUrl)}'>`;
    const o = (it.opts_en || it.options || [it.a, it.b, it.c, it.d]).slice(0, 4).map(x => String(x ?? '').trim());
    const ra = it.ans ?? it.answer ?? it.correct ?? 0;
    const ans = typeof ra === 'number' ? ra : (typeof resolveAnsIndex === 'function' ? resolveAnsIndex(ra, o) : 0);
    return (q && o.length === 4) ? { q_en: sanitizeMediaHtml(q), opts_en: o.map(sanitizeMediaHtml), ans } : null;
  }

  window.admLoadHtmlQuiz = async function() {
    let raw = (document.getElementById('adm-hq-text')?.value || '').trim();
    if (!raw) return alert("Pehle .html file chunein ya HTML paste karein!");
    const b = document.getElementById('adm-hq-btn'); b.disabled = true; b.innerText = "HTML padh raha hoon...";
    try {
      let loaded = [];
      // 1. Check direct JSON or embedded JSON array inside <script>
      const jsonMatch = raw.match(/\[\s*\{[\s\S]*?(?:"q_en"|"q"|"question")[\s\S]*?\}\s*\]/);
      if (jsonMatch) {
        try {
          const arr = JSON.parse(jsonMatch[0].replace(/,\s*([\}\]])/g, '$1'));
          if (Array.isArray(arr)) loaded = arr.map(normalizeJsonItem).filter(Boolean);
        } catch (_) {}
      }

      // 2. Parse HTML DOM preserving <img> and <svg>
      if (!loaded.length) {
        const doc = new DOMParser().parseFromString(raw, 'text/html');
        doc.querySelectorAll('script, style').forEach(el => el.remove());
        doc.querySelectorAll('img').forEach(im => { im.setAttribute('src', toDirectImgUrl(im.getAttribute('src') || '')); });
        // Replace <svg> and <img> with placeholders so innerText/lines keep them intact
        const mediaMap = {}; let mIdx = 0;
        doc.querySelectorAll('svg, img').forEach(el => {
          const key = ` __SSC_MEDIA_${mIdx++}__ `;
          mediaMap[key.trim()] = sanitizeMediaHtml(el.outerHTML);
          el.replaceWith(doc.createTextNode(key));
        });
        doc.querySelectorAll('br').forEach(br => br.replaceWith(doc.createTextNode('\n')));
        doc.querySelectorAll('p, div, li, tr, h1, h2, h3, h4').forEach(blk => blk.append(doc.createTextNode('\n')));
        const plain = (doc.body ? doc.body.textContent : raw).replace(/\n{2,}/g, '\n');

        // Parse Q1. ... A) ... B) ... C) ... D) ... Ans: ...
        const lm = { a:0, b:1, c:2, d:3 };
        let cur = null;
        const restore = s => s.replace(/__SSC_MEDIA_\d+__/g, k => mediaMap[k] || '');
        const flush = () => {
          if (cur && cur.q && cur.opts.length === 4) {
            loaded.push({ q_en: restore(cur.q.trim()), opts_en: cur.opts.map(o => restore(o.trim())), ans: cur.ans });
          }
          cur = null;
        };
        plain.split('\n').map(l => l.trim()).filter(Boolean).forEach(ln => {
          const am = ln.match(/^(?:Ans(?:wer)?|Correct(?:\s*Answer)?|Right\s*Answer|Sahi\s*Uttar|सही\s*उत्तर|उत्तर)\s*[:\-\.=]*\s*\(?([A-Da-d1-4])\)?/i);
          const om = ln.match(/^\(?([A-Da-d])\)?[\.\)\:]\s*(.+)/);
          const qm = ln.match(/^(?:Q\.?\s*\d+|\d+)[\.\)\:]\s*(.+)/i);
          if (am && cur) { const v = am[1].toLowerCase(); cur.ans = lm[v] !== undefined ? lm[v] : (parseInt(v) - 1 || 0); flush(); }
          else if (om && cur) { cur.opts[lm[om[1].toLowerCase()]] = om[2]; }
          else if (qm) { flush(); cur = { q: qm[1], opts: [], ans: 0 }; }
          else if (cur && !cur.opts.length) cur.q += ' ' + ln;
        });
        flush();
      }

      if (!loaded.length) throw new Error("HTML mein questions (Q1.. A).. B).. C).. D).. Ans:..) ya JSON format nahi mila!");
      admTempQs = admTempQs.concat(loaded);
      renderAdmQPreview();
      document.getElementById('adm-hq-text').value = '';
      document.getElementById('adm-hq-file').value = '';
      alert(`✅ HTML se ${loaded.length} Questions (Images/SVG ke saath) Load Ho Gaye!`);
    } catch (e) {
      alert("❌ " + e.message);
    } finally {
      b.disabled = false; b.innerText = "⚡ HTML se Mock Test Load Karein";
    }
  };

  ['quiz-body', 'adm-q-preview'].forEach(id => {
    const box = document.getElementById(id);
    if (box) {
      renderHtmlInElement(box);
      new MutationObserver(() => renderHtmlInElement(box)).observe(box, { childList: true, subtree: true });
    }
  });
})();
