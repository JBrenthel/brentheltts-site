/* Check a deployed Brenthel Hub against the site contract (.claude/docs/booking-and-hub.md, sections 1-3).
   Run from the repo root (Node 18+):
     node tests/hub-check.js                                   # test Hub, read-only checks
     node tests/hub-check.js https://<live-hub-url>            # another Hub
     node tests/hub-check.js https://<hub-url> --write         # also creates ONE real 20-min hold far in the
                                                               # future and sends the honeypot lead (should be rejected)
   Read-only mode sends only CORS preflights, GET availability and deliberately invalid POSTs (expect 400). */
'use strict';
const HUB = (process.argv.slice(2).find(a => /^https?:/.test(a)) || 'https://brenthel-hub-test.web.app').replace(/\/$/, '');
const WRITE = process.argv.includes('--write');
const ORIGINS = ['https://brentheltts.com', 'https://test.brentheltts.com'];
let failed = 0;
const check = (name, ok, detail) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok || !detail ? '' : '  -> ' + detail)); if (!ok) failed++; };
const isoDay = /^\d{4}-\d{2}-\d{2}$/;

async function call(method, path, body, origin = ORIGINS[0], extra = {}) {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 8000);
  try {
    const r = await fetch(HUB + path, { method, signal: ctl.signal, headers: Object.assign({ Origin: origin }, body ? { 'Content-Type': 'application/json' } : {}, extra), body: body ? JSON.stringify(body) : undefined });
    const text = await r.text(); let json = null; try { json = JSON.parse(text); } catch (e) {}
    return { status: r.status, headers: r.headers, text, json, ms: 0 };
  } catch (e) { return { status: 0, error: e.name === 'AbortError' ? 'no answer in 8 s' : e.message, headers: new Headers() }; }
  finally { clearTimeout(t); }
}

(async () => {
  console.log('Hub: ' + HUB + (WRITE ? '  (write checks ON)' : '  (read-only)') + '\n');

  // CORS preflight from both site origins, for each POST endpoint
  for (const origin of ORIGINS) for (const p of ['/api/lead', '/api/hold']) {
    const r = await call('OPTIONS', p, null, origin, { 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'content-type' });
    const ao = r.headers.get('access-control-allow-origin');
    check(`CORS preflight ${p} from ${origin}`, r.status >= 200 && r.status < 300 && (ao === origin || ao === '*') && /content-type/i.test(r.headers.get('access-control-allow-headers') || ''), r.error || `status ${r.status}, allow-origin ${ao}, allow-headers ${r.headers.get('access-control-allow-headers')}`);
  }

  // 2. availability
  const t0 = Date.now();
  const a = await call('GET', '/api/availability?site=tts');
  const ms = Date.now() - t0;
  check('GET /api/availability answers 200 JSON', a.status === 200 && a.json, a.error || `status ${a.status}: ${String(a.text).slice(0, 120)}`);
  check('availability answers under 4 s (site gives up at 4 s)', a.status > 0 && ms < 4000, a.error || ms + ' ms');
  check('availability has CORS header', !!a.headers.get('access-control-allow-origin'));
  const cc = a.headers.get('cache-control') || '';
  check('availability not cached over 60 s', !/max-age=(\d+)/.test(cc) || +cc.match(/max-age=(\d+)/)[1] <= 60, cc);
  if (a.json) {
    const j = a.json;
    check('capacity is a number (4)', typeof j.capacity === 'number' && j.capacity > 0, JSON.stringify(j.capacity));
    check('booked is {"YYYY-MM-DD": number}', j.booked && typeof j.booked === 'object' && Object.entries(j.booked).every(([k, v]) => isoDay.test(k) && Number.isInteger(v) && v >= 0), JSON.stringify(j.booked).slice(0, 200));
    check('closed is {"YYYY-MM-DD": "reason"}', !j.closed || (typeof j.closed === 'object' && Object.entries(j.closed).every(([k, v]) => isoDay.test(k) && typeof v === 'string')), JSON.stringify(j.closed).slice(0, 200));
    check('no day booked above capacity', Object.values(j.booked || {}).every(v => v <= j.capacity));
  }

  // 3. hold - invalid body must be refused (no hold created)
  const hb = await call('POST', '/api/hold', { site: 'tts' });
  check('POST /api/hold with no dates -> 400 JSON', hb.status === 400 && hb.json && hb.json.ok === false, hb.error || `status ${hb.status}: ${String(hb.text).slice(0, 120)}`);

  // 1. lead - invalid body must be refused
  const lb = await call('POST', '/api/lead', { site: 'brentheltts.com', type: 'TTS inquiry', name: 'hub-check' });
  check('POST /api/lead with no email/phone -> 400 JSON', lb.status === 400 && lb.json && lb.json.ok === false && typeof lb.json.error === 'string', lb.error || `status ${lb.status}: ${String(lb.text).slice(0, 120)}`);

  if (WRITE) {
    // honeypot: must be rejected (and not saved / emailed)
    const hp = await call('POST', '/api/lead', { site: 'brentheltts.com', type: 'TTS inquiry', name: 'hub-check honeypot', email: 'hub-check@example.com', website: 'http://spam.example' });
    check('honeypot lead rejected', !(hp.json && hp.json.ok === true), `status ${hp.status}: ${String(hp.text).slice(0, 120)}`);

    // one real hold on a weekday ~11 months out, then confirm it shows in availability
    let d = new Date(); d.setDate(d.getDate() + 330); while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() + 1);
    const day = d.toISOString().slice(0, 10);
    const before = (a.json && a.json.booked && a.json.booked[day]) || 0;
    const h = await call('POST', '/api/hold', { site: 'tts', course: 'Fundamentals - 1 Day', courseKey: '1d', variant: 45647580823766, dates: [day], seats: 1 });
    check(`POST /api/hold ${day} -> ok + holdId + expires`, h.status === 200 && h.json && h.json.ok === true && h.json.holdId && !isNaN(Date.parse(h.json.expires)), h.error || `status ${h.status}: ${String(h.text).slice(0, 160)}`);
    if (h.json && h.json.expires) { const mins = (Date.parse(h.json.expires) - Date.now()) / 60000; check('hold lasts about 20 minutes', mins > 15 && mins < 25, mins.toFixed(1) + ' min'); }
    const a2 = await call('GET', '/api/availability?site=tts');
    check('held seat counts in availability', a2.json && ((a2.json.booked || {})[day] || 0) === before + 1, `before ${before}, after ${a2.json && (a2.json.booked || {})[day]}`);
    const full = await call('POST', '/api/hold', { site: 'tts', course: 'Small Group', courseKey: 'small', variant: 47007964430550, dates: [day], seats: 4 });
    check('group hold on a day with a seat taken -> 409 {full:true}', full.status === 409 && full.json && full.json.full === true, `status ${full.status}: ${String(full.text).slice(0, 160)}`);
    console.log(`\nNote: the test hold on ${day} expires on its own in ~20 min.`);
  }

  console.log(failed ? `\n${failed} check(s) FAILED` : '\nAll checks passed');
  process.exit(failed ? 1 : 0);
})();
