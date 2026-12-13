/* ============================================
   BRENTHEL TROPHY TRUCK SCHOOL — main.js
   ============================================ */

/* -- Site config: change links here and every page picks them up -- */
window.TTS = {
  // Where every general "Check Availability / Check Dates" button goes (the course picker).
  // Booking itself happens in the on-site calendar below (data-book) and hands off to Shopify checkout.
  // When Jonathan's availability page is public it can go here instead:
  //   'https://claude.ai/artifact/9mYnXYcbVgQaBd3WgMjt6Y'  (opens in a new tab automatically)
  availabilityUrl: 'you-drive.html#courses'
};
document.querySelectorAll('[data-avail]').forEach(a => {
  a.href = window.TTS.availabilityUrl;
  if (/^https?:/.test(window.TTS.availabilityUrl)) {
    a.target = '_blank';
    a.rel = 'noopener';
  } else {
    a.removeAttribute('target');
    a.removeAttribute('rel');
  }
});

/* -- Remember the site that sent this visitor (first page of the visit only) -- */
try {
  if (!sessionStorage.getItem('bm_ref')) {
    const r = document.referrer ? new URL(document.referrer).hostname : '';
    sessionStorage.setItem('bm_ref', r && r !== location.hostname ? r : 'direct');
  }
} catch (e) {}

/* -- Scroll Progress Bar -- */
(function () {
  const bar = document.querySelector('.progress-bar');
  if (!bar) return;
  window.addEventListener('scroll', () => {
    const scrolled = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.width = (max > 0 ? (scrolled / max) * 100 : 0) + '%';
  }, { passive: true });
})();

/* -- Sticky Nav -- */
(function () {
  const nav = document.querySelector('.nav');
  if (!nav) return;
  const onScroll = () => {
    nav.classList.toggle('nav--scrolled', window.scrollY > 60);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
})();

/* -- Active Nav Link -- */
(function () {
  // Works with and without ".html" (local server / Netlify pretty URLs)
  const page = (window.location.pathname.split('/').pop() || 'index').replace(/\.html$/, '');
  document.querySelectorAll('.nav__links a').forEach(a => {
    const href = (a.getAttribute('href') || '').replace(/\.html$/, '');
    if (href === page) a.classList.add('active');
  });
})();

/* -- Mobile Menu -- */
(function () {
  const hamburger = document.querySelector('.nav__hamburger');
  const mobile = document.querySelector('.nav__mobile');
  const closeBtn = document.querySelector('.nav__mobile-close');
  if (!hamburger || !mobile) return;

  const open = () => { mobile.classList.add('is-open'); document.body.style.overflow = 'hidden'; };
  const close = () => { mobile.classList.remove('is-open'); document.body.style.overflow = ''; };

  hamburger.addEventListener('click', open);
  if (closeBtn) closeBtn.addEventListener('click', close);
  mobile.querySelectorAll('a').forEach(a => a.addEventListener('click', close));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
})();

/* -- Hero Parallax + Load -- */
(function () {
  const bg = document.querySelector('.hero__bg');
  if (!bg) return;
  requestAnimationFrame(() => bg.classList.add('loaded'));
  window.addEventListener('scroll', () => {
    const y = window.scrollY;
    if (y < window.innerHeight) {
      bg.style.transform = `scale(1.02) translateY(${y * 0.28}px)`;
    }
  }, { passive: true });
})();

/* -- Hero video: fade in once it actually plays (poster image shows until then) -- */
(function () {
  const v = document.querySelector('.hero__video');
  if (!v) return;
  v.addEventListener('playing', () => v.classList.add('is-playing'), { once: true });
})();

/* -- Scroll Reveal (IntersectionObserver) -- */
(function () {
  const targets = document.querySelectorAll('.reveal, .reveal-left, .reveal-right, .stagger-children');
  if (!targets.length) return;
  const obs = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });
  targets.forEach(el => obs.observe(el));
})();

/* -- Count-Up Stats -- */
(function () {
  const nums = document.querySelectorAll('[data-count]');
  if (!nums.length) return;
  const obs = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      const target = parseInt(el.dataset.count, 10);
      const suffix = el.dataset.suffix || '';
      const prefix = el.dataset.prefix || '';
      const dur = 1600;
      const start = performance.now();
      const animate = (now) => {
        const p = Math.min((now - start) / dur, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = prefix + Math.round(eased * target) + suffix;
        if (p < 1) requestAnimationFrame(animate);
      };
      requestAnimationFrame(animate);
      obs.unobserve(el);
    });
  }, { threshold: 0.5 });
  nums.forEach(el => obs.observe(el));
})();

