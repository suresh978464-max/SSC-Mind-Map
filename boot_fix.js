(function() {
  const cachedName = localStorage.getItem('ssc_user_name');
  if (cachedName && document.getElementById('home-greeting-name')) {
    document.getElementById('home-greeting-name').innerText = 'Hello, ' + cachedName;
  }

  if (typeof auth !== 'undefined') {
    auth.onAuthStateChanged(function(u) {
      if (u) {
        localStorage.setItem('ssc_logged_in', '1');
        document.documentElement.classList.add('ssc-authed');
        if (typeof db !== 'undefined') {
          db.collection('users').doc(u.uid).get().then(function(d) {
            if (d.exists && d.data().name) localStorage.setItem('ssc_user_name', d.data().name);
          }).catch(function(){});
        }
      } else {
        localStorage.removeItem('ssc_logged_in');
        localStorage.removeItem('ssc_user_name');
        document.documentElement.classList.remove('ssc-authed');
      }
    });
  }
})();
