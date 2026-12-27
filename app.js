const $ = id => document.getElementById(id);
const V = id => $(id).value.trim();
const ADMIN_EMAIL = "suresh978464@gmail.com";
const OTP_URL = "https://script.google.com/macros/s/AKfycbwWzYayK-E-hQpJrLQ_zR-rsVAtVh5b4evna6dxN8gM4a0gG7S8sJJ2juTk0vcDKDwK/exec";

firebase.initializeApp({
  apiKey: "AIzaSyByY30iyKLqAN8c--fLkxRp-DKQWUuixNA",
  authDomain: "ssc-mind-map.firebaseapp.com",
  projectId: "ssc-mind-map",
  storageBucket: "ssc-mind-map.firebasestorage.app",
  messagingSenderId: "1059569176818",
  appId: "1:1059569176818:web:71cbe6b4cab4c87cc2806b"
});

const auth = firebase.auth(), db = firebase.firestore();
if (window.pdfjsLib) pdfjsLib.GlobalWorkerOptions.workerSrc = '';

const EXAMS = ["SSC CGL","SSC CHSL","SSC GD","Delhi Police","SSC MTS","Railway Exams"];
const SUBJECTS = ["History","Geography","Polity","Economics","Biology","Physics","Chemistry","Static GK","Computer","Mathematics","Reasoning","General Awareness"];
const CARDS = [
  {t:"Paid Classes",c:"bg-indigo-100",fn:"openCoursesList(false,'all')",svg:`<svg viewBox="0 0 36 36" class="w-8 h-8"><rect x="4" y="7" width="28" height="18" rx="3" fill="#4f46e5"/><rect x="7" y="10" width="22" height="12" rx="1.5" fill="#e0e7ff"/><polygon points="16,13 16,19 22,16" fill="#f59e0b"/><rect x="2" y="26" width="32" height="3" rx="1.5" fill="#312e81"/></svg>`},
  {t:"Free Courses",c:"bg-rose-100",fn:"openCoursesList(true,'all')",svg:`<svg viewBox="0 0 36 36" class="w-8 h-8"><rect x="6" y="15" width="24" height="16" rx="2.5" fill="#f43f5e"/><rect x="4" y="11" width="28" height="5" rx="1.5" fill="#fb7185"/><rect x="16" y="11" width="4" height="20" fill="#fde047"/><path d="M18 11c-4 0-7-3-5-5s5 3 5 5zm0 0c4 0 7-3 5-5s-5 3-5 5z" fill="#facc15"/></svg>`},
  {t:"Free Weekly Test",c:"bg-emerald-100",fn:"openWeeklyExamFolders()",svg:`<svg viewBox="0 0 36 36" class="w-8 h-8"><rect x="5" y="7" width="26" height="24" rx="4" fill="#10b981"/><rect x="5" y="7" width="26" height="7" rx="3" fill="#047857"/><circle cx="11" cy="6" r="2" fill="#d1fae5"/><circle cx="25" cy="6" r="2" fill="#d1fae5"/><path d="M12 21l4 4 8-8" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`},
  {t:"Books",c:"bg-amber-100",fn:"openBooksPage('All')",svg:`<svg viewBox="0 0 36 36" class="w-8 h-8"><rect x="6" y="7" width="12" height="22" rx="2" fill="#f59e0b"/><rect x="18" y="7" width="12" height="22" rx="2" fill="#d97706"/><rect x="9" y="11" width="6" height="2" rx="1" fill="#fef3c7"/><rect x="21" y="11" width="6" height="2" rx="1" fill="#fef3c7"/><rect x="9" y="15" width="6" height="2" rx="1" fill="#fef3c7"/></svg>`},
  {t:"Free PDF",c:"bg-red-100",fn:"openFreePdfs()",svg:`<svg viewBox="0 0 36 36" class="w-8 h-8"><path d="M8 5h14l8 8v18a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z" fill="#ef4444"/><path d="M22 5v8h8" fill="#fca5a5"/><rect x="9" y="19" width="18" height="8" rx="2" fill="#fff"/><text x="18" y="25" font-size="6.5" font-weight="900" text-anchor="middle" fill="#dc2626">PDF</text></svg>`},
  {t:"Paid Test Series",c:"bg-cyan-100",fn:"openTestsByTag('Paid Test Series')",svg:`<svg viewBox="0 0 36 36" class="w-8 h-8"><rect x="7" y="6" width="22" height="26" rx="3" fill="#0891b2"/><rect x="13" y="4" width="10" height="4" rx="1.5" fill="#f59e0b"/><rect x="11" y="13" width="14" height="2.5" rx="1" fill="#cffafe"/><rect x="11" y="19" width="14" height="2.5" rx="1" fill="#cffafe"/><rect x="11" y="25" width="9" height="2.5" rx="1" fill="#fde047"/></svg>`},
  {t:"Syllabus Previous",c:"bg-lime-100",fn:"openMaterialCategory('syllabus_pyq','Syllabus & Previous Year')",svg:`<svg viewBox="0 0 36 36" class="w-8 h-8"><rect x="6" y="5" width="20" height="26" rx="3" fill="#65a30d"/><rect x="10" y="11" width="12" height="2.5" rx="1" fill="#ecfccb"/><rect x="10" y="17" width="12" height="2.5" rx="1" fill="#ecfccb"/><rect x="10" y="23" width="8" height="2.5" rx="1" fill="#ecfccb"/><path d="M28 14l4 4-9 9-4-4z" fill="#f59e0b"/></svg>`},
  {t:"Create Test",c:"bg-green-100",fn:"openPushModal('createTestModal')",svg:`<svg viewBox="0 0 36 36" class="w-8 h-8"><circle cx="18" cy="18" r="13" fill="#16a34a"/><path d="M18 11v14M11 18h14" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/></svg>`},
  {t:"Daily Quiz",c:"bg-orange-100",fn:"openTestsByTag('Daily Quiz')",svg:`<svg viewBox="0 0 36 36" class="w-8 h-8"><circle cx="18" cy="19" r="12" fill="#f97316"/><rect x="14" y="4" width="8" height="3" rx="1.5" fill="#c2410c"/><path d="M18 12v7l5 3" stroke="#fff" stroke-width="2.8" fill="none" stroke-linecap="round"/></svg>`},
  {t:"Saved Question",c:"bg-purple-100",fn:"openSavedQuestions()",svg:`<svg viewBox="0 0 36 36" class="w-8 h-8"><path d="M9 5h18a2 2 0 0 1 2 2v24l-11-6-11 6V7a2 2 0 0 1 2-2z" fill="#9333ea"/><polygon points="18,10 20,14 24,14.5 21,17.5 22,21.5 18,19.5 14,21.5 15,17.5 12,14.5 16,14" fill="#fde047"/></svg>`},
  {t:"New Vacancy",c:"bg-yellow-100",fn:"openVacancies()",svg:`<svg viewBox="0 0 36 36" class="w-8 h-8"><rect x="4" y="11" width="28" height="19" rx="3" fill="#d97706"/><path d="M13 11V8a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v3" stroke="#78350f" stroke-width="2.5" fill="none"/><rect x="15" y="18" width="6" height="4" rx="1" fill="#fef3c7"/><circle cx="29" cy="10" r="4.5" fill="#ef4444"/></svg>`},
  {t:"Join Us",c:"bg-blue-100",fn:"openJoinUs()",svg:`<svg viewBox="0 0 36 36" class="w-8 h-8"><circle cx="18" cy="18" r="13" fill="#2563eb"/><ellipse cx="18" cy="18" rx="6" ry="13" stroke="#bfdbfe" stroke-width="2" fill="none"/><line x1="5" y1="18" x2="31" y2="18" stroke="#bfdbfe" stroke-width="2"/></svg>`}
];

$('rwa-grid').innerHTML = CARDS.map(x => `<button onclick="${x.fn}" class="bg-white card-ui rounded-2xl p-3 shadow-sm border border-slate-100 flex flex-col items-center gap-2"><div class="w-12 h-12 rounded-2xl ${x.c} flex items-center justify-center shadow-inner">${x.svg}</div><span class="text-xs font-extrabold text-center leading-tight">${x.t}</span></button>`).join('');
$('home-greeting-name').className = "font-extrabold text-base px-0.5";
document.querySelectorAll('.sub-select').forEach(e => e.innerHTML = SUBJECTS.map(s => `<option>${s}</option>`).join(''));
document.querySelectorAll('.exam-select').forEach(e => e.innerHTML = EXAMS.map(x => `<option>${x}</option>`).join('') + `<option value="All">All Exams</option>`);

let currentUser = null, userProfile = {name:"Student",phone:"",state:"Rajasthan",city:"",isPremium:false,purchasedBatches:[]}, appConfig = {}, selectedExam = "All";
let liveBatches = [], liveClasses = [], liveFreePdfs = [], livePaidPdfs = [], liveTests = [], liveVacancies = [], liveNotifs = [], savedQuestionsList = [];
let userUnsub = null, doubtsUnsub = null, savedUnsub = null, adminUnsubs = [], admTempQs = [], backStack = [], isPopping = false, currentMainTab = 'home', pendingThumbEdit = null, activeBuyBatchId = null, lastWrongQs = [];
let editIds = {batch:null,class:null,freepdf:null,paidpdf:null,test:null,vacancy:null,alert:null};

function pushNav(fn, tag = '') { if (!isPopping) backStack.push({fn, tag}); }
window.handleAndroidBack = function() {
  if (backStack.length > 0) { isPopping = true; try { backStack.pop().fn(); } finally { isPopping = false; } return true; }
  if (currentMainTab !== 'home') { switchTabRaw('home'); return true; }
  return false;
};
function goBack() { if (!window.handleAndroidBack()) switchTabRaw('home'); }
function closeDrawerSync() { $('sideDrawer').classList.add('hidden'); backStack = backStack.filter(x => x.tag !== 'drawer'); }
function openPushModal(id, tag = '') { if (!$(id).classList.contains('hidden')) return; openModal(id); pushNav(() => closeModal(id), tag); }
function openExternalUrl(u) { if (window.AndroidBridge && window.AndroidBridge.openExternal) window.AndroidBridge.openExternal(u); else window.open(u, '_blank'); }

function callApi(p, timeoutMs = 45000) {
  return new Promise((res, rej) => {
    const cb = "api_" + Date.now() + "_" + Math.floor(Math.random()*999), s = document.createElement("script");
    const t = setTimeout(() => { delete window[cb]; s.remove(); rej(new Error("Timeout - dubara try karein")); }, timeoutMs);
    window[cb] = r => { clearTimeout(t); delete window[cb]; s.remove(); res(r); };
    s.src = OTP_URL + "?" + Object.keys(p).map(k => k + "=" + encodeURIComponent(p[k])).join("&") + "&callback=" + cb;
    s.onerror = () => { clearTimeout(t); delete window[cb]; s.remove(); rej(new Error("Network error")); };
    document.body.appendChild(s);
  });
}

async function askGemini(prompt) {
  const r = await callApi({ action: "ai", prompt: prompt.slice(0, 3800) }, 50000);
  if (!r || !r.ok) throw new Error((r && r.msg) || "AI response error");
  return (r.text || "").trim();
}

function switchGate(v) {
  $('gate-signin-box').classList.toggle('hidden', v !== 'signin');
  $('gate-register-box').classList.toggle('hidden', v !== 'register');
  if (v === 'register') { $('gate-reg-step1').classList.remove('hidden'); $('gate-reg-step2').classList.add('hidden'); }
}

async function gateSignIn() {
  const e = V('gate-si-email'), p = $('gate-si-pass').value, er = $('gate-si-err'); er.classList.add('hidden');
  if (!e || !p) { er.innerText = "Email aur Password bharein!"; er.classList.remove('hidden'); return; }
  const b = $('gate-si-btn'); b.disabled = true; b.innerText = "Signing In...";
  try { await auth.signInWithEmailAndPassword(e, p); }
  catch (x) { er.innerText = "Account nahi mila ya password galat hai!"; er.classList.remove('hidden'); }
  finally { b.disabled = false; b.innerText = "Sign In"; }
}

async function forgotPassword() { const e = V('gate-si-email'); if (!e) return alert("Email daalein!"); try { await auth.sendPasswordResetEmail(e); alert("Reset link sent!"); } catch (x) { alert(x.message); } }
async function resetLoggedPass() { if (!currentUser || !currentUser.email) return; try { await auth.sendPasswordResetEmail(currentUser.email); alert("Password reset link bhej diya hai: " + currentUser.email); } catch (e) { alert(e.message); } }

if ($('gate-otp-btn')) $('gate-otp-btn').innerText = "Register & Open App";
if ($('gate-reg-email')) $('gate-reg-email').placeholder = "Email Address";
const rb = document.querySelector('#gate-signin-box button[onclick*="register"]');
if (rb) rb.innerText = "Register (New Student)";
async function sendEmailOtp() {
  const n = V('gate-reg-name'), ph = V('gate-reg-phone'), e = V('gate-reg-email'), p = $('gate-reg-pass').value, ex = $('gate-reg-exam').value, er = $('gate-reg-err'); er.classList.add('hidden');
  if (!n || !ph || !e || p.length < 6) { er.innerText = "Saari details bharein (Password min 6 chars)!"; er.classList.remove('hidden'); return; }
  const b = $('gate-otp-btn'); b.disabled = true; b.innerText = "Creating Account...";
  try {
    const c = await auth.createUserWithEmailAndPassword(e, p);
    await db.collection('users').doc(c.user.uid).set({name:n,phone:ph,email:e,targetExam:ex,state:"Rajasthan",city:"",isPremium:false,purchasedBatches:[],createdAt:Date.now()});
  } catch (x) {
    er.innerText = x.code === 'auth/email-already-in-use' ? "Ye Email pehle se registered hai! Neeche 'Back to Sign In' se Login karein." : x.message;
    er.classList.remove('hidden');
  } finally { b.disabled = false; b.innerText = "Register & Open App"; }
}

async function verifyAndRegister() {
  const n = V('gate-reg-name'), ph = V('gate-reg-phone'), e = V('gate-reg-email'), p = $('gate-reg-pass').value, ex = $('gate-reg-exam').value, o = V('gate-reg-otp'), er = $('gate-reg-err'); er.classList.add('hidden');
  if (o.length !== 6) { er.innerText = "6-digit OTP daalein!"; er.classList.remove('hidden'); return; }
  const b = $('gate-verify-btn'); b.disabled = true; b.innerText = "Verifying...";
  try {
    const r = await callApi({action:"verify", email:e, otp:o}); if (!r.ok) throw new Error(r.msg || "Galat OTP!");
    const c = await auth.createUserWithEmailAndPassword(e, p);
    await db.collection('users').doc(c.user.uid).set({name:n,phone:ph,email:e,targetExam:ex,state:"Rajasthan",city:"",isPremium:false,purchasedBatches:[],createdAt:Date.now()});
  } catch (x) { er.innerText = x.message; er.classList.remove('hidden'); }
  finally { b.disabled = false; b.innerText = "Verify OTP & Open App"; }
}

