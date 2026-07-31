// ══════════════════════════════════════════════════════════════
//  FurniCraft — Login / Signup Logic (Supabase Auth)
// ══════════════════════════════════════════════════════════════

/* ─── Particles ─── */
(function () {
  const c = document.getElementById('particles');
  if (!c) return;
  for (let i = 0; i < 22; i++) {
    const p = document.createElement('div'); p.className = 'particle';
    const s = Math.random() * 6 + 2;
    p.style.cssText = `width:${s}px;height:${Math.random() > .7 ? s * 2 : s}px;
      left:${Math.random() * 100}%;
      animation-delay:${Math.random() * 18}s;
      animation-duration:${Math.random() * 14 + 16}s;
      --op:${Math.random() * .35 + .08}`;
    c.appendChild(p);
  }
})();

/* ─── Lang picker ─── */
const langBtn = document.getElementById('langBtn');
const langDrop = document.getElementById('langDrop');
if (langBtn && langDrop) {
  langBtn.addEventListener('click', e => { e.stopPropagation(); langDrop.classList.toggle('open'); });
  document.addEventListener('click', () => langDrop.classList.remove('open'));
}
function setLang(el) { if (langDrop) langDrop.classList.remove('open'); }

/* ─── Tab switch ─── */
function switchTab(tab) {
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
  if (tab === 'login') {
    document.getElementById('tabLogin').classList.add('active');
    document.getElementById('panelLogin').classList.add('active');
  } else {
    document.getElementById('tabSignup').classList.add('active');
    document.getElementById('panelSignup').classList.add('active');
  }
}

/* ─── Email validation ─── */
function isEmail(email) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()); }

function validateEmail(input, hintId) {
  const val = input.value.trim();
  const hint = document.getElementById(hintId);
  if (!val) { input.className = ''; hint.textContent = ''; hint.className = 'hint'; return false; }
  if (!isEmail(val)) {
    input.className = 'invalid'; hint.textContent = 'Enter a valid email address.';
    hint.className = 'hint error'; return false;
  }
  input.className = 'valid';
  hint.innerHTML = '<i class="fas fa-check-circle"></i> Valid Email address.';
  hint.className = 'hint success'; return true;
}

function validateName(input, hintId) {
  const hint = document.getElementById(hintId);
  if (input.value.trim().length < 2) {
    hint.textContent = 'Please enter your full name.'; hint.className = 'hint error';
  } else {
    hint.textContent = ''; hint.className = 'hint';
  }
}

/* ─── Password toggle ─── */
function togglePass(id, btn) {
  const inp = document.getElementById(id);
  const icon = btn.querySelector('i');
  inp.type = inp.type === 'password' ? 'text' : 'password';
  icon.className = inp.type === 'password' ? 'fas fa-eye' : 'fas fa-eye-slash';
}

function updatePassIndicator(inp, indId) {
  const container = document.getElementById(indId);
  const reqSpan = container.querySelector('.pass-requirement');
  const min = parseInt(reqSpan.getAttribute('data-min'));
  const len = inp.value.length;
  if (len === 0) {
    reqSpan.innerHTML = `<i class="fas fa-circle-exclamation"></i> ${len}/${min} characters (${min} more needed)`;
    reqSpan.classList.remove('met');
  } else if (len < min) {
    reqSpan.innerHTML = `<i class="fas fa-clock"></i> ${len}/${min} characters (${min - len} more needed)`;
    reqSpan.classList.remove('met');
  } else {
    reqSpan.innerHTML = `<i class="fas fa-check-circle"></i> ${len}/${min} - Requirement met`;
    reqSpan.classList.add('met');
  }
}

function checkCaps(e, indId) {
  const container = document.getElementById(indId);
  const warn = container.querySelector('.caps-warn');
  if (e.getModifierState && e.getModifierState('CapsLock')) {
    warn.style.display = 'block';
  } else {
    warn.style.display = 'none';
  }
}

