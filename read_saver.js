(function() {
  if (typeof firebase === 'undefined' || typeof firebase.firestore !== 'function') return;

  const PUBLIC_COLS = ['batches', 'classes', 'free_pdfs', 'paid_pdfs', 'tests', 'vacancies', 'announcements'];
  const _origFs = firebase.firestore;

  const listeners = {};
  const sessionSnaps = {};
  const inflight = {};
  let verPromise = null;

  function getServerVer(realDb) {
    if (verPromise) return verPromise;
    verPromise = realDb.collection('app_config').doc('main').get({ source: 'server' })
      .then(d => (d.exists && d.data().catalogVer) ? Number(d.data().catalogVer) : 0)
      .catch(() => 0);
    return verPromise;
  }

  async function bumpCatalogVer(realDb, colName) {
    const newVer = Date.now();
    verPromise = Promise.resolve(newVer);
    try {
      await realDb.collection('app_config').doc('main').set({ catalogVer: newVer }, { merge: true });
    } catch (_) {}
    try {
      const snap = await realDb.collection(colName).get({ source: 'server' });
      sessionSnaps[colName] = snap;
      localStorage.setItem('ssc_cv_' + colName, String(newVer));
      localStorage.setItem('ssc_ce_' + colName, snap.empty ? '1' : '0');
      (listeners[colName] || []).forEach(fn => { try { fn(snap); } catch (_) {} });
    } catch (_) {}
  }

  async function loadSmartSnap(realDb, colName) {
    if (sessionSnaps[colName]) return sessionSnaps[colName];
    if (inflight[colName]) return inflight[colName];

    inflight[colName] = (async () => {
      const serverVer = await getServerVer(realDb);
      const localVer = localStorage.getItem('ssc_cv_' + colName);
      const wasEmpty = localStorage.getItem('ssc_ce_' + colName) === '1';

      if (localVer !== null && String(serverVer) === localVer && serverVer > 0) {
        try {
          const cs = await realDb.collection(colName).get({ source: 'cache' });
          if (cs && (cs.docs.length > 0 || wasEmpty)) {
            sessionSnaps[colName] = cs;
            return cs;
          }
        } catch (_) {}
      }

      const ss = await realDb.collection(colName).get({ source: 'server' }).catch(() => realDb.collection(colName).get());
      sessionSnaps[colName] = ss;
      if (serverVer > 0) {
        localStorage.setItem('ssc_cv_' + colName, String(serverVer));
        localStorage.setItem('ssc_ce_' + colName, ss.empty ? '1' : '0');
      } else {
        // First initialization: set catalogVer once if missing
        const initVer = Date.now();
        localStorage.setItem('ssc_cv_' + colName, String(initVer));
        localStorage.setItem('ssc_ce_' + colName, ss.empty ? '1' : '0');
      }
      return ss;
    })();

    try {
      return await inflight[colName];
    } finally {
      delete inflight[colName];
    }
  }

  const wrappedFs = function() {
    const realDb = _origFs.apply(this, arguments);
    if (realDb.__sscWrapped) return realDb;

    try { realDb.enablePersistence({ synchronizeTabs: true }).catch(() => {}); } catch (_) {}

    const dbProxy = new Proxy(realDb, {
      get(target, prop) {
        if (prop === '__sscWrapped') return true;
        if (prop === 'collection') {
          return function(colName) {
            const realCol = target.collection(colName);
            if (!PUBLIC_COLS.includes(colName)) return realCol;

            return new Proxy(realCol, {
              get(cTarget, cProp) {
                if (cProp === 'onSnapshot') {
                  return function(onNext, onErr) {
                    if (typeof onNext !== 'function') return cTarget.onSnapshot.apply(cTarget, arguments);
                    if (!listeners[colName]) listeners[colName] = [];
                    listeners[colName].push(onNext);
                    loadSmartSnap(target, colName)
                      .then(snap => { try { onNext(snap); } catch (_) {} })
                      .catch(err => { if (typeof onErr === 'function') onErr(err); });
                    return function unsub() {
                      listeners[colName] = (listeners[colName] || []).filter(f => f !== onNext);
                    };
                  };
                }
                if (cProp === 'add') {
                  return async function(data) {
                    const res = await cTarget.add(data);
                    await bumpCatalogVer(target, colName);
                    return res;
                  };
                }
                if (cProp === 'doc') {
                  return function(docId) {
                    const realDoc = docId !== undefined ? cTarget.doc(docId) : cTarget.doc();
                    return new Proxy(realDoc, {
                      get(dTarget, dProp) {
                        if (dProp === 'set' || dProp === 'update' || dProp === 'delete') {
                          return async function() {
                            const res = await dTarget[dProp].apply(dTarget, arguments);
                            await bumpCatalogVer(target, colName);
                            return res;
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
})();
