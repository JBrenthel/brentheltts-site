/* ============================================================
   BRENTHEL TTS — Meta events (browser side)
   Serve at /js/meta-events.js. Loaded by 1-head-snippet.html.
   Works with the existing main.js booking calendar — no changes to main.js needed.

   Fires automatically:
     PageView          every page
     ViewContent       you-drive, ride-along, arrive-race, options
     AddToCart         first date picked in the booking calendar (per course)
     InitiateCheckout  click on any Shopify /cart/ link (calendar "Continue", gift card, etc.)
     Lead              when the portal contact iframe reports a submit (browser copy;
                       the portal sends the server copy with the contact's details)

   Every event goes to the Pixel AND to POST /api/meta-event with the same event_id,
   so Meta counts it once. Add ?metadebug=1 to any URL to log events to the console.
   ============================================================ */
(function () {
  'use strict';
  var ENDPOINT = '/api/meta-event';
  var PORTAL_ORIGIN = 'https://portal.brenthel.com';
  var DEBUG = /[?&]metadebug=1/.test(location.search);

  // Shopify variant → price, so checkout clicks carry a value.
  var VARIANTS = {
    '45647580823766': { name: 'Fundamentals - 1 Day', value: 5500 },
    '45775844475094': { name: 'Getting the Hang of It - 2 Day', value: 10000 },
    '45775847686358': { name: 'Race Ready - 3 Day', value: 14000 },
    '47007964430550': { name: 'Small Group', value: 15000 },
    '47007964266710': { name: 'Small Group + Helicopter', value: 16500 },
    '47007965053142': { name: 'Large Group', value: 30000 },
    '47007965085910': { name: 'Large Group + Helicopter', value: 31500 },
    '47375746138326': { name: '1-Day Gift Certificate', value: 5500 },
    '68337801232598': { name: 'Gift Card - 1 Day Fundamentals', value: 5500 },
    '68337447993558': { name: 'Helicopter for the Day + Aerial Video', value: 4000 }
  };

  var PAGES = {
    'you-drive':   { content_name: 'Arrive & Drive', value: 5500, currency: 'USD' },
    'ride-along':  { content_name: 'Ride Along - Group', value: 15000, currency: 'USD' },
    'arrive-race': { content_name: 'Arrive & Race' },
    'options':     { content_name: 'Programs' }
  };

  // ---- helpers -------------------------------------------------
  function uid() {
    return (window.crypto && crypto.randomUUID) ? crypto.randomUUID()
      : Date.now().toString(36) + Math.random().toString(36).slice(2);
  }
  function cookie(n) {
    var m = document.cookie.match('(?:^|; )' + n + '=([^;]*)');
    return m ? decodeURIComponent(m[1]) : null;
  }
  // Keep the ad click ID + UTMs for the whole visit (they drop off the URL after page 1).
  var KEEP = ['fbclid', 'gclid', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
  var qs = new URLSearchParams(location.search);
  try {
    KEEP.forEach(function (k) { if (qs.get(k)) sessionStorage.setItem('bm_' + k, qs.get(k)); });
    if (qs.get('fbclid') && !sessionStorage.getItem('bm_fbc_ts')) sessionStorage.setItem('bm_fbc_ts', String(Date.now()));
  } catch (e) {}
  function kept(k) { try { return sessionStorage.getItem('bm_' + k); } catch (e) { return null; } }
  function fbc() {
    var c = cookie('_fbc');
    if (c) return c;
    var id = kept('fbclid');
    return id ? 'fb.1.' + (kept('fbc_ts') || Date.now()) + '.' + id : null;
  }
  function tracking() {
    var t = { fbp: cookie('_fbp'), fbc: fbc(), landing_page: kept('landing') || location.href };
    KEEP.forEach(function (k) { var v = kept(k); if (v) t[k] = v; });
    return t;
  }
  try { if (!sessionStorage.getItem('bm_landing')) sessionStorage.setItem('bm_landing', location.href); } catch (e) {}

  // ---- core ----------------------------------------------------
  function track(name, data, opts) {
    data = data || {}; opts = opts || {};
    var id = opts.eventId || uid();
    if (window.fbq) fbq('track', name, data, { eventID: id });
    if (!opts.browserOnly) {
      var body = JSON.stringify({
        event_name: name, event_id: id, event_source_url: location.href,
        custom_data: data, fbp: cookie('_fbp'), fbc: fbc()
      });
      try {
        if (navigator.sendBeacon) navigator.sendBeacon(ENDPOINT, new Blob([body], { type: 'application/json' }));
        else fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body, keepalive: true });
      } catch (e) {}
    }
    if (DEBUG) console.log('[meta]', name, id, data);
    return id;
  }

  // Carry the ad click + UTMs into Shopify checkout (cart permalinks keep extra params).
  function decorateCheckoutUrl(url) {
    try {
      var u = new URL(url, location.href);
      KEEP.forEach(function (k) { var v = kept(k); if (v && !u.searchParams.has(k)) u.searchParams.set(k, v); });
      return u.toString();
    } catch (e) { return url; }
  }

  // ---- automatic events ----------------------------------------
  track('PageView');

  var page = (location.pathname.split('/').pop() || 'index').replace(/\.html$/, '');
  if (PAGES[page]) {
    var vc = { content_category: 'TTS program' };
    for (var k in PAGES[page]) vc[k] = PAGES[page][k];
    track('ViewContent', vc);
  }

  function bookingData() {
    var t = document.getElementById('bkTitle'), p = document.getElementById('bkPrice');
    var v = parseInt(String(p ? p.textContent : '').replace(/[^0-9]/g, ''), 10);
    var d = { content_name: t ? t.textContent.trim() : 'Course', content_category: 'TTS booking', currency: 'USD' };
    if (!isNaN(v)) d.value = v;
    return d;
  }
  // Cart permalink /cart/<variant>:<qty>[,<variant>:<qty>...] -> every item, summed (course + helicopter add-on).
  function cartData(href) {
    var m = String(href).match(/\/cart\/([\d:,]+)/);
    var ids = [], names = [], value = 0;
    (m ? m[1].split(',') : []).forEach(function (part) {
      var p = part.split(':'), info = VARIANTS[p[0]];
      if (!info) return;
      ids.push(p[0]); names.push(info.name); value += info.value * (parseInt(p[1], 10) || 1);
    });
    return ids.length ? { content_name: names.join(' + '), content_ids: ids, content_type: 'product', value: value, currency: 'USD' }
                      : { content_category: 'TTS checkout' };
  }

  var atcSent = {};
  // Capture phase: runs before main.js re-renders the calendar, and before the browser follows a link.
  document.addEventListener('click', function (e) {
    if (!e.target || !e.target.closest) return;

    var day = e.target.closest('.bk__day');
    if (day && !day.disabled) {
      var d = bookingData();
      if (!atcSent[d.content_name]) {
        atcSent[d.content_name] = true;
        d.start_date = day.getAttribute('data-d');
        track('AddToCart', d);
      }
      return;
    }

    var a = e.target.closest('a[href*="/cart/"]');
    // data-book links only open the calendar (main.js cancels the click), so they are not a checkout.
    if (a && !a.hasAttribute('data-book') && !a.classList.contains('is-off') && a.getAttribute('aria-disabled') !== 'true') {
      track('InitiateCheckout', cartData(a.href));
      a.href = decorateCheckoutUrl(a.href);
    }
  }, true);

  // ---- portal contact iframe (portal.brenthel.com) -------------
  // 1) Hand the iframe our click IDs + UTMs so the CRM lead records its ad source.
  function sendIdsToPortal() {
    document.querySelectorAll('iframe[src^="' + PORTAL_ORIGIN + '"]').forEach(function (f) {
      try { f.contentWindow.postMessage({ type: 'brenthel:meta-ids', ids: tracking() }, PORTAL_ORIGIN); } catch (e) {}
    });
  }
  window.addEventListener('load', sendIdsToPortal);
  // 2) Portal tells us a lead was saved → browser copy of Lead with the SAME event ID
  //    (the portal already sent the server copy with name/email/phone).
  window.addEventListener('message', function (e) {
    if (e.origin !== PORTAL_ORIGIN) return;
    var m = e.data || {};
    if (m.type === 'brenthel:portal-ready') return sendIdsToPortal();
    if (m.type === 'brenthel:lead' && m.eventId) {
      track('Lead', { content_name: m.program || 'Contact form' }, { eventId: m.eventId, browserOnly: true });
    }
  });

  window.brenthelMeta = { track: track, decorateCheckoutUrl: decorateCheckoutUrl, tracking: tracking };
})();

/* ---- Google Ads lead conversion (enhanced conversions) ----
   Call after the Hub saves a lead:  brenthelGoogleLead({ email, phone, value, eventId })
   Uses the same eventId as the Meta Lead so the Hub, Meta and Google all match. */
(function () {
  var SEND_TO = 'AW-744962714/ZoL9CNGBjsYdEJr1nOMC';
  window.brenthelGoogleLead = function (d) {
    d = d || {};
    if (typeof window.gtag !== 'function') return;
    var ud = {};
    if (d.email) ud.email = String(d.email).trim().toLowerCase();
    if (d.phone) { var p = String(d.phone).replace(/\D/g, ''); if (p.length === 10) p = '1' + p; if (p) ud.phone_number = '+' + p; }
    if (ud.email || ud.phone_number) gtag('set', 'user_data', ud);
    var ev = { send_to: SEND_TO, currency: 'USD', value: d.value || 1 };
    if (d.eventId) ev.transaction_id = d.eventId;
    gtag('event', 'conversion', ev);
  };
})();