auth.onAuthStateChanged(u => {
  currentUser = u; if (userUnsub) userUnsub(); if (doubtsUnsub) doubtsUnsub(); if (savedUnsub) savedUnsub();
  adminUnsubs.forEach(x => x()); adminUnsubs = [];
  if (u) {
    $('auth-gate').classList.add('hidden');
    const isAdm = (u.email || '').toLowerCase() === ADMIN_EMAIL;
    $('owner-admin-btn').classList.toggle('hidden', !isAdm); $('drawer-admin-btn').classList.toggle('hidden', !isAdm);
    userUnsub = db.collection('users').doc(u.uid).onSnapshot(async d => {
      if (d.exists) userProfile = d.data();
      else { userProfile = {name:(u.email||'Student').split('@')[0],phone:'',email:u.email,state:'Rajasthan',city:'',targetExam:'SSC CGL',isPremium:false,purchasedBatches:[],createdAt:Date.now()}; try { await db.collection('users').doc(u.uid).set(userProfile); } catch(_){} }
      const n = userProfile.name || "Student";
      $('home-greeting-name').innerText = `Hello, ${n}`; $('drawer-name').innerText = n; $('profile-avatar').innerText = n.slice(0,2).toUpperCase();
      $('profile-name').innerText = n; $('pd-name').innerText = n; $('pd-phone').innerText = userProfile.phone || '-'; $('pd-email').innerText = u.email;
      $('pd-state').innerText = userProfile.state || 'Rajasthan'; $('pd-city').innerText = userProfile.city || '-'; $('pd-exam').innerText = userProfile.targetExam || 'SSC CGL';
      renderTopBatches();
    }, () => {});
    doubtsUnsub = db.collection('doubts').where('userId','==',u.uid).onSnapshot(s => {
      $('my-doubts-list').innerHTML = s.docs.map(d => d.data()).map(d => `<div class="p-2 bg-slate-50 border rounded-xl"><b>${d.subject}:</b> ${d.question}${d.reply?`<p class="text-emerald-700 mt-1">Reply: ${d.reply}</p>`:'<p class="text-amber-600">Pending...</p>'}</div>`).join('') || '<p class="text-slate-400">No doubts.</p>';
    }, () => {});
    savedUnsub = db.collection('saved_questions').where('userId','==',u.uid).onSnapshot(s => { savedQuestionsList = s.docs.map(d => ({id:d.id,...d.data()})); }, () => {});
  } else { $('auth-gate').classList.remove('hidden'); $('owner-admin-btn').classList.add('hidden'); $('drawer-admin-btn').classList.add('hidden'); }
});

function openEditProfile() { $('ep-name').value = userProfile.name||''; $('ep-phone').value = userProfile.phone||''; $('ep-state').value = userProfile.state||'Rajasthan'; $('ep-city').value = userProfile.city||''; $('ep-exam').value = userProfile.targetExam||'SSC CGL'; openPushModal('editProfileModal'); }
async function saveUserProfile() { if (!currentUser) return; try { await db.collection('users').doc(currentUser.uid).update({name:V('ep-name')||userProfile.name,phone:V('ep-phone'),state:V('ep-state'),city:V('ep-city'),targetExam:$('ep-exam').value}); goBack(); alert("✅ Profile Updated!"); } catch (e) { alert("❌ " + e.message); } }
function hasBatchAccess(id) { if (!id || id === 'FREE') return true; const b = liveBatches.find(x => x.id === id); if (b && Number(b.price) === 0) return true; if (userProfile.isPremium || (currentUser && (currentUser.email||'').toLowerCase() === ADMIN_EMAIL)) return true; return (userProfile.purchasedBatches || []).includes(id); }
function logoutUser() { backStack = []; auth.signOut(); switchGate('signin'); }

const sub = (col, cb) => db.collection(col).onSnapshot(s => cb(s.docs.map(d => ({id:d.id,...d.data()})).sort((a,b) => (b.createdAt||0)-(a.createdAt||0))), () => {});
db.collection('app_config').doc('main').onSnapshot(d => { if (d.exists) appConfig = Object.assign(appConfig, d.data()); }, () => {});
sub('batches', l => { liveBatches = l; renderTopBatches(); populateBatchDropdowns(); });
sub('classes', l => { liveClasses = l; if (adminUnsubs.length) renderAdmClasses(); });
sub('free_pdfs', l => liveFreePdfs = l);
sub('paid_pdfs', l => { livePaidPdfs = l; if (adminUnsubs.length) renderAdmPaidPdfs(); });
sub('tests', l => liveTests = l);
sub('vacancies', l => liveVacancies = l);

sub('announcements', l => {
  liveNotifs = l;
  $('announcements-body').innerHTML = l.length ? l.map(a => `<div class="p-3 bg-indigo-50 border rounded-xl text-xs"><b>${a.tag}:</b> ${a.msg}</div>`).join('') : '<p class="text-xs text-slate-400">No notifications.</p>';
  const seen = Number(localStorage.getItem('ssc_n_seen') || 0), unread = l.filter(a => (a.createdAt||0) > seen), badge = $('notif-badge');
  if (unread.length) {
    badge.innerText = unread.length; badge.classList.remove('hidden');
    if (currentUser) { $('live-toast-text').innerText = `${unread[0].tag}: ${unread[0].msg}`; $('live-toast').classList.remove('hidden'); lucide.createIcons(); if (navigator.vibrate) navigator.vibrate(150); setTimeout(() => $('live-toast').classList.add('hidden'), 5000); }
  } else badge.classList.add('hidden');
});

function openNotifications() { localStorage.setItem('ssc_n_seen', Date.now()); $('notif-badge').classList.add('hidden'); $('live-toast').classList.add('hidden'); openPushModal('notificationsModal'); }
async function autoNotify(tag, msg) { try { await db.collection('announcements').add({tag, msg, createdAt:Date.now()}); } catch(_){} }

function openFreshPage(title, html, undoPrev) { const w = $('listModal').classList.contains('hidden'); $('list-modal-title').innerText = title; $('list-modal-body').innerHTML = html; openModal('listModal'); $('list-modal-scroll').scrollTop = 0; if (w) pushNav(() => closeModal('listModal')); else if (undoPrev) pushNav(undoPrev); }
function pdfThumbHtml(m) { return m.thumb ? `<img src="${m.thumb}" class="w-12 h-12 rounded-xl object-cover border shrink-0 bg-slate-100">` : `<div class="w-12 h-12 rounded-xl bg-red-50 border border-red-100 flex items-center justify-center shrink-0"><i data-lucide="file-text" class="w-6 h-6 text-red-500"></i></div>`; }

function renderTopBatches() {
  const paid = liveBatches.filter(b => Number(b.price) > 0 && (selectedExam === 'All' || b.exam === selectedExam || b.exam === 'All'));
  $('top-batches-slider').innerHTML = paid.length ? paid.map(b => `<div onclick="openCourseModal('${b.id}')" class="w-full min-w-full snap-center bg-slate-900 rounded-2xl shadow-sm border overflow-hidden cursor-pointer">${b.thumb ? `<img src="${b.thumb}" class="w-full aspect-video object-contain bg-slate-900">` : `<div class="w-full aspect-video rwa-header flex flex-col items-center justify-center text-white p-4 text-center"><span class="text-[10px] bg-white/20 px-2.5 py-0.5 rounded-full mb-1">${b.exam}</span><b class="text-base">${b.title}</b><span class="mt-2 bg-orange-500 px-3 py-0.5 rounded-full text-xs font-extrabold">₹${b.price}</span></div>`}</div>`).join('') : `<div class="w-full bg-white card-ui border border-dashed rounded-2xl p-4 text-center text-xs text-slate-500">Admin se Paid Batch add karne par yahan Full HD Thumbnail dikhega.</div>`;
  $('top-batches-dots').innerHTML = paid.map(() => `<span class="w-1.5 h-1.5 rounded-full bg-indigo-300"></span>`).join('');
}

function openCoursesList(isFree, subTab = 'all') {
  switchTab('batches'); $('batches-tab-title').innerText = isFree ? "Free Courses" : (subTab === 'my' ? "My Courses" : "Paid Classes");
  $('batches-tabs-bar').innerHTML = isFree ? '' : [['my','My Courses'],['all','All Courses']].map(([k,l]) => `<button onclick="openCoursesList(false,'${k}')" class="px-4 py-1.5 rounded-xl text-xs font-bold ${subTab===k?'bg-[#3b5bdb] text-white':'bg-white card-ui border text-slate-600'}">${l}</button>`).join('');
  let bs = liveBatches.filter(b => selectedExam === 'All' || b.exam === selectedExam || b.exam === 'All');
  if (isFree) bs = bs.filter(b => Number(b.price) === 0);
  else if (subTab === 'my') bs = bs.filter(b => Number(b.price) === 0 || hasBatchAccess(b.id));
  else bs = bs.filter(b => Number(b.price) > 0);
  let h = bs.map(b => {
    const o = hasBatchAccess(b.id);
    return `<div class="bg-white card-ui rounded-2xl border shadow-sm overflow-hidden">${b.thumb?`<img onclick="openCourseModal('${b.id}')" src="${b.thumb}" class="w-full aspect-video object-contain bg-slate-900 cursor-pointer">`:''}<div class="p-4 space-y-2"><div class="flex gap-1.5"><span class="text-[10px] font-bold bg-indigo-50 text-indigo-700 px-2.5 py-0.5 rounded-full">${b.exam}</span><span class="text-[10px] font-bold bg-slate-100 text-slate-600 px-2.5 py-0.5 rounded-full">${b.validity||'12 Months'}</span>${b.couponCode?`<span class="text-[10px] font-bold bg-emerald-50 text-emerald-700 px-2.5 py-0.5 rounded-full">Code: ${b.couponCode}</span>`:''}</div><h4 onclick="openCourseModal('${b.id}')" class="font-bold text-sm cursor-pointer">${b.title}</h4><p class="font-extrabold text-base">${Number(b.price)>0?'₹ '+b.price:'FREE'}</p><button onclick="openCourseModal('${b.id}')" class="w-full ${o?'bg-emerald-600':'bg-[#4c6ef5]'} text-white py-2.5 rounded-xl text-xs font-bold shadow">${o?'Open Course ✅':'Buy Now'}</button></div></div>`;
  }).join('');
  if (isFree || subTab === 'my') h += liveClasses.filter(c => !c.batchId || c.batchId === 'FREE').map(c => `<div class="bg-white card-ui p-3.5 rounded-2xl border flex justify-between items-center"><div><span class="text-[10px] font-bold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full">FREE • ${c.subject}</span><h4 class="font-bold text-xs mt-1">${c.title}</h4></div><button onclick="openVideo('${c.id}')" class="bg-[#3b5bdb] text-white px-3.5 py-1.5 rounded-xl text-xs font-bold">Watch</button></div>`).join('');
  $('batches-container').innerHTML = h || '<p class="text-xs text-slate-400 text-center py-8">Abhi is section mein koi course nahi hai.</p>'; lucide.createIcons();
}

function openCourseModal(id, tab = 'details', upd = false) {
  const b = liveBatches.find(x => x.id === id); if (!b) return; const o = hasBatchAccess(id);
  $('cm-tabs').innerHTML = [['details','Details'],['content','Content'],['books','Books']].map(([k,l]) => `<button onclick="openCourseModal('${id}','${k}',true)" class="px-4 py-1.5 rounded-xl text-xs font-bold ${tab===k?'bg-[#2740a8] text-white':'bg-slate-100 text-slate-700'}">${l}</button>`).join('');
  let body = '';
  if (tab === 'details') {
    body = `${b.thumb?`<img src="${b.thumb}" class="w-full aspect-video object-contain bg-slate-900 rounded-2xl shadow-sm">`:''}<div class="bg-white card-ui p-4 rounded-2xl border space-y-2"><span class="inline-flex items-center gap-1 text-[10px] font-bold text-slate-500 uppercase"><i data-lucide="calendar" class="w-3.5 h-3.5"></i> VALID FOR ${b.validity||'12 MONTHS'}</span><h3 class="font-bold text-base">${b.title}</h3><p class="font-extrabold text-lg text-[#2740a8]">${Number(b.price)>0?'₹ '+b.price:'FREE'}</p>${b.couponCode?`<p class="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl inline-block">🎟 Use Code <b>${b.couponCode}</b> for Offer Price ₹${b.discountPrice}</p>`:''}</div><div class="bg-white card-ui p-4 rounded-2xl border space-y-1.5"><h4 class="font-bold text-sm">Description</h4><p class="text-xs text-slate-600 leading-relaxed whitespace-pre-line">${b.desc||`${b.exam} ke sabhi 12 subjects ke Video Lectures, Paid PDF Notes, aur Online Test Series is batch mein milenge.`}</p></div>`;
  } else if (tab === 'content') {
    body = !o ? `<div class="bg-white p-5 rounded-2xl border border-amber-200 text-center space-y-2"><p class="font-bold text-sm">🔒 Paid Content Locked Hai</p><p class="text-xs text-slate-500">Niche Buy Now par click karke batch unlock karein.</p></div>`
      : `<div class="grid grid-cols-2 gap-2.5">${SUBJECTS.map(s => `<button onclick="openBatchSubject('${id}','${s}')" class="p-3.5 bg-white card-ui border rounded-xl text-left shadow-sm"><p class="font-bold text-xs">${s}</p><p class="text-[10px] text-slate-500 mt-1">${liveClasses.filter(c=>c.batchId===id&&c.subject===s).length} Videos • ${livePaidPdfs.filter(m=>m.batchId===id&&m.subject===s).length} PDFs</p></button>`).join('')}</div>` + liveTests.filter(t => t.batchId === id).map(t => `<div class="p-3.5 bg-white card-ui border rounded-xl flex justify-between items-center mt-2"><b>📝 ${t.title}</b><button onclick="startTestById('${t.id}')" class="bg-emerald-600 text-white text-[11px] font-bold px-3 py-1.5 rounded-lg">Start</button></div>`).join('');
  } else {
    const bks = livePaidPdfs.filter(m => m.batchId === id && m.category === 'books');
    body = bks.length ? bks.map(m => `<div class="bg-white p-3.5 border rounded-xl flex justify-between items-center gap-2"><div class="flex items-center gap-2.5 min-w-0">${pdfThumbHtml(m)}<p class="font-bold text-xs truncate">${m.title}</p></div><button onclick="openPdfItem(true,'${m.id}')" class="${o?'bg-emerald-600':'bg-orange-500'} text-white text-[11px] font-bold px-3 py-1.5 rounded-lg shrink-0">${o?'Read':'Locked 🔒'}</button></div>`).join('') : '<div class="bg-white p-6 rounded-xl border text-xs text-slate-400 text-center">Is batch mein abhi koi book add nahi hui hai.</div>';
  }
  $('cm-scroll').innerHTML = body; $('cm-scroll').scrollTop = 0;
  $('cm-footer').innerHTML = o ? `<button onclick="openCourseModal('${id}','content',true)" class="col-span-2 bg-emerald-600 text-white py-3 rounded-xl text-sm font-bold">Enrolled ✅ — Open Content</button>` : `<button onclick="goBack();openCoursesList(true,'all')" class="bg-white border-2 border-[#4c6ef5] text-[#4c6ef5] py-3 rounded-xl text-sm font-bold">Demo</button><button onclick="buyBatchRazorpay('${b.id}')" class="bg-[#4c6ef5] text-white py-3 rounded-xl text-sm font-bold shadow">Buy Now</button>`;
  if (!upd) openPushModal('courseModal'); else lucide.createIcons();
}

