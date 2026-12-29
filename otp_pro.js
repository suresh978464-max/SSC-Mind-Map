(function() {
  const RESEND_OTP_URL = "https://script.google.com/macros/s/AKfycbz5wQBhXo9DHvW9OHDGefykudgWSfpEIqhVaAUR08Ci57h0oXt67SATLMogJiw50ZtI/exec";

  const byId = id => document.getElementById(id);
  const val = id => (byId(id) ? byId(id).value.trim() : "");

  function callOtpApi(params, timeoutMs = 30000) {
    if (!RESEND_OTP_URL || RESEND_OTP_URL.includes("YAHAN_APNA")) {
      return Promise.reject(new Error("otp_pro.js mein apna deployed Apps Script URL paste karein!"));
    }
    return new Promise((resolve, reject) => {
      const cb = "otpCb_" + Date.now() + "_" + Math.floor(Math.random() * 9999);
      const s = document.createElement("script");
      const tm = setTimeout(() => {
        delete window[cb];
        s.remove();
        reject(new Error("Server timeout - dubara try karein"));
      }, timeoutMs);
      window[cb] = res => {
        clearTimeout(tm);
        delete window[cb];
        s.remove();
        resolve(res);
      };
      const qs = Object.keys(params).map(k => k + "=" + encodeURIComponent(params[k])).join("&");
      s.src = RESEND_OTP_URL + "?" + qs + "&callback=" + cb;
      s.onerror = () => {
        clearTimeout(tm);
        delete window[cb];
        s.remove();
        reject(new Error("Network error - internet check karein"));
      };
      document.body.appendChild(s);
    });
  }

  // =========================================================================
  // 1. SIGN-IN BOX MEIN "OTP LOGIN" + "PASSWORD LOGIN" TABS ADD KAREIN
  // =========================================================================
  const siBox = byId("gate-signin-box");
  const siEmail = byId("gate-si-email");
  const siPass = byId("gate-si-pass");
  const siBtn = byId("gate-si-btn");
  const siErr = byId("gate-si-err");
  const forgotBtn = siBox ? siBox.querySelector('button[onclick*="forgotPassword"]') : null;
  const regOpenBtn = siBox ? siBox.querySelector('button[onclick*="register"]') : null;

  if (siBox && siEmail && siPass && siBtn && !byId("ssc-login-mode-tabs")) {
    siEmail.insertAdjacentHTML("beforebegin", `
      <div id="ssc-login-mode-tabs" class="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl">
        <button id="tab-login-otp" type="button" onclick="setLoginMode('otp')" class="py-2 rounded-lg text-xs font-extrabold bg-[#3b5bdb] text-white shadow-sm">📩 OTP Login</button>
        <button id="tab-login-pass" type="button" onclick="setLoginMode('pass')" class="py-2 rounded-lg text-xs font-bold text-slate-600">🔑 Password</button>
      </div>
    `);

    siBtn.insertAdjacentHTML("afterend", `
      <div id="ssc-otp-login-panel" class="space-y-2.5">
        <button id="gate-login-send-btn" type="button" onclick="sendLoginOtp()" class="w-full bg-[#3b5bdb] text-white font-bold py-3.5 rounded-xl text-sm shadow">Get 6-Digit Login OTP</button>
        <div id="gate-login-step2" class="hidden space-y-2.5">
          <div class="bg-emerald-50 border border-emerald-200 p-2.5 rounded-xl text-xs text-emerald-800 text-center">
            OTP aapke Inbox mein bhej diya hai: <b id="gate-login-sent-email"></b>
          </div>
          <input id="gate-login-otp" type="number" inputmode="numeric" placeholder="Enter 6-Digit Login OTP" class="w-full bg-white border-2 border-[#3b5bdb] rounded-xl p-3 text-center font-extrabold text-lg tracking-widest">
          <button id="gate-login-verify-btn" type="button" onclick="verifyLoginOtp()" class="w-full bg-emerald-600 text-white font-bold py-3.5 rounded-xl text-sm shadow">Verify OTP &amp; Sign In</button>
          <button type="button" onclick="sendLoginOtp()" class="w-full text-xs font-bold text-[#3b5bdb]">Resend OTP</button>
        </div>
      </div>
    `);
  }

  window.setLoginMode = function(mode) {
    const isOtp = mode === "otp";
    if (siErr) siErr.classList.add("hidden");
    const tOtp = byId("tab-login-otp"), tPass = byId("tab-login-pass");
    if (tOtp) tOtp.className = isOtp ? "py-2 rounded-lg text-xs font-extrabold bg-[#3b5bdb] text-white shadow-sm" : "py-2 rounded-lg text-xs font-bold text-slate-600";
    if (tPass) tPass.className = !isOtp ? "py-2 rounded-lg text-xs font-extrabold bg-[#3b5bdb] text-white shadow-sm" : "py-2 rounded-lg text-xs font-bold text-slate-600";

    if (siPass) siPass.classList.toggle("hidden", isOtp);
    if (siBtn) siBtn.classList.toggle("hidden", isOtp);
    if (forgotBtn) forgotBtn.classList.toggle("hidden", isOtp);
    if (byId("ssc-otp-login-panel")) byId("ssc-otp-login-panel").classList.toggle("hidden", !isOtp);
  };

  // Default: OTP Login tab open rakhein
  window.setLoginMode("otp");

  window.sendLoginOtp = async function() {
    const email = val("gate-si-email").toLowerCase();
    if (siErr) siErr.classList.add("hidden");
    if (!email || !email.includes("@")) {
      if (siErr) { siErr.innerText = "Sahi Email Address daalein!"; siErr.classList.remove("hidden"); }
      return;
    }
    const b = byId("gate-login-send-btn");
    if (b) { b.disabled = true; b.innerText = "Sending OTP..."; }
    try {
      const r = await callOtpApi({ action: "send_login_otp", email });
      if (!r || !r.ok) throw new Error((r && r.msg) || "OTP bhejne mein error aaya");
      if (byId("gate-login-sent-email")) byId("gate-login-sent-email").innerText = email;
      if (b) b.classList.add("hidden");
      if (byId("gate-login-step2")) byId("gate-login-step2").classList.remove("hidden");
      if (byId("gate-login-otp")) { byId("gate-login-otp").value = ""; byId("gate-login-otp").focus(); }
    } catch (e) {
      if (siErr) { siErr.innerText = e.message; siErr.classList.remove("hidden"); }
    } finally {
      if (b) { b.disabled = false; b.innerText = "Get 6-Digit Login OTP"; }
    }
  };

  window.verifyLoginOtp = async function() {
    const email = val("gate-si-email").toLowerCase();
    const otp = val("gate-login-otp");
    if (siErr) siErr.classList.add("hidden");
    if (otp.length !== 6) {
      if (siErr) { siErr.innerText = "6-digit OTP daalein!"; siErr.classList.remove("hidden"); }
      return;
    }
    const b = byId("gate-login-verify-btn");
    if (b) { b.disabled = true; b.innerText = "Verifying..."; }
    try {
      const r = await callOtpApi({ action: "verify_login_otp", email, otp });
      if (!r || !r.ok || !r.customToken) throw new Error((r && r.msg) || "Galat OTP!");
      await auth.signInWithCustomToken(r.customToken);
      localStorage.setItem("ssc_logged_in", "1");
    } catch (e) {
      if (siErr) { siErr.innerText = e.message; siErr.classList.remove("hidden"); }
    } finally {
      if (b) { b.disabled = false; b.innerText = "Verify OTP & Sign In"; }
    }
  };

  // =========================================================================
  // 2. REGISTER (NEW STUDENT) PAR BHI RESEND INBOX OTP WAPAS CHALU KAREIN
  // =========================================================================
  if (regOpenBtn) regOpenBtn.innerText = "Register (New Student OTP)";
  if (byId("gate-otp-btn")) byId("gate-otp-btn").innerText = "Get 6-Digit Email OTP";
  if (byId("gate-reg-email")) byId("gate-reg-email").placeholder = "Email Address (OTP Inbox mein aayega)";

  window.sendEmailOtp = async function() {
    const n = val("gate-reg-name"), ph = val("gate-reg-phone"), e = val("gate-reg-email").toLowerCase(), p = byId("gate-reg-pass") ? byId("gate-reg-pass").value : "";
    const er = byId("gate-reg-err");
    if (er) er.classList.add("hidden");
    if (!n || !ph || !e || !e.includes("@") || p.length < 6) {
      if (er) { er.innerText = "Saari details bharein (Password min 6 chars)!"; er.classList.remove("hidden"); }
      return;
    }
    const b = byId("gate-otp-btn");
    if (b) { b.disabled = true; b.innerText = "Sending OTP..."; }
    try {
      const r = await callOtpApi({ action: "send_reg_otp", email: e });
      if (!r || !r.ok) throw new Error((r && r.msg) || "OTP send error!");
      if (byId("gate-reg-sent-email")) byId("gate-reg-sent-email").innerText = e;
      if (byId("gate-reg-step1")) byId("gate-reg-step1").classList.add("hidden");
      if (byId("gate-reg-step2")) byId("gate-reg-step2").classList.remove("hidden");
      if (byId("gate-reg-otp")) byId("gate-reg-otp").value = "";
    } catch (x) {
      if (er) { er.innerText = x.message; er.classList.remove("hidden"); }
    } finally {
      if (b) { b.disabled = false; b.innerText = "Get 6-Digit Email OTP"; }
    }
  };

  window.verifyAndRegister = async function() {
    const n = val("gate-reg-name"), ph = val("gate-reg-phone"), e = val("gate-reg-email").toLowerCase(), p = byId("gate-reg-pass") ? byId("gate-reg-pass").value : "", ex = byId("gate-reg-exam") ? byId("gate-reg-exam").value : "SSC CGL", o = val("gate-reg-otp");
    const er = byId("gate-reg-err");
    if (er) er.classList.add("hidden");
    if (o.length !== 6) {
      if (er) { er.innerText = "6-digit OTP daalein!"; er.classList.remove("hidden"); }
      return;
    }
    const b = byId("gate-verify-btn");
    if (b) { b.disabled = true; b.innerText = "Verifying..."; }
    try {
      const r = await callOtpApi({ action: "verify_reg_otp", email: e, otp: o });
      if (!r || !r.ok) throw new Error((r && r.msg) || "Galat OTP!");
      const c = await auth.createUserWithEmailAndPassword(e, p);
      await db.collection("users").doc(c.user.uid).set({
        name: n, phone: ph, email: e, targetExam: ex,
        state: "Rajasthan", city: "", isPremium: false,
        purchasedBatches: [], createdAt: Date.now()
      });
      localStorage.setItem("ssc_logged_in", "1");
    } catch (x) {
      if (er) { er.innerText = x.message; er.classList.remove("hidden"); }
    } finally {
      if (b) { b.disabled = false; b.innerText = "Verify OTP & Open App"; }
    }
  };

  const _origSwitchGate = window.switchGate;
  window.switchGate = function(v) {
    if (_origSwitchGate) _origSwitchGate(v);
    if (v === "signin") {
      if (byId("gate-login-send-btn")) byId("gate-login-send-btn").classList.remove("hidden");
      if (byId("gate-login-step2")) byId("gate-login-step2").classList.add("hidden");
    }
  };
})();