/* ─── Strength meter ─── */
function checkStrength(inp) {
  const v = inp.value;
  let score = 0;
  if (v.length >= 8) score++;
  if (/[A-Z]/.test(v)) score++;
  if (/[0-9]/.test(v)) score++;
  if (/[^A-Za-z0-9]/.test(v)) score++;
  const colors = ['', '#C0392B', '#E67E22', '#F1C40F', '#27AE60'];
  const labels = ['', 'Weak', 'Fair', 'Good', 'Strong'];
  for (let i = 1; i <= 4; i++) {
    document.getElementById('seg' + i).style.background = i <= score ? colors[score] : 'rgba(122,78,45,.15)';
  }
  document.getElementById('strengthLabel').textContent = v ? labels[score] || '' : '';
  document.getElementById('strengthLabel').style.color = colors[score] || 'var(--text-muted)';
}

/* ─── Confirm match ─── */
function checkMatch() {
  const p = document.getElementById('signupPass').value;
  const c = document.getElementById('signupPassConfirm').value;
  const h = document.getElementById('matchHint');
  if (!c) { h.textContent = ''; return; }
  if (p === c) { h.innerHTML = '<i class="fas fa-check-circle"></i> Passwords match.'; h.className = 'hint success'; }
  else { h.innerHTML = '<i class="fas fa-circle-exclamation"></i> Passwords do not match.'; h.className = 'hint error'; }
}

function validateSignupForm() {
  const tosChecked = document.getElementById('tosCheck').checked;
  // ID upload & selfie are optional — only TOS required for basic signup
  document.getElementById('signupBtn').disabled = !tosChecked;
}

/* ─── Alerts ─── */
function showAlert(id, msgId, msg) { document.getElementById(id).classList.remove('hidden'); document.getElementById(msgId).textContent = ' ' + msg; }
function hideAlert(id) { document.getElementById(id).classList.add('hidden'); }

/* ─── Loading state on button ─── */
function setLoading(btnId, loading, label = '') {
  const btn = document.getElementById(btnId);
  if (!btn) return;
  btn.disabled = loading;
  btn.innerHTML = loading
    ? '<i class="fas fa-spinner fa-spin"></i> Please wait…'
    : label;
}

/* ══════════════════════════════════════════════════════════════
   LOGIN — Supabase Auth
══════════════════════════════════════════════════════════════ */
async function handleLogin() {
  const email = document.getElementById('loginEmail').value.trim();
  const pass = document.getElementById('loginPass').value;
  hideAlert('loginAlert');

  if (!isEmail(email)) { showAlert('loginAlert', 'loginAlertMsg', 'Please enter a valid email address.'); return; }
  if (pass.length < 8) { showAlert('loginAlert', 'loginAlertMsg', 'Password must be at least 8 characters.'); return; }

  setLoading('loginSubmitBtn', true);

  const { data, error } = await authSignIn({ email, password: pass });

  setLoading('loginSubmitBtn', false, '<i class="fas fa-sign-in-alt"></i> Sign In');

  if (error) {
    showAlert('loginAlert', 'loginAlertMsg', error.message || 'Invalid email or password.');
    return;
  }

  // Store display name
  const user = data.user;
  const name = user.user_metadata?.full_name || email.split('@')[0];
  localStorage.setItem('currentUserEmail', email);
  localStorage.setItem('currentUserName', name);
  sessionStorage.setItem('username', name);

  // Show success panel
  document.getElementById('tabsRow').style.display = 'none';
  document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
  const s = document.getElementById('panelSuccess');
  if (s) {
    s.classList.add('active');
    const title = document.getElementById('successTitle');
    const msg = document.getElementById('successMsg');
    if (title) title.textContent = 'Welcome Back!';
    if (msg) msg.textContent = `Good to see you, ${name.split(' ')[0]}! Redirecting to your dashboard…`;
  }
  setTimeout(() => { const pb = document.getElementById('progressBar'); if (pb) pb.style.width = '100%'; }, 50);
  setTimeout(() => { window.location.href = 'steps.html'; }, 2800);
}