function openBatchSubject(id, sub) {
  if (!hasBatchAccess(id)) return;
  let h = liveClasses.filter(c => c.batchId === id && c.subject === sub).map(c => `<div class="bg-white p-3.5 border rounded-xl flex justify-between items-center"><div><p class="font-bold text-xs">🎥 ${c.title}</p><p class="text-[10px] text-slate-500">${c.teacher}</p></div><div class="flex gap-1.5"><button onclick="openVideo('${c.id}')" class="bg-[#3b5bdb] text-white text-[11px] font-bold px-3 py-1.5 rounded-lg">Watch</button>${c.downloadable!==false?`<button onclick="downloadVideo('${c.id}')" class="bg-slate-800 text-white text-[11px] font-bold px-2.5 py-1.5 rounded-lg">⬇</button>`:''}</div></div>`).join('');
  h += livePaidPdfs.filter(m => m.batchId === id && m.subject === sub).map(m => `<div class="bg-white p-3.5 border rounded-xl flex justify-between items-center gap-2.5"><div class="flex items-center gap-2.5 min-w-0">${pdfThumbHtml(m)}<div class="min-w-0"><span class="text-[9px] font-bold bg-orange-100 text-orange-700 px-1.5 py-0.5 rounded">PAID PDF</span><p class="font-bold text-xs mt-0.5 truncate">${m.title}</p></div></div><button onclick="openPdfItem(true,'${m.id}')" class="bg-emerald-600 text-white text-[11px] font-bold px-3 py-1.5 rounded-lg shrink-0">Read PDF</button></div>`).join('');
  if (!h) h = `<div class="bg-white p-6 rounded-xl border text-xs text-slate-400 text-center">${sub} mein abhi koi video/Paid PDF nahi hai.</div>`;
  openFreshPage(sub, h);
}

function parseDriveId(u) { const m1 = (u||'').match(/\/file\/d\/([a-zA-Z0-9_-]+)/), m2 = (u||'').match(/[?&]id=([a-zA-Z0-9_-]+)/); return m1 ? m1[1] : (m2 ? m2[1] : null); }
function openVideo(id) { const c = liveClasses.find(x => x.id === id); if (!c) return; if (!hasBatchAccess(c.batchId)) { buyBatchRazorpay(c.batchId); return; } if (!c.url) return alert("Video link missing."); openExternalUrl(c.url); }
function downloadVideo(id) { const c = liveClasses.find(x => x.id === id); if (!c || !hasBatchAccess(c.batchId)) return; const d = parseDriveId(c.url); openExternalUrl(d ? `https://drive.google.com/uc?export=download&id=${d}` : c.url); }

function openWeeklyExamFolders(skip = false) {
  const html = `<p class="text-xs font-bold text-slate-600">Apni Exam Chunein:</p><div class="grid grid-cols-2 gap-2.5">${EXAMS.map(ex => `<button onclick="openExamWeeklyTests('${ex}')" class="bg-white p-4 rounded-xl border border-emerald-200 shadow-sm text-left flex items-center justify-between"><div><p class="font-bold text-sm text-slate-900">${ex}</p><p class="text-[11px] text-emerald-700 font-semibold mt-0.5">${liveTests.filter(t=>t.tag==='Free Weekly Test'&&(t.exam===ex||t.exam==='All'||!t.exam)).length} Free Tests</p></div><i data-lucide="folder" class="w-5 h-5 text-emerald-600"></i></button>`).join('')}</div>`;
  if (skip) { $('list-modal-title').innerText = "Free Weekly Test"; $('list-modal-body').innerHTML = html; $('list-modal-scroll').scrollTop = 0; }
  else openFreshPage("Free Weekly Test", html);
  lucide.createIcons();
}

function openExamWeeklyTests(ex) {
  const l = liveTests.filter(t => t.tag === 'Free Weekly Test' && (t.exam === ex || t.exam === 'All' || !t.exam));
  openFreshPage(`${ex} — Weekly Tests`, l.length ? l.map(t => `<div class="bg-white p-3.5 rounded-2xl border shadow-sm flex items-center justify-between"><div><span class="text-[10px] font-bold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full">${ex}</span><h4 class="font-bold text-xs mt-1">${t.title}</h4><p class="text-[11px] text-slate-500">${(t.questions||[]).length} Qs • ${t.mins} Mins</p></div><button onclick="startTestById('${t.id}')" class="bg-[#3b5bdb] text-white text-xs font-bold px-3.5 py-2 rounded-xl">Start</button></div>`).join('') : `<div class="bg-white p-6 rounded-xl border text-xs text-slate-400 text-center">${ex} ke liye abhi koi Free Weekly Test nahi hai.</div>`, () => openWeeklyExamFolders(true));
}

function openFreePdfs(sub = 'All', upd = false) {
  const pills = ['All',...SUBJECTS].map(s => `<button onclick="openFreePdfs('${s}',true)" class="px-3 py-1 rounded-full text-[11px] font-bold shrink-0 ${s===sub?'bg-emerald-600 text-white':'bg-white border text-slate-700'}">${s}</button>`).join('');
  const items = liveFreePdfs.filter(m => (m.category === 'free_pdf' || !m.category) && (sub === 'All' || m.subject === sub));
  const lh = items.length ? items.map(m => `<div class="bg-white p-3.5 border rounded-xl flex justify-between items-center gap-2.5 shadow-sm"><div class="flex items-center gap-2.5 min-w-0">${pdfThumbHtml(m)}<div class="min-w-0"><span class="text-[10px] font-bold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full">FREE • ${m.subject}</span><p class="font-bold text-xs mt-1 truncate">${m.title}</p></div></div><button onclick="openPdfItem(false,'${m.id}')" class="bg-emerald-600 text-white text-[11px] font-bold px-3 py-1.5 rounded-lg shrink-0">Open PDF</button></div>`).join('') : '<div class="bg-white p-6 rounded-xl border text-xs text-slate-500 text-center">Is section mein abhi koi Free PDF nahi hai.</div>';
  const fh = `<div class="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">${pills}</div>${lh}`;
  if (upd) { $('list-modal-body').innerHTML = fh; $('list-modal-scroll').scrollTop = 0; lucide.createIcons(); }
  else openFreshPage("Free PDF", fh);
}

function openBooksPage(tab = 'All', upd = false) {
  const tabs = ['All','Free','Paid'].map(t => `<button onclick="openBooksPage('${t}',true)" class="px-4 py-1.5 rounded-xl text-xs font-bold ${t===tab?'bg-[#3b5bdb] text-white':'bg-white border text-slate-700'}">${t==='All'?'All Books':(t==='Free'?'Free E-Books':'Buy Books')}</button>`).join('');
  const freeB = liveFreePdfs.filter(m => m.category === 'books').map(m => ({...m,isPaid:false})), paidB = livePaidPdfs.filter(m => m.category === 'books').map(m => ({...m,isPaid:true}));
  const list = tab === 'Free' ? freeB : (tab === 'Paid' ? paidB : [...paidB, ...freeB]);
  const cards = list.length ? list.map(m => {
    const o = !m.isPaid || hasBatchAccess(m.batchId);
    return `<div class="bg-white rounded-2xl border shadow-sm overflow-hidden p-3 space-y-2.5">${m.thumb?`<div class="w-full h-44 bg-slate-100 rounded-xl flex items-center justify-center overflow-hidden"><img src="${m.thumb}" class="h-full w-full object-contain"></div>`:`<div class="w-full h-32 bg-amber-50 rounded-xl flex items-center justify-center"><i data-lucide="book-open" class="w-12 h-12 text-amber-500"></i></div>`}<div><span class="text-[10px] font-bold px-2 py-0.5 rounded-full ${m.isPaid?'bg-orange-100 text-orange-700':'bg-emerald-100 text-emerald-700'}">${m.isPaid?'PAID BOOK':'FREE BOOK'} • ${m.subject}</span><h4 class="font-bold text-sm text-slate-900 mt-1">${m.title}</h4></div><button onclick="openPdfItem(${m.isPaid},'${m.id}')" class="w-full ${o?'bg-[#4c6ef5]':'bg-orange-500'} text-white py-2.5 rounded-xl text-xs font-bold">${o?'Open Book PDF':'Buy Batch to Unlock 🔒'}</button></div>`;
  }).join('') : '<div class="bg-white p-6 rounded-xl border text-xs text-slate-500 text-center">Abhi Books folder mein koi book nahi hai.</div>';
  const fh = `<div class="flex gap-2">${tabs}</div>${cards}`;
  if (upd) { $('list-modal-body').innerHTML = fh; $('list-modal-scroll').scrollTop = 0; lucide.createIcons(); }
  else openFreshPage("Books", fh);
}

function openMaterialCategory(cat, title) {
  const all = [...liveFreePdfs.filter(m => m.category === cat).map(m => ({...m,isPaid:false})), ...livePaidPdfs.filter(m => m.category === cat).map(m => ({...m,isPaid:true}))];
  openFreshPage(title, all.length ? all.map(m => {
    const o = !m.isPaid || hasBatchAccess(m.batchId);
    return `<div class="bg-white p-3.5 border rounded-xl flex justify-between items-center gap-2.5"><div class="flex items-center gap-2.5 min-w-0">${pdfThumbHtml(m)}<div class="min-w-0"><span class="text-[9px] font-bold px-1.5 py-0.5 rounded ${m.isPaid?'bg-orange-100 text-orange-700':'bg-emerald-100 text-emerald-700'}">${m.isPaid?'PAID':'FREE'} • ${m.subject}</span><p class="font-bold text-xs mt-1 truncate">${m.title}</p></div></div><button onclick="openPdfItem(${m.isPaid},'${m.id}')" class="${o?'bg-[#3b5bdb]':'bg-orange-500'} text-white text-[11px] font-bold px-3 py-1.5 rounded-lg shrink-0">${o?'Open PDF':'Unlock 🔒'}</button></div>`;
  }).join('') : '<div class="bg-white p-6 rounded-xl border text-xs text-slate-500 text-center">Abhi is section mein koi PDF nahi hai.</div>');
}

async function openPdfItem(isPaid, id) {
  const m = (isPaid ? livePaidPdfs : liveFreePdfs).find(x => x.id === id); if (!m) return;
  if (isPaid && !hasBatchAccess(m.batchId)) { buyBatchRazorpay(m.batchId); return; }
  if (m.hasEmbeddedPdf) {
    $('pdf-viewer-title').innerText = m.title; const c = $('pdf-pages-container');
    c.innerHTML = '<p class="text-white text-xs py-10">PDF load ho raha hai...</p>'; openPushModal('pdfViewerModal');
    try {
      const s = isPaid ? await db.collection('batches').doc(m.batchId).collection('paid_pdf_chunks').where('materialId','==',m.id).get() : await db.collection('free_pdf_chunks').where('materialId','==',m.id).get();
      const b64 = s.docs.map(d => d.data()).sort((a,b) => a.index-b.index).map(x => x.data).join(''), bin = atob(b64), bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const pdf = await pdfjsLib.getDocument({data:bytes,disableWorker:true}).promise; c.innerHTML = '';
      for (let p = 1; p <= pdf.numPages; p++) {
        const pg = await pdf.getPage(p), vp = pg.getViewport({scale:1.4}), cv = document.createElement('canvas');
        cv.width = vp.width; cv.height = vp.height; cv.className = 'w-full rounded-lg bg-white shadow'; c.appendChild(cv);
        await pg.render({canvasContext:cv.getContext('2d'), viewport:vp}).promise;
      }
    } catch (e) { c.innerHTML = `<p class="text-red-400 text-xs p-4">Access Denied: ${e.message}</p>`; }
  } else {
    try {
      let u = m.url || '';
      if (isPaid) { const ld = await db.collection('paid_pdf_links').doc(m.id).get(); u = ld.exists ? ld.data().url : ''; }
      if (u) openExternalUrl(u); else alert("PDF link missing.");
    } catch (e) { alert("Permission denied: Pehle Paid Batch unlock karein!"); }
  }
}

function buyBatchRazorpay(id) {
  const b = liveBatches.find(x => x.id === id); if (!b) return;
  activeBuyBatchId = id; $('rzp-coupon-in').value = ''; $('rzp-coupon-msg').classList.add('hidden');
  renderRzpModalBody(b, false); openPushModal('rzpModal');
}

function applyBatchCoupon() {
  const b = liveBatches.find(x => x.id === activeBuyBatchId); if (!b) return;
  const code = V('rzp-coupon-in').toUpperCase(), validCode = (b.couponCode || '').trim().toUpperCase(), msg = $('rzp-coupon-msg');
  if (validCode && code === validCode && b.discountPrice !== null && b.discountPrice !== undefined && b.discountPrice !== '') {
    const saved = Math.max(0, Number(b.price) - Number(b.discountPrice));
    msg.className = "text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 p-2 rounded-xl";
    msg.innerText = `🎉 Code ${validCode} Applied! ₹${saved} Discount mil gaya!`; msg.classList.remove('hidden');
    renderRzpModalBody(b, true);
  } else {
    msg.className = "text-xs font-bold text-red-600"; msg.innerText = "❌ Galat ya expired discount code!"; msg.classList.remove('hidden');
    renderRzpModalBody(b, false);
  }
}

