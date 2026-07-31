(function() {
  'use strict';

  // --- 1. Countdown Timer ---
  const targetDate = new Date('2026-09-09T11:00:00+05:30').getTime();
  const elDays = document.getElementById('cd-days');
  const elHours = document.getElementById('cd-hours');
  const elMins = document.getElementById('cd-mins');
  const elSecs = document.getElementById('cd-secs');
  let countdownInterval;

  function updateDigit(el, value) {
    if (!el) return;
    const formatted = String(value).padStart(2, '0');
    // For days, we might only want to pad to 2 digits if it's less than 10, but padding 0 on 0 is good too
    const displayValue = (el === elDays && value < 10) ? String(value) : formatted;
    
    // Always use padded strings for uniform display except single digit days might look weird, 
    // but the requirement says '00' on zero for hrs/mins/secs, and '0' for days on stop.
    let finalStr = formatted;
    if (el === elDays && value === 0) finalStr = '0';
    else if (el === elDays) finalStr = String(value);

    if (el.textContent !== finalStr) {
      el.textContent = finalStr;
      el.classList.add('countdown__number--changing');
      setTimeout(() => el.classList.remove('countdown__number--changing'), 300);
    }
  }

  function updateCountdown() {
    const now = new Date().getTime();
    const diff = targetDate - now;

    if (diff <= 0) {
      updateDigit(elDays, 0);
      updateDigit(elHours, 0);
      updateDigit(elMins, 0);
      updateDigit(elSecs, 0);
      if (countdownInterval) clearInterval(countdownInterval);
      return;
    }

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const secs = Math.floor((diff % (1000 * 60)) / 1000);

    updateDigit(elDays, days);
    updateDigit(elHours, hours);
    updateDigit(elMins, mins);
    updateDigit(elSecs, secs);
  }

  if (elDays && elHours && elMins && elSecs) {
    updateCountdown(); // Initial update
    countdownInterval = setInterval(updateCountdown, 1000);
  }

  // --- 2. Scroll Reveal (IntersectionObserver) ---
  const revealElements = document.querySelectorAll('.reveal');
  
  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -50px 0px' });

    revealElements.forEach(el => revealObserver.observe(el));
  } else {
    // Fallback
    revealElements.forEach(el => el.classList.add('visible'));
  }

  // --- 3. Smooth Scroll ---
  const scrollCue = document.getElementById('scrollCue');
  const countdownSection = document.getElementById('countdown-section');
  if (scrollCue && countdownSection) {
    scrollCue.addEventListener('click', () => {
      countdownSection.scrollIntoView({ behavior: 'smooth' });
    });
  }

  // --- 4. Parallax on Decorative Ornaments ---
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!prefersReducedMotion) {
    const ornaments = document.querySelectorAll('.section__ornament');
    let ticking = false;

    window.addEventListener('scroll', () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          ornaments.forEach(ornament => {
            const rect = ornament.getBoundingClientRect();
            const viewportCenter = window.innerHeight / 2;
            const elementCenter = rect.top + rect.height / 2;
            const offset = elementCenter - viewportCenter;
            const translateY = (offset / viewportCenter) * 15;
            
            ornament.style.transform = `translateY(${translateY}px)`;
          });
          ticking = false;
        });
        ticking = true;
      }
    });
  }

  // --- 5. Wishes Integration ---
  const wishForm = document.getElementById('wishForm');
  const wishName = document.getElementById('wishName');
  const wishMessage = document.getElementById('wishMessage');
  const wishSubmit = document.getElementById('wishSubmit');
  const wishStatus = document.getElementById('wishStatus');
  const wishesList = document.getElementById('wishesList');
  const wishesEmpty = document.getElementById('wishesEmpty');

  function escapeHtml(unsafe) {
    const tempDiv = document.createElement('div');
    tempDiv.textContent = unsafe;
    return tempDiv.innerHTML;
  }

  function renderWishes(wishes) {
    if (!wishesList) return;
    wishesList.innerHTML = '';
    
    if (!wishes || wishes.length === 0) {
      if (wishesEmpty) {
        wishesEmpty.style.display = 'block';
      }
      return;
    }

    if (wishesEmpty) {
      wishesEmpty.style.display = 'none';
    }

    wishes.forEach((wish, i) => {
      const card = document.createElement('div');
      card.className = 'wishes__card';
      card.style.animationDelay = `${i * 0.08}s`;
      card.innerHTML = `<div class="wishes__author">${escapeHtml(wish.name)}</div><div class="wishes__message">${escapeHtml(wish.message)}</div>`;
      wishesList.appendChild(card);
    });
  }

  async function loadWishes() {
    try {
      const res = await fetch('/api/wishes');
      if (!res.ok) throw new Error('Network error');
      const data = await res.json();
      renderWishes(data.wishes || []);
    } catch (err) {
      if (wishesEmpty) {
        wishesEmpty.textContent = 'Could not load wishes right now.';
        wishesEmpty.style.display = 'block';
      }
    }
  }

  if (wishForm) {
    wishForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const name = wishName.value.trim();
      const message = wishMessage.value.trim();

      if (!name || !message) return;

      if (wishSubmit) wishSubmit.disabled = true;
      if (wishStatus) {
        wishStatus.textContent = 'Sending…';
        wishStatus.className = 'wishes__status wishes__status--sending';
        wishStatus.style.display = 'block';
      }

      try {
        const res = await fetch('/api/wishes', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ name, message })
        });

        if (!res.ok) throw new Error('Failed to send wish');

        wishForm.reset();
        
        if (wishStatus) {
          wishStatus.textContent = '✓ Thank you for your wishes!';
          wishStatus.className = 'wishes__status wishes__status--success';
        }
        
        loadWishes();
      } catch (err) {
        if (wishStatus) {
          wishStatus.textContent = err.message || 'Error sending wish.';
          wishStatus.className = 'wishes__status wishes__status--error';
        }
      } finally {
        if (wishSubmit) wishSubmit.disabled = false;
      }
    });
  }

  // Load wishes immediately on script initialization
  loadWishes();

})();
