(function() {
  const normKey = s => String(s || '')
    .replace(/<svg[\s\S]*?<\/svg>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

  function extractObjectsFromRaw(raw) {
    let s = String(raw || '').trim();
    if (!s) return null;

    // 1. Full HTML mock file with window.QUESTIONS = [...];
    const wm = s.match(/window\.QUESTIONS\s*=\s*(\[[\s\S]*?\])\s*;/i);
    if (wm && wm[1]) {
      const cleanedJs = wm[1].replace(/^\s*\/\/.*$/gm, '').replace(/,\s*([\}\]])/g, '$1');
      try {
        const arr = (new Function('return ' + cleanedJs))();
        if (Array.isArray(arr) && arr.length) return arr;
      } catch (_) {}
    }

    // 2. JSON array (with optional ```json or // comment lines)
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

    // 3. Brace-by-brace recovery fallback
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
      // Restore exp, solution, alternative, svg, opts_svg (which quiz_pro.js strips!)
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
