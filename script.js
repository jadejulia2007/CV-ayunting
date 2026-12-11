const $ = (selector, parent = document) => parent.querySelector(selector);
const $$ = (selector, parent = document) => [...parent.querySelectorAll(selector)];
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* 1. Particle network background */
function initParticles() {
  if (reduceMotion) return;

  const canvas = $('#bg-canvas');
  const ctx = canvas.getContext('2d');
  const mouse = { x: null, y: null };
  let width, height, particles = [];

  class Particle {
    constructor() {
      this.x = Math.random() * width;
      this.y = Math.random() * height;
      this.vx = (Math.random() - 0.5) * 0.5;
      this.vy = (Math.random() - 0.5) * 0.5;
      this.r = Math.random() * 1.8 + 0.6;
      this.color = Math.random() > 0.5 ? '0, 240, 255' : '255, 0, 229';
    }

    update() {
      this.x += this.vx;
      this.y += this.vy;
      if (this.x < 0 || this.x > width) this.vx *= -1;
      if (this.y < 0 || this.y > height) this.vy *= -1;
    }

    draw() {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${this.color}, 0.8)`;
      ctx.fill();
    }
  }

  function resize() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
    const count = Math.min(120, Math.floor((width * height) / 16000));
    particles = Array.from({ length: count }, () => new Particle());
  }

  function connect() {
    for (let i = 0; i < particles.length; i++) {
      const a = particles[i];

      for (let j = i + 1; j < particles.length; j++) {
        const b = particles[j];
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        if (dist < 130) {
          ctx.strokeStyle = `rgba(120, 140, 255, ${(1 - dist / 130) * 0.25})`;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }

      if (mouse.x !== null) {
        const dist = Math.hypot(a.x - mouse.x, a.y - mouse.y);
        if (dist < 170) {
          ctx.strokeStyle = `rgba(0, 240, 255, ${(1 - dist / 170) * 0.5})`;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(mouse.x, mouse.y);
          ctx.stroke();
        }
      }
    }
  }

  function loop() {
    ctx.clearRect(0, 0, width, height);
    particles.forEach(p => { p.update(); p.draw(); });
    connect();
    requestAnimationFrame(loop);
  }

  window.addEventListener('resize', resize);
  window.addEventListener('mousemove', e => { mouse.x = e.clientX; mouse.y = e.clientY; });
  window.addEventListener('mouseout', e => { if (!e.relatedTarget) { mouse.x = null; mouse.y = null; } });

  resize();
  loop();
}

/* 2. Cursor glow that follows the mouse */
function initCursorGlow() {
  const glow = $('#cursorGlow');
  if (reduceMotion || window.matchMedia('(pointer: coarse)').matches) {
    glow.style.display = 'none';
    return;
  }

  let x = 0, y = 0, currentX = 0, currentY = 0;

  window.addEventListener('mousemove', e => { x = e.clientX; y = e.clientY; });

  (function follow() {
    currentX += (x - currentX) * 0.15;
    currentY += (y - currentY) * 0.15;
    glow.style.transform = `translate(${currentX}px, ${currentY}px) translate(-50%, -50%)`;
    requestAnimationFrame(follow);
  })();
}

/* 3. Typing effect */
function initTyping() {
  const el = $('#typing');
  const words = ['BSIT Student', 'Web Developer', 'Front-End Enthusiast', 'Full Stack Learner'];
  let wordIndex = 0, charIndex = 0, deleting = false;

  function type() {
    const word = words[wordIndex];
    el.textContent = word.slice(0, charIndex);

    let delay = deleting ? 50 : 110;

    if (!deleting && charIndex < word.length) {
      charIndex++;
    } else if (deleting && charIndex > 0) {
      charIndex--;
    } else {
      deleting = !deleting;
      if (!deleting) wordIndex = (wordIndex + 1) % words.length;
      delay = deleting ? 1600 : 400;
    }

    setTimeout(type, delay);
  }

  type();
}

/* 4. Navbar: scroll state, progress bar, active link, mobile menu */
function initNavbar() {
  const navbar = $('#navbar');
  const progress = $('#scrollProgress');
  const links = $$('.nav-links a');
  const sections = $$('section[id]');
  const toggle = $('#menuToggle');
  const menu = $('#navLinks');

  function onScroll() {
    const scrollY = window.scrollY;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;

    navbar.classList.toggle('scrolled', scrollY > 50);
    progress.style.width = `${(scrollY / maxScroll) * 100}%`;

    let current = '';
    sections.forEach(sec => {
      if (scrollY >= sec.offsetTop - 250) current = sec.id;
    });
    links.forEach(link =>
      link.classList.toggle('active', link.getAttribute('href') === `#${current}`)
    );
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  toggle.addEventListener('click', () => {
    toggle.classList.toggle('active');
    menu.classList.toggle('open');
  });

  links.forEach(link => link.addEventListener('click', () => {
    toggle.classList.remove('active');
    menu.classList.remove('open');
  }));
}

