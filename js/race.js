/* ============================================================
   BRENTHEL TTS — Arrive & Race landing page (race.html), 12/27
   One page for every race: race.html?race=mint400. Ads, page posts and emails link here.
   - Prices = the 2027 6100 / Spec column of the Hub's Arrive & Race card (Sales > Arrive & Race).
     When that card changes, change it here and in the Hub's functions/racereply.js.
   - Open trucks come live from the Hub Booking Desk. 2 or fewer shows "2 trucks left"; 0 turns
     the deposit off. If the Hub can't be reached, the page still works without the count.
   - Questions post to the Hub (same intake as contact.html) with the race and the ad they came from.
   - The $5,000 deposit is the Shopify product "Arrive & Race Deposit", one variant per race.
   ============================================================ */
(function () {
  'use strict';
  var HUB = 'https://hub.brenthel.com', STORE = 'https://shop.brentheltts.com', DEPOSIT = 5000;
  // variant '' = no online deposit for that race (ask first).
  // trucks = most open trucks to show, set by hand (Jonathan 12/27: Parker 2, KOH 2). The lower of this and the Booking Desk wins; 0 = full.
  // text = number for the Text button; leave it out for no Text button. Parker goes to Mark's cell until texting works on the sales line (Jonathan 12/27).
  var RACES = [
    { id: 'parker400', name: 'Parker 400', head: 'Race the Parker 400', the: 'the Parker 400', place: 'Parker, AZ', dates: 'Jan 13–17, 2027', start: '2027-01-13', end: '2027-01-17', price: 60000, variant: '68881556537558', trucks: 2, text: '+13175003337', video: 'sq1vhj_lZlQ' },
    { id: 'koh', name: 'KOH', head: 'Race KOH', the: 'the KOH Desert Challenge', place: 'Johnson Valley, CA', dates: 'Jan 30–31, 2027', start: '2027-01-30', end: '2027-01-31', price: 45000, variant: '68881556570326', trucks: 2, video: 'nNYO-PfH7R8' },
    { id: 'mint400', name: 'Mint 400', head: 'Race the Mint 400', the: 'the Mint 400', place: 'Las Vegas, NV', dates: 'Mar 3–7, 2027', start: '2027-03-03', end: '2027-03-07', price: 66000, variant: '68881238917334', video: '0ggwT-uOG6Q' },
    { id: 'baja250', name: 'Baja 250', head: 'Race the Baja 250', the: 'the Baja 250', place: 'Mexicali, Mexico', dates: 'Mar 17–21, 2027', start: '2027-03-17', end: '2027-03-21', price: 49500, variant: '68881238950102', video: '29iWXlGWKeg' },
    { id: 'silverstate', name: 'Silver State 300', head: 'Race the Silver State 300', the: 'the Silver State 300', place: 'Las Vegas, NV', dates: 'Apr 21–25, 2027', start: '2027-04-21', end: '2027-04-25', price: 45000, variant: '68881238982870', video: '-2sz4YGMmdQ' },
    { id: 'baja500', name: 'Baja 500', head: 'Race the Baja 500', the: 'the Baja 500', place: 'Ensenada, Mexico', dates: 'Jun 2–6, 2027', start: '2027-06-02', end: '2027-06-06', price: 82500, variant: '68881239015638', video: '29iWXlGWKeg' },
    { id: 'v2r', name: 'Vegas to Reno', head: 'Race Vegas to Reno', the: 'Vegas to Reno', place: 'Nevada', dates: 'Aug 11–14, 2027', start: '2027-08-11', end: '2027-08-14', price: 82500, variant: '68881239048406', video: '-2sz4YGMmdQ' },
    { id: 'baja400', name: 'Baja 400', head: 'Race the Baja 400', the: 'the Baja 400', place: 'Ensenada, Mexico', dates: 'Sep 8–12, 2027', start: '2027-09-08', end: '2027-09-12', price: 66000, variant: '68881239081174', video: 'WXK2wI3JXuA' },
    { id: 'laughlin', name: 'Laughlin', head: 'Race Laughlin', the: 'the Laughlin Desert Classic', place: 'Laughlin, NV', dates: 'Oct 13–17, 2027', start: '2027-10-13', end: '2027-10-17', price: 37500, variant: '68881239113942', video: '0nQlJq2FC9o' },
    { id: 'baja1000', name: 'Baja 1000', head: 'Race the Baja 1000', the: 'the Baja 1000', place: 'Starts in Ensenada, Mexico', dates: 'Nov 14–20, 2027', start: '2027-11-14', end: '2027-11-20', price: 195000, variant: '68881239146710', video: 'xM9Mg1QzNpM' }
  ];
  var $ = function (id) { return document.getElementById(id); };
  var money = function (n) { return '$' + n.toLocaleString('en-US'); };
  var today = (function () { var d = new Date(), p = function (n) { return ('0' + n).slice(-2); }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); })();
  var live = RACES.filter(function (r) { return r.start > today; });          // a race drops off once it starts
  if (!live.length) live = RACES.slice(-1);
  var left = {};                                                              // race id -> open trucks, from the Hub
  var want = String(new URLSearchParams(location.search).get('race') || '').toLowerCase();
  var race = live.filter(function (r) { return r.id === want; })[0] || live.filter(function (r) { return r.variant; })[0] || live[0];
  function tracking() { return (window.brenthelMeta && window.brenthelMeta.tracking()) || { page_url: location.href }; }

  function checkoutUrl(r) {
    var q = new URLSearchParams(), t = tracking();
    // No "Start date"/"Dates" here: those make a school booking in the Hub.
    q.set('attributes[Course]', 'Arrive & Race deposit: ' + r.name + ' 2027');
    q.set('attributes[Race]', r.id);
    q.set('attributes[Booked via]', 'brenthel-tts website');
    var src = t.utm_source || (t.fbclid ? 'facebook' : t.gclid ? 'google' : '');
    if (src) q.set('attributes[Ad source]', src);
    if (t.utm_campaign) q.set('attributes[Ad campaign]', t.utm_campaign);
    if (t.utm_content) q.set('attributes[Ad]', t.utm_content);
    if (t.fbclid || t.gclid) q.set('attributes[Ad click]', t.fbclid ? 'Meta' : 'Google Ads');
    if (t.landing_page) q.set('attributes[Landing page]', String(t.landing_page).split('?')[0].slice(0, 200));
    return STORE + '/cart/' + r.variant + ':1?' + q.toString();
  }

  function show() {
    var r = race, n = r.id in left && r.trucks != null ? Math.min(left[r.id], r.trucks) : r.id in left ? left[r.id] : r.trucks, full = n === 0, pay = !!r.variant && !full;
    $('rImg').src = 'images/race/' + r.id + '.jpg';
    $('rImg').alt = 'Brenthel race truck, ' + r.name;
    $('rPlace').textContent = r.place; $('rDates').textContent = r.dates;
    $('rHead').textContent = r.head; $('rPrice').textContent = money(r.price); $('rShort').textContent = r.the;
    var few = n > 0 && n <= 2;
    $('rOpen').hidden = !(few || full);
    $('rOpen').textContent = full ? 'Our trucks are full for this race. Ask us about the list.' : few ? (n === 1 ? '1 truck left' : n + ' trucks left') : '';
    $('rJump').hidden = !pay;
    $('resHead').textContent = pay ? 'Reserve your truck' : full ? 'This race is full' : 'Check for an open truck';
    $('resRace').textContent = r.name + ', ' + r.dates;
    $('resPrice').textContent = money(r.price);
    // Balance: 45 days before the race, 75 for the Baja 1000 (Hub quote terms). Closer than that, Mark sets it.
    var due = r.id === 'baja1000' ? 75 : 45, days = (new Date(r.start + 'T12:00') - new Date()) / 864e5;
    $('resBal').textContent = days > due ? 'The balance is due ' + due + ' days before the race.' : 'This race is close, so he\'ll go over the rest of the payment with you.';
    $('resPay').hidden = !pay; $('resAsk').hidden = pay;
    $('resWhy').textContent = full ? 'Call or message us and we\'ll tell you if a truck opens up, or which race still has one.' : 'This one is close, so call Mark first and he\'ll tell you if we have a truck for you.';
    if (pay) $('resGo').href = checkoutUrl(r);
    $('rVideo').href = 'https://www.youtube.com/watch?v=' + r.video;
    // The message is filled in so Mark can see which race and that it came from the page.
    [].forEach.call(document.querySelectorAll('a.txt'), function (a) { a.hidden = !r.text; a.href = r.text ? 'sms:' + r.text + '?&body=' + encodeURIComponent('Hi Mark, I saw ' + r.the + ' on your race page and have a question.') : '#ask'; });
    [].forEach.call(document.querySelectorAll('a.mail'), function (a) { a.href = 'mailto:info@brenthel.com?subject=' + encodeURIComponent('Arrive & Race: ' + r.name + ' 2027'); });
    [].forEach.call($('picks').children, function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-r') === r.id)); });
    document.title = r.head + ' 2027 | Brenthel Arrive & Race';
  }
  live.forEach(function (r) {
    var b = document.createElement('button');
    b.type = 'button'; b.textContent = r.name; b.setAttribute('data-r', r.id);
    b.addEventListener('click', function () {
      race = r; $('asking').hidden = false; $('thanks').hidden = true;
      try { var u = new URL(location.href); u.searchParams.set('race', r.id); u.hash = ''; history.replaceState(null, '', u); } catch (e) {}
      show(); window.scrollTo(0, 0);
    });
    $('picks').appendChild(b);
  });
  show();
  if (window.brenthelMeta) window.brenthelMeta.track('ViewContent', { content_name: 'Arrive & Race: ' + race.name, content_category: 'TTS program' });

  // Live open trucks. The Booking Desk lists each race with its start date.
  fetch(HUB + '/api/availability?full=1').then(function (r) { return r.json(); }).then(function (j) {
    (j.races || []).forEach(function (x) {
      RACES.forEach(function (r) { if (r.start === x.start && typeof x.left === 'number') left[r.id] = x.left; });
    });
    show();
  }).catch(function () {});

  // Phone, text and email taps count as Contact in Meta.
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="tel:"],a[href^="sms:"],a[href^="mailto:"]');
    if (a && window.brenthelMeta) window.brenthelMeta.track('Contact', { content_name: 'Arrive & Race: ' + race.name });
  });

  // Question form -> the Hub.
  var f = $('raceForm'), note = $('raceNote'), btn = f.querySelector('[type=submit]');
  function say(s) { note.textContent = s; note.hidden = !s; }
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    var v = function (n) { return String(f.elements[n].value || '').trim(); }, r = race;
    if (!v('name') || !v('phone') || !v('email')) { say('Please add your name, phone and email so Mark can reach you.'); return; }
    if (!f.elements.email.checkValidity()) { say('Please check your email address.'); return; }
    say(''); btn.disabled = true;
    var msg = [v('experience') ? 'Experience: ' + v('experience') : '', v('message')].filter(Boolean).join('\n');
    var lead = {
      site: 'brentheltts.com', type: 'TTS inquiry', program: 'Arrive & Race: ' + r.name, race: r.id, interests: ['Arrive & Race'],
      name: v('name'), email: v('email'), phone: v('phone'), dates: r.dates, message: msg,
      lead_source_page: 'race · ' + r.name, website: v('website'), tracking: tracking()
    };
    fetch(HUB + '/api/lead', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(lead) })
      .then(function (x) { return x.json().then(function (j) { if (!x.ok || !j.ok) throw new Error(j.error || 'Hub ' + x.status); return j; }); })
      .then(function (j) {
        if (j.eventId && window.brenthelMeta) window.brenthelMeta.track('Lead', { content_name: lead.program }, { eventId: j.eventId, browserOnly: true });
        if (j.eventId && window.brenthelGoogleLead) window.brenthelGoogleLead({ email: lead.email, phone: lead.phone, eventId: j.eventId });
        f.reset(); $('asking').hidden = true;
        $('thanks').innerHTML = 'Thanks, we got it. Mark will be in touch. Want to talk now? <a href="tel:+19495668556" style="font-weight:600">(949) 566-8556</a>';
        $('thanks').hidden = false;
      })
      .catch(function (err) {
        if (/email|phone|Too many/i.test(err.message)) { say(err.message); return; }
        location.href = 'mailto:info@brenthel.com?subject=' + encodeURIComponent('Arrive & Race: ' + r.name) + '&body=' + encodeURIComponent([lead.name, lead.phone, lead.email, '', msg].join('\n'));
        say('Your email app should open with your message. If it doesn\'t, call Mark at (949) 566-8556.');
      })
      .then(function () { btn.disabled = false; });
  });
})();
