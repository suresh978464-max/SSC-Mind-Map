(function () {
  const quizAnchor = $('adm-t-title');
  if (quizAnchor && !$('adm-pdfq-box')) {
    quizAnchor.insertAdjacentHTML('beforebegin', `
      <div id="adm-pdfq-box" class="bg-gradient-to-r from-emerald-50 to-teal-50 border-2 border-emerald-300 p-3 rounded-xl space-y-2 mb-2 transition-all">
        <div class="flex items-center justify-between gap-2">
          <p class="font-extrabold text-xs text-emerald-900">📄 PYQ PDF → Direct Mock Test</p>
          <div class="flex items-center gap-1">
            <button type="button" id="adm-pdfq-minbtn" onclick="admPdfToggleMini()" class="bg-white border border-emerald-300 text-emerald-800 px-2 py-0.5 rounded text-[10px] font-bold">➖ Mini</button>
            <button type="button" id="adm-pdfq-maxbtn" onclick="admPdfToggleMaxi()" class="bg-white border border-emerald-300 text-emerald-800 px-2 py-0.5 rounded text-[10px] font-bold">⛶ Maxi</button>
          </div>
        </div>

        <div id="adm-pdfq-body" class="space-y-2">
          <input id="adm-pdfq-file" type="file" accept="application/pdf" class="w-full bg-white border rounded-lg p-1.5 text-xs">

          <div class="grid grid-cols-3 gap-1.5 text-[11px]">
            <div>
              <label class="font-bold text-emerald-900 block mb-0.5">Quality Mode</label>
              <select id="adm-pdfq-mode" class="w-full bg-white border rounded p-1 text-[11px] font-semibold">
                <option value="maxi" selected>Maxi (Best Quality)</option>
                <option value="std">Standard</option>
                <option value="mini">Mini (Fast)</option>
              </select>
            </div>
            <div>
              <label class="font-bold text-emerald-900 block mb-0.5">From Page</label>
              <input id="adm-pdfq-pfrom" type="number" min="1" placeholder="1" class="w-full bg-white border rounded p-1 text-[11px]">
            </div>
            <div>
              <label class="font-bold text-emerald-900 block mb-0.5">To Page</label>
              <input id="adm-pdfq-pto" type="number" min="1" placeholder="All" class="w-full bg-white border rounded p-1 text-[11px]">
            </div>
          </div>

          <label class="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-900 cursor-pointer">
            <input id="adm-pdfq-2col" type="checkbox" class="rounded">
            2-Column PYQ PDF Fix (Left → Right sahi order)
          </label>

          <button type="button" id="adm-pdfq-btn" onclick="admPdfToQuiz()" class="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-2 rounded-lg text-xs font-bold shadow">⚡ PDF se High-Quality Mock Test Banayein</button>

          <div id="adm-pdfq-barwrap" class="hidden w-full bg-emerald-100 rounded-full h-2 overflow-hidden">
            <div id="adm-pdfq-bar" class="bg-emerald-600 h-2 transition-all" style="width:0%"></div>
          </div>
          <p id="adm-pdfq-prog" class="hidden text-[11px] font-bold text-emerald-800 text-center"></p>

          <details id="adm-pdfq-rawbox" class="hidden bg-white border border-emerald-200 rounded-lg p-1.5">
            <summary class="text-[10px] font-bold text-emerald-800 cursor-pointer">🔍 Extracted PDF Text Check karein</summary>
            <textarea id="adm-pdfq-raw" readonly class="w-full h-32 mt-1 text-[10px] font-mono bg-gray-50 border rounded p-1"></textarea>
          </details>
        </div>
      </div>
    `);
  }

  // UI Mini (Collapse) & Maxi (Fullscreen) toggles
  let isMini = false, isMaxi = false;

  window.admPdfToggleMini = function () {
    const body = $('adm-pdfq-body'), btn = $('adm-pdfq-minbtn'), box = $('adm-pdfq-box');
    if (isMaxi) admPdfToggleMaxi();
    isMini = !isMini;
    body.classList.toggle('hidden', isMini);
    btn.innerText = isMini ? '➕ Open' : '➖ Mini';
    if (isMini) box.classList.add('py-2'); else box.classList.remove('py-2');
  };

  window.admPdfToggleMaxi = function () {
    const box = $('adm-pdfq-box'), btn = $('adm-pdfq-maxbtn'), body = $('adm-pdfq-body');
    const raw = $('adm-pdfq-raw');
    if (isMini) { isMini = false; body.classList.remove('hidden'); $('adm-pdfq-minbtn').innerText = '➖ Mini'; }
    isMaxi = !isMaxi;
    if (isMaxi) {
      box.classList.add('fixed', 'inset-3', 'z-50', 'overflow-y-auto', 'shadow-2xl');
      if (raw) raw.classList.replace('h-32', 'h-64');
      btn.innerText = '🗗 Normal';
    } else {
      box.classList.remove('fixed', 'inset-3', 'z-50', 'overflow-y-auto', 'shadow-2xl');
      if (raw) raw.classList.replace('h-64', 'h-32');
      btn.innerText = '⛶ Maxi';
    }
  };

  // Group text items into properly sorted lines
  function buildSortedLines(items) {
    if (!items.length) return '';
    const rows = [];
    const sorted = items.slice().sort((a, b) => b.y - a.y || a.x - b.x);
    for (const it of sorted) {
      let row = rows.find(r => Math.abs(r.y - it.y) <= 5);
      if (!row) { row = { y: it.y, items: [] }; rows.push(row); }
      row.items.push(it);
    }
    rows.sort((a, b) => b.y - a.y);
    return rows.map(r => {
      r.items.sort((a, b) => a.x - b.x);
      return r.items.map(i => i.str).join(' ').replace(/\s+/g, ' ').trim();
    }).filter(Boolean).join('\n');
  }

  // Split text smartly on question boundaries so questions don't cut in half
  function makeSmartChunks(text, maxLen) {
    const qStartRx = /^(?:Q(?:uestion)?\.?\s*\d+|\d{1,3}\s*[\.\)])\s+/i;
    const lines = text.split('\n');
    const blocks = [];
    let curBlock = '';

    for (const ln of lines) {
      if (qStartRx.test(ln.trim()) && curBlock) {
        blocks.push(curBlock.trim());
        curBlock = ln;
      } else {
        curBlock += (curBlock ? '\n' : '') + ln;
      }
    }
    if (curBlock.trim()) blocks.push(curBlock.trim());

    const chunks = [];
    let cur = '';
    for (const blk of blocks) {
      if (blk.length > maxLen) {
        // Fallback: split oversized block by lines with slight overlap
        if (cur) { chunks.push(cur); cur = ''; }
        const blines = blk.split('\n');
        let sub = '';
        for (const bl of blines) {
          if ((sub + '\n' + bl).length > maxLen && sub) {
            chunks.push(sub);
            sub = bl;
          } else {
            sub += (sub ? '\n' : '') + bl;
          }
        }
        if (sub) cur = sub;
      } else if ((cur + '\n\n' + blk).length > maxLen && cur) {
        chunks.push(cur);
        cur = blk;
      } else {
        cur += (cur ? '\n\n' : '') + blk;
      }
    }
    if (cur) chunks.push(cur);
    return chunks;
  }

  // Parse JSON safely from AI response
  function parseJsonArray(rawText) {
    const cleaned = String(rawText || '')
      .replace(/```json/gi, '')
      .replace(/```/g, '')
      .trim();
    const start = cleaned.indexOf('[');
    const end = cleaned.lastIndexOf(']');
    if (start === -1 || end === -1 || end <= start) return null;
    return JSON.parse(cleaned.slice(start, end + 1));
  }

  window.admPdfToQuiz = async function () {
    const f = $('adm-pdfq-file')?.files[0];
    if (!f) return alert("Pehle koi PYQ PDF file chunein!");
    if (!window.pdfjsLib) return alert("PDF reader load nahi hua, page refresh karein!");

    const mode = $('adm-pdfq-mode')?.value || 'maxi';
    const twoCol = !!$('adm-pdfq-2col')?.checked;
    const cfg = mode === 'maxi'
      ? { chunkLen: 1500, retries: 1, timeout: 60000 }
      : mode === 'mini'
        ? { chunkLen: 2600, retries: 0, timeout: 45000 }
        : { chunkLen: 1950, retries: 1, timeout: 55000 };

    const b = $('adm-pdfq-btn'), pr = $('adm-pdfq-prog');
    const barWrap = $('adm-pdfq-barwrap'), bar = $('adm-pdfq-bar');
    b.disabled = true; b.innerText = "PDF padha ja raha hai...";
    pr.classList.remove('hidden'); barWrap.classList.remove('hidden');
    bar.style.width = '5%';
    pr.innerText = "PDF load ho rahi hai... ⏳";

    try {
      const buf = await f.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buf), disableWorker: true }).promise;

      const pFrom = Math.max(1, parseInt($('adm-pdfq-pfrom')?.value) || 1);
      const pTo = Math.min(pdf.numPages, parseInt($('adm-pdfq-pto')?.value) || pdf.numPages);
      if (pFrom > pTo) throw new Error(`Galat page range! PDF mein total ${pdf.numPages} pages hain.`);

      let fullText = '';
      for (let p = pFrom; p <= pTo; p++) {
        pr.innerText = `PDF Page ${p}/${pTo} padh raha hoon (${twoCol ? '2-Col' : 'Normal'})...`;
        const page = await pdf.getPage(p);
        const vp = page.getViewport({ scale: 1 });
        const midX = vp.width / 2;
        const tc = await page.getTextContent();

        const items = tc.items
          .map(it => ({
            str: String(it.str || '').trim(),
            x: it.transform ? it.transform[4] : 0,
            y: it.transform ? it.transform[5] : 0,
            w: it.width || 0
          }))
          .filter(it => it.str.length > 0);

        let pageStr = '';
        if (twoCol) {
          const left = items.filter(it => (it.x + it.w / 2) < midX);
          const right = items.filter(it => (it.x + it.w / 2) >= midX);
          pageStr = buildSortedLines(left) + '\n\n' + buildSortedLines(right);
        } else {
          pageStr = buildSortedLines(items);
        }
        fullText += '\n\n' + pageStr;
      }

      fullText = fullText.replace(/\u0000/g, '').replace(/\n{3,}/g, '\n\n').trim();
      $('adm-pdfq-raw').value = fullText.slice(0, 20000);
      $('adm-pdfq-rawbox').classList.remove('hidden');

      if (fullText.length < 50) {
        throw new Error("Is PDF mein selectable text nahi mila (ye Scanned/Image PDF hai). Text-based PDF upload karein ya pehle OCR karein!");
      }

      // Extract answer key from tail of PDF
      const ansMap = {}, lm = { a: 0, b: 1, c: 2, d: 3 };
      const tail = fullText.slice(-4500);
      let km;
      const keyRx = /(?:^|\s)Q?(\d{1,3})\s*[\.\-\):]\s*\(?([A-Da-d])\)?(?=\s|$|,)/g;
      while ((km = keyRx.exec(tail)) !== null) {
        ansMap[parseInt(km[1])] = lm[km[2].toLowerCase()];
      }

      const chunks = makeSmartChunks(fullText, cfg.chunkLen);
      let extracted = [];
      let failedChunks = 0;
      const seen = new Set();

      const promptHeader = `Extract ALL MCQ questions EXACTLY as written from this PYQ PDF text (keep English in q_en and Hindi in q_hi if present; do NOT invent questions; skip headers/footers/answer keys). Return ONLY a valid JSON array with no markdown:\n[{"qno":1,"q_en":"...","q_hi":"...","opts_en":["A","B","C","D"],"ans":0,"section":"PYQ"}]\nUse 0-3 for ans if clearly marked, else 0.\n\nTEXT:\n`;

      const safeChunkMax = Math.max(800, 3800 - promptHeader.length - 20);

      for (let i = 0; i < chunks.length; i++) {
        const pct = Math.round(10 + ((i + 1) / chunks.length) * 85);
        bar.style.width = pct + '%';
        pr.innerText = `AI (${mode.toUpperCase()}): Part ${i + 1}/${chunks.length} | ${extracted.length} Qs ready...`;

        const chunkText = chunks[i].slice(0, safeChunkMax);
        const prompt = promptHeader + chunkText;
        let success = false;

        for (let attempt = 0; attempt <= cfg.retries && !success; attempt++) {
          try {
            const res = await callApi({ action: "ai", prompt }, cfg.timeout);
            if (res && res.ok && res.text) {
              const arr = parseJsonArray(res.text);
              if (Array.isArray(arr)) {
                for (const it of arr) {
                  const qEn = String(it.q_en || it.q || '').trim();
                  const qHi = String(it.q_hi || '').trim();
                  const rawOpts = Array.isArray(it.opts_en)
                    ? it.opts_en
                    : Array.isArray(it.options)
                      ? it.options
                      : [it.a, it.b, it.c, it.d];
                  const opts = rawOpts.filter(v => v !== undefined && v !== null).slice(0, 4).map(v => String(v).trim());
                  if ((!qEn && !qHi) || opts.length !== 4) continue;

                  // Remove duplicates across chunks
                  const normKey = (qEn || qHi).toLowerCase().replace(/[^a-z0-9\u0900-\u097f]+/g, '').slice(0, 80);
                  if (seen.has(normKey)) continue;
                  seen.add(normKey);

                  const qno = parseInt(it.qno) || 0;
                  let ans = Math.min(3, Math.max(0, parseInt(it.ans ?? 0) || 0));
                  if (qno && ansMap[qno] !== undefined) ans = ansMap[qno];

                  extracted.push({
                    q_en: qEn || qHi,
                    q_hi: qHi,
                    opts_en: opts,
                    ans,
                    section: String(it.section || 'PYQ').slice(0, 25),
                    _qno: qno
                  });
                }
                success = true;
              }
            }
          } catch (_) {
            if (attempt < cfg.retries) {
              pr.innerText = `Part ${i + 1} retry ho raha hai...`;
              await new Promise(r => setTimeout(r, 800));
            }
          }
        }
        if (!success) failedChunks++;
      }

      if (!extracted.length) throw new Error("PDF se questions extract nahi ho paye! 'Extracted PDF Text Check karein' khol kar dekhein ki text sahi nikla hai ya nahi.");

      // Fallback index-based answer key ONLY if no qno matched and counts line up closely
      const anyQnoMatched = extracted.some(q => q._qno && ansMap[q._qno] !== undefined);
      const ansCount = Object.keys(ansMap).length;
      if (!anyQnoMatched && ansCount >= 3 && Math.abs(extracted.length - ansCount) <= 1) {
        extracted.forEach((q, idx) => {
          if (ansMap[idx + 1] !== undefined) q.ans = ansMap[idx + 1];
        });
      }

      // Clean temporary _qno field before saving
      const cleanQs = extracted.map(({ _qno, ...rest }) => rest);

      admTempQs = admTempQs.concat(cleanQs);
      if (!V('adm-t-title')) $('adm-t-title').value = f.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ');
      renderAdmQPreview();
      $('adm-pdfq-file').value = '';
      bar.style.width = '100%';

      const warnMsg = failedChunks ? ` (${failedChunks} part fail hua — From/To page range chhota rakhein)` : '';
      pr.innerText = `✅ ${cleanQs.length} Questions Loaded!${warnMsg}`;
      alert(`✅ PDF se ${cleanQs.length} Questions load ho gaye!${warnMsg}\nNiche check karke 'Publish Quiz' dabayein.`);
    } catch (e) {
      pr.innerText = "❌ " + e.message;
      alert("❌ " + e.message);
    } finally {
      b.disabled = false; b.innerText = "⚡ PDF se High-Quality Mock Test Banayein";
    }
  };
})();