function renderRzpModalBody(b, discounted) {
  const finalPrice = discounted ? Number(b.discountPrice) : Number(b.price);
  $('rzp-batch-title').innerText = b.title;
  $('rzp-batch-price').innerHTML = discounted ? `<span class="line-through text-slate-400 text-sm mr-1.5">₹${b.price}</span><span class="text-emerald-600">₹${finalPrice}</span>` : `₹${finalPrice}`;
  const rzp = (discounted && b.rzpDiscountLink) ? b.rzpDiscountLink : (b.rzpLink1 || appConfig.rzpLink1 || '');
  const qr = b.qrImg || appConfig.qrImg || '';
  let h = '';
  if (finalPrice === 0) {
    h += `<div class="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 font-semibold">🎉 100% Discount Applied (₹0)! Support par screenshot bhejein, Admin turant unlock kar denge.</div>`;
  } else {
    if (rzp) h += `<button onclick="openExternalUrl('${rzp}')" class="w-full bg-[#3b5bdb] text-white py-3 rounded-xl text-xs font-bold shadow">1. 💳 Pay ₹${finalPrice} via Razorpay Link</button>`;
    else h += `<div class="p-3 bg-slate-50 border rounded-xl text-xs text-slate-500">Razorpay Link Admin ne abhi add nahi kiya hai.</div>`;
    if (qr) h += `<div class="bg-amber-50 border border-amber-200 rounded-xl p-3 text-center space-y-2"><p class="text-xs font-bold text-amber-900">2. 📷 Scan QR Code & Pay ₹${finalPrice}</p><img src="${qr}" class="w-48 h-48 mx-auto rounded-xl border bg-white p-1 object-contain"><p class="text-[10px] text-slate-600">Payment ke baad screenshot Support par bhejein—Admin turant Batch khol denge.</p></div>`;
    else h += `<div class="p-3 bg-slate-50 border rounded-xl text-xs text-slate-500">QR Code Admin ne abhi upload nahi kiya hai.</div>`;
  }
  $('rzp-options-body').innerHTML = h;
}

function openTestsByTag(tag) {
  switchTab('tests'); $('tests-tab-title').innerText = tag === 'All' ? "All Tests" : tag;
  const l = tag === 'All' ? liveTests : liveTests.filter(t => t.tag === tag);
  $('tests-container').innerHTML = l.length ? l.map(t => {
    const o = hasBatchAccess(t.batchId);
    return `<div class="bg-white card-ui p-3.5 rounded-2xl border shadow-sm flex items-center justify-between"><div><span class="text-[10px] font-bold bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full">${t.tag} • ${t.exam||'All'}</span><h4 class="font-bold text-xs mt-1">${t.title}</h4><p class="text-[11px] text-slate-500">${(t.questions||[]).length} Qs • ${t.mins} Mins</p></div><button onclick="startTestById('${t.id}')" class="${o?'bg-[#3b5bdb]':'bg-orange-500'} text-white text-xs font-bold px-3.5 py-2 rounded-xl">${o?'Start':'Unlock 🔒'}</button></div>`;
  }).join('') : '<p class="text-xs text-slate-400 text-center py-8">Abhi koi test nahi hai.</p>';
}

let activeQuestions = [], userAnswers = [], quizIdx = 0, quizTimerInterval, quizSubmitted = false;
function startTestById(id) { const t = liveTests.find(x => x.id === id); if (!t) return; if (!hasBatchAccess(t.batchId)) return buyBatchRazorpay(t.batchId); launchQuizQuestions(t.title, t.questions || [], t.mins || 10); }
function launchCustomTest() { const c = parseInt($('ct-count').value); let p = []; liveTests.filter(t => hasBatchAccess(t.batchId)).forEach(t => p = p.concat(t.questions || [])); if (!p.length) return alert("Pehle Admin se test add karein!"); goBack(); launchQuizQuestions("Custom Test", p.sort(() => Math.random()-0.5).slice(0, c), c); }
function launchQuizQuestions(title, qs, mins) {
  if (!qs.length) return alert("Questions empty!"); activeQuestions = qs; userAnswers = new Array(qs.length).fill(null); quizIdx = 0; quizSubmitted = false;
  $('quiz-title').innerText = title; ['quiz-palette','quiz-footer','quiz-top-submit','quiz-save-q-btn'].forEach(i => $(i).classList.remove('hidden'));
  openPushModal('quizModal'); renderQuestion(); clearInterval(quizTimerInterval); let secs = mins * 60;
  quizTimerInterval = setInterval(() => { secs--; $('quiz-timer').innerText = `${String(Math.floor(secs/60)).padStart(2,'0')}:${String(secs%60).padStart(2,'0')}`; if (secs <= 0) { clearInterval(quizTimerInterval); submitQuiz(true); } }, 1000);
}
function renderQuestion() {
  const q = activeQuestions[quizIdx], ch = userAnswers[quizIdx]; $('quiz-progress').innerText = `Question ${quizIdx+1} of ${activeQuestions.length}`;
  $('quiz-palette').innerHTML = activeQuestions.map((_,i) => `<button onclick="jumpToQuestion(${i})" class="w-7 h-7 rounded-lg text-[11px] shrink-0 ${userAnswers[i]!==null?'bg-emerald-600 text-white':'bg-white border'} ${i===quizIdx?'ring-2 ring-[#3b5bdb] font-bold':''}">${i+1}</button>`).join('');
  $('quiz-body').innerHTML = `<div class="bg-slate-50 p-4 rounded-2xl border"><p class="font-bold text-sm">Q${quizIdx+1}. ${q.q_en}</p></div><div class="space-y-2.5">${(q.opts_en||[]).map((o,i) => `<button onclick="selectOption(${i})" class="w-full text-left p-3.5 rounded-xl border text-xs font-semibold ${ch===i?'border-2 border-[#3b5bdb] bg-indigo-50 text-[#3b5bdb]':'bg-white'}">${String.fromCharCode(65+i)}. ${o}</button>`).join('')}</div>`;
  $('quiz-prev-btn').disabled = quizIdx === 0; $('quiz-next-btn').innerText = quizIdx === activeQuestions.length - 1 ? "Save & Finish →" : "Save & Next →";
}
function selectOption(i) { userAnswers[quizIdx] = i; renderQuestion(); }
function clearAnswer() { userAnswers[quizIdx] = null; renderQuestion(); }
function jumpToQuestion(i) { quizIdx = i; renderQuestion(); }
function prevQuestion() { if (quizIdx > 0) { quizIdx--; renderQuestion(); } }
function saveNextQuestion() { if (quizIdx < activeQuestions.length - 1) { quizIdx++; renderQuestion(); } else submitQuiz(false); }
function submitQuiz(auto = false) {
  if (quizSubmitted || (!auto && !confirm("Test submit karein?"))) return; quizSubmitted = true; clearInterval(quizTimerInterval);
  let c = 0, w = 0, s = 0; lastWrongQs = [];
  activeQuestions.forEach((q,i) => {
    if (userAnswers[i] === null) { s++; lastWrongQs.push(q); }
    else if (Number(userAnswers[i]) === Number(q.ans)) c++;
    else { w++; lastWrongQs.push(q); }
  });
  const acc = Math.round((c / activeQuestions.length) * 100), hist = JSON.parse(localStorage.getItem('ssc_prog') || '[]');
  hist.unshift({t:$('quiz-title').innerText,c,tot:activeQuestions.length,acc,dt:new Date().toLocaleDateString()}); localStorage.setItem('ssc_prog', JSON.stringify(hist.slice(0,20)));
  ['quiz-palette','quiz-footer','quiz-top-submit','quiz-save-q-btn'].forEach(i => $(i).classList.add('hidden')); $('quiz-progress').innerText = "Result & Answer Key";
  const rev = activeQuestions.map((q,i) => { const u = userAnswers[i], r = Number(q.ans), o = q.opts_en||[], ok = u !== null && Number(u) === r; return `<div class="p-3 rounded-xl border text-xs space-y-1 ${u===null?'bg-slate-50':(ok?'bg-emerald-50 border-emerald-200':'bg-red-50 border-red-200')}"><b>Q${i+1}. ${q.q_en}</b><p>${u===null?'Skipped':(ok?'✅ Correct':'❌ Wrong')} ${u!==null?`• Your: <b>${String.fromCharCode(65+u)}) ${o[u]}</b>`:''}</p><p class="text-emerald-700">Right Answer: <b>${String.fromCharCode(65+r)}) ${o[r]}</b></p></div>`; }).join('');
  const aiCoachBtn = lastWrongQs.length ? `<button id="ai-coach-btn" onclick="explainQuizMistakes()" class="w-full bg-gradient-to-r from-purple-600 to-indigo-600 text-white py-2.5 rounded-xl text-xs font-bold shadow">🤖 AI Weak-Topic Coach (Explain Mistakes)</button><div id="ai-coach-out" class="hidden bg-white border border-purple-200 rounded-xl p-3 text-left text-xs text-slate-700 whitespace-pre-line"></div>` : '';
  $('quiz-body').innerHTML = `<div class="bg-indigo-50 border rounded-2xl p-4 text-center space-y-3"><div class="w-20 h-20 mx-auto bg-[#3b5bdb] text-white rounded-full flex flex-col items-center justify-center"><span class="font-extrabold text-xl">${c}/${activeQuestions.length}</span><span class="text-[10px]">SCORE</span></div><h3 class="font-extrabold text-lg">Accuracy: ${acc}%</h3><div class="grid grid-cols-3 gap-2 text-xs"><div class="bg-white p-2 rounded-xl"><b class="text-emerald-600 text-base">${c}</b><br>Correct</div><div class="bg-white p-2 rounded-xl"><b class="text-red-600 text-base">${w}</b><br>Wrong</div><div class="bg-white p-2 rounded-xl"><b class="text-slate-600 text-base">${s}</b><br>Skipped</div></div>${aiCoachBtn}<button onclick="goBack()" class="w-full bg-[#3b5bdb] text-white py-2.5 rounded-xl text-xs font-bold">Back to App</button></div><div class="space-y-2 pt-2">${rev}</div>`;
  $('quiz-body').scrollTop = 0;
}
async function saveCurrentQuestion() { if (!currentUser || !activeQuestions[quizIdx]) return; const q = activeQuestions[quizIdx]; await db.collection('saved_questions').add({userId:currentUser.uid,q_en:q.q_en,answerText:(q.opts_en||[])[Number(q.ans)]||'',createdAt:Date.now()}); alert("⭐ Saved!"); }

function openSavedQuestions() { openFreshPage("Saved Questions", savedQuestionsList.length ? savedQuestionsList.map(q => `<div class="p-3 bg-white border rounded-xl text-xs"><b>${q.q_en}</b><p class="text-emerald-700 mt-1">Ans: ${q.answerText}</p></div>`).join('') : '<div class="bg-white p-6 rounded-xl border text-xs text-center text-slate-500">Koi saved question nahi hai.</div>'); }
function openProgressReport() { const h = JSON.parse(localStorage.getItem('ssc_prog') || '[]'); openFreshPage("Progress Report", h.length ? h.map(x => `<div class="bg-white p-3.5 rounded-xl border flex justify-between items-center text-xs"><div><b>${x.t}</b><p class="text-[10px] text-slate-500">${x.dt}</p></div><div class="text-right"><b class="text-[#3b5bdb]">${x.c}/${x.tot}</b><p class="text-[10px] text-emerald-600 font-bold">${x.acc}%</p></div></div>`).join('') : '<div class="bg-white p-6 rounded-xl border text-xs text-center text-slate-500">Abhi aapne koi test attempt nahi kiya hai.</div>'); }
function openAppTutorial() { openFreshPage("App Tutorial", `<div class="bg-white p-4 rounded-2xl border space-y-2 text-xs leading-relaxed"><h4 class="font-bold text-sm text-[#2740a8]">SSC MIND MAP Kaise Use Karein?</h4><p>1. <b>Paid Classes:</b> Course par click karke Details, Content, Books aur Demo dekhein.</p><p>2. <b>Free Weekly Test:</b> Apni Exam (SSC CGL, GD, Delhi Police) chunkar Free Test dein.</p><p>3. <b>AI Doubt Tutor & Notes:</b> Support mein jakar turant AI se solution payein.</p></div>`); }
function openVacancies() { openFreshPage("New Vacancy", liveVacancies.length ? liveVacancies.map(v => `<div class="bg-white p-3.5 border rounded-xl space-y-1"><h4 class="font-bold text-xs">${v.title}</h4><p class="text-[11px] text-slate-500">${v.details}</p>${v.url?`<button onclick="openExternalUrl('${v.url}')" class="text-xs font-bold text-[#3b5bdb]">Apply →</button>`:''}</div>`).join('') : '<div class="bg-white p-6 rounded-xl border text-xs text-center text-slate-500">Koi vacancy nahi hai.</div>'); }
function openJoinUs() { let h = ''; if (appConfig.ytLink) h += `<button onclick="openExternalUrl('${appConfig.ytLink}')" class="w-full p-3.5 bg-white border rounded-xl text-xs font-bold text-red-700">▶ YouTube Channel</button>`; if (appConfig.tgLink) h += `<button onclick="openExternalUrl('${appConfig.tgLink}')" class="w-full p-3.5 bg-white border rounded-xl text-xs font-bold text-sky-700">✈ Telegram Channel</button>`; if (appConfig.waLink) h += `<button onclick="openExternalUrl('${appConfig.waLink}')" class="w-full p-3.5 bg-white border rounded-xl text-xs font-bold text-emerald-700">💬 WhatsApp Group</button>`; openFreshPage("Join Us", h || '<div class="bg-white p-6 rounded-xl border text-xs text-center text-slate-500">Links add nahi kiye gaye hain.</div>'); }
function runSearch() { const q = V('search-input').toLowerCase(); if (!q) return $('search-results').innerHTML = ''; $('search-results').innerHTML = [...liveBatches.filter(b => b.title.toLowerCase().includes(q)).map(b => `<div onclick="goBack();openCourseModal('${b.id}')" class="p-2 border rounded-lg"><b>Batch:</b> ${b.title}</div>`), ...liveFreePdfs.filter(m => m.title.toLowerCase().includes(q)).map(m => `<div onclick="goBack();openPdfItem(false,'${m.id}')" class="p-2 border rounded-lg"><b>Free PDF:</b> ${m.title}</div>`), ...livePaidPdfs.filter(m => m.title.toLowerCase().includes(q)).map(m => `<div onclick="goBack();openPdfItem(true,'${m.id}')" class="p-2 border rounded-lg"><b>Paid PDF:</b> ${m.title}</div>`)].join('') || '<p>Not found</p>'; }
async function submitDoubt() { const q = V('doubt-input'); if (!q || !currentUser) return; await db.collection('doubts').add({userId:currentUser.uid,userName:userProfile.name,subject:$('doubt-subject').value,question:q,status:'open',reply:'',createdAt:Date.now()}); $('doubt-input').value = ''; alert("Submitted!"); }

