/* Christina & Gayos — engagement invitation
   Countdown · scroll reveals · wishes wall (Upstash via /api/wishes) · calendar file */

(function () {
  'use strict';

  /* ---------- countdown ---------- */
  var TARGET = new Date('2026-09-09T11:00:00+05:30').getTime();
  var elD = document.getElementById('cd-days'),
      elH = document.getElementById('cd-hours'),
      elM = document.getElementById('cd-mins'),
      elS = document.getElementById('cd-secs');

  function pad(n) { return String(n).padStart(2, '0'); }

  function tick() {
    var diff = TARGET - Date.now();
    if (diff <= 0) {
      elD.textContent = '0';
      elH.textContent = elM.textContent = elS.textContent = '00';
      return;
    }
    elD.textContent = Math.floor(diff / 86400000);
    elH.textContent = pad(Math.floor((diff % 86400000) / 3600000));
    elM.textContent = pad(Math.floor((diff % 3600000) / 60000));
    elS.textContent = pad(Math.floor((diff % 60000) / 1000));
  }
  tick();
  setInterval(tick, 1000);

  /* ---------- scroll reveals ---------- */
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('is-visible');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.15 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-visible'); });
  }

  /* ---------- add to calendar (.ics download) ---------- */
  var calBtn = document.getElementById('calBtn');
  if (calBtn) {
    calBtn.addEventListener('click', function () {
      var ics = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//CG Engagement//EN',
        'BEGIN:VEVENT',
        'UID:cg-engagement-2026@cg-engagement-invite.vercel.app',
        'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z',
        'DTSTART;TZID=Asia/Kolkata:20260909T110000',
        'DTEND;TZID=Asia/Kolkata:20260909T140000',
        'SUMMARY:Engagement of Christina & Gayos',
        'LOCATION:KTCM Parish Hall & Auditorium\\, Thottabhagom P.O.\\, Kaviyoor\\, Thiruvalla\\, Kerala 689541',
        'DESCRIPTION:You are invited to the engagement of Christina & Gayos.',
        'END:VEVENT',
        'END:VCALENDAR'
      ].join('\r\n');
      var blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'christina-gayos-engagement.ics';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    });
  }

  /* ---------- wishes wall ---------- */
  var wishesList  = document.getElementById('wishesList');
  var wishesEmpty = document.getElementById('wishesEmpty');
  var wishForm    = document.getElementById('wishForm');
  var wishStatus  = document.getElementById('wishStatus');
  var wishSubmit  = document.getElementById('wishSubmit');

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function renderWishes(wishes) {
    wishesList.innerHTML = '';
    if (!wishes || wishes.length === 0) {
      wishesEmpty.hidden = false;
      return;
    }
    wishesEmpty.hidden = true;
    wishes.forEach(function (w) {
      var card = document.createElement('div');
      card.className = 'wish';
      card.innerHTML =
        '<div class="wish-author">' + escapeHtml(w.name) + '</div>' +
        '<div class="wish-body">' + escapeHtml(w.message) + '</div>';
      wishesList.appendChild(card);
    });
  }

  function loadWishes() {
    fetch('/api/wishes')
      .then(function (r) { return r.json(); })
      .then(function (d) { renderWishes(d.wishes || []); })
      .catch(function () {
        wishesEmpty.textContent = 'Wishes could not load. Refresh to try again.';
        wishesEmpty.hidden = false;
      });
  }
  loadWishes();

  wishForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var name = document.getElementById('wishName').value.trim();
    var message = document.getElementById('wishMessage').value.trim();
    if (!name || !message) return;

    wishSubmit.disabled = true;
    wishStatus.textContent = 'Sending your wish\u2026';
    wishStatus.classList.remove('is-error');

    fetch('/api/wishes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: name, message: message })
    })
      .then(function (r) {
        return r.json().then(function (d) { return { ok: r.ok, data: d }; });
      })
      .then(function (res) {
        if (!res.ok) throw new Error(res.data.error || 'Something went wrong.');
        wishForm.reset();
        wishStatus.textContent = 'Thank you for your wishes!';
        loadWishes();
      })
      .catch(function (err) {
        wishStatus.textContent = err.message || 'Something went wrong. Please try again.';
        wishStatus.classList.add('is-error');
      })
      .finally(function () {
        wishSubmit.disabled = false;
      });
  });
})();