/* -- FAQ Accordion -- */
(function () {
  document.querySelectorAll('.faq-question').forEach(btn => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.faq-item');
      const isOpen = item.classList.contains('is-open');
      document.querySelectorAll('.faq-item.is-open').forEach(i => i.classList.remove('is-open'));
      if (!isOpen) item.classList.add('is-open');
    });
  });
})();

/* -- Program Card 3D Tilt -- */
(function () {
  document.querySelectorAll('.program-card').forEach(card => {
    card.addEventListener('mousemove', e => {
      const r = card.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width - 0.5) * 6;
      const y = ((e.clientY - r.top) / r.height - 0.5) * 6;
      card.style.transform = `perspective(1000px) rotateY(${x}deg) rotateX(${-y}deg)`;
    });
    card.addEventListener('mouseleave', () => {
      card.style.transition = 'transform 0.5s ease';
      card.style.transform = '';
      setTimeout(() => { card.style.transition = ''; }, 500);
    });
  });
})();

/* -- Smooth anchor scrolling -- */
document.querySelectorAll('a[href^="#"]').forEach(a => {
  a.addEventListener('click', e => {
    const target = document.querySelector(a.getAttribute('href'));
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });
});

/* -- Brand texture: low-opacity yellow halftone + drifting glow behind dark panels -- */
(function () {
  const panels = document.querySelectorAll('section:not(.hero):not(.page-hero):not(.cta-banner), .stats, .avail-band, footer.footer');
  panels.forEach((el, i) => {
    if (el.querySelector(':scope > .bg-tex')) return;
    const t = document.createElement('div');
    t.className = 'bg-tex bg-tex--' + (i % 2 ? 'r' : 'l');
    t.setAttribute('aria-hidden', 'true');
    t.innerHTML = '<span class="bg-tex__glow"></span><span class="bg-tex__stripes"></span>';
    el.prepend(t);
    el.classList.add('has-tex');
  });
})();

/* -- Booking calendar (stays on this site; hands off to Shopify checkout) --
   Any element with data-book="1d|2d|3d|small|large" opens it. Continue goes to a Shopify
   cart permalink with the course in the cart and the booking saved as order attributes:
   Start date / Course / Dates (what the staff email + Jonathan's Hub read). */