// ADMIN PANEL
function openAdminPanel() { if (currentUser && (currentUser.email||'').toLowerCase() === ADMIN_EMAIL) { openPushModal('adminModal'); if (!adminUnsubs.length) startAdminListeners(); } }
function showAdmSec(sec) { ['batches','classes','materials','tests','payments','extra'].forEach(s => $('adm-sec-' + s).classList.add('hidden')); $('adm-sec-' + sec).classList.remove('hidden'); document.querySelectorAll('.adm-tab').forEach(b => b.className = b.dataset.sec === sec ? "adm-tab bg-[#2740a8] text-white px-3 py-1.5 rounded-lg text-[11px] font-bold shrink-0" : "adm-tab bg-slate-100 text-slate-700 px-3 py-1.5 rounded-lg text-[11px] font-bold shrink-0"); }
function populateBatchDropdowns() {
  const fo = `<option value="FREE">Free for All</option>` + liveBatches.map(b => `<option value="${b.id}">${b.title} (₹${b.price})</option>`).join('');
  ['adm-c-batch','adm-t-batch'].forEach(i => { if ($(i)) $(i).innerHTML = fo; });
  const po = liveBatches.filter(b => Number(b.price) > 0), mp = $('adm-mp-batch');
  if (mp) mp.innerHTML = po.length ? po.map(b => `<option value="${b.id}">${b.title} (₹${b.price})</option>`).join('') : `<option value="">Pehle Paid Batch banayein!</option>`;
  const flt = `<option value="ALL">All Batches</option>` + fo;
  document.querySelectorAll('.batch-filter-sel').forEach(el => { const cur = el.value || 'ALL'; el.innerHTML = flt; el.value = cur; });
}
function compressImg(f, maxW = 900) { return new Promise((res, rej) => { const r = new FileReader(); r.onload = e => { const img = new Image(); img.onload = () => { const c = document.createElement('canvas'), s = Math.min(1, maxW/img.width); c.width = img.width*s; c.height = img.height*s; c.getContext('2d').drawImage(img,0,0,c.width,c.height); res(c.toDataURL('image/jpeg',0.82)); }; img.src = e.target.result; }; r.onerror = rej; r.readAsDataURL(f); }); }
function admTriggerEditThumb(col, id) { pendingThumbEdit = {col, id}; $('adm-thumb-edit-file').click(); }
async function handleEditThumbFile(inp) { const f = inp.files[0]; if (!f || !pendingThumbEdit) return; try { const th = await compressImg(f, 600); await db.collection(pendingThumbEdit.col).doc(pendingThumbEdit.id).update({thumb:th}); alert("✅ Cover Updated!"); } catch (e) { alert("❌ " + e.message); } finally { inp.value = ''; pendingThumbEdit = null; } }
async function admRemoveThumb(col, id) { if (confirm("Cover hatayein?")) { await db.collection(col).doc(id).update({thumb:""}); alert("✅ Cover Removed!"); } }

function cancelEdit(type) {
  editIds[type] = null;
  const map = {batch:['adm-b-head','Create Batch','adm-b-btn','Publish Batch','adm-b-cancel',['adm-b-title','adm-b-price','adm-b-valid','adm-b-desc','adm-b-rzp1','adm-b-coupon','adm-b-dprice','adm-b-rzp2','adm-b-qr-file','adm-b-thumb-url','adm-b-thumb-file']],class:['adm-c-head','Upload Video','adm-c-btn','Publish Video','adm-c-cancel',['adm-c-title','adm-c-url','adm-c-teacher','adm-c-file']],freepdf:['adm-mf-head','Upload FREE PDF','adm-mf-btn','Publish FREE PDF','adm-mf-cancel',['adm-mf-title','adm-mf-url','adm-mf-file','adm-mf-thumb']],paidpdf:['adm-mp-head','Upload PAID PDF','adm-mp-btn','Publish PAID PDF','adm-mp-cancel',['adm-mp-title','adm-mp-url','adm-mp-file','adm-mp-thumb']],test:['adm-t-head','Quiz Builder','adm-t-btn','Publish Quiz','adm-t-cancel',['adm-t-title']],vacancy:['adm-v-head','Post Vacancy','adm-v-btn','Publish Vacancy','adm-v-cancel',['adm-v-title','adm-v-date','adm-v-url']],alert:['adm-a-head','Send Announcement','adm-a-btn','Send to All Students','adm-a-cancel',['adm-a-title','adm-a-msg']]};
  const m = map[type]; if (!m) return;
  $(m[0]).innerText = m[1]; $(m[2]).innerText = m[3]; $(m[4]).classList.add('hidden'); m[5].forEach(i => $(i).value = '');
  if (type === 'test') admClearQs();
}

function admEditBatch(id) {
  const d = liveBatches.find(x => x.id === id); if (!d) return;
  editIds.batch = id; $('adm-b-title').value = d.title||''; $('adm-b-exam').value = d.exam||'SSC CGL';
  $('adm-b-price').value = d.price||0; $('adm-b-valid').value = d.validity||'12 Months';
  $('adm-b-desc').value = d.desc||''; $('adm-b-rzp1').value = d.rzpLink1||'';
  $('adm-b-coupon').value = d.couponCode||'';
  $('adm-b-dprice').value = (d.discountPrice !== null && d.discountPrice !== undefined) ? d.discountPrice : '';
  $('adm-b-rzp2').value = d.rzpDiscountLink||'';
  $('adm-b-thumb-url').value = (d.thumb && d.thumb.startsWith('http')) ? d.thumb : '';
  $('adm-b-head').innerText = 'Edit Batch'; $('adm-b-btn').innerText = 'Update Batch';
  $('adm-b-cancel').classList.remove('hidden'); $('adm-scroll').scrollTop = 0;
}

async function admAddBatch() {
  const t = V('adm-b-title'); if (!t) return alert("Batch Name likhein!"); const b = $('adm-b-btn'); b.disabled = true; b.innerText = "Saving...";
  try {
    const data = {
      title:t, exam:$('adm-b-exam').value, price:parseInt($('adm-b-price').value)||0,
      validity:V('adm-b-valid')||'12 Months', desc:V('adm-b-desc'), rzpLink1:V('adm-b-rzp1'),
      couponCode:V('adm-b-coupon').toUpperCase(),
      discountPrice:$('adm-b-dprice').value !== '' ? (parseInt($('adm-b-dprice').value)||0) : null,
      rzpDiscountLink:V('adm-b-rzp2')
    };
    const f = $('adm-b-thumb-file').files[0], tu = V('adm-b-thumb-url'), qf = $('adm-b-qr-file').files[0];
    if (f) data.thumb = await compressImg(f, 900); else if (tu) data.thumb = tu;
    if (qf) data.qrImg = await compressImg(qf, 420);
    if (editIds.batch) { await db.collection('batches').doc(editIds.batch).update(data); cancelEdit('batch'); alert("✅ Batch Updated!"); }
    else { data.createdAt = Date.now(); await db.collection('batches').add(data); await autoNotify("NEW BATCH", `${t} (${data.exam}) launched!`); cancelEdit('batch'); alert("✅ Batch Published!"); }
  } catch (e) { alert("❌ " + e.message); } finally { b.disabled = false; }
}

function admEditClass(id) { const d = liveClasses.find(x => x.id === id); if (!d) return; editIds.class = id; $('adm-c-title').value = d.title||''; $('adm-c-batch').value = d.batchId||'FREE'; $('adm-c-subject').value = d.subject||'History'; $('adm-c-teacher').value = d.teacher||''; $('adm-c-url').value = d.url||''; $('adm-c-dl').value = String(d.downloadable!==false); $('adm-c-head').innerText = 'Edit Video'; $('adm-c-btn').innerText = 'Update Video'; $('adm-c-cancel').classList.remove('hidden'); $('adm-scroll').scrollTop = 0; }
async function admAddClass() {
  const t = V('adm-c-title'), fIn = $('adm-c-file'), f = fIn.files[0]; let u = V('adm-c-url');
  if (!t || (!f && !u && !editIds.class)) return alert("Title aur Video File ya Link daalein!");
  if (f && f.size > 200*1024*1024) return alert("Video 200 MB se chhota hona chahiye!");
  const b = $('adm-c-btn'), pr = $('adm-c-prog'); b.disabled = true; b.innerText = "Saving...";
  try {
    if (f) {
      pr.classList.remove('hidden'); pr.innerText = "Uploading...";
      const ref = firebase.storage().ref('videos/' + Date.now() + '_' + f.name), tk = ref.put(f);
      u = await new Promise((res, rej) => tk.on('state_changed', s => { pr.innerText = `Uploading: ${Math.round((s.bytesTransferred/s.totalBytes)*100)}%`; }, rej, () => tk.snapshot.ref.getDownloadURL().then(res).catch(rej)));
    }
    const data = {title:t,batchId:$('adm-c-batch').value,subject:$('adm-c-subject').value,teacher:V('adm-c-teacher')||"Suresh Sir",downloadable:$('adm-c-dl').value==='true'};
    if (u) data.url = u; pr.classList.add('hidden');
    if (editIds.class) { await db.collection('classes').doc(editIds.class).update(data); cancelEdit('class'); alert("✅ Video Updated!"); }
    else { data.createdAt = Date.now(); await db.collection('classes').add(data); await autoNotify("NEW VIDEO", `${t} (${data.subject}) uploaded!`); cancelEdit('class'); alert("✅ Video Published!"); }
  } catch (e) { alert("❌ " + e.message); } finally { b.disabled = false; }
}

async function readPdfChunks(f, pr) { pr.classList.remove('hidden'); pr.innerText = "Preparing PDF..."; const b64 = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result.split(',')[1]); r.onerror = rej; r.readAsDataURL(f); }), c = []; for (let i = 0; i < b64.length; i += 450000) c.push(b64.slice(i, i + 450000)); return c; }

function admEditFreePdf(id) { const d = liveFreePdfs.find(x => x.id === id); if (!d) return; editIds.freepdf = id; $('adm-mf-title').value = d.title||''; $('adm-mf-cat').value = d.category||'free_pdf'; $('adm-mf-subject').value = d.subject||'History'; $('adm-mf-url').value = d.url||''; $('adm-mf-head').innerText = 'Edit FREE PDF'; $('adm-mf-btn').innerText = 'Update FREE PDF'; $('adm-mf-cancel').classList.remove('hidden'); $('adm-scroll').scrollTop = 0; }
async function admAddFreePdf() {
  const t = V('adm-mf-title'), fIn = $('adm-mf-file'), u = V('adm-mf-url'), f = fIn.files[0], tf = $('adm-mf-thumb').files[0];
  if (!t || (!f && !u && !editIds.freepdf)) return alert("Title aur PDF ya Link daalein!");
  if (f && f.size > 20*1024*1024) return alert("Max 20 MB.");
  const b = $('adm-mf-btn'), pr = $('adm-mf-prog'); b.disabled = true; b.innerText = "Saving...";
  try {
    const data = {title:t,category:$('adm-mf-cat').value,subject:$('adm-mf-subject').value};
    if (tf) data.thumb = await compressImg(tf, 600);
    if (u) { data.url = u; if (!f) data.hasEmbeddedPdf = false; }
    if (f) {
      const ch = await readPdfChunks(f, pr); data.hasEmbeddedPdf = true;
      const docId = editIds.freepdf || (await db.collection('free_pdfs').add({...data,createdAt:Date.now()})).id;
      if (editIds.freepdf) { const old = await db.collection('free_pdf_chunks').where('materialId','==',docId).get(); for (const x of old.docs) await x.ref.delete(); await db.collection('free_pdfs').doc(docId).update(data); }
      for (let i = 0; i < ch.length; i += 4) { pr.innerText = `Uploading ${Math.min(i+4,ch.length)}/${ch.length}...`; await Promise.all(ch.slice(i,i+4).map((dt,k) => db.collection('free_pdf_chunks').add({materialId:docId,index:i+k,data:dt}))); }
    } else if (editIds.freepdf) { await db.collection('free_pdfs').doc(editIds.freepdf).update(data); }
    else { data.hasEmbeddedPdf = false; data.createdAt = Date.now(); await db.collection('free_pdfs').add(data); }
    pr.classList.add('hidden');
    if (!editIds.freepdf) await autoNotify("NEW FREE PDF", `${t} (${data.subject}) added!`);
    alert(editIds.freepdf ? "✅ FREE PDF Updated!" : "✅ FREE PDF Published!"); cancelEdit('freepdf');
  } catch (e) { alert("❌ " + e.message); } finally { b.disabled = false; }
}

