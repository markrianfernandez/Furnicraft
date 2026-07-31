/* ─── Particles ─── */
(function(){
  const c = document.getElementById('particles');
  if (!c) return;
  for(let i=0;i<22;i++){
    const p=document.createElement('div'); p.className='particle';
    const s=Math.random()*6+2;
    p.style.cssText=`width:${s}px;height:${Math.random()>.7?s*2:s}px;
      left:${Math.random()*100}%;
      animation-delay:${Math.random()*18}s;
      animation-duration:${Math.random()*14+16}s;
      --op:${Math.random()*.35+.08}`;
    c.appendChild(p);
  }
})();

/* ─── Lang picker ─── */
const langBtn=document.getElementById('langBtn');
const langDrop=document.getElementById('langDrop');
if (langBtn && langDrop) {
  langBtn.addEventListener('click',e=>{e.stopPropagation();langDrop.classList.toggle('open');});
  document.addEventListener('click',()=>langDrop.classList.remove('open'));
}
function setLang(el){ if (langDrop) langDrop.classList.remove('open'); }

/* ─── Tab switch ─── */
function switchTab(tab){
  document.querySelectorAll('.tab').forEach(t=>t.classList.remove('active'));
  document.querySelectorAll('.panel').forEach(p=>p.classList.remove('active'));
  if(tab==='login'){
    document.getElementById('tabLogin').classList.add('active');
    document.getElementById('panelLogin').classList.add('active');
  } else {
    document.getElementById('tabSignup').classList.add('active');
    document.getElementById('panelSignup').classList.add('active');
  }
}

/* ─── Email validation ─── */
function isEmail(email){ return /^[a-zA-Z0-9._%+\-]+@gmail\.com$/i.test(email.trim()); }

function validateEmail(input, hintId){
  const val = input.value.trim();
  const hint = document.getElementById(hintId);
  if(!val){ input.className=''; hint.textContent=''; hint.className='hint'; return false; }
  if(!val.includes('@')){
    input.className='invalid'; hint.textContent='Enter a complete email address.';
    hint.className='hint error'; return false;
  }
  if(!val.toLowerCase().endsWith('@gmail.com')){
    input.className='invalid';
    hint.innerHTML='<i class="fas fa-circle-exclamation"></i> Only @gmail.com addresses are allowed.';
    hint.className='hint error'; return false;
  }
  input.className='valid';
  hint.innerHTML='<i class="fas fa-check-circle"></i> Valid Email address.';
  hint.className='hint success'; return true;
}

function validateName(input, hintId){
  const hint = document.getElementById(hintId);
  if(input.value.trim().length < 2){
    hint.textContent='Please enter your full name.'; hint.className='hint error';
  } else {
    hint.textContent=''; hint.className='hint';
  }
}

