(function() {
  const POLICIES = {
    contact: {
      title: "Contact Us",
      body: `<p><b>Brand / Platform:</b> SSC MIND MAP (Online Competitive Exam Coaching)</p>
        <p><b>Owner / Legal Name:</b> Suresh Choudhary</p>
        <p><b>Support Email:</b> <a href="mailto:suresh978464@gmail.com" class="text-[#3b5bdb] font-bold underline">suresh978464@gmail.com</a></p>
        <p><b>Address:</b> Rajasthan, India</p>
        <p><b>Website:</b> https://suresh978464-max.github.io/SSC-Mind-Map/</p>
        <p><b>Support Timings:</b> Monday to Saturday, 9:00 AM – 7:00 PM IST</p>
        <p class="pt-1 text-slate-500">For any course access, payment, or technical query, please email us with your registered email address and Razorpay Payment ID.</p>`
    },
    terms: {
      title: "Terms & Conditions",
      body: `<p>Welcome to <b>SSC MIND MAP</b>. By accessing or purchasing any course, test series, or PDF study material on our platform, you agree to the following terms:</p>
        <ul class="list-disc pl-4 space-y-1.5">
          <li>All video lectures, PDF notes, books, and online mock tests are digital educational resources intended for personal exam preparation (SSC CGL, CHSL, GD, Delhi Police, MTS, Railway).</li>
          <li>Each account is strictly for single-student use. Sharing credentials, redistributing PDFs, or recording/reselling content is strictly prohibited and may lead to account termination.</li>
          <li>All prices are displayed clearly in Indian Rupees (INR ₹) prior to checkout.</li>
          <li>Course validity is mentioned on each batch/series card (typically 6 to 12 months from activation).</li>
          <li>We reserve the right to update course schedules, pricing, or platform features to improve student experience.</li>
        </ul>`
    },
    privacy: {
      title: "Privacy Policy",
      body: `<p><b>SSC MIND MAP</b> respects your privacy and protects your personal data:</p>
        <ul class="list-disc pl-4 space-y-1.5">
          <li><b>Information Collected:</b> We collect your Name, Email Address, Mobile Number, State/City, and Target Exam solely to create your learning account, deliver courses, and generate exam rank/progress reports.</li>
          <li><b>Payment Security:</b> All online payments are processed securely via <b>Razorpay</b>. We do not store your credit/debit card numbers, CVV, UPI PIN, or net-banking credentials on our servers.</li>
          <li><b>Data Usage:</b> Your data is used only for login verification (OTP), order unlocking, and important exam notifications. We never sell or rent user data to third parties.</li>
          <li><b>Data Deletion:</b> You may request account or data deletion anytime by emailing <b>suresh978464@gmail.com</b>.</li>
        </ul>`
    },
    refund: {
      title: "Cancellation & Refund Policy",
      body: `<p>All products on <b>SSC MIND MAP</b> (Paid Batches, Paid Test Series, and Premium PDFs) are digital educational goods delivered instantly upon purchase:</p>
        <ul class="list-disc pl-4 space-y-1.5">
          <li><b>No Cancellation After Access:</b> Once a digital batch, test series, or PDF is unlocked in your account, the purchase cannot be cancelled or refunded.</li>
          <li><b>Duplicate / Failed Transaction Refund:</b> If an amount is deducted twice or debited without unlocking your course due to a technical error, please email <b>suresh978464@gmail.com</b> within 48 hours with your Razorpay Payment ID / UTR.</li>
          <li><b>Refund Timeline:</b> Verified duplicate/failed payment refunds will be credited back to the original payment source within <b>5–7 working days</b>.</li>
        </ul>`
    },
    shipping: {
      title: "Digital Delivery Policy",
      body: `<p><b>SSC MIND MAP</b> delivers 100% digital educational content (Online Classes, Mock Tests, and E-Books/PDFs). No physical shipping is required.</p>
        <ul class="list-disc pl-4 space-y-1.5">
          <li><b>Delivery Mode:</b> Purchased courses, test series, and PDFs are unlocked digitally inside your registered SSC MIND MAP account.</li>
          <li><b>Delivery Time:</b> Instant activation upon successful payment via Razorpay (or within 2 hours for manually verified payments).</li>
          <li><b>Support:</b> If your purchase does not appear in "My Courses" or "Paid Test Series", contact <b>suresh978464@gmail.com</b>.</li>
        </ul>`
    }
  };

  if (!document.getElementById('policyViewModal')) {
    document.body.insertAdjacentHTML('beforeend', `
      <div id="policyViewModal" class="hidden fixed inset-0 bg-black/60 z-[95] flex items-center justify-center p-4">
        <div class="bg-white w-full max-w-md rounded-2xl p-5 space-y-3 max-h-[82%] flex flex-col shadow-2xl">
          <div class="flex items-center justify-between border-b pb-2.5 shrink-0">
            <h3 id="pol-title" class="font-extrabold text-base text-[#1a2e8a]">Policy</h3>
            <button type="button" onclick="document.getElementById('policyViewModal').classList.add('hidden')" class="w-8 h-8 rounded-full bg-slate-100 text-slate-700 font-bold text-xs flex items-center justify-center">✕</button>
          </div>
          <div id="pol-body" class="flex-1 overflow-y-auto text-xs text-slate-700 leading-relaxed space-y-2.5 pr-1"></div>
          <button type="button" onclick="document.getElementById('policyViewModal').classList.add('hidden')" class="w-full bg-[#3b5bdb] text-white py-2.5 rounded-xl text-xs font-bold shrink-0">Close</button>
        </div>
      </div>`);
  }

  window.openPolicyModal = function(key) {
    const p = POLICIES[key]; if (!p) return;
    document.getElementById('pol-title').innerText = p.title;
    document.getElementById('pol-body').innerHTML = p.body;
    document.getElementById('policyViewModal').classList.remove('hidden');
  };

  const linksHtml = `
    <div id="rzp-policy-footer" class="pt-4 border-t border-slate-200 text-center space-y-1.5">
      <div class="flex flex-wrap justify-center gap-x-2.5 gap-y-1 text-[11px] font-semibold text-slate-500">
        <button type="button" onclick="openPolicyModal('contact')" class="hover:text-[#3b5bdb] underline">Contact Us</button>
        <span>•</span>
        <button type="button" onclick="openPolicyModal('terms')" class="hover:text-[#3b5bdb] underline">Terms & Conditions</button>
        <span>•</span>
        <button type="button" onclick="openPolicyModal('privacy')" class="hover:text-[#3b5bdb] underline">Privacy Policy</button>
        <span>•</span>
        <button type="button" onclick="openPolicyModal('refund')" class="hover:text-[#3b5bdb] underline">Refund Policy</button>
        <span>•</span>
        <button type="button" onclick="openPolicyModal('shipping')" class="hover:text-[#3b5bdb] underline">Delivery Policy</button>
      </div>
      <p class="text-[10px] text-slate-400">© 2026 SSC MIND MAP • Support: suresh978464@gmail.com</p>
    </div>`;

  const gateWrap = document.querySelector('#auth-gate > div');
  if (gateWrap && !document.getElementById('rzp-policy-footer')) {
    gateWrap.insertAdjacentHTML('beforeend', linksHtml);
  }

  const drawerFooter = document.querySelector('#sideDrawer .border-t');
  if (drawerFooter && !document.getElementById('drawer-policy-btn')) {
    drawerFooter.insertAdjacentHTML('afterbegin', `<button id="drawer-policy-btn" type="button" onclick="openPolicyModal('contact')" class="w-full py-2 rounded-xl bg-slate-100 text-slate-700 font-bold text-xs">📄 Policies & Contact Us</button>`);
  }
})();