function admEditPaidPdf(id) { const d = livePaidPdfs.find(x => x.id === id); if (!d) return; editIds.paidpdf = id; $('adm-mp-title').value = d.title||''; $('adm-mp-batch').value = d.batchId||''; $('adm-mp-cat').value = d.category||'paid_pdf'; $('adm-mp-subject').value = d.subject||'History'; $('adm-mp-head').innerText = 'Edit PAID PDF'; $('adm-mp-btn').innerText = 'Update PAID PDF'; $('adm-mp-cancel').classList.remove('hidden'); $('adm-scroll').scrollTop = 0; }
async function admAddPaidPdf() {
  const t = V('adm-mp-title'), bid = $('adm-mp-batch').value, fIn = $('adm-mp-file'), u = V('adm-mp-url'), f = fIn.files[0], tf = $('adm-mp-thumb').files[0];
  if (!bid) return alert("Pehle Paid Batch banayein!");
  if (!t || (!f && !u && !editIds.paidpdf)) return alert("Title aur PDF ya Link daalein!");
  if (f && f.size > 20*1024*1024) return alert("Max 20 MB.");
  const b = $('adm-mp-btn'), pr = $('adm-mp-prog'); b.disabled = true; b.innerText = "Saving...";
  try {
    const data = {title:t,batchId:bid,category:$('adm-mp-cat').value,subject:$('adm-mp-subject').value};
    if (tf) data.thumb = await compressImg(tf, 600);
    if (f) {
      const ch = await readPdfChunks(f, pr); data.hasEmbeddedPdf = true;
      const docId = editIds.paidpdf || (await db.collection('paid_pdfs').add({...data,createdAt:Date.now()})).id;
      if (editIds.paidpdf) { const old = await db.collection('batches').doc(bid).collection('paid_pdf_chunks').where('materialId','==',docId).get(); for (const x of old.docs) await x.ref.delete(); await db.collection('paid_pdfs').doc(docId).update(data); }
      for (let i = 0; i < ch.length; i += 4) { pr.innerText = `Uploading ${Math.min(i+4,ch.length)}/${ch.length}...`; await Promise.all(ch.slice(i,i+4).map((dt,k) => db.collection('batches').doc(bid).collection('paid_pdf_chunks').add({materialId:docId,index:i+k,data:dt}))); }
    } else if (editIds.paidpdf) {
      if (u) { data.hasEmbeddedPdf = false; await db.collection('paid_pdf_links').doc(editIds.paidpdf).set({batchId:bid,url:u}); }
      await db.collection('paid_pdfs').doc(editIds.paidpdf).update(data);
    } else {
      data.hasEmbeddedPdf = false; data.createdAt = Date.now();
      const ref = await db.collection('paid_pdfs').add(data);
      await db.collection('paid_pdf_links').doc(ref.id).set({batchId:bid,url:u});
    }
    pr.classList.add('hidden');
    if (!editIds.paidpdf) await autoNotify("NEW PAID PDF", `${t} (${data.subject}) added!`);
    alert(editIds.paidpdf ? "✅ PAID PDF Updated!" : "✅ PAID PDF Published!"); cancelEdit('paidpdf');
  } catch (e) { alert("❌ " + e.message); } finally { b.disabled = false; }
}

function renderAdmQPreview() { $('adm-q-count').innerText = admTempQs.length; $('adm-q-preview').innerHTML = admTempQs.map((q,idx) => `<div class="bg-slate-50 border rounded-xl p-2 text-[11px] space-y-1"><div class="flex justify-between"><b>Q${idx+1}. ${q.q_en}</b><button onclick="admTempQs.splice(${idx},1);renderAdmQPreview()" class="text-red-600 font-bold">X</button></div><div class="grid grid-cols-2 gap-1">${(q.opts_en||[]).map((o,oi)=>`<button onclick="admTempQs[${idx}].ans=${oi};renderAdmQPreview()" class="text-left px-2 py-1 rounded border ${Number(q.ans)===oi?'bg-emerald-600 text-white font-bold':'bg-white'}">${String.fromCharCode(65+oi)}) ${o}</button>`).join('')}</div></div>`).join(''); }
function admAddOneQ() { const q = V('adm-q-en'), o = [0,1,2,3].map(i => V('adm-q-o'+i)); if (!q || o.some(x => !x)) return alert("Question aur 4 options bharein!"); admTempQs.push({q_en:q,opts_en:o,ans:parseInt($('adm-q-ans').value)}); ['adm-q-en','adm-q-o0','adm-q-o1','adm-q-o2','adm-q-o3'].forEach(i => $(i).value = ''); renderAdmQPreview(); }
function resolveAnsIndex(ra, opts) { const lm = {a:0,b:1,c:2,d:3}, nm = {'1':0,'2':1,'3':2,'4':3,'0':0}; let c = String(ra||'').replace(/^[\s✅✔☑👉⭐•\*\-–—\[\(]*(?:Option|Opt)?\s*/i,'').trim(); const m1 = c.match(/^\(?([A-Da-d])\)?(?:[\.\)\:\-\s]|$)/); if (m1) return lm[m1[1].toLowerCase()]; const m2 = c.match(/^\(?([1-4])\)?(?:[\.\)\:\-\s]|$)/); if (m2) return nm[m2[1]]; const lw = c.toLowerCase(), ti = (opts||[]).findIndex(o => { const ol = o.toLowerCase(); return ol === lw || (lw.length > 1 && ol.includes(lw)) || (ol.length > 1 && lw.includes(ol)); }); return ti >= 0 ? ti : 0; }
function admParseBlock() {
  let raw = V('adm-q-block'); if (!raw) return alert("Code paste karein!"); let p = [], lm = {a:0,b:1,c:2,d:3};
  try {
    if (raw.startsWith('[')) { JSON.parse(raw).forEach(it => { const o = (it.opts_en||it.options||[it.a,it.b,it.c,it.d]).map(String), ra = it.ans??it.answer??it.correct??0; p.push({q_en:it.q_en||it.q,opts_en:o,ans:typeof ra==='number'?ra:resolveAnsIndex(ra,o)}); }); }
    else if (raw.includes('|')) { raw.split('\n').forEach(l => { const x = l.split('|').map(v=>v.trim()); if (x.length >= 6) { const o = [x[1],x[2],x[3],x[4]]; p.push({q_en:x[0],opts_en:o,ans:resolveAnsIndex(x[5],o)}); } }); }
    else {
      raw = raw.replace(/\s+(?=(?:\([A-Da-d]\)|[A-Da-d]\)|(?:Ans(?:wer)?|Correct(?:\s*Answer)?|Right\s*Answer|Sahi\s*Uttar|सही\s*उत्तर|उत्तर)\s*[:\-\.=]))/gi,'\n');
      let cur = null; const fl = () => { if (cur && cur.q_en && cur.opts_en.length === 4) p.push(cur); cur = null; }, rm = /(\s*(?:✅|✔|☑|\((?:correct|right|ans|सही|उत्तर)\)|\[(?:correct|right|ans)\]|\*+))\s*$/i;
      raw.split('\n').map(l=>l.trim()).filter(Boolean).forEach(ln => {
        const cl = ln.replace(/^[\s✅✔☑👉⭐•\*\-–—]+/,'').trim(), km = cl.match(/^(\d+)\s*[\.\-\):]\s*\(?([A-Da-d])\)?$/), am = cl.match(/^[\[\(]?(?:Ans(?:wer)?|Correct(?:\s*Answer)?|Right\s*Answer|Sahi\s*Uttar|सही\s*उत्तर|उत्तर)\s*(?:is|है|हैं)?\s*[:\-\.=]*\s*(.+?)[\]\)]?$/i), om = cl.match(/^\(?([A-Da-d])\)?[\.\)\:]\s*(.+)/), qm = cl.match(/^(?:Q\.?\s*\d+|\d+)[\.\)\:]\s*(.+)/i);
        if (km && p[parseInt(km[1])-1]) p[parseInt(km[1])-1].ans = lm[km[2].toLowerCase()];
        else if (am && cur) { cur.ans = resolveAnsIndex(am[1], cur.opts_en); fl(); }
        else if (om && cur) { const oi = lm[om[1].toLowerCase()]; let ot = om[2].trim(); if (rm.test(ot)) { cur.ans = oi; ot = ot.replace(rm,'').trim(); } cur.opts_en[oi] = ot; }
        else if (qm) { fl(); cur = {q_en:qm[1].trim(),opts_en:[],ans:0}; }
        else if (cur && !cur.opts_en.length) cur.q_en += " " + cl;
      }); fl();
    }
  } catch (e) { return alert("Error: " + e.message); }
  if (!p.length) return alert("Questions parse nahi hue!"); admTempQs = admTempQs.concat(p); $('adm-q-block').value = ''; renderAdmQPreview(); alert(`✅ ${p.length} Qs Loaded!`);
}
function admClearQs() { admTempQs = []; renderAdmQPreview(); }
function admEditTest(id) { const d = liveTests.find(x => x.id === id); if (!d) return; editIds.test = id; $('adm-t-title').value = d.title||''; $('adm-t-tag').value = d.tag||'Free Weekly Test'; $('adm-t-exam').value = d.exam||'All'; $('adm-t-mins').value = d.mins||60; $('adm-t-batch').value = d.batchId||'FREE'; admTempQs = JSON.parse(JSON.stringify(d.questions||[])); renderAdmQPreview(); $('adm-t-head').innerText = 'Edit Quiz'; $('adm-t-btn').innerText = 'Update Quiz'; $('adm-t-cancel').classList.remove('hidden'); $('adm-scroll').scrollTop = 0; }
async function admPublishTest() { const t = V('adm-t-title'); if (!t || !admTempQs.length) return alert("Title aur questions daalein!"); try { const data = {title:t,tag:$('adm-t-tag').value,exam:$('adm-t-exam').value,mins:parseInt($('adm-t-mins').value)||60,batchId:$('adm-t-batch').value,questions:admTempQs}; if (editIds.test) { await db.collection('tests').doc(editIds.test).update(data); cancelEdit('test'); alert("✅ Quiz Updated!"); } else { data.createdAt = Date.now(); await db.collection('tests').add(data); await autoNotify("NEW TEST", `${t} (${data.exam}) added!`); cancelEdit('test'); alert("✅ Quiz Published!"); } } catch (e) { alert("❌ " + e.message); } }

async function admSaveConfig() { try { const qf = $('adm-cfg-qr-file').files[0], upd = {rzpLink1:V('adm-cfg-rzp1'),ytLink:V('adm-cfg-yt'),tgLink:V('adm-cfg-tg'),waLink:V('adm-cfg-wa')}; if (qf) upd.qrImg = await compressImg(qf, 420); await db.collection('app_config').doc('main').set(upd, {merge:true}); $('adm-cfg-qr-file').value = ''; alert("✅ Saved!"); } catch (e) { alert(e.message); } }
function admEditVacancy(id) { const d = liveVacancies.find(x => x.id === id); if (!d) return; editIds.vacancy = id; $('adm-v-title').value = d.title||''; $('adm-v-date').value = d.details||''; $('adm-v-url').value = d.url||''; $('adm-v-head').innerText = 'Edit Vacancy'; $('adm-v-btn').innerText = 'Update Vacancy'; $('adm-v-cancel').classList.remove('hidden'); $('adm-scroll').scrollTop = 0; }
async function admAddVacancy() { const t = V('adm-v-title'); if (!t) return; const data = {title:t,details:V('adm-v-date'),url:V('adm-v-url')}; if (editIds.vacancy) { await db.collection('vacancies').doc(editIds.vacancy).update(data); cancelEdit('vacancy'); alert("✅ Updated!"); } else { data.createdAt = Date.now(); await db.collection('vacancies').add(data); await autoNotify("NEW VACANCY", t); cancelEdit('vacancy'); alert("✅ Posted!"); } }
function admEditAlert(id) { const d = liveNotifs.find(x => x.id === id); if (!d) return; editIds.alert = id; $('adm-a-title').value = d.tag||''; $('adm-a-msg').value = d.msg||''; $('adm-a-head').innerText = 'Edit Announcement'; $('adm-a-btn').innerText = 'Update Notification'; $('adm-a-cancel').classList.remove('hidden'); }
async function admAddAlert() { const m = V('adm-a-msg'); if (!m) return; const data = {tag:V('adm-a-title')||"UPDATE",msg:m}; if (editIds.alert) { await db.collection('announcements').doc(editIds.alert).update(data); cancelEdit('alert'); alert("✅ Updated!"); } else { data.createdAt = Date.now(); await db.collection('announcements').add(data); cancelEdit('alert'); alert("✅ Sent to All Students!"); } }
async function admDel(col, id) { if (confirm("Delete?")) await db.collection(col).doc(id).delete(); }
async function admDelFreePdf(id) { if (!confirm("Delete Free PDF?")) return; const ch = await db.collection('free_pdf_chunks').where('materialId','==',id).get(); for (const d of ch.docs) await d.ref.delete(); await db.collection('free_pdfs').doc(id).delete(); }
async function admDelPaidPdf(id, bid) { if (!confirm("Delete Paid PDF?")) return; const ch = await db.collection('batches').doc(bid).collection('paid_pdf_chunks').where('materialId','==',id).get(); for (const d of ch.docs) await d.ref.delete(); try { await db.collection('paid_pdf_links').doc(id).delete(); } catch(_){} await db.collection('paid_pdfs').doc(id).delete(); }
async function admGrantBatch(uid) { if (!liveBatches.length) return alert("Pehle Batch banayein!"); const n = parseInt(prompt("Batch number:\n" + liveBatches.map((b,i) => `${i+1}. ${b.title} (₹${b.price})`).join('\n'))); if (n && liveBatches[n-1]) { await db.collection('users').doc(uid).update({purchasedBatches:firebase.firestore.FieldValue.arrayUnion(liveBatches[n-1].id)}); alert("✅ Unlocked!"); } }
async function admReplyDoubt(id) { const r = prompt("Reply:"); if (r) await db.collection('doubts').doc(id).update({reply:r,status:'resolved'}); }

function batchNameOf(bid) { if (!bid || bid === 'FREE') return '📁 Free Courses'; const b = liveBatches.find(x => x.id === bid); return b ? `📁 ${b.title}` : '📁 Other Batch'; }
function renderGroupedList(docs, filterBid, rowFn) {
  const list = filterBid === 'ALL' ? docs : docs.filter(d => (d.batchId||'FREE') === filterBid);
  if (!list.length) return '<p class="text-slate-400">Koi item nahi hai.</p>';
  const grp = {}; list.forEach(d => { const k = d.batchId||'FREE'; if (!grp[k]) grp[k] = []; grp[k].push(d); });
  return Object.keys(grp).map(bid => `<div class="bg-slate-200/70 rounded-xl p-2 space-y-1.5"><p class="font-extrabold text-[11px] text-[#1a2e8a] px-1">${batchNameOf(bid)} (${grp[bid].length})</p>${grp[bid].map(rowFn).join('')}</div>`).join('');
}
function renderAdmClasses() { const f = $('adm-filter-c') ? $('adm-filter-c').value : 'ALL'; $('adm-list-classes').innerHTML = renderGroupedList(liveClasses, f, d => `<div class="bg-white p-2 rounded-xl border flex justify-between items-center gap-1"><span class="truncate">${d.title} (${d.subject})</span><div class="flex gap-1.5 shrink-0"><button onclick="admEditClass('${d.id}')" class="text-[#2740a8] font-bold">Edit</button><button onclick="admDel('classes','${d.id}')" class="text-red-600 font-bold">Del</button></div></div>`); }
function renderAdmPaidPdfs() { const f = $('adm-filter-p') ? $('adm-filter-p').value : 'ALL'; $('adm-list-paidpdfs').innerHTML = renderGroupedList(livePaidPdfs, f, d => `<div class="bg-white p-2 rounded-xl border flex justify-between items-center gap-1"><span class="truncate">🔒 ${d.title}</span><div class="flex gap-1 shrink-0"><button onclick="admEditPaidPdf('${d.id}')" class="text-[#2740a8] font-bold">Edit</button><button onclick="admTriggerEditThumb('paid_pdfs','${d.id}')" class="bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded font-bold">🖼</button>${d.thumb?`<button onclick="admRemoveThumb('paid_pdfs','${d.id}')" class="bg-slate-200 px-1.5 py-0.5 rounded font-bold">✕</button>`:''}<button onclick="admDelPaidPdf('${d.id}','${d.batchId}')" class="text-red-600 font-bold">Del</button></div></div>`); }

