/* ============================================================
   BRENTHEL TTS — "Ask about dates" (12/18)
   Most school bookings start as a conversation, not an online checkout. This file:
   1) puts an "Ask about dates" button next to every booking button, and a
      "Questions first? Have us call you" link in the booking calendar;
   2) shows a small step before Shopify checkout: Continue to checkout, or have us call you
      (one click to continue; checkout is never blocked);
   3) adds a sticky Call | Ask bar on phones and the phone number in the desktop header;
   4) fires Meta Lead + Google Ads lead (Hub eventId, counted once) on every inquiry,
      and Meta Contact on every tel: click.
   Inquiries post to the Hub lead intake (same as contact.html) with program, dates,
   the page/button they came from (lead_source_page) and the ad tracking.
   ============================================================ */
(function () {
  'use strict';
  var HUB_LEAD_URL = 'https://hub.brenthel.com/api/lead';
  var PHONE = '(949) 566-8555', TEL = 'tel:9495668555', FALLBACK_EMAIL = 'info@brenthel.com';
  var PROGRAMS = ['1-Day', '2-Day', '3-Day', 'Small Group', 'Large Group', 'Ride Along', 'Arrive & Race', 'Gift', 'Not sure yet'];
  var BOOK = { '1d': '1-Day', '2d': '2-Day', '3d': '3-Day', small: 'Small Group', large: 'Large Group' };
  var CART = { '68337801232598': ['Gift', 5500], '47375746138326': ['Gift', 5500], '45647580823766': ['1-Day', 5500],
    '45775844475094': ['2-Day', 10000], '45775847686358': ['3-Day', 14000], '47007964430550': ['Small Group', 15000],
    '47007964266710': ['Small Group', 16500], '47007965053142': ['Large Group', 30000], '47007965085910': ['Large Group', 31500] };
  var page = (location.pathname.split('/').pop() || 'index').replace(/\.html$/, '') || 'index';
  var PAGE_PROGRAM = { 'ride-along': 'Ride Along', 'arrive-race': 'Arrive & Race', 'gift-experience': 'Gift',
    'corporate-team-events': 'Small Group' };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var money = function (n) { return '$' + Number(n).toLocaleString('en-US'); };
  var label = function (el) { return String(el.textContent || el.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 40); };

  // ---- styles (kept here so pages need only this one file) ----
  var css = document.createElement('style');
  css.textContent = [
    '.ask-btn{cursor:pointer}',
    '.ask-link{display:block;margin:.8rem auto 0;background:none;border:0;color:var(--accent);font:inherit;font-weight:700;text-decoration:underline;cursor:pointer}',
    '.ask{position:fixed;inset:0;z-index:10050;display:flex;align-items:center;justify-content:center;padding:1rem}',
    '.ask[hidden]{display:none}',
    '.ask__scrim{position:absolute;inset:0;background:rgba(0,0,0,.75)}',
    '.ask__panel{position:relative;width:100%;max-width:460px;max-height:calc(100vh - 2rem);overflow:auto;background:var(--bg-card,#111);border:1px solid var(--border-strong,#333);border-radius:10px;padding:1.6rem 1.4rem;color:var(--text-1,#fff)}',
    '.ask__x{position:absolute;top:.5rem;right:.7rem;background:none;border:0;color:var(--text-2,#aaa);font-size:1.8rem;line-height:1;cursor:pointer}',
    '.ask__title{font-family:var(--font-display);font-size:1.45rem;margin:0 0 .3rem;text-transform:uppercase;font-style:italic}',
    '.ask__sub{color:var(--text-2,#aaa);margin:0 0 1rem;font-size:.95rem}',
    '.ask__f label{display:block;font-size:.8rem;color:var(--text-2,#aaa);margin:.55rem 0 .2rem;text-transform:uppercase;letter-spacing:.06em}',
    '.ask__f input,.ask__f select,.ask__f textarea{width:100%;box-sizing:border-box;background:var(--surface,#181818);border:1px solid var(--border-strong,#333);border-radius:6px;color:#fff;padding:.7rem .75rem;font:inherit;font-size:16px}',
    '.ask__row{display:flex;gap:.6rem}.ask__row>div{flex:1}',
    '.ask__f .btn,.ask__go .btn{width:100%;justify-content:center;text-align:center;margin-top:1rem}',
    '.ask__note{margin-top:.8rem;font-size:.95rem}',
    '.ask__note a{color:var(--accent)}',
    '.ask__hp{position:absolute;left:-9999px}',
    '.ask__go .btn{display:flex}',
    '.ask__f .btn,.ask__go .btn{white-space:normal;line-height:1.25;text-wrap:balance;padding-left:1rem;padding-right:1rem}',
    '@media (max-width:480px){.ask__f .btn,.ask__go .btn{padding:1rem .6rem;font-size:.86rem;letter-spacing:.02em}}',
    '.ask__or{color:var(--text-2,#aaa);text-align:center;margin:.9rem 0 0;font-size:.9rem}',
    // Header phone: icon on mid-size screens, full number on wide ones (the header has no room for both + Gift Cards).
    '.nav__phone{display:none;align-items:center;gap:.4rem;color:var(--text-1,#fff);font-weight:700;white-space:nowrap;text-decoration:none}',
    '.nav__phone svg{flex:none}.nav__phone span{display:none}',
    '.nav__phone:hover{color:var(--accent)}',
    '@media (min-width:1271px){.nav__phone{display:inline-flex}}',
    '@media (min-width:1900px){.nav__phone span{display:inline}}',
    '@media (min-width:1441px) and (max-width:1759px){.nav__gift{display:none}}',
    '@media (min-width:1271px) and (max-width:1340px){.nav__actions{gap:.6rem}}',
    '.askbar{display:none}',
    '@media (max-width:768px){.askbar{display:flex;position:fixed;left:0;right:0;bottom:0;z-index:9990;background:#000;border-top:1px solid var(--border-strong,#333);padding:.5rem;gap:.5rem;padding-bottom:calc(.5rem + env(safe-area-inset-bottom))}',
    '.askbar a,.askbar button{flex:1;display:flex;align-items:center;justify-content:center;min-height:46px;border-radius:6px;font:inherit;font-weight:800;font-style:italic;text-transform:uppercase;letter-spacing:.06em;font-size:.85rem;text-decoration:none;cursor:pointer}',
    '.askbar a{background:var(--accent);color:#000;border:0}',
    '.askbar button{background:transparent;color:#fff;border:1px solid var(--border-strong,#444)}',
    'body{padding-bottom:70px}html.bk-open .askbar,html.ask-open .askbar{display:none}}'
  ].join('\n');
  document.head.appendChild(css);

  // ---- the pop-up ----
  var box = document.createElement('div');
  box.className = 'ask';
  box.hidden = true;
  box.innerHTML =
    '<div class="ask__scrim" data-ask-close></div>' +
    '<div class="ask__panel" role="dialog" aria-modal="true" aria-labelledby="askTitle">' +
    '<button class="ask__x" type="button" aria-label="Close" data-ask-close>&times;</button>' +
    '<div id="askBody"></div></div>';
  document.body.appendChild(box);
  var body = box.querySelector('#askBody');
  var ctx = {};

  function open() { box.hidden = false; document.documentElement.classList.add('ask-open'); var f = box.querySelector('input,button.btn'); if (f) f.focus(); }
  function close() { box.hidden = true; document.documentElement.classList.remove('ask-open'); }
  box.addEventListener('click', function (e) { if (e.target.closest('[data-ask-close]')) close(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !box.hidden) close(); });

  // 2027-01-20 -> Jan 20, 2027
  function niceDate(d) {
    var m = String(d || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    return m ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m[2] - 1] + ' ' + Number(m[3]) + ', ' + m[1] : String(d || '');
  }
  // Dates picked in the booking calendar, if it's open.
  function pickedDates() {
    var on = document.querySelectorAll('.bk:not([hidden]) .bk__day.is-on');
    return [].map.call(on, function (b) { return niceDate(b.getAttribute('data-d')); }).join(' · ');
  }

  function showForm(o) {
    ctx = o || {};
    var prog = ctx.program || PAGE_PROGRAM[page] || 'Not sure yet';
    body.innerHTML =
      '<h3 class="ask__title" id="askTitle">Ask about dates</h3>' +
      '<p class="ask__sub">Leave your number and we\'ll call you to set up your days. No payment needed.</p>' +
      '<form class="ask__f" novalidate>' +
      '<label for="askName">Name</label><input id="askName" name="name" autocomplete="name" required>' +
      '<div class="ask__row"><div><label for="askPhone">Phone</label><input id="askPhone" name="phone" type="tel" autocomplete="tel" required></div>' +
      '<div><label for="askEmail">Email</label><input id="askEmail" name="email" type="email" autocomplete="email" required></div></div>' +
      '<label for="askProg">Program</label><select id="askProg" name="program">' +
      PROGRAMS.map(function (p) { return '<option' + (p === prog ? ' selected' : '') + '>' + esc(p) + '</option>'; }).join('') +
      (prog && PROGRAMS.indexOf(prog) < 0 ? '<option selected>' + esc(prog) + '</option>' : '') + '</select>' +
      '<div class="ask__row"><div><label for="askDates">Preferred dates</label><input id="askDates" name="dates" placeholder="e.g. mid-January" value="' + esc(ctx.dates || '') + '"></div>' +
      '<div><label for="askGroup">Group size</label><input id="askGroup" name="group_size" inputmode="numeric" placeholder="1"></div></div>' +
      '<label for="askMsg">Message (optional)</label><textarea id="askMsg" name="message" rows="3"></textarea>' +
      '<input class="ask__hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">' +
      '<button class="btn btn--primary btn--lg" type="submit">Send — we\'ll call you</button>' +
      '<div class="ask__note" role="status" hidden></div>' +
      '</form>';
    body.querySelector('form').addEventListener('submit', send);
    open();
  }

  function send(e) {
    e.preventDefault();
    var f = e.target, btn = f.querySelector('[type=submit]'), note = f.querySelector('.ask__note');
    var v = function (n) { return String((f.elements[n] || {}).value || '').trim(); };
    var say = function (h) { note.innerHTML = h; note.hidden = false; };
    var lead = {
      site: 'brentheltts.com', type: 'TTS inquiry', program: v('program'), name: v('name'), email: v('email'), phone: v('phone'),
      dates: v('dates'), group_size: v('group_size'), message: v('message'), website: v('website'),
      interests: [v('program') || 'Trophy Truck School'],
      lead_source_page: (page + ' · ' + (ctx.from || 'Ask about dates')).slice(0, 200),
      tracking: (window.brenthelMeta && window.brenthelMeta.tracking && window.brenthelMeta.tracking()) || {}
    };
    lead.tracking.page_url = location.href;
    if (!lead.name || !lead.phone || !lead.email) { say('Please add your name, phone and email.'); return; }
    if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(lead.email)) { say('Please check your email address.'); return; }
    btn.disabled = true; btn.style.opacity = .6;
    fetch(HUB_LEAD_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(lead) })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok || !j.ok) throw new Error(j.error || ('Hub ' + r.status)); return j; }); })
      .then(function (res) {
        if (res.eventId && window.brenthelMeta) window.brenthelMeta.track('Lead', { content_name: lead.program || 'Ask about dates' }, { eventId: res.eventId, browserOnly: true });
        if (res.eventId && window.brenthelGoogleLead) window.brenthelGoogleLead({ email: lead.email, phone: lead.phone, eventId: res.eventId });
        body.innerHTML = '<h3 class="ask__title" id="askTitle">Thanks ' + esc(lead.name.split(' ')[0]) + '!</h3>' +
          '<p class="ask__sub" style="margin:0">We\'ll call or email you shortly. Questions now? <a href="' + TEL + '" style="color:var(--accent)">' + PHONE + '</a>.</p>' +
          '<div class="ask__go"><button class="btn btn--outline btn--lg" type="button" data-ask-close>Close</button></div>';
      })
      .catch(function (err) {
        btn.disabled = false; btn.style.opacity = '';
        if (/email|phone/i.test(err.message)) { say(esc(err.message)); return; }
        var txt = ['Program: ' + lead.program, 'Dates: ' + lead.dates, 'Name: ' + lead.name, 'Phone: ' + lead.phone,
          'Email: ' + lead.email, 'Group size: ' + lead.group_size, '', lead.message].join('\n');
        location.href = 'mailto:' + FALLBACK_EMAIL + '?subject=' + encodeURIComponent('Trophy Truck School - ask about dates') + '&body=' + encodeURIComponent(txt);
        say('Your email app should open with your message ready to send. Or call us at <a href="' + TEL + '">' + PHONE + '</a>.');
      });
  }

  // ---- 2) step before checkout ----
  var pass = false;
  function cartInfo(href) {
    var m = String(href).match(/\/cart\/([\d:,]+)/), prog = '', total = 0;
    (m ? m[1].split(',') : []).forEach(function (part) {
      var p = part.split(':'), c = CART[p[0]];
      if (c) { prog = prog || c[0]; total += c[1] * (parseInt(p[1], 10) || 1); }
      else if (p[0] === '68337447993558') total += 4000;   // helicopter add-on
    });
    return { program: prog, total: total };
  }
  function showCheckout(link, info, dates) {
    ctx = { program: info.program, dates: dates, from: 'Before checkout' };
    body.innerHTML =
      '<h3 class="ask__title" id="askTitle">Almost there</h3>' +
      '<p class="ask__sub">' + esc(info.program ? info.program + (dates ? ' · ' + dates : '') : 'Your booking') + '</p>' +
      '<div class="ask__go"><button class="btn btn--primary btn--lg" type="button" data-ask-continue>Continue to checkout' + (info.total ? ' — ' + money(info.total) : '') + '</button>' +
      '<button class="btn btn--outline btn--lg" type="button" data-ask-call>Have questions? Have us call you</button></div>' +
      '<p class="ask__or">Or call us now: <a href="' + TEL + '" style="color:var(--accent)">' + PHONE + '</a></p>';
    body.querySelector('[data-ask-continue]').addEventListener('click', function () {
      close(); pass = true;
      try { link.click(); } finally { pass = false; }
    });
    body.querySelector('[data-ask-call]').addEventListener('click', function () {
      var bk = document.querySelector('.bk:not([hidden])');
      if (bk) { bk.hidden = true; document.documentElement.classList.remove('bk-open'); }
      showForm(ctx);
    });
    open();
  }
  // Window capture: runs before the calendar's own Continue handler and before meta-events.js
  // (so InitiateCheckout counts only when they really continue).
  window.addEventListener('click', function (e) {
    if (pass || !e.target || !e.target.closest) return;
    var go = e.target.closest('#bkGo');
    if (go) {
      if (go.classList.contains('is-off')) return;
      e.preventDefault(); e.stopImmediatePropagation();
      var sum = (document.getElementById('bkSum') || {}).textContent || '';
      var amts = sum.match(/\$[\d,]+/g), info = cartInfo(go.href);
      if (amts) info.total = parseInt(amts[amts.length - 1].replace(/\D/g, ''), 10) || info.total;
      return showCheckout(go, info, pickedDates());
    }
    var a = e.target.closest('a[href*="/cart/"]');
    if (a && !a.hasAttribute('data-book') && !a.closest('.ask')) {
      e.preventDefault(); e.stopImmediatePropagation();
      return showCheckout(a, cartInfo(a.href), '');
    }
    var ask = e.target.closest('[data-ask]');
    if (ask) { e.preventDefault(); return showForm({ program: ask.getAttribute('data-ask'), dates: pickedDates(), from: ask.getAttribute('data-ask-from') || 'Ask about dates' }); }
    var tel = e.target.closest('a[href^="tel:"]');
    if (tel && window.brenthelMeta) window.brenthelMeta.track('Contact', { content_name: page + ' · ' + (tel.getAttribute('data-ask-from') || 'phone link') });
  }, true);

  // ---- 1) "Ask about dates" next to every booking button ----
  [].forEach.call(document.querySelectorAll('a.btn[data-book], a.btn[data-avail], a.btn[href*="/cart/"]'), function (b) {
    if (b.closest('.bk, .ask, .nav, .nav__mobile') || b.nextElementSibling && b.nextElementSibling.hasAttribute('data-ask')) return;
    var cart = b.getAttribute('href') && /\/cart\//.test(b.getAttribute('href')) ? cartInfo(b.getAttribute('href')).program : '';
    var prog = BOOK[b.getAttribute('data-book')] || cart || PAGE_PROGRAM[page] || '';
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn--outline ask-btn' + (b.classList.contains('btn--lg') ? ' btn--lg' : '') + (b.classList.contains('poster-card__btn') ? ' poster-card__btn' : '');
    btn.setAttribute('data-ask', prog);
    btn.setAttribute('data-ask-from', 'Ask next to "' + label(b) + '"');
    btn.textContent = 'Ask about dates';
    b.insertAdjacentElement('afterend', btn);
  });

  // In the booking calendar: ask with the picked dates.
  var go = document.getElementById('bkGo');
  if (go) {
    var l = document.createElement('button');
    l.type = 'button'; l.className = 'ask-link'; l.textContent = 'Questions first? Have us call you';
    l.addEventListener('click', function () {
      var t = (document.getElementById('bkTitle') || {}).textContent || '';
      var prog = /1 Day/.test(t) ? '1-Day' : /2 Day/.test(t) ? '2-Day' : /3 Day/.test(t) ? '3-Day' : /Small/.test(t) ? 'Small Group' : /Large/.test(t) ? 'Large Group' : '';
      var dates = pickedDates();
      var bk = document.querySelector('.bk'); if (bk) { bk.hidden = true; document.documentElement.classList.remove('bk-open'); }
      showForm({ program: prog, dates: dates, from: 'Calendar · Have us call you' });
    });
    go.insertAdjacentElement('afterend', l);
  }

  // ---- 3) phone in the desktop header + sticky bar on phones ----
  var acts = document.querySelector('.nav__actions');
  if (acts && !acts.querySelector('.nav__phone')) {
    var ph = document.createElement('a');
    ph.className = 'nav__phone'; ph.href = TEL; ph.setAttribute('data-ask-from', 'Header phone'); ph.setAttribute('aria-label', 'Call ' + PHONE); ph.title = 'Call ' + PHONE;
    ph.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/></svg><span>' + PHONE + '</span>';
    acts.insertBefore(ph, acts.firstChild);
  }
  var bar = document.createElement('div');
  bar.className = 'askbar';
  bar.innerHTML = '<a href="' + TEL + '" data-ask-from="Mobile bar call">Call ' + PHONE + '</a>' +
    '<button type="button" data-ask="' + esc(PAGE_PROGRAM[page] || '') + '" data-ask-from="Mobile bar">Ask about dates</button>';
  document.body.appendChild(bar);

  window.TTS = window.TTS || {};
  window.TTS.ask = showForm;
})();
