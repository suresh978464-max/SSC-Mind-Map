(function() {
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

      // Check answer key pattern at end of PDF (e.g. 1. A  2. B  3) C)
      const ansMap = {}, lm = { a:0, b:1, c:2, d:3 };
      const tail = fullText.slice(-3000);
      let km; const keyRx = /(?:^|\s)(\d{1,3})\s*[\.\-\):]\s*\(?([A-Da-d])\)?(?=\s|$)/g;
      while ((km = keyRx.exec(tail)) !== null) ansMap[parseInt(km[1]) - 1] = lm[km[2].toLowerCase()];

      // Split into safe ~2100 char chunks at newline boundary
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

      // Apply end-of-PDF Answer Key if found (>= 3 keys matched)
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
