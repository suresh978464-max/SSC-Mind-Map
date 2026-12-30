(function() {
  if (typeof auth === 'undefined' || typeof db === 'undefined') return;

  const DEV_KEY = 'ssc_dev_id';
  const TOK_KEY = 'ssc_login_tok';

  function getDeviceId() {
    let id = localStorage.getItem(DEV_KEY);
    if (!id) {
      id = 'dev_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
      localStorage.setItem(DEV_KEY, id);
    }
    return id;
  }

  function makeNewToken() {
    return getDeviceId() + '_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
  }

  let sessionUnsub = null;
  let handledUid = null;
  let isClaiming = false;
  let forceClaimOnNextLogin = false;

  // Wrap all login/register triggers so a fresh login always claims the session cleanly
  ['gateSignIn', 'verifyLoginOtp', 'verifyAndRegister', 'sendEmailOtp'].forEach(fnName => {
    const orig = window[fnName];
    if (typeof orig !== 'function') return;
    window[fnName] = async function() {
      forceClaimOnNextLogin = true;
      try {
        return await orig.apply(this, arguments);
      } finally {
        if (!auth.currentUser) forceClaimOnNextLogin = false;
      }
    };
  });

  function closeAllActiveScreens() {
    try { if (typeof quizTimerInterval !== 'undefined') clearInterval(quizTimerInterval); } catch (_) {}
    ['efResultOverlay', 'efSubmitOverlay', 'efSubmittedOverlay'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.style.display = 'none';
    });
    ['quizModal', 'pdfViewerModal', 'courseModal', 'listModal', 'adminModal', 'rzpModal', 'editProfileModal', 'sideDrawer', 'testTermsModal', 'testStartModal', 'rwaPaletteDrawer', 'rwaSubmitSummary', 'rwaSubmittedSheet'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.classList.add('hidden');
    });
    try { if (typeof backStack !== 'undefined') backStack = []; } catch (_) {}
  }

  async function forceRemoteLogout() {
    if (sessionUnsub) { sessionUnsub(); sessionUnsub = null; }
    handledUid = null;
    forceClaimOnNextLogin = false;
    isClaiming = false;

    localStorage.removeItem('ssc_logged_in');
    localStorage.removeItem(TOK_KEY);
    document.documentElement.classList.remove('ssc-authed');

    closeAllActiveScreens();
    const gate = document.getElementById('auth-gate');
    if (gate) gate.classList.remove('hidden');

    try { await auth.signOut(); } catch (_) {}
    alert("⚠️ Aapki ID kisi dusre phone/device par login ho gayi hai, isliye is device se logout kar diya gaya hai.");
  }

  async function claimAndWatchSession(u) {
    if (!u || handledUid === u.uid) return;
    handledUid = u.uid;
    if (sessionUnsub) { sessionUnsub(); sessionUnsub = null; }

    let localTok = localStorage.getItem(TOK_KEY);

    if (forceClaimOnNextLogin) {
      forceClaimOnNextLogin = false;
      isClaiming = true;
      localTok = makeNewToken();
      localStorage.setItem(TOK_KEY, localTok);
      try {
        await db.collection('users').doc(u.uid).set({
          activeSessionId: localTok,
          activeDeviceAt: Date.now()
        }, { merge: true });
      } catch (_) {}
      isClaiming = false;
    }

    sessionUnsub = db.collection('users').doc(u.uid).onSnapshot(async snap => {
      if (!auth.currentUser || auth.currentUser.uid !== u.uid) return;
      if (isClaiming || snap.metadata.hasPendingWrites) return;

      const data = snap.exists ? (snap.data() || {}) : {};
      const remoteTok = data.activeSessionId || '';
      localTok = localStorage.getItem(TOK_KEY);

      // First-time migration if user doc had no activeSessionId yet
      if (!remoteTok) {
        isClaiming = true;
        localTok = localTok || makeNewToken();
        localStorage.setItem(TOK_KEY, localTok);
        try {
          await db.collection('users').doc(u.uid).set({
            activeSessionId: localTok,
            activeDeviceAt: Date.now()
          }, { merge: true });
        } catch (_) {}
        isClaiming = false;
        return;
      }

      // Another device logged in with this ID -> kick out this old device!
      if (!localTok || remoteTok !== localTok) {
        forceRemoteLogout();
      }
    }, () => {});
  }

  auth.onAuthStateChanged(u => {
    if (u) {
      claimAndWatchSession(u);
    } else {
      if (sessionUnsub) { sessionUnsub(); sessionUnsub = null; }
      handledUid = null;
      isClaiming = false;
    }
  });

  if (auth.currentUser) {
    claimAndWatchSession(auth.currentUser);
  }
})();
