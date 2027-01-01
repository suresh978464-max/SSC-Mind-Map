(function() {
  if (typeof firebase === 'undefined' || typeof firebase.firestore !== 'function') return;

  const GH_OWNER = 'suresh978464-max';
  const GH_REPO = 'SSC-Mind-Map';
  const GH_PATH = 'catalog.json';
  const ADMIN_MAIL = 'suresh978464@gmail.com';
  const PUBLIC_COLS = ['batches', 'classes', 'free_pdfs', 'paid_pdfs', 'tests', 'vacancies', 'announcements'];

  const _origFs = firebase.firestore;
  let _rawDb = null;
  let catalogPromise = null;

  function makeSnap(items) {
    const docs = (items || []).map(item => {
      const copy = Object.assign({}, item);
      const id = copy.id || '';
      delete copy.id;
      return { id, exists: true, data: () => Object.assign({}, copy) };
    });
    return { docs, empty: docs.length === 0, size: docs.length, forEach: fn => docs.forEach(fn) };
  }

  function makeDocSnap(obj) {
    if (!obj) return { exists: false, id: 'main', data: () => undefined };
    const copy = Object.assign({}, obj);
    delete copy.id;
    return { exists: true, id: 'main', data: () => Object.assign({}, copy) };
  }

  function fetchCatalogJson() {
    if (catalogPromise) return catalogPromise;
    // 1-minute cache buster so updates appear quickly while staying 100% free on GitHub CDN
    const ver = Math.floor(Date.now() / 60000);
    const url = (location.protocol === 'file:' ? 'https://sscmindmap.in/' : '') + 'catalog.json?t=' + ver;
    catalogPromise = fetch(url, { cache: 'no-store' })
      .then(r => { if (!r.ok) throw new Error('no catalog'); return r.json(); })
      .then(data => (data && data.cols) ? data : null)
      .catch(() => null);
    return catalogPromise;
  }

  function utf8ToBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    }
    return btoa(bin);
  }

  async function buildFullCatalogPayload() {
    const fsDb = _rawDb || (firebase.apps && firebase.apps.length ? _origFs() : null);
    if (!fsDb) throw new Error('Database ready nahi hai!');
    const cols = {};
    for (const col of PUBLIC_COLS) {
      const snap = await fsDb.collection(col).get({ source: 'server' }).catch(() => fsDb.collection(col).get());
      cols[col] = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    }
    let appCfg = {};
    try {
      const cfgDoc = await fsDb.collection('app_config').doc('main').get({ source: 'server' });
      if (cfgDoc.exists) appCfg = cfgDoc.data() || {};
    } catch (_) {}
    return { updatedAt: Date.now(), cols, appConfig: appCfg };
  }

  // Wrap firebase.firestore before app.js initializes db
  const wrappedFs = function() {
    const realDb = _origFs.apply(this, arguments);
    _rawDb = realDb;
    if (realDb.__sscGhWrapped) return realDb;

    try { realDb.enablePersistence({ synchronizeTabs: true }).catch(() => {}); } catch (_) {}

    const dbProxy = new Proxy(realDb, {
      get(target, prop) {
        if (prop === '__sscGhWrapped') return true;
        if (prop === 'collection') {
          return function(colName) {
            const realCol = target.collection(colName);
            const isAdminCached = localStorage.getItem('ssc_is_adm') === '1';

            // Serve app_config/main from catalog.json for students (0 Firestore reads)
            if (colName === 'app_config' && !isAdminCached) {
              return new Proxy(realCol, {
                get(cTarget, cProp) {
                  if (cProp === 'doc') {
                    return function(docId) {
                      const realDoc = cTarget.doc(docId);
                      if (docId !== 'main') return realDoc;
                      return new Proxy(realDoc, {
                        get(dTarget, dProp) {
                          if (dProp === 'onSnapshot') {
                            return function(onNext, onErr) {
                              if (typeof onNext !== 'function') return dTarget.onSnapshot.apply(dTarget, arguments);
                              fetchCatalogJson().then(cat => {
                                if (cat && cat.appConfig) onNext(makeDocSnap(cat.appConfig));
                                else dTarget.get().then(onNext).catch(e => onErr && onErr(e));
                              });
                              return () => {};
                            };
                          }
                          const dv = dTarget[dProp];
                          return typeof dv === 'function' ? dv.bind(dTarget) : dv;
                        }
                      });
                    };
                  }
                  const cv = cTarget[cProp];
                  return typeof cv === 'function' ? cv.bind(cTarget) : cv;
                }
              });
            }

            if (!PUBLIC_COLS.includes(colName) || isAdminCached) return realCol;

            // Serve 7 public catalog collections from GitHub catalog.json (0 Firestore reads!)
            return new Proxy(realCol, {
              get(cTarget, cProp) {
                if (cProp === 'onSnapshot') {
                  return function(onNext, onErr) {
                    if (typeof onNext !== 'function') return cTarget.onSnapshot.apply(cTarget, arguments);
                    fetchCatalogJson().then(cat => {
                      if (cat && cat.cols && Array.isArray(cat.cols[colName])) {
                        try { onNext(makeSnap(cat.cols[colName])); } catch (_) {}
                      } else {
                        cTarget.get().then(onNext).catch(e => { if (typeof onErr === 'function') onErr(e); });
                      }
                    });
                    return () => {};
                  };
                }
                const cv = cTarget[cProp];
                return typeof cv === 'function' ? cv.bind(cTarget) : cv;
              }
            });
          };
        }
        const v = target[prop];
        return typeof v === 'function' ? v.bind(target) : v;
      }
    });

    return dbProxy;
  };

  Object.keys(_origFs).forEach(k => { wrappedFs[k] = _origFs[k]; });
  if (_origFs.FieldValue) wrappedFs.FieldValue = _origFs.FieldValue;
  if (_origFs.Timestamp) wrappedFs.Timestamp = _origFs.Timestamp;
  firebase.firestore = wrappedFs;

  // =========================================================================
  // ADMIN PANEL: 1-CLICK PUBLISH TO GITHUB (catalog.json) + DOWNLOAD BACKUP
  // =========================================================================
  function injectAdminSyncBox() {
    const admScroll = document.getElementById('adm-scroll');
    if (!admScroll || document.getElementById('adm-gh-sync-box')) return;
    const savedTok = localStorage.getItem('ssc_gh_token') || '';
    admScroll.insertAdjacentHTML('afterbegin', `
      <div id="adm-gh-sync-box" class="bg-gradient-to-r from-emerald-700 to-teal-700 text-white p-3.5 rounded-2xl shadow-md space-y-2">
        <div class="flex items-center justify-between gap-2">
          <p class="font-extrabold text-xs">🚀 Free Unlimited Reads (GitHub catalog.json Sync)</p>
          <span class="text-[9px] bg-white/20 px-2 py-0.5 rounded-full">0 Firebase Reads</span>
        </div>
        <p class="text-[10.5px] text-emerald-100 leading-snug">Naya Test, Batch, Video ya PDF publish karne ke baad niche button dabayein — sabhi students ko <b>catalog.json</b> se bina Firebase limit ke dikhega.</p>
        <input id="adm-gh-tok" type="password" value="${savedTok.replace(/"/g,'&quot;')}" oninput="localStorage.setItem('ssc_gh_token',this.value.trim())" placeholder="GitHub Token (ghp_... ya github_pat_...)" class="w-full bg-white text-slate-900 rounded-xl p-2 text-xs font-mono">
        <div class="grid grid-cols-2 gap-1.5">
          <button id="adm-gh-push-btn" type="button" onclick="admSyncCatalogToGithub()" class="bg-amber-400 text-slate-950 py-2 rounded-xl text-xs font-extrabold shadow">🚀 Sync to GitHub</button>
          <button id="adm-gh-dl-btn" type="button" onclick="admDownloadCatalogJson()" class="bg-white/20 text-white py-2 rounded-xl text-xs font-bold">⬇ Download JSON</button>
        </div>
      </div>
    `);
  }

  window.admDownloadCatalogJson = async function() {
    const b = document.getElementById('adm-gh-dl-btn');
    if (b) { b.disabled = true; b.innerText = 'Building...'; }
    try {
      const payload = await buildFullCatalogPayload();
      const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'catalog.json';
      a.click();
      alert('✅ catalog.json download ho gayi! Isse apni GitHub repo mein upload/commit kar dein.');
    } catch (e) {
      alert('❌ ' + e.message);
    } finally {
      if (b) { b.disabled = false; b.innerText = '⬇ Download JSON'; }
    }
  };

  window.admSyncCatalogToGithub = async function() {
    const tok = (document.getElementById('adm-gh-tok')?.value || localStorage.getItem('ssc_gh_token') || '').trim();
    if (!tok) return alert('Pehle GitHub Token daalein (ya ⬇ Download JSON se manually upload karein)!');
    localStorage.setItem('ssc_gh_token', tok);
    const b = document.getElementById('adm-gh-push-btn');
    if (b) { b.disabled = true; b.innerText = 'Syncing... ⏳'; }
    try {
      const payload = await buildFullCatalogPayload();
      const apiUrl = `https://api.github.com/repos/${GH_OWNER}/${GH_REPO}/contents/${GH_PATH}`;
      const headers = {
        'Authorization': 'Bearer ' + tok,
        'Accept': 'application/vnd.github+json',
        'Content-Type': 'application/json'
      };

      let sha = '';
      const getRes = await fetch(apiUrl, { headers });
      if (getRes.ok) {
        const meta = await getRes.json();
        sha = meta.sha || '';
      }

      const body = {
        message: 'Update catalog.json from Admin Panel',
        content: utf8ToBase64(JSON.stringify(payload))
      };
      if (sha) body.sha = sha;

      const putRes = await fetch(apiUrl, { method: 'PUT', headers, body: JSON.stringify(body) });
      if (!putRes.ok) {
        const errTxt = await putRes.text();
        throw new Error('GitHub Error: ' + errTxt.slice(0, 180));
      }
      alert('✅ catalog.json GitHub par Publish ho gayi!\n1 minute baad sabhi students ko 0 Firebase Reads par naya content dikhne lagega!');
    } catch (e) {
      alert('❌ ' + e.message);
    } finally {
      if (b) { b.disabled = false; b.innerText = '🚀 Sync to GitHub'; }
    }
  };

  window.addEventListener('load', () => {
    if (typeof auth !== 'undefined') {
      auth.onAuthStateChanged(u => {
        if (u && (u.email || '').toLowerCase() === ADMIN_MAIL) {
          localStorage.setItem('ssc_is_adm', '1');
          injectAdminSyncBox();
        } else {
          localStorage.removeItem('ssc_is_adm');
        }
      });
    }
    injectAdminSyncBox();
  });
})();