/* ══════════════════════════════════════════════════════════════
   SIGNUP — Supabase Auth
══════════════════════════════════════════════════════════════ */
async function handleSignup() {
  const name = document.getElementById('signupName').value.trim();
  const email = document.getElementById('signupEmail').value.trim();
  const pass = document.getElementById('signupPass').value;
  const passC = document.getElementById('signupPassConfirm').value;
  hideAlert('signupAlert');

  if (name.length < 2) { showAlert('signupAlert', 'signupAlertMsg', 'Please enter your full name.'); return; }
  if (!isEmail(email)) { showAlert('signupAlert', 'signupAlertMsg', 'Please enter a valid email address.'); return; }
  if (pass.length < 8) { showAlert('signupAlert', 'signupAlertMsg', 'Password must be at least 8 characters.'); return; }
  if (pass !== passC) { showAlert('signupAlert', 'signupAlertMsg', 'Passwords do not match.'); return; }
  if (!document.getElementById('tosCheck').checked) { showAlert('signupAlert', 'signupAlertMsg', 'You must accept the Terms & Conditions.'); return; }

  setLoading('signupBtn', true);

  const { data: signupData, error: signupError } = await authSignUp({ email, password: pass, fullName: name });

  if (signupError) {
    setLoading('signupBtn', false, '<i class="fas fa-user-plus"></i> Create Account');
    showAlert('signupAlert', 'signupAlertMsg', signupError.message || 'Signup failed. Please try again.');
    return;
  }

  // Auto sign-in immediately after signup (no email verification)
  const { data, error } = await authSignIn({ email, password: pass });

  setLoading('signupBtn', false, '<i class="fas fa-user-plus"></i> Create Account');

  if (error) {
    showAlert('signupAlert', 'signupAlertMsg', error.message || 'Account created but login failed. Please sign in manually.');
    return;
  }

  const user = data.user;
  const displayName = user?.user_metadata?.full_name || name;
  localStorage.setItem('currentUserEmail', email);
  localStorage.setItem('currentUserName', displayName);
  sessionStorage.setItem('username', displayName);

  // Show success panel and redirect
  document.getElementById('tabsRow').style.display = 'none';
  document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
  const s = document.getElementById('panelSuccess');
  if (s) {
    s.classList.add('active');
    const title = document.getElementById('successTitle');
    const msg = document.getElementById('successMsg');
    if (title) title.textContent = 'Account Created!';
    if (msg) msg.textContent = `Welcome aboard, ${displayName.split(' ')[0]}! Redirecting you now…`;
  }
  setTimeout(() => { const pb = document.getElementById('progressBar'); if (pb) pb.style.width = '100%'; }, 50);
  setTimeout(() => { window.location.href = 'steps.html'; }, 2000);
}

/* ─── Forgot password ─── */
async function showForgot(e) {
  e.preventDefault();
  const email = document.getElementById('loginEmail').value.trim();
  if (!isEmail(email)) { showAlert('loginAlert', 'loginAlertMsg', 'Enter your email address above first.'); return; }

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: window.location.origin + '/login.html'
  });

  if (error) { showAlert('loginAlert', 'loginAlertMsg', error.message); return; }
  showAlert('loginAlert', 'loginAlertMsg', `Password reset email sent to ${email}. Check your inbox.`);
  document.getElementById('loginAlert').className = 'alert alert-info';
}

/* ─── Back to login ─── */
function backToForm() {
  document.getElementById('tabsRow').style.display = 'flex';
  document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
  document.getElementById('tabLogin').classList.add('active');
  document.getElementById('panelLogin').classList.add('active');
}

/* ─── Terms modal ─── */
const openTos = document.getElementById('openTos');
const openPrivacy = document.getElementById('openPrivacy');
const tosOverlay = document.getElementById('tosOverlay');

if (openTos && tosOverlay) openTos.addEventListener('click', e => { e.preventDefault(); tosOverlay.classList.add('open'); });
if (openPrivacy && tosOverlay) openPrivacy.addEventListener('click', e => { e.preventDefault(); tosOverlay.classList.add('open'); });
function closeTos() { if (tosOverlay) tosOverlay.classList.remove('open'); }
function acceptTos() {
  const tosCheck = document.getElementById('tosCheck');
  if (tosCheck) { tosCheck.checked = true; }
  validateSignupForm();
  closeTos();
}
if (tosOverlay) tosOverlay.addEventListener('click', e => { if (e.target === tosOverlay) closeTos(); });

/* ─── Check if already logged in ─── */
(async () => {
  const session = await getSession();
  if (session) {
    window.location.href = 'main.html';
  }
})();