(function () {
  const STORE = 'https://shop.brentheltts.com';
  const COURSES = {
    '1d':    { name: 'Fundamentals - 1 Day',            days: 1, variant: 45647580823766, price: 5500 },
    '2d':    { name: 'Getting the Hang of It - 2 Day',  days: 2, variant: 45775844475094, price: 10000 },
    '3d':    { name: 'Race Ready - 3 Day',              days: 3, variant: 45775847686358, price: 14000 },
    'small': { name: 'Small Group',                      days: 1, variant: 47007964430550, price: 15000, heli: [47007964266710, 16500], group: true },
    'large': { name: 'Large Group',                      days: 1, variant: 47007965053142, price: 30000, heli: [47007965085910, 31500], group: true }
  };
  // Helicopter for the day, aerial video included: its own Shopify product, added to the same checkout.
  // Set HELI_VARIANT to null to fall back to "billed separately".
  const HELI_PRICE = 4000, HELI_VARIANT = 68337447993558;
  const LEAD_DAYS = 3;                       // earliest start = today + 3 days
  const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  const DOW = ['Mo','Tu','We','Th','Fr','Sa','Su'];
  const money = n => '$' + n.toLocaleString('en-US');
  const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const nice = d => MONTHS[d.getMonth()].slice(0, 3) + ' ' + d.getDate() + ', ' + d.getFullYear();
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const weekend = d => d.getDay() === 0 || d.getDay() === 6;
  // Seats per day, live from the Hub Booking desk: GET {HUB}/api/availability?site=tts ->
  // { capacity, booked: {"YYYY-MM-DD": seats taken}, closed: {"YYYY-MM-DD": "reason"} }.
  // If the Hub can't be reached, data/seats.json is the backup; with neither, every weekday shows open.
  // Contract: .claude/docs/booking-and-hub.md in this repo.
  const HUB = 'https://hub.brenthel.com';   // live Hub (since Dec 13 2026)
  let SEATS = { capacity: 4, booked: {}, closed: {} };
  let onSeats = () => {};
  const timed = ms => { if (!window.AbortController) return undefined; const c = new AbortController(); setTimeout(() => c.abort(), ms); return c.signal; };
  // Live-ness: seatsLive = last answer came from the Hub; seatsAt = when. If the Hub was slow or down
  // (e.g. while it redeploys), the backup file is shown and the Hub is tried again after 5 s and 30 s,
  // and again every time the calendar opens, so a hiccup never leaves stale seats on screen.
  let seatsLive = false, seatsAt = 0, retries = 0;
  function loadSeats() {
    return fetch(HUB + '/api/availability?site=tts', { cache: 'no-store', signal: timed(4000) })
      .then(r => { if (!r.ok) throw new Error('hub ' + r.status); return r.json(); })
      .then(j => { seatsLive = true; retries = 0; return j; })
      .catch(() => {
        seatsLive = false;
        if (retries < 2) setTimeout(loadSeats, retries++ ? 30000 : 5000);
        return fetch('data/seats.json', { cache: 'no-store' }).then(r => r.ok ? r.json() : null);
      })
      .then(j => { if (j && typeof j === 'object') { SEATS = Object.assign({ capacity: 4, booked: {}, closed: {} }, j); seatsAt = Date.now(); onSeats(); } })
      .catch(() => {});
  }
  loadSeats();
  const isClosed = d => !!((SEATS.closed || {})[iso(d)]);
  const left = d => isClosed(d) ? 0 : Math.max(0, (SEATS.capacity || 4) - ((SEATS.booked || {})[iso(d)] || 0));

  if (!document.querySelector('[data-book], [data-avail]')) return;

  const el = document.createElement('div');
  el.className = 'bk';
  el.hidden = true;
  el.innerHTML = `
    <div class="bk__scrim" data-bk-close></div>
    <div class="bk__panel" role="dialog" aria-modal="true" aria-labelledby="bkTitle">
      <button class="bk__x" type="button" aria-label="Close" data-bk-close>&times;</button>
      <div class="bk__side">
        <div class="bk__eyebrow">Book your seat</div>
        <h3 class="bk__title" id="bkTitle"></h3>
        <div class="bk__price" id="bkPrice"></div>
        <ol class="bk__steps"><li>Pick a start date</li><li>Continue to secure Shopify checkout</li><li>Our team confirms your days</li></ol>
        <p class="bk__fine">Courses run on weekdays in Johnson Valley, CA. Multi-day courses run on back-to-back days.</p>
      </div>
      <div class="bk__main">
        <div class="bk__tabs" id="bkTabs" role="tablist" aria-label="Course">
          <button type="button" role="tab" data-bk-course="1d">1 Day</button>
          <button type="button" role="tab" data-bk-course="2d">2 Days</button>
          <button type="button" role="tab" data-bk-course="3d">3 Days</button>
        </div>
        <div class="bk__cal-head">
          <button type="button" class="bk__nav" data-bk-prev aria-label="Previous month">&lsaquo;</button>
          <div class="bk__month" id="bkMonth"></div>
          <button type="button" class="bk__nav" data-bk-next aria-label="Next month">&rsaquo;</button>
        </div>
        <div class="bk__dow">${DOW.map(d => `<span>${d}</span>`).join('')}</div>
        <div class="bk__grid" id="bkGrid"></div>
        <div class="bk__sum" id="bkSum">Pick a start date to see your days.</div>
        <label class="bk__addon" id="bkHeliWrap"><input type="checkbox" id="bkHeli"> <span><b>Add the helicopter for the day · +$4,000</b> Aerial video of your runs included.<em id="bkHeliNote"></em></span></label>
        <p class="bk__seats">Only 4 trucks run each day.</p>
        <p class="bk__policy">No refunds. Reschedule 7+ days out for full credit (good 12 months). <a href="/cancellation-policy.html" target="_blank" rel="noopener">Policy</a></p>
        <a class="btn btn--avail btn--lg bk__go is-off" id="bkGo" href="#" aria-disabled="true">Continue to checkout</a>
      </div>
    </div>`;
  document.body.appendChild(el);

  let course, courseKey, variant, total, start = null, view, holding = false, notice = '';
  const $ = id => document.getElementById(id);

  function datesFor(s) { return Array.from({ length: course.days }, (_, i) => addDays(s, i)); }
  function bookable(d) {
    const min = addDays(new Date(new Date().toDateString()), LEAD_DAYS);
    if (d < min) return false;
    // A group takes every truck that day, so the whole day must be open.
    return datesFor(d).every(x => !weekend(x) && (course.group ? left(x) >= (SEATS.capacity || 4) : left(x) > 0));
  }

  function render() {
    $('bkMonth').textContent = MONTHS[view.getMonth()] + ' ' + view.getFullYear();
    const first = new Date(view.getFullYear(), view.getMonth(), 1);
    const lead = (first.getDay() + 6) % 7;
    const daysIn = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
    const picked = start ? datesFor(start).map(iso) : [];
    let html = '';
    for (let i = 0; i < lead; i++) html += '<span></span>';
    for (let n = 1; n <= daysIn; n++) {
      const d = new Date(view.getFullYear(), view.getMonth(), n);
      const ok = bookable(d), k = iso(d);
      const cls = ['bk__day', ok ? '' : 'is-off', picked.includes(k) ? 'is-on' : '', picked[0] === k ? 'is-start' : ''].join(' ');
      const l = weekend(d) ? null : left(d);
      const tag = l === 0 ? (isClosed(d) ? '<small>Closed</small>' : '<small>Full</small>') : (ok && l <= 2 ? `<small>${l} left</small>` : '');
      html += `<button type="button" class="${cls}${tag ? ' has-tag' : ''}" data-d="${k}" ${ok ? '' : 'disabled'}>${n}${tag}</button>`;
    }
    $('bkGrid').innerHTML = html;
    const go = $('bkGo');
    if (start) {
      const ds = datesFor(start);
      const datesTxt = ds.length > 1 ? nice(ds[0]) + ' – ' + nice(ds[ds.length - 1]) : nice(ds[0]);
      const heliSel = $('bkHeli') && $('bkHeli').checked && !$('bkHeliWrap').hidden;
      $('bkSum').innerHTML = `<b>${course.name}${heliSel ? ' + Helicopter' : ''}</b><br>${datesTxt} · ${course.days} day${course.days > 1 ? 's' : ''} · ${money(total + (heliSel ? HELI_PRICE : 0))}` + (heliSel && !HELI_VARIANT ? `<br><small>Checkout is ${money(total)} today; the $4,000 helicopter is billed separately by our team.</small>` : '');
      const q = new URLSearchParams();
      q.set('attributes[Start date]', iso(ds[0]));
      q.set('attributes[Course]', course.name + (variant !== course.variant ? ' + Helicopter' : ''));
      q.set('attributes[Dates]', ds.map(iso).join(', '));
      q.set('attributes[Booked via]', 'brenthel-tts website');
      const heliOn = $('bkHeli') && $('bkHeli').checked && !$('bkHeliWrap').hidden;
      if (heliOn) q.set('attributes[Add-on]', 'Helicopter for the day + aerial video ($4,000)' + (HELI_VARIANT ? '' : ' - billed separately'));
      // Where this visitor came from (read from the ad link / referrer, not typed by the customer).
      const tr = window.brenthelMeta ? window.brenthelMeta.tracking() : {};
      const src = tr.utm_source || (tr.fbclid ? 'facebook' : tr.gclid ? 'google' : '');
      if (src) q.set('attributes[Ad source]', src);
      if (tr.utm_campaign) q.set('attributes[Ad campaign]', tr.utm_campaign);
      if (tr.utm_content) q.set('attributes[Ad]', tr.utm_content);
      if (tr.fbclid || tr.gclid) q.set('attributes[Ad click]', tr.fbclid ? 'Meta' : 'Google Ads');
      let ref = ''; try { ref = sessionStorage.getItem('bm_ref') || ''; } catch (e) {}
      if (ref) q.set('attributes[Referrer]', ref);
      if (tr.landing_page) q.set('attributes[Landing page]', String(tr.landing_page).split('?')[0].slice(0, 200));
      go.href = `${STORE}/cart/${variant}:1${heliOn && HELI_VARIANT ? ',' + HELI_VARIANT + ':1' : ''}?${q.toString()}`;
      go.classList.remove('is-off');
      go.removeAttribute('aria-disabled');
    } else {
      $('bkSum').innerHTML = notice || 'Pick a start date to see your days.';
      go.href = '#';
      go.classList.add('is-off');
      go.setAttribute('aria-disabled', 'true');
    }
  }

  function open(key, heli) {
    course = COURSES[key];
    if (!course) return;
    courseKey = key;
    notice = '';
    const tabs = $('bkTabs');
    tabs.hidden = !/^[123]d$/.test(key);
    $('bkHeliWrap').hidden = !/^[123]d$/.test(key);
    tabs.querySelectorAll('[data-bk-course]').forEach(b => {
      const on = b.dataset.bkCourse === key;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-selected', on);
    });
    variant = heli && course.heli ? course.heli[0] : course.variant;
    total = heli && course.heli ? course.heli[1] : course.price;
    start = null;
    let d = addDays(new Date(new Date().toDateString()), LEAD_DAYS);
    for (let i = 0; i < 400 && !bookable(d); i++) d = addDays(d, 1);   // cap: never hang if the Hub marks every day full
    view = new Date(d.getFullYear(), d.getMonth(), 1);
    $('bkTitle').textContent = course.name + (heli && course.heli ? ' + Helicopter' : '');
    $('bkPrice').textContent = money(total);
    el.hidden = false;
    document.documentElement.classList.add('bk-open');
    render();
    if (!seatsLive || Date.now() - seatsAt > 60000) loadSeats();   // fresh seats each time the calendar opens
    el.querySelector('.bk__x').focus();
  }
  function close() { el.hidden = true; document.documentElement.classList.remove('bk-open'); }
  onSeats = () => { if (!el.hidden && course) render(); };

  // Continue: ask the Hub to hold the seat(s) for a few minutes so two people can't buy the last truck.
  // The hold id rides on the order ("Hold"); the Hub turns it into the booking when Shopify says the order is paid.
  // If the Hub can't be reached, checkout goes ahead and the team confirms the days.
  function hold(go) {
    if (holding) return;
    holding = true;
    const label = go.textContent;
    go.textContent = 'Holding your seat…';
    const ds = datesFor(start).map(iso);
    const body = { site: 'tts', course: course.name, courseKey, variant, dates: ds, seats: course.group ? (SEATS.capacity || 4) : 1 };
    fetch(HUB + '/api/hold', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: timed(5000) })
      .then(r => r.json().then(j => ({ ok: r.ok, j })))
      .then(({ ok, j }) => {
        if (j && j.full) {
          start = null;
          notice = '<b>That date just filled up.</b><br>Someone booked the last truck while you were choosing. Please pick another date.';
          render();
          loadSeats();
          return 'stop';
        }
        if (ok && j && j.holdId) {
          const u = new URL(go.href);
          u.searchParams.set('attributes[Hold]', String(j.holdId).slice(0, 80));
          go.href = u.toString();
        }
      })
      .catch(() => {})
      .then(res => {
        holding = false;
        go.textContent = label;
        if (res !== 'stop') location.href = go.href;
      });
  }

  el.addEventListener('click', e => {
    if (e.target.closest('[data-bk-close]')) return close();
    const tab = e.target.closest('[data-bk-course]');
    if (tab) return open(tab.dataset.bkCourse);
    if (e.target.closest('[data-bk-prev]')) { view = new Date(view.getFullYear(), view.getMonth() - 1, 1); return render(); }
    if (e.target.closest('[data-bk-next]')) { view = new Date(view.getFullYear(), view.getMonth() + 1, 1); return render(); }
    if (e.target.id === 'bkHeli') return render();
    const day = e.target.closest('.bk__day');
    if (day && !day.disabled) { const [y, m, d] = day.dataset.d.split('-').map(Number); start = new Date(y, m - 1, d); notice = ''; return render(); }
    const go = e.target.closest('#bkGo');
    if (go && go.classList.contains('is-off')) e.preventDefault();
    else if (go) { e.preventDefault(); hold(go); }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !el.hidden) close(); });
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-book]');
    if (t) { e.preventDefault(); return open(t.dataset.book, t.dataset.heli === 'yes'); }
    // "Check Availability / Check Dates" buttons open the same calendar (pick 1, 2 or 3 days at the top).
    // Only while availabilityUrl points on-site; an external availability page keeps its normal link.
    const a = e.target.closest('[data-avail]');
    if (a && !/^https?:/.test(window.TTS.availabilityUrl)) { e.preventDefault(); open('1d'); }
  });
  window.TTS.openBooking = open;
})();