function startAdminListeners() {
  ['rzpLink1','ytLink','tgLink','waLink'].forEach((k,i) => $(['adm-cfg-rzp1','adm-cfg-yt','adm-cfg-tg','adm-cfg-wa'][i]).value = appConfig[k] || '');
  populateBatchDropdowns(); renderAdmClasses(); renderAdmPaidPdfs();
  const bind = (col, el, fn) => adminUnsubs.push(db.collection(col).onSnapshot(s => $(el).innerHTML = s.docs.map(d => fn(d.id, d.data())).join('')));
  bind('batches','adm-list-batches',(id,d) => `<div class="bg-white p-2 rounded-xl border flex justify-between items-center gap-1"><div><b>${d.title} (₹${d.price})</b>${d.couponCode?`<br><span class="text-[10px] text-emerald-700 font-bold">🎟 Code: ${d.couponCode} → ₹${d.discountPrice}</span>`:''}</div><div class="flex gap-2 shrink-0"><button onclick="admEditBatch('${id}')" class="text-[#2740a8] font-bold">Edit</button><button onclick="admDel('batches','${id}')" class="text-red-600 font-bold">Del</button></div></div>`);
  bind('free_pdfs','adm-list-freepdfs',(id,d) => `<div class="bg-white p-2 rounded-xl border flex justify-between items-center gap-1"><span class="truncate">🟢 ${d.title}</span><div class="flex gap-1 shrink-0"><button onclick="admEditFreePdf('${id}')" class="text-[#2740a8] font-bold">Edit</button><button onclick="admTriggerEditThumb('free_pdfs','${id}')" class="bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded font-bold">🖼</button>${d.thumb?`<button onclick="admRemoveThumb('free_pdfs','${id}')" class="bg-slate-200 px-1.5 py-0.5 rounded font-bold">✕</button>`:''}<button onclick="admDelFreePdf('${id}')" class="text-red-600 font-bold">Del</button></div></div>`);
  bind('tests','adm-list-tests',(id,d) => `<div class="bg-white p-2 rounded-xl border flex justify-between items-center"><span>${d.title} (${d.exam||'All'} • ${(d.questions||[]).length} Qs)</span><div class="flex gap-2 shrink-0"><button onclick="admEditTest('${id}')" class="text-[#2740a8] font-bold">Edit</button><button onclick="admDel('tests','${id}')" class="text-red-600 font-bold">Del</button></div></div>`);
  bind('users','adm-list-users',(id,d) => `<div class="p-2 border rounded-xl flex justify-between items-center"><div><b>${d.name}</b> (${d.phone||''})<br><span class="text-slate-500">${d.email}</span></div><button onclick="admGrantBatch('${id}')" class="bg-emerald-600 text-white px-2 py-1 rounded font-bold">+ Batch</button></div>`);
  bind('vacancies','adm-list-vacancies',(id,d) => `<div class="p-2 border rounded flex justify-between"><span>${d.title}</span><div class="flex gap-2"><button onclick="admEditVacancy('${id}')" class="text-[#2740a8] font-bold">Edit</button><button onclick="admDel('vacancies','${id}')" class="text-red-600 font-bold">X</button></div></div>`);
  bind('announcements','adm-list-announcements',(id,d) => `<div class="p-2 border rounded flex justify-between"><span>${d.msg}</span><div class="flex gap-2"><button onclick="admEditAlert('${id}')" class="text-[#2740a8] font-bold">Edit</button><button onclick="admDel('announcements','${id}')" class="text-red-600 font-bold">X</button></div></div>`);
  bind('doubts','adm-list-doubts',(id,d) => `<div class="p-2 border rounded-xl space-y-1"><div><b>${d.userName}:</b> ${d.question}</div>${d.reply?`<p class="text-emerald-700">${d.reply}</p>`:`<div class="flex gap-1.5"><button onclick="admReplyDoubt('${id}')" class="bg-violet-600 text-white px-2 py-0.5 rounded font-bold">Reply</button><button onclick='admAiDraftDoubt("${id}", ${JSON.stringify(d.question||"")})' class="bg-indigo-600 text-white px-2 py-0.5 rounded font-bold">✨ AI Draft</button></div>`}</div>`);
}

function switchTabRaw(t) { currentMainTab = t; ['home','batches','tests','profile'].forEach(x => $(`tab-${x}`).classList.add('hidden')); $(`tab-${t}`).classList.remove('hidden'); document.querySelectorAll('.nav-btn').forEach(b => b.className = `nav-btn flex flex-col items-center gap-0.5 ${b.dataset.tab===t?'text-[#2740a8] font-bold':'text-slate-400'}`); $('main-scroll').scrollTop = 0; }
function switchTab(t) { switchTabRaw(t); }
function openModal(id) { $(id).classList.remove('hidden'); lucide.createIcons(); }
function closeModal(id) { if (id === 'quizModal') clearInterval(quizTimerInterval); $(id).classList.add('hidden'); }
switchTabRaw('home'); lucide.createIcons();

// ==================== IN-APP UPDATE POPUP & ADMIN VERSION CONTROL ====================
(function initAppUpdater() {
  const DEFAULT_APK_URL = "https://github.com/suresh978464-max/SSC-Mind-Map/releases/download/latest-apk/SSC-MIND-MAP.apk";
  const verMatch = navigator.userAgent.match(/SSCMindMapVer\/(\d+)/);
  const CURRENT_APK_VER = verMatch ? Number(verMatch[1]) : 0;

  document.body.insertAdjacentHTML('beforeend', `
    <div id="updateModal" class="hidden fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-5">
      <div class="bg-white w-full max-w-sm rounded-3xl p-6 text-center space-y-4 shadow-2xl">
        <div class="w-16 h-16 mx-auto rounded-2xl bg-indigo-50 text-[#2740a8] flex items-center justify-center text-3xl shadow-sm">🚀</div>
        <h3 class="font-extrabold text-lg text-slate-900">New App Update Available!</h3>
        <p id="upd-msg" class="text-xs text-slate-600 leading-relaxed">SSC MIND MAP ka naya version aa gaya hai. Naye features aur fast speed ke liye update karein.</p>
        <button id="upd-btn-now" class="w-full bg-[#3b5bdb] text-white py-3 rounded-xl text-sm font-bold shadow-md">Update Now</button>
        <button id="upd-btn-later" onclick="$('updateModal').classList.add('hidden')" class="w-full text-xs font-bold text-slate-400 py-1">Later</button>
      </div>
    </div>
  `);

  const paySec = $('adm-sec-payments');
  if (paySec) {
    paySec.insertAdjacentHTML('afterbegin', `
      <div class="bg-white p-3.5 rounded-2xl border-2 border-indigo-200 space-y-2">
        <h4 class="font-bold text-xs text-[#2740a8]">🚀 App Update Control (Send Update Popup to Students)</h4>
        <div class="grid grid-cols-2 gap-2">
          <input id="adm-cfg-ver" type="number" placeholder="Latest Version (e.g. 6)" class="border rounded-xl p-2 text-xs">
          <select id="adm-cfg-force" class="border rounded-xl p-2 text-xs">
            <option value="false">Force Update: No</option>
            <option value="true">Force Update: Yes</option>
          </select>
        </div>
        <input id="adm-cfg-apk" type="url" placeholder="Direct APK Download Link" class="w-full border rounded-xl p-2 text-xs">
        <div class="grid grid-cols-2 gap-2">
          <button onclick="admSaveUpdateCfg()" class="bg-[#2740a8] text-white py-2 rounded-xl text-xs font-bold">Push Update Alert</button>
          <button onclick="admDisableUpdatePopup()" class="bg-slate-200 text-slate-800 py-2 rounded-xl text-xs font-bold">Turn OFF Popup</button>
        </div>
      </div>
    `);
  }

  window.admSaveUpdateCfg = async function() {
    try {
      await db.collection('app_config').doc('main').set({
        latestApkVer: parseInt($('adm-cfg-ver').value) || 6,
        forceUpdate: $('adm-cfg-force').value === 'true',
        apkUrl: V('adm-cfg-apk') || DEFAULT_APK_URL
      }, { merge: true });
      alert("✅ Update Settings Saved!");
    } catch (e) { alert("❌ " + e.message); }
  };

  window.admDisableUpdatePopup = async function() {
    try {
      await db.collection('app_config').doc('main').set({ latestApkVer: 0, forceUpdate: false }, { merge: true });
      alert("✅ Update Popup Sabhi Phones Se Hat Gaya!");
    } catch (e) { alert("❌ " + e.message); }
  };

  db.collection('app_config').doc('main').onSnapshot(d => {
    const cfg = d.exists ? d.data() : {};
    const latest = Number(cfg.latestApkVer || 0);
    const apkUrl = cfg.apkUrl || DEFAULT_APK_URL;
    if ($('adm-cfg-ver')) $('adm-cfg-ver').value = latest || 6;
    if ($('adm-cfg-apk')) $('adm-cfg-apk').value = apkUrl;
    if ($('adm-cfg-force')) $('adm-cfg-force').value = String(!!cfg.forceUpdate);

    if (CURRENT_APK_VER > 0 && latest > CURRENT_APK_VER) {
      $('upd-msg').innerText = `SSC MIND MAP Version ${latest}.0 aa gaya hai! Naye features ke liye abhi Update karein.`;
      $('upd-btn-now').onclick = () => openExternalUrl(apkUrl);
      $('upd-btn-later').classList.toggle('hidden', !!cfg.forceUpdate);
      $('updateModal').classList.remove('hidden');
    } else {
      $('updateModal').classList.add('hidden');
    }
  }, () => {});
})();

