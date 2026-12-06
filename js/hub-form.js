/* ============================================================
   BRENTHEL TTS — contact forms → the Brenthel Hub
   Any <form data-hub-lead> on the page posts to the Hub lead intake, which saves the lead
   (Clients → Requests & Reports), emails info@brenthel.com and sends Meta "Lead".
   The page then sends the browser copy of Lead with the Hub's event ID (counted once),
   plus the Google Ads lead conversion (AW-744962714) with the same ID.
   If the Hub can't be reached, the visitor's email app opens with the message so nothing is lost.
   ============================================================ */
(function () {
  'use strict';
  var HUB_LEAD_URL = 'https://brenthel-hub-test.web.app/api/lead';   // test Hub; switch to the live Hub at go-live
  var FALLBACK_EMAIL = 'info@brenthel.com';
  function v(f, n) { var el = f.elements[n]; return el ? String(el.value || '').trim() : ''; }
  function ids() { return (window.brenthelMeta && window.brenthelMeta.tracking && window.brenthelMeta.tracking()) || { page_url: location.href }; }
  function clean(s) { return String(s || '').replace(/[<>&"']/g, ''); }

  [].forEach.call(document.querySelectorAll('form[data-hub-lead]'), function (f) {
    var note = f.querySelector('.hub-note');
    var btn = f.querySelector('[type=submit]');
    function say(html, ok) { if (note) { note.innerHTML = html; note.style.display = 'block'; note.style.color = ok ? 'var(--text)' : 'var(--accent)'; } }
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var lead = {
        site: 'brentheltts.com', type: 'TTS inquiry', program: v(f, 'program') || f.getAttribute('data-program') || '',
        name: v(f, 'name'), email: v(f, 'email'), phone: v(f, 'phone'),
        group_size: v(f, 'group_size'), dates: v(f, 'dates'), message: v(f, 'message'),
        interests: [v(f, 'program') || f.getAttribute('data-program') || 'Trophy Truck School'],
        website: v(f, 'website'), tracking: ids()
      };
      if (!lead.email && !lead.phone) { say('Please add an email or phone number so we can reach you.'); return; }
      if (btn) { btn.disabled = true; btn.style.opacity = .6; }
      fetch(HUB_LEAD_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(lead) })
        .then(function (r) { return r.json().then(function (j) { if (!r.ok || !j.ok) throw new Error(j.error || ('Hub ' + r.status)); return j; }); })
        .then(function (res) {
          if (res.eventId && window.brenthelMeta) window.brenthelMeta.track('Lead', { content_name: lead.program || 'Contact form' }, { eventId: res.eventId, browserOnly: true });
          if (res.eventId && window.brenthelGoogleLead) window.brenthelGoogleLead({ email: lead.email, phone: lead.phone, eventId: res.eventId });
          f.reset();
          say('Thanks, ' + clean(lead.name.split(' ')[0]) + '! We got your message and will reach out shortly.', true);
        })
        .catch(function (err) {
          if (/email|phone/i.test(err.message)) { say(clean(err.message)); return; }
          var body = ['Program: ' + lead.program, 'Name: ' + lead.name, 'Email: ' + lead.email, 'Phone: ' + lead.phone,
            'Group size: ' + lead.group_size, 'Dates: ' + lead.dates, '', lead.message].join('\n');
          location.href = 'mailto:' + FALLBACK_EMAIL + '?subject=' + encodeURIComponent('Trophy Truck School inquiry') + '&body=' + encodeURIComponent(body);
          say('Your email app should open with your message ready to send. If it didn\'t, email us at <a href="mailto:' + FALLBACK_EMAIL + '">' + FALLBACK_EMAIL + '</a> or call.', true);
        })
        .then(function () { if (btn) { btn.disabled = false; btn.style.opacity = ''; } });
    });
  });
})();

/* Prefill from the link: contact.html?program=Gift%20certificate&message=... */
(function () {
  try {
    const q = new URLSearchParams(location.search);
    const prog = q.get('program'), msg = q.get('message');
    const sel = document.querySelector('form[data-hub-lead] select[name="program"]');
    if (sel && prog) { [...sel.options].forEach(o => { if (o.text === prog) sel.value = o.value || o.text; }); }
    const ta = document.querySelector('form[data-hub-lead] textarea[name="message"]');
    if (ta && msg && !ta.value) ta.value = msg;
  } catch (e) {}
})();
