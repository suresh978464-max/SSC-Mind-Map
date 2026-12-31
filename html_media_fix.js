(function() {
  const MEDIA_TAG_RX = /<(?:img|svg|br|b|strong|i|u|sup|sub|table)(?:\s[^>]*)?>/i;

  if (!document.getElementById('ssc-media-css')) {
    document.head.insertAdjacentHTML('beforeend', `<style id="ssc-media-css">#quiz-body svg,#adm-q-preview svg,#ef-res-body svg{max-width:100%;height:auto;display:inline-block;margin:6px 0;background:#fff;border-radius:8px;padding:4px}#quiz-body img,#adm-q-preview img,#ef-res-body img{max-width:100%;max-height:240px;border-radius:10px;margin:6px 0;object-fit:contain;background:#fff}</style>`);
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
      const p = n.parentElement;
      if (!p) continue;
      if (p.closest('[data-ssc-media-done="1"], svg, textarea, script, style, pre, code')) continue;
      if (MEDIA_TAG_RX.test(n.nodeValue)) nodes.push(n);
    }
    nodes.forEach(tn => {
      const span = document.createElement('span');
      span.dataset.sscMediaDone = '1';
      span.innerHTML = sanitizeMediaHtml(tn.nodeValue);
      if (tn.parentNode) tn.parentNode.replaceChild(span, tn);
    });
  }

  const anchor = document.getElementById('adm-q-block')?.parentElement;
  if (anchor && !document.getElementById('adm-hq-card')) {
    anchor.insertAdjacentHTML('beforebegin', `
      <div id="adm-hq-card" class="bg-gradient-to-r from-amber-50 to-orange-50 border-2 border-orange-300 p-3 rounded-xl space-y-2">
        <p class="font-extrabold text-xs text-orange-900">🌐 HTML File / HTML Code → Mock Test (Images, SVG & Solutions)</p>
        <input id="adm-hq-file" type="file" accept=".html,.htm,.txt,.json" onchange="admReadHtmlFile(this)" class="w-full bg-white border rounded-lg p-1.5 text-xs">
        <textarea id="adm-hq-text" rows="3" placeholder="Apni poori .html file chunein ya HTML code yahan paste karein..." class="w-full bg-white border rounded-lg p-2 text-xs font-mono"></textarea>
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

  function optStr(x) {
    if (x && typeof x === 'object') return String(x.text || x.label || x.en || x.val || '').trim();
    return String(x ?? '').trim();
  }

  function normalizeAnyQ(it) {
    if (!it || typeof it !== 'object') return null;
    let q = String(it.q_en ?? it.question_en ?? it.question ?? it.q ?? it.text ?? it.que ?? it.title ?? '').trim();
    const qHi = String(it.q_hi ?? it.question_hi ?? it.hindi ?? it.hi ?? '').trim();
    if (qHi && !q.includes(qHi)) q = q ? `${q} | ${qHi}` : qHi;
    const svgHtml = String(it.svg || it.shape || it.diagram || it.figure || '').trim();
    if (svgHtml && !q.includes('<svg')) q += `<br>${svgHtml}`;
    const imgUrl = it.img || it.image || it.q_img || it.imgUrl || it.imageUrl;
    if (imgUrl && !q.includes('<img')) q += `<br><img src='${toDirectImgUrl(imgUrl)}'>`;

    const rawArr = it.opts_en || it.options || it.opts || it.choices || [it.a ?? it.optA ?? it.A, it.b ?? it.optB ?? it.B, it.c ?? it.optC ?? it.C, it.d ?? it.optD ?? it.D];
    if (!Array.isArray(rawArr) || rawArr.length < 4) return null;
    let opts = rawArr.slice(0, 4).map(optStr);
    if (Array.isArray(it.opts_svg) && it.opts_svg.length >= 4) {
      opts = opts.map((o, i) => it.opts_svg[i] ? `${o ? o + '<br>' : ''}${it.opts_svg[i]}` : o);
    }
    if (Array.isArray(it.opts_hi) && it.opts_hi.length >= 4) {
      opts = opts.map((o, i) => { const h = optStr(it.opts_hi[i]); return (h && h !== o) ? `${o} | ${h}` : o; });
    }
    const ra = it.ans ?? it.answer ?? it.correct ?? it.correctIndex ?? it.correctOption ?? it.right ?? 0;
    const ans = typeof ra === 'number' ? Math.min(3, Math.max(0, ra)) : (typeof resolveAnsIndex === 'function' ? resolveAnsIndex(ra, opts) : 0);
    const section = String(it.sec || it.section || it.subject || it.topic || it.category || '').trim().slice(0, 25);

    const exp = String(it.exp ?? it.solution ?? it.sol ?? it.explanation ?? it.detail ?? '').trim();
    const alternative = String(it.alternative ?? it.alt ?? it.alt_point ?? it.altPoint ?? it.shortcut ?? it.trick ?? it.key_point ?? it.keyPoint ?? '').trim();
    const shiftPattern = String(it.shiftPattern ?? it.shift_pattern ?? it.shift ?? it.pattern ?? it.exam_shift ?? it.examShift ?? it.asked_in ?? it.askedIn ?? it.pyq ?? it.source ?? '').trim();
    const repeatCount = String(it.repeatCount ?? it.repeat_count ?? it.repeat ?? it.repeats ?? it.repeated ?? it.repeat_shifts ?? it.repeatShifts ?? it.shift_count ?? it.shiftCount ?? it.frequency ?? it.freq ?? '').trim();

    if (!q || !opts.every(Boolean)) return null;
    const out = { q_en: sanitizeMediaHtml(q), opts_en: opts.map(sanitizeMediaHtml), ans };
    if (section) out.section = section;
    if (exp) { out.exp = exp; out.solution = exp; }
    if (alternative) out.alternative = alternative;
    if (shiftPattern) out.shiftPattern = shiftPattern;
    if (repeatCount && repeatCount !== '0') out.repeatCount = repeatCount;
    return out;
  }

  function extractFromSandboxedIframe(htmlRaw) {
    return new Promise(resolve => {
      if (!/<script/i.test(htmlRaw)) return resolve([]);
      const modHtml = htmlRaw.replace(/(<script[^>]*>)([\s\S]*?)(<\/script>)/gi, (_, open, js, close) => {
        return open + js.replace(/^([ \t]*)(?:const|let)\s+/gm, '$1var ') + close;
      });
      const probe = `<script>
        setTimeout(function(){
          var out = [];
          var direct = window.QUESTIONS || window.questions || window.quizData || window.mcqs;
          if (Array.isArray(direct) && direct.length) {
            out = direct;
          } else {
            var keys = Object.getOwnPropertyNames(window);
            for (var i = 0; i < keys.length; i++) {
              try {
                var v = window[keys[i]];
                if (Array.isArray(v) && v.length > 0 && v[0] && typeof v[0] === 'object') {
                  var s = JSON.stringify(v[0]);
                  if (/q_en|"q"|"question"|"text"|"options"|"opts"|"ans"|"correct"/i.test(s)) { out = v; break; }
                }
              } catch(e) {}
            }
          }
          window.parent.postMessage({ type: 'SSC_HQ_DATA', items: out }, '*');
        }, 250);
      <\/script>`;
      const srcdoc = modHtml.includes('</body>') ? modHtml.replace('</body>', probe + '</body>') : (modHtml + probe);
      const ifr = document.createElement('iframe');
      ifr.setAttribute('sandbox', 'allow-scripts');
      ifr.style.cssText = 'position:fixed;left:-9999px;width:10px;height:10px;opacity:0;';
      let done = false;
      const finish = items => {
        if (done) return; done = true;
        window.removeEventListener('message', onMsg);
        ifr.remove();
        resolve(Array.isArray(items) ? items : []);
      };
      const onMsg = ev => { if (ev.source === ifr.contentWindow && ev.data && ev.data.type === 'SSC_HQ_DATA') finish(ev.data.items); };
      window.addEventListener('message', onMsg);
      setTimeout(() => finish([]), 2000);
      ifr.srcdoc = srcdoc;
      document.body.appendChild(ifr);
    });
  }

  window.admLoadHtmlQuiz = async function() {
    const raw = (document.getElementById('adm-hq-text')?.value || '').trim();
    if (!raw) return alert("Pehle .html file chunein ya HTML paste karein!");
    const b = document.getElementById('adm-hq-btn'); b.disabled = true; b.innerText = "HTML padh raha hoon...";
    try {
      let loaded = [];
      if (raw.startsWith('[')) {
        try { loaded = JSON.parse(raw.replace(/,\s*([\}\]])/g, '$1')).map(normalizeAnyQ).filter(Boolean); } catch (_) {}
      }
      if (!loaded.length) {
        const arr = await extractFromSandboxedIframe(raw);
        if (arr.length) loaded = arr.map(normalizeAnyQ).filter(Boolean);
      }
      if (!loaded.length) {
        const doc = new DOMParser().parseFromString(raw, 'text/html');
        doc.querySelectorAll('script, style').forEach(el => el.remove());
        doc.querySelectorAll('img').forEach(im => im.setAttribute('src', toDirectImgUrl(im.getAttribute('src') || '')));
        const mediaMap = {}; let mIdx = 0;
        doc.querySelectorAll('svg, img').forEach(el => {
          const key = ` __SSC_MEDIA_${mIdx++}__ `;
          mediaMap[key.trim()] = sanitizeMediaHtml(el.outerHTML);
          el.replaceWith(doc.createTextNode(key));
        });
        doc.querySelectorAll('br').forEach(br => br.replaceWith(doc.createTextNode('\n')));
        doc.querySelectorAll('p, div, li, tr, h1, h2, h3, h4').forEach(blk => blk.append(doc.createTextNode('\n')));
        const plain = (doc.body ? doc.body.textContent : raw).replace(/\n{2,}/g, '\n');
        const lm = { a:0, b:1, c:2, d:3 }; let cur = null;
        const restore = s => s.replace(/__SSC_MEDIA_\d+__/g, k => mediaMap[k] || '');
        const flush = () => { if (cur && cur.q && cur.opts.length === 4) loaded.push({ q_en: restore(cur.q.trim()), opts_en: cur.opts.map(o => restore(o.trim())), ans: cur.ans }); cur = null; };
        plain.split('\n').map(l => l.trim()).filter(Boolean).forEach(ln => {
          const am = ln.match(/^(?:Ans(?:wer)?|Correct(?:\s*Answer)?|Right\s*Answer|Sahi\s*Uttar|सही\s*उत्तर|उत्तर)\s*[:\-\.=]*\s*\(?([A-Da-d1-4])\)?/i);
          const om = ln.match(/^\(?([A-Da-d])\)?[\.\)\:]\s*(.+)/);
          const qm = ln.match(/^(?:Q\.?\s*\d+|\d+)[\.\)\:]\s*(.+)/i);
          if (am && cur) { const v = am[1].toLowerCase(); cur.ans = lm[v] !== undefined ? lm[v] : (parseInt(v) - 1 || 0); flush(); }
          else if (om && cur) cur.opts[lm[om[1].toLowerCase()]] = om[2];
          else if (qm) { flush(); cur = { q: qm[1], opts: [], ans: 0 }; }
          else if (cur && !cur.opts.length) cur.q += ' ' + ln;
        });
        flush();
      }

      if (!loaded.length) throw new Error("Is HTML mein questions nahi mile!");
      admTempQs = admTempQs.concat(loaded);
      const tTitle = document.querySelector('#adm-hq-text')?.value?.match(/<title>(.*?)<\/title>/i);
      if (tTitle && !V('adm-t-title')) document.getElementById('adm-t-title').value = tTitle[1].trim();
      renderAdmQPreview();
      document.getElementById('adm-hq-text').value = '';
      document.getElementById('adm-hq-file').value = '';
      const solCnt = loaded.filter(x => x.exp).length;
      const altCnt = loaded.filter(x => x.alternative).length;
      alert(`✅ HTML se ${loaded.length} Questions Load Ho Gaye!\n\n👨‍🏫 Solutions: ${solCnt}/${loaded.length}\n⚡ Alt Points: ${altCnt}/${loaded.length}\n\nAb 'Publish Quiz' dabao!`);
    } catch (e) {
      alert("❌ " + e.message);
    } finally {
      b.disabled = false; b.innerText = "⚡ HTML se Mock Test Load Karein";
    }
  };

  function observeBox(id) {
    const box = document.getElementById(id);
    if (box && !box.dataset.sscMediaObs) {
      box.dataset.sscMediaObs = '1';
      let timer = null;
      const obs = new MutationObserver(() => {
        clearTimeout(timer);
        timer = setTimeout(() => {
          obs.disconnect();
          try { renderHtmlInElement(box); } finally { obs.observe(box, { childList: true, subtree: true }); }
        }, 0);
      });
      renderHtmlInElement(box);
      obs.observe(box, { childList: true, subtree: true });
    }
  }
  ['quiz-body', 'adm-q-preview', 'ef-res-body'].forEach(observeBox);
  window.addEventListener('load', () => ['quiz-body', 'adm-q-preview', 'ef-res-body'].forEach(observeBox));
})();