/* 5. Scroll reveal + animated skill bars */
function initReveal() {
  const targets = $$('.reveal, .skill-fill');

  const observer = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const el = entry.target;

      if (el.classList.contains('skill-fill')) {
        el.style.width = `${el.dataset.level}%`;
      } else {
        el.classList.add('visible');
      }
      obs.unobserve(el);
    });
  }, { threshold: 0.2 });

  targets.forEach(t => observer.observe(t));
}

/* 6. 3D tilt effect on cards */
function initTilt() {
  if (reduceMotion) return;

  $$('.tilt').forEach(card => {
    card.addEventListener('mousemove', e => {
      const rect = card.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      card.style.transform =
        `perspective(800px) rotateY(${x * 12}deg) rotateX(${-y * 12}deg) translateY(-4px)`;
    });

    card.addEventListener('mouseleave', () => {
      card.style.transform = '';
    });
  });
}

/* 7. Ripple effect on buttons */
function initButtonRipple() {
  $$('.btn').forEach(btn => {
    btn.addEventListener('click', e => {
      const rect = btn.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height);
      const ripple = document.createElement('span');

      ripple.className = 'ripple';
      ripple.style.width = ripple.style.height = `${size}px`;
      ripple.style.left = `${e.clientX - rect.left - size / 2}px`;
      ripple.style.top = `${e.clientY - rect.top - size / 2}px`;

      btn.appendChild(ripple);
      ripple.addEventListener('animationend', () => ripple.remove());
    });
  });
}

/* 8. Toast notifications */
let toastTimer;
function showToast(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2500);
}

function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    return navigator.clipboard.writeText(text);
  }
  // Fallback for non-secure contexts (e.g. opening the file directly)
  const textarea = document.createElement('textarea');
  textarea.value = text;
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand('copy');
  textarea.remove();
  return Promise.resolve();
}

/* 9. Contact: copy buttons + mailto form */
function initContact() {
  $$('[data-copy]').forEach(btn => {
    btn.addEventListener('click', () => {
      copyText(btn.dataset.copy)
        .then(() => showToast(`Copied: ${btn.dataset.copy}`))
        .catch(() => showToast('Could not copy. Please copy manually.'));
    });
  });

  $('#contactForm').addEventListener('submit', e => {
    e.preventDefault();

    const name = $('#name').value.trim();
    const email = $('#email').value.trim();
    const message = $('#message').value.trim();

    const subject = encodeURIComponent(`Portfolio Contact from ${name}`);
    const body = encodeURIComponent(`${message}\n\n---\nFrom: ${name}\nEmail: ${email}`);

    window.location.href = `mailto:jadejulia.ayunting@nmsc.edu.ph?subject=${subject}&body=${body}`;
    showToast('Opening your email app...');
    e.target.reset();
  });
}

/* 10. Init everything */
document.addEventListener('DOMContentLoaded', () => {
  initParticles();
  initCursorGlow();
  initTyping();
  initNavbar();
  initReveal();
  initTilt();
  initButtonRipple();
  initContact();

  $('#year').textContent = new Date().getFullYear();
});