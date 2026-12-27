(function() {
  function cleanJsonArrayText(raw) {
    let s = String(raw || '').trim();
    if (!s.includes('{') || (!s.includes('[') && !s.includes('"q_en"') && !s.includes('"opts_en"'))) return null;
    s = s.replace(/```json/gi, '').replace(/```/g, '').trim();
    s = s.replace(/\]\s*,?\s*\[/g, ',');
    const first = s.indexOf('['), last = s.lastIndexOf(']');
    if (first >= 0 && last > first) s = s.slice(first, last + 1);
    else if (!s.startsWith('[')) s = '[' + s + ']';
    s = s.replace(/,\s*([\}\]])/g, '$1');
    try {
      const parsed = JSON.parse(s);
      if (Array.isArray(parsed)) return JSON.stringify(parsed);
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
          const chunk = s.slice(start, i + 1).replace(/,\s*\}/g, '}');
          try {
            const o = JSON.parse(chunk);
            if (o && (o.q_en || o.q) && (o.opts_en || o.options || o.a)) objs.push(o);
          } catch (_) {}
          start = -1;
        }
      }
    }
    return objs.length ? JSON.stringify(objs) : null;
  }

  const _origParse = window.admParseBlock;
  if (typeof _origParse === 'function') {
    window.admParseBlock = function() {
      const el = document.getElementById('adm-q-block');
      if (el && el.value) {
        const fixed = cleanJsonArrayText(el.value);
        if (fixed) el.value = fixed;
      }
      return _origParse.apply(this, arguments);
    };
  }
})();