/* ─── Password toggle ─── */
function togglePass(id, btn){
  const inp=document.getElementById(id);
  const icon=btn.querySelector('i');
  inp.type=inp.type==='password'?'text':'password';
  icon.className=inp.type==='password'?'fas fa-eye':'fas fa-eye-slash';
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
function checkStrength(inp){
  const v=inp.value;
  let score=0;
  if(v.length>=8) score++;
  if(/[A-Z]/.test(v)) score++;
  if(/[0-9]/.test(v)) score++;
  if(/[^A-Za-z0-9]/.test(v)) score++;
  const colors=['','#C0392B','#E67E22','#F1C40F','#27AE60'];
  const labels=['','Weak','Fair','Good','Strong'];
  for(let i=1;i<=4;i++){
    document.getElementById('seg'+i).style.background=i<=score?colors[score]:'rgba(122,78,45,.15)';
  }
  document.getElementById('strengthLabel').textContent=v?labels[score]||'':'';
  document.getElementById('strengthLabel').style.color=colors[score]||'var(--text-muted)';
}

/* ─── Confirm match ─── */
function checkMatch(){
  const p=document.getElementById('signupPass').value;
  const c=document.getElementById('signupPassConfirm').value;
  const h=document.getElementById('matchHint');
  if(!c){h.textContent='';return;}
  if(p===c){h.innerHTML='<i class="fas fa-check-circle"></i> Passwords match.';h.className='hint success';}
  else{h.innerHTML='<i class="fas fa-circle-exclamation"></i> Passwords do not match.';h.className='hint error';}
}

/* ─── Verification Validation ─── */
let faceStream = null;
let selfieCaptured = false;

async function startCamera() {
  const pre = document.getElementById('facePreCapture');
  const active = document.getElementById('faceCameraActive');
  const post = document.getElementById('facePostCapture');
  const error = document.getElementById('faceErrorCapture');
  const scan = document.getElementById('faceScanning');
  const video = document.getElementById('faceVideo');

  try {
    faceStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
    video.srcObject = faceStream;
    pre.style.display = 'none';
    if(post) post.style.display = 'none';
    if(error) error.style.display = 'none';
    if(scan) scan.style.display = 'none';
    active.style.display = 'flex';
  } catch (err) {
    alert("Camera access denied or unavailable. Please check your permissions.");
    console.error(err);
  }
}

function stopCamera() {
  if (faceStream) {
    faceStream.getTracks().forEach(track => track.stop());
    faceStream = null;
  }
  document.getElementById('faceCameraActive').style.display = 'none';
  if(!selfieCaptured) document.getElementById('facePreCapture').style.display = 'flex';
}

function captureSelfie() {
  const video = document.getElementById('faceVideo');
  const canvas = document.getElementById('faceCanvas');
  
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  canvas.getContext('2d').drawImage(video, 0, 0);
  
  // Start AI Scanning Simulation
  document.getElementById('faceCameraActive').style.display = 'none';
  document.getElementById('faceScanning').style.display = 'flex';
  
  if (faceStream) {
    faceStream.getTracks().forEach(track => track.stop());
    faceStream = null;
  }
  
  setTimeout(() => {
      document.getElementById('faceScanning').style.display = 'none';
      
      // Simulate 30% chance of AI failure, 70% success
      const isSuccess = Math.random() > 0.3;
      
      if (isSuccess) {
          selfieCaptured = true;
          document.getElementById('facePostCapture').style.display = 'flex';
      } else {
          selfieCaptured = false;
          document.getElementById('faceErrorCapture').style.display = 'flex';
      }
      validateSignupForm();
  }, 2500); // 2.5 second scan
}

function retakeSelfie() {
  selfieCaptured = false;
  validateSignupForm();
  startCamera();
}

function updateFileLabel(inputId, labelId) {
  const file = document.getElementById(inputId).files[0];
  const label = document.getElementById(labelId);
  if (file) {
    label.textContent = file.name;
    label.style.color = 'var(--text-dark)';
  } else {
    label.textContent = 'Choose file (JPG, PNG)';
    label.style.color = 'var(--text-muted)';
  }
}

function validateSignupForm() {
  const tosChecked = document.getElementById('tosCheck').checked;
  const idUploaded = document.getElementById('signupIdUpload').files.length > 0;
  
  document.getElementById('signupBtn').disabled = !(tosChecked && idUploaded && selfieCaptured);
}

/* ─── Alerts ─── */
function showAlert(id, msgId, msg){ document.getElementById(id).classList.remove('hidden'); document.getElementById(msgId).textContent=' '+msg; }
function hideAlert(id){ document.getElementById(id).classList.add('hidden'); }

/* ─── OTP state ─── */
let currentEmail='';
let currentMode=''; // 'login' | 'signup'
let demoOtp='';
let timerInterval=null;

/* ─── Send OTP (login) ─── */
function handleLogin(){
  const email=document.getElementById('loginEmail').value.trim();
  const pass=document.getElementById('loginPass').value;
  hideAlert('loginAlert');

  if(!isEmail(email)){ showAlert('loginAlert','loginAlertMsg','Please enter a valid @gmail.com address.'); return; }
  if(pass.length<8){ showAlert('loginAlert','loginAlertMsg','Password must be at least 8 characters.'); return; }

  currentEmail=email; currentMode='login';
  triggerOtp(email);
}

/* ─── Send OTP (signup) ─── */
function handleSignup(){
  const name=document.getElementById('signupName').value.trim();
  const email=document.getElementById('signupEmail').value.trim();
  const pass=document.getElementById('signupPass').value;
  const passC=document.getElementById('signupPassConfirm').value;
  hideAlert('signupAlert');

  if(name.length<2){ showAlert('signupAlert','signupAlertMsg','Please enter your full name.'); return; }
  if(!isEmail(email)){ showAlert('signupAlert','signupAlertMsg','Please enter a valid @gmail.com address.'); return; }
  if(pass.length<8){ showAlert('signupAlert','signupAlertMsg','Password must be at least 8 characters.'); return; }
  if(pass!==passC){ showAlert('signupAlert','signupAlertMsg','Passwords do not match.'); return; }
  if(!document.getElementById('signupIdUpload').files.length){ showAlert('signupAlert','signupAlertMsg','Please upload a valid ID.'); return; }
  if(!selfieCaptured){ showAlert('signupAlert','signupAlertMsg','Please complete live face verification.'); return; }
  if(!document.getElementById('tosCheck').checked){ showAlert('signupAlert','signupAlertMsg','You must accept the Terms & Conditions.'); return; }

  currentEmail=email; currentMode='signup';
  triggerOtp(email);
}

/* ─── Show OTP panel ─── */
function triggerOtp(email){
  // Generate demo 6-digit code
  demoOtp = String(Math.floor(100000 + Math.random()*900000));
  console.log('%c[FurniCraft DEMO] OTP for '+email+': '+demoOtp,'color:#7A4E2D;font-size:14px;font-weight:bold;');

  document.getElementById('otpTarget').textContent = email;
  document.querySelectorAll('.otp-box').forEach(b=>{ b.value=''; b.type='password'; b.className='otp-box'; });
  document.getElementById('otpEyeIcon').className='fas fa-eye';
  hideAlert('otpAlert');

  // Hide tabs + show OTP
  document.getElementById('tabsRow').style.display='none';
  document.querySelectorAll('.panel').forEach(p=>p.classList.remove('active'));
  document.getElementById('panelOtp').classList.add('active');

  startTimer(300);
  document.querySelectorAll('.otp-box')[0].focus();
}

/* ─── OTP keyboard nav ─── */
const otpBoxes = document.querySelectorAll('.otp-box');
otpBoxes.forEach((box,i)=>{
  box.addEventListener('input',e=>{
    box.value=box.value.replace(/\D/g,'').slice(-1);
    if(box.value) box.classList.add('filled'); else box.classList.remove('filled');
    if(box.value && i<otpBoxes.length-1) otpBoxes[i+1].focus();
  });
  box.addEventListener('keydown',e=>{
    if(e.key==='Backspace'&&!box.value&&i>0) otpBoxes[i-1].focus();
    if(e.key==='ArrowLeft'&&i>0) otpBoxes[i-1].focus();
    if(e.key==='ArrowRight'&&i<otpBoxes.length-1) otpBoxes[i+1].focus();
  });
  box.addEventListener('paste',e=>{
    e.preventDefault();
    const paste=e.clipboardData.getData('text').replace(/\D/g,'');
    paste.split('').slice(0,6).forEach((ch,j)=>{
      if(otpBoxes[i+j]){ otpBoxes[i+j].value=ch; otpBoxes[i+j].classList.add('filled'); }
    });
    const next=Math.min(i+paste.length,5);
    otpBoxes[next].focus();
  });
});

function pasteDemo(){
  demoOtp.split('').forEach((ch,i)=>{ otpBoxes[i].value=ch; otpBoxes[i].classList.add('filled'); });
  otpBoxes[5].focus();
}

let otpVisible=false;
function toggleAllOtp(){
  otpVisible=!otpVisible;
  otpBoxes.forEach(b=>b.type=otpVisible?'text':'password');
  document.getElementById('otpEyeIcon').className=otpVisible?'fas fa-eye-slash':'fas fa-eye';
}

/* ─── Timer ─── */
function startTimer(seconds){
  clearInterval(timerInterval);
  let t=seconds;
  const el=document.getElementById('timerDisplay');
  const rb=document.getElementById('resendBtn');
  rb.style.opacity='.4'; rb.style.pointerEvents='none';

  function tick(){
    const m=String(Math.floor(t/60)).padStart(2,'0');
    const s=String(t%60).padStart(2,'0');
    el.textContent=m+':'+s;
    if(t===0){
      clearInterval(timerInterval);
      el.style.color='var(--error)';
      rb.style.opacity='1'; rb.style.pointerEvents='auto';
    } else { t--; }
  }
  tick();
  timerInterval=setInterval(tick,1000);
}

function resendOtp(){
  demoOtp=String(Math.floor(100000+Math.random()*900000));
  console.log('%c[FurniCraft DEMO] New OTP: '+demoOtp,'color:#7A4E2D;font-size:14px;font-weight:bold;');
  otpBoxes.forEach(b=>{ b.value=''; b.classList.remove('filled'); });
  hideAlert('otpAlert');
  document.getElementById('timerDisplay').style.color='';
  startTimer(300);
  // mini feedback
  const info=document.getElementById('otpAlert');
  info.className='alert alert-info';
  document.getElementById('otpAlertMsg').textContent=' A new verification code has been sent to '+currentEmail;
  info.classList.remove('hidden');
  setTimeout(()=>{ info.classList.add('hidden'); info.className='alert alert-error hidden'; },3000);
}

/* ─── Verify ─── */
function verifyOtp(){
  const entered=Array.from(otpBoxes).map(b=>b.value).join('');
  hideAlert('otpAlert');

  if(entered.length<6){ showAlert('otpAlert','otpAlertMsg','Please enter all 6 digits.'); return; }

  if(entered===demoOtp){
    clearInterval(timerInterval);
    
    // Manage Users Database & Authentication state
    let usersDb = JSON.parse(localStorage.getItem('users') || '[]');
    if(!Array.isArray(usersDb)) usersDb = [];
    
    localStorage.setItem('currentUserEmail', currentEmail);
    
    if(currentMode === 'signup'){
        const name = document.getElementById('signupName').value.trim();
        if(name) {
            localStorage.setItem('currentUserName', name); sessionStorage.setItem('username', name);
            // push/update to db
            const existing = usersDb.find(u => u.email === currentEmail);
            if(existing) existing.name = name;
            else usersDb.push({ email: currentEmail, name: name });
            localStorage.setItem('users', JSON.stringify(usersDb));
        }
    } else {
        // Retrieve name if they just logged in
        const existing = usersDb.find(u => u.email === currentEmail);
        if(existing && existing.name) {
            localStorage.setItem('currentUserName', existing.name); sessionStorage.setItem('username', existing.name);
        } else {
            localStorage.removeItem('currentUserName');
        }
    }
    
    document.getElementById('tabsRow').style.display='none';
    document.querySelectorAll('.panel').forEach(p=>p.classList.remove('active'));
    const s=document.getElementById('panelSuccess');
    s.classList.add('active');
    if(currentMode==='signup'){
      document.getElementById('successTitle').textContent='Account Created!';
      document.getElementById('successMsg').textContent='Welcome aboard! Your FurniCraft account is ready. Redirecting…';
    }
    setTimeout(()=>{ document.getElementById('progressBar').style.width='100%'; },50);
    setTimeout(()=>{ window.location.href='steps.html'; },3200);
  } else {
    otpBoxes.forEach(b=>{ b.value=''; b.classList.remove('filled'); });
    otpBoxes[0].focus();
    showAlert('otpAlert','otpAlertMsg','Incorrect code. Please try again or request a new one.');
    document.querySelector('.otp-box').classList.add('invalid');
    setTimeout(()=>document.querySelectorAll('.otp-box').forEach(b=>b.classList.remove('invalid')),600);
  }
}

/* ─── Back ─── */
function backToForm(){
  clearInterval(timerInterval);
  document.getElementById('tabsRow').style.display='flex';
  document.querySelectorAll('.panel').forEach(p=>p.classList.remove('active'));
  if(currentMode==='login'){ document.getElementById('tabLogin').classList.add('active'); document.getElementById('panelLogin').classList.add('active'); }
  else { document.getElementById('tabSignup').classList.add('active'); document.getElementById('panelSignup').classList.add('active'); }
}

/* ─── Forgot password placeholder ─── */
function showForgot(e){
  e.preventDefault();
  const email=document.getElementById('loginEmail').value.trim();
  if(!isEmail(email)){ showAlert('loginAlert','loginAlertMsg','Enter your Email address above first.'); return; }
  currentEmail=email; currentMode='login';
  triggerOtp(email);
}

/* ─── Terms modal ─── */
const openTos = document.getElementById('openTos');
const openPrivacy = document.getElementById('openPrivacy');
const tosOverlay = document.getElementById('tosOverlay');

if (openTos && tosOverlay) {
  openTos.addEventListener('click',e=>{ e.preventDefault(); tosOverlay.classList.add('open'); });
}
if (openPrivacy && tosOverlay) {
  openPrivacy.addEventListener('click',e=>{ e.preventDefault(); tosOverlay.classList.add('open'); });
}
function closeTos(){ if (tosOverlay) tosOverlay.classList.remove('open'); }
function acceptTos(){
  const tosCheck = document.getElementById('tosCheck');
  const signupBtn = document.getElementById('signupBtn');
  if (tosCheck) tosCheck.checked=true;
  if (signupBtn) signupBtn.disabled=false;
  closeTos();
}
if (tosOverlay) {
  tosOverlay.addEventListener('click',e=>{ if(e.target===tosOverlay) closeTos(); });
}