// ==================== AI SUPERPOWERS (100 HARD MCQs + FOLDER COMMAND CENTER) ====================
(function initAiFeatures() {
  const admScroll = $('adm-scroll');
  if (admScroll) {
    admScroll.insertAdjacentHTML('afterbegin', `
      <div class="bg-gradient-to-r from-[#1a2e8a] to-[#3b5bdb] text-white p-3.5 rounded-2xl shadow-md space-y-2">
        <div class="flex items-center justify-between">
          <p class="font-extrabold text-xs">🤖 AI Folder Command Center (Direct Edit / Upload)</p>
          <span class="text-[9px] bg-white/20 px-2 py-0.5 rounded-full">Live Control</span>
        </div>
        <textarea id="adm-ai-cmd" rows="2" placeholder="Command dein (e.g. 'Delhi Police batch ka price 99 karo', 'Polity ke 25 hard MCQ bana kar SSC CGL Free Weekly Test dalo', 'Alert bhejo...')" class="w-full text-slate-900 rounded-xl p-2 text-xs"></textarea>
        <button id="adm-ai-cmd-btn" onclick="admRunAiCmd()" class="w-full bg-orange-500 hover:bg-orange-600 text-white py-2 rounded-xl text-xs font-bold shadow">⚡ Run AI Command</button>
      </div>
    `);
  }

  const testCard = $('adm-sec-tests') ? $('adm-sec-tests').firstElementChild : null;
  if (testCard) {
    testCard.insertAdjacentHTML('afterbegin', `
      <div class="bg-gradient-to-r from-indigo-50 to-purple-50 border-2 border-indigo-200 p-3 rounded-xl space-y-2 mb-2">
        <p class="font-extrabold text-xs text-indigo-900">✨ Deep AI Quiz Generator (Up to 100 Hard MCQs)</p>
        <input id="adm-ai-topic" type="text" placeholder="Topic likhein (e.g. Indian Polity Articles, Modern History)" class="w-full bg-white border rounded-lg p-2 text-xs">
        <div class="grid grid-cols-3 gap-1.5">
          <select id="adm-ai-qcnt" class="bg-white border rounded-lg p-2 text-xs font-semibold">
            <option value="10">10 Qs</option>
            <option value="25" selected>25 Qs</option>
            <option value="50">50 Qs</option>
            <option value="100">100 Qs</option>
          </select>
          <select id="adm-ai-diff" class="bg-white border rounded-lg p-2 text-xs font-semibold">
            <option value="Hard">Hard (Tier-2)</option>
            <option value="Extreme">Extreme Hard</option>
            <option value="Moderate">Moderate PYQ</option>
          </select>
          <select id="adm-ai-lang" class="bg-white border rounded-lg p-2 text-xs font-semibold">
            <option value="English">English</option>
            <option value="Hindi">Hindi</option>
            <option value="Bilingual">Bilingual</option>
          </select>
        </div>
        <input id="adm-ai-focus" type="text" placeholder="Deep Focus (Optional: e.g. Statement-based, Chronology, PYQ)" class="w-full bg-white border rounded-lg p-2 text-xs">
        <button id="adm-ai-qbtn" onclick="admAiGenQuiz()" class="w-full bg-gradient-to-r from-[#3b5bdb] to-purple-600 text-white py-2.5 rounded-lg text-xs font-bold shadow">✨ Generate Deep MCQs with AI</button>
      </div>
    `);
  }

  const bDesc = $('adm-b-desc');
  if (bDesc) bDesc.insertAdjacentHTML('beforebegin', `<button id="adm-b-ai-btn" onclick="admAiBatchDesc()" class="w-full bg-indigo-50 border border-indigo-200 text-indigo-800 py-1.5 rounded-xl text-[11px] font-bold">✨ AI se Course Description Likhwao</button>`);
  const aMsg = $('adm-a-msg');
  if (aMsg) aMsg.insertAdjacentHTML('beforebegin', `<button id="adm-a-ai-btn" onclick="admAiAlertMsg()" class="w-full bg-indigo-50 border border-indigo-200 text-indigo-800 py-1.5 rounded-xl text-[11px] font-bold">✨ AI se Alert Message Likhwao</button>`);

  const dIn = $('doubt-input');
  if (dIn) {
    dIn.insertAdjacentHTML('afterend', `
      <button id="ai-doubt-btn" onclick="askAiDoubt()" class="w-full bg-gradient-to-r from-purple-600 to-indigo-600 text-white py-2.5 rounded-xl text-xs font-bold shadow">🤖 Ask AI Tutor (2 Sec Solution)</button>
      <div id="ai-doubt-ans" class="hidden bg-indigo-50 border border-indigo-200 rounded-xl p-3 text-xs text-slate-800 whitespace-pre-line max-h-56 overflow-y-auto"></div>
    `);
  }

  const greet = $('home-greeting-name');
  if (greet) {
    greet.outerHTML = `<div class="flex items-center justify-between px-0.5"><h2 class="font-extrabold text-base" id="home-greeting-name">${greet.innerText}</h2><button onclick="openPushModal('aiNotesModal')" class="bg-gradient-to-r from-[#3b5bdb] to-purple-600 text-white text-[11px] font-bold px-3 py-1.5 rounded-full shadow flex items-center gap-1">✨ AI Notes</button></div>`;
  }
  document.body.insertAdjacentHTML('beforeend', `
    <div id="aiNotesModal" class="hidden fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div class="bg-white w-full rounded-2xl p-5 space-y-3 max-h-[85%] overflow-y-auto">
        <div class="flex justify-between items-center"><h3 class="font-bold text-base text-[#2740a8]">✨ AI Instant Revision Notes</h3><button onclick="goBack()" class="p-1 bg-slate-100 rounded-full"><i data-lucide="x" class="w-4 h-4"></i></button></div>
        <input id="ai-note-topic" type="text" placeholder="Topic likhein (e.g. 1857 Revolt, Vitamins, Trigonometry)" class="w-full border rounded-xl p-2.5 text-xs">
        <select id="ai-note-lang" class="w-full border rounded-xl p-2.5 text-xs"><option value="Hindi + English (Hinglish)">Hinglish (Easy)</option><option value="Hindi">Shuddh Hindi</option><option value="English">English</option></select>
        <button id="ai-note-btn" onclick="genAiNotes()" class="w-full bg-gradient-to-r from-[#3b5bdb] to-purple-600 text-white py-2.5 rounded-xl text-xs font-bold shadow">✨ Generate Mind Map Points</button>
        <div id="ai-note-out" class="hidden bg-slate-50 border rounded-xl p-3 text-xs text-slate-800 whitespace-pre-line leading-relaxed"></div>
      </div>
    </div>
  `);

  async function generateDeepMcqsBatch(topic, totalCount, diff, lang, focus, onProg) {
    const chunkSize = 20;
    let collected = [];
    const diffRule = diff === 'Extreme'
      ? "Extreme Hard UPSC/SSC CGL Tier-2 depth: multi-statement ('Which of the following statements are correct?'), assertion-reason, chronology, exact constitutional clauses/articles, tricky numericals."
      : (diff === 'Hard'
        ? "Hard SSC CGL Tier-2 / CPO level: deep conceptual, multi-fact, non-obvious options, analytical questions (avoid trivial one-liners)."
        : "Standard SSC CHSL / GD / Delhi Police PYQ level.");
    while (collected.length < totalCount) {
      const need = Math.min(chunkSize, totalCount - collected.length);
      if (onProg) onProg(collected.length, totalCount);
      const avoid = collected.slice(-6).map(x => x.q_en.slice(0, 45)).join(" | ");
      const prompt = `Generate exactly ${need} unique ${diffRule} MCQs on "${topic}" in ${lang}.${focus ? ' Focus: ' + focus + '.' : ''}${avoid ? ' Do NOT repeat: ' + avoid : ''} Output ONLY valid JSON array, no markdown: [{"q_en":"...","opts_en":["A","B","C","D"],"ans":0}] where ans is 0-3.`;
      const txt = await askGemini(prompt);
      const m = txt.match(/\[[\s\S]*\]/);
      if (!m) break;
      const arr = JSON.parse(m[0]);
      const valid = arr.map(it => ({
        q_en: String(it.q_en || it.q || '').trim(),
        opts_en: (it.opts_en || it.options || [it.a, it.b, it.c, it.d]).slice(0, 4).map(String),
        ans: Math.min(3, Math.max(0, parseInt(it.ans ?? 0) || 0))
      })).filter(x => x.q_en && x.opts_en.length === 4);
      if (!valid.length) break;
      collected = collected.concat(valid);
    }
    return collected.slice(0, totalCount);
  }

  window.admAiGenQuiz = async function() {
    const topic = V('adm-ai-topic') || V('adm-t-title'), cnt = parseInt($('adm-ai-qcnt').value) || 25, diff = $('adm-ai-diff').value, lang = $('adm-ai-lang').value, focus = V('adm-ai-focus');
    if (!topic) return alert("Pehle Topic ya Test Title likhein!");
    const b = $('adm-ai-qbtn'); b.disabled = true;
    try {
      const qs = await generateDeepMcqsBatch(topic, cnt, diff, lang, focus, (done, tot) => {
        b.innerText = `Deep AI Generating: ${done}/${tot}...`;
      });
      if (!qs.length) throw new Error("Questions generate nahi ho paye, dubara try karein!");
      admTempQs = admTempQs.concat(qs);
      if (!V('adm-t-title')) $('adm-t-title').value = `${topic} (${diff})`;
      renderAdmQPreview();
      alert(`✅ ${qs.length} Deep ${diff} MCQs Load Ho Gaye! Niche check karke Publish Quiz dabayein.`);
    } catch (e) { alert("❌ " + e.message); }
    finally { b.disabled = false; b.innerText = "✨ Generate Deep MCQs with AI"; }
  };

  window.admRunAiCmd = async function() {
    const cmd = V('adm-ai-cmd');
    if (!cmd) return alert("AI ko koi command likhein!");
    const b = $('adm-ai-cmd-btn'); b.disabled = true; b.innerText = "AI samajh raha hai...";
    try {
      const ctx = {
        batches: liveBatches.map(x => ({id:x.id, title:x.title, price:x.price, exam:x.exam, coupon:x.couponCode||''})),
        tests: liveTests.slice(0, 15).map(x => ({id:x.id, title:x.title, tag:x.tag, exam:x.exam})),
        freePdfs: liveFreePdfs.slice(0, 15).map(x => ({id:x.id, title:x.title, subject:x.subject})),
        vacancies: liveVacancies.slice(0, 10).map(x => ({id:x.id, title:x.title}))
      };
      const prompt = `You are Admin Assistant for SSC MIND MAP. Current folders JSON: ${JSON.stringify(ctx).slice(0, 1800)}. Admin Command: "${cmd}". Return ONLY ONE JSON object (no markdown):
- To update a batch: {"action":"update_batch","docId":"ID","data":{"price":99,"couponCode":"DP2027","discountPrice":49,"title":"..."},"summary":"..."}
- To create a batch: {"action":"create_batch","data":{"title":"...","exam":"SSC CGL","price":199,"validity":"12 Months","desc":"...","couponCode":"","discountPrice":null},"summary":"..."}
- To create & publish AI MCQ test into a folder: {"action":"create_test","topic":"...","count":20,"diff":"Hard","lang":"English","title":"...","tag":"Free Weekly Test","exam":"SSC CGL","batchId":"FREE","mins":30,"summary":"..."}
- To send notification/alert: {"action":"add_alert","data":{"tag":"UPDATE","msg":"..."},"summary":"..."}
- To post vacancy: {"action":"add_vacancy","data":{"title":"...","details":"...","url":""},"summary":"..."}
- To add free PDF link: {"action":"add_free_pdf","data":{"title":"...","category":"free_pdf","subject":"History","url":"...","hasEmbeddedPdf":false},"summary":"..."}
- To delete an item: {"action":"delete_doc","col":"batches|tests|free_pdfs|vacancies|announcements|classes","docId":"ID","summary":"..."}`;

      const txt = await askGemini(prompt);
      const m = txt.match(/\{[\s\S]*\}/);
      if (!m) throw new Error("AI command samajh nahi paya, thoda clear likhein!");
      const plan = JSON.parse(m[0]);
      if (!confirm(`🤖 AI Plan:\n${plan.summary || plan.action}\n\nApply karein?`)) return;

      if (plan.action === 'update_batch' && plan.docId) {
        await db.collection('batches').doc(plan.docId).update(plan.data || {});
        alert("✅ Batch Folder Updated!");
      } else if (plan.action === 'create_batch') {
        await db.collection('batches').add({ ...(plan.data || {}), createdAt: Date.now() });
        alert("✅ New Batch Created!");
      } else if (plan.action === 'create_test') {
        const cnt = Math.min(100, parseInt(plan.count) || 20);
        const qs = await generateDeepMcqsBatch(plan.topic || plan.title, cnt, plan.diff || 'Hard', plan.lang || 'English', '', (done, tot) => {
          b.innerText = `Creating Test: ${done}/${tot} Qs...`;
        });
        if (!qs.length) throw new Error("Questions generate nahi hue!");
        await db.collection('tests').add({
          title: plan.title || plan.topic, tag: plan.tag || 'Free Weekly Test',
          exam: plan.exam || 'All', mins: parseInt(plan.mins) || Math.max(10, cnt),
          batchId: plan.batchId || 'FREE', questions: qs, createdAt: Date.now()
        });
        await autoNotify("NEW TEST", `${plan.title || plan.topic} (${qs.length} Qs) added!`);
        alert(`✅ ${qs.length} Hard MCQs Test Folder Mein Publish Ho Gaya!`);
      } else if (plan.action === 'add_alert') {
        await db.collection('announcements').add({ ...(plan.data || {}), createdAt: Date.now() });
        alert("✅ Notification Sent!");
      } else if (plan.action === 'add_vacancy') {
        await db.collection('vacancies').add({ ...(plan.data || {}), createdAt: Date.now() });
        alert("✅ Vacancy Posted!");
      } else if (plan.action === 'add_free_pdf') {
        await db.collection('free_pdfs').add({ ...(plan.data || {}), createdAt: Date.now() });
        alert("✅ Free PDF Added!");
      } else if (plan.action === 'delete_doc' && plan.col && plan.docId) {
        await db.collection(plan.col).doc(plan.docId).delete();
        alert("✅ Deleted from Folder!");
      } else {
        throw new Error("Unsupported action!");
      }
      $('adm-ai-cmd').value = '';
    } catch (e) { alert("❌ " + e.message); }
    finally { b.disabled = false; b.innerText = "⚡ Run AI Command"; }
  };

  window.admAiBatchDesc = async function() {
    const title = V('adm-b-title') || "SSC Target Batch", exam = $('adm-b-exam').value, price = V('adm-b-price') || "199";
    const b = $('adm-b-ai-btn'); b.disabled = true; b.innerText = "Likha ja raha hai...";
    try {
      const txt = await askGemini(`Write a short, attractive 4-bullet Hinglish course description for SSC coaching app "SSC MIND MAP" for batch "${title}" (${exam}, Price Rs ${price}) mentioning Live/Recorded classes, PDF notes, Mind Maps & Mock tests.`);
      $('adm-b-desc').value = txt;
    } catch (e) { alert("❌ " + e.message); }
    finally { b.disabled = false; b.innerText = "✨ AI se Course Description Likhwao"; }
  };

  window.admAiAlertMsg = async function() {
    const tag = V('adm-a-title') || "NEW BATCH", b = $('adm-a-ai-btn'); b.disabled = true; b.innerText = "Likha ja raha hai...";
    try {
      const txt = await askGemini(`Write 1 short exciting 1-line Hinglish notification message for SSC students for alert tag "${tag}" in app "SSC MIND MAP".`);
      $('adm-a-msg').value = txt.replace(/^["']|["']$/g, '');
    } catch (e) { alert("❌ " + e.message); }
    finally { b.disabled = false; b.innerText = "✨ AI se Alert Message Likhwao"; }
  };

  window.admAiDraftDoubt = async function(id, question) {
    try {
      const reply = await askGemini(`You are an expert SSC exam teacher. Give a short, clear solution in simple Hinglish for this student doubt: "${question}"`);
      const edited = prompt("AI Suggested Reply (Edit karke OK dabayein):", reply);
      if (edited) await db.collection('doubts').doc(id).update({ reply: edited, status: 'resolved' });
    } catch (e) { alert("❌ " + e.message); }
  };

  window.askAiDoubt = async function() {
    const q = V('doubt-input'), sub = $('doubt-subject').value;
    if (!q) return alert("Pehle apna sawaal likhein!");
    const b = $('ai-doubt-btn'), out = $('ai-doubt-ans');
    b.disabled = true; b.innerText = "AI solve kar raha hai...";
    out.classList.remove('hidden'); out.innerText = "Soch raha hoon... ⏳";
    try {
      const txt = await askGemini(`You are an expert SSC exam tutor for ${sub}. Solve this student question step-by-step in simple Hinglish with a shortcut trick if helpful:\n\n${q}`);
      out.innerText = txt;
    } catch (e) { out.innerText = "❌ Error: " + e.message; }
    finally { b.disabled = false; b.innerText = "🤖 Ask AI Tutor (2 Sec Solution)"; }
  };

  window.genAiNotes = async function() {
    const topic = V('ai-note-topic'), lang = $('ai-note-lang').value;
    if (!topic) return alert("Topic ka naam likhein!");
    const b = $('ai-note-btn'), out = $('ai-note-out');
    b.disabled = true; b.innerText = "Notes ban rahe hain...";
    out.classList.remove('hidden'); out.innerText = "Generating crisp Mind Map points... ⏳";
    try {
      const txt = await askGemini(`Create a 10-point high-yield SSC exam Mind Map revision summary on "${topic}" in ${lang}. Use short bullet points and exam-important dates/facts/formulas.`);
      out.innerText = txt;
    } catch (e) { out.innerText = "❌ Error: " + e.message; }
    finally { b.disabled = false; b.innerText = "✨ Generate Mind Map Points"; }
  };

  window.explainQuizMistakes = async function() {
    if (!lastWrongQs.length) return;
    const b = $('ai-coach-btn'), out = $('ai-coach-out');
    b.disabled = true; b.innerText = "AI analyze kar raha hai...";
    out.classList.remove('hidden'); out.innerText = "Aapki mistakes check ho rahi hain... ⏳";
    try {
      const sample = lastWrongQs.slice(0, 5).map((q, i) => `${i+1}. ${q.q_en.slice(0,110)} (Ans: ${(q.opts_en||[])[Number(q.ans)]||''})`).join('\n');
      const txt = await askGemini(`A student missed these SSC quiz questions:\n${sample}\nExplain each briefly in simple Hinglish and give 2 quick revision tips.`);
      out.innerText = txt;
    } catch (e) { out.innerText = "❌ Error: " + e.message; }
    finally { b.disabled = false; b.innerText = "🤖 AI Weak-Topic Coach (Explain Mistakes)"; }
  };
})();
