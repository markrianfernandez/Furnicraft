const userName = sessionStorage.getItem('username');
if (userName) {
  const userGreetingEl = document.getElementById('userGreeting');
  if (userGreetingEl) {
    userGreetingEl.textContent = `Welcome, ${userName.split(' ')[0]}!`;
  }
}

let currentIndex = 0;
const slides = document.querySelectorAll('.slide');
const inners = document.querySelectorAll('.slide-inner');
const pills = document.querySelectorAll('.progress-pill');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const startBtn = document.getElementById('startBtn');
const wrapper = document.getElementById('sliderWrapper');
const totalSteps = slides.length;

let isDragging = false;
let startX = 0;
let currentX = 0;

function updateSlider() {
  slides.forEach((slide, index) => {
    if (index === currentIndex) {
      slide.classList.add('active');
      slide.style.transform = `translateZ(0) translateY(0) translateX(0)`;
    } else if (index < currentIndex) {
      slide.classList.remove('active');
      slide.style.transform = `translateZ(-200px) translateY(20px) translateX(-100px)`;
    } else {
      slide.classList.remove('active');
      slide.style.transform = `translateZ(-200px) translateY(20px) translateX(100px)`;
    }
  });

  pills.forEach((pill, index) => {
    if (index === currentIndex) {
      pill.classList.add('active');
    } else {
      pill.classList.remove('active');
    }
  });

  if (prevBtn) prevBtn.disabled = currentIndex === 0;
  if (nextBtn) nextBtn.disabled = currentIndex === totalSteps - 1;

  if (startBtn) {
    if (currentIndex === totalSteps - 1) {
      startBtn.classList.add('show');
    } else {
      startBtn.classList.remove('show');
    }
  }
}

if (prevBtn) {
  prevBtn.addEventListener('click', () => {
    if (currentIndex > 0) {
      currentIndex--;
      updateSlider();
    }
  });
}

if (nextBtn) {
  nextBtn.addEventListener('click', () => {
    if (currentIndex < totalSteps - 1) {
      currentIndex++;
      updateSlider();
    }
  });
}

pills.forEach(pill => {
  pill.addEventListener('click', (e) => {
    currentIndex = parseInt(e.target.getAttribute('data-index'));
    updateSlider();
  });
});

inners.forEach((inner) => {
  inner.addEventListener('mousemove', (e) => {
    if (!inner.parentElement.classList.contains('active') || isDragging) return;

    const rect = inner.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    const rotateX = ((y - centerY) / centerY) * -8;
    const rotateY = ((x - centerX) / centerX) * 8;

    inner.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;

    const shadowX = rotateY * -2;
    const shadowY = rotateX * 2;
    inner.style.boxShadow = `${shadowX}px ${shadowY + 20}px 40px rgba(42, 27, 20, 0.15)`;
  });

  inner.addEventListener('mouseleave', () => {
    inner.style.transform = `perspective(1000px) rotateX(0deg) rotateY(0deg)`;
    inner.style.boxShadow = `0 10px 30px rgba(42, 27, 20, 0.08)`;
  });
});

if (wrapper) {
  wrapper.addEventListener('mousedown', dragStart);
  wrapper.addEventListener('touchstart', dragStart, { passive: true });
}
window.addEventListener('mousemove', dragMove);
window.addEventListener('touchmove', dragMove, { passive: true });
window.addEventListener('mouseup', dragEnd);
window.addEventListener('touchend', dragEnd);

function dragStart(e) {
  isDragging = true;
  startX = e.type.includes('mouse') ? e.pageX : e.touches[0].clientX;
  inners.forEach(inner => inner.style.transition = 'none');
}

function dragMove(e) {
  if (!isDragging) return;
  currentX = e.type.includes('mouse') ? e.pageX : e.touches[0].clientX;
  const diffX = currentX - startX;

  if (Math.abs(diffX) > 10) {
    const activeSlide = slides[currentIndex];
    if (activeSlide) {
      activeSlide.style.transform = `translateZ(0) translateY(0) translateX(${diffX * 0.5}px)`;
    }
  }
}

function dragEnd() {
  if (!isDragging) return;
  isDragging = false;

  const diffX = currentX - startX;
  inners.forEach(inner => {
    inner.style.transition = 'transform 0.1s ease-out, box-shadow 0.1s ease-out';
    inner.style.transform = `perspective(1000px) rotateX(0deg) rotateY(0deg)`;
    inner.style.boxShadow = `0 10px 30px rgba(42, 27, 20, 0.08)`;
  });

  if (Math.abs(diffX) > 100) {
    if (diffX > 0 && currentIndex > 0) {
      currentIndex--;
    } else if (diffX < 0 && currentIndex < totalSteps - 1) {
      currentIndex++;
    }
  }

  updateSlider();
  startX = 0;
  currentX = 0;
}

updateSlider();
