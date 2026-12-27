/* Mock Brenthel Hub for site tests.
   Implements the site <-> Hub contract in .claude/docs/booking-and-hub.md (sections 1-3)
   inside Playwright request routing, so no server is needed:
     GET  {HUB}/api/availability?site=tts   -> { capacity, booked, closed }
     POST {HUB}/api/hold                    -> { ok, holdId, expires } | 409 { ok:false, full:true }
     POST {HUB}/api/lead                    -> { ok, eventId } | 400 { ok:false, error }
   Every reply carries CORS headers and OPTIONS preflights are answered, like the real Hub must.
   state.mode: 'up' (default) | 'down' (no answer -> site timeouts/fallbacks) | 'html' (200 + HTML, like a
   Firebase Hosting SPA rewrite when the function isn't deployed). */
'use strict';

const HUB = 'https://hub.brenthel.com';

function createMockHub(opts = {}) {
  const state = {
    mode: 'up',
    capacity: opts.capacity || 4,
    booked: Object.assign({}, opts.booked),
    closed: Object.assign({}, opts.closed),
    holds: [],
    leads: [],
    log: []
  };
  const cors = origin => ({
    'access-control-allow-origin': origin || '*',
    'access-control-allow-methods': 'GET, POST, OPTIONS',
    'access-control-allow-headers': 'Content-Type',
    'cache-control': 'no-store'
  });
  const json = (route, status, body, origin) =>
    route.fulfill({ status, contentType: 'application/json', headers: cors(origin), body: JSON.stringify(body) });

  async function handle(route) {
    const req = route.request();
    const url = new URL(req.url());
    const origin = req.headers().origin;
    state.log.push(req.method() + ' ' + url.pathname);
    if (state.mode === 'down') return route.abort('timedout');
    if (state.mode === 'html') return route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>Hub</title>' });
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors(origin) });

    if (url.pathname === '/api/availability' && req.method() === 'GET') {
      if (url.searchParams.get('full') === '1') return json(route, 200, { total: 4, races: opts.races || [] }, origin);
      // booked = paid seats + live holds
      const booked = Object.assign({}, state.booked);
      const now = Date.now();
      state.holds.filter(h => h.expires > now).forEach(h => h.dates.forEach(d => { booked[d] = (booked[d] || 0) + h.seats; }));
      return json(route, 200, { capacity: state.capacity, booked, closed: state.closed }, origin);
    }

    if (url.pathname === '/api/hold' && req.method() === 'POST') {
      let b; try { b = req.postDataJSON(); } catch (e) { return json(route, 400, { ok: false, error: 'bad json' }, origin); }
      if (!b || !Array.isArray(b.dates) || !b.dates.length || !(b.seats > 0)) return json(route, 400, { ok: false, error: 'dates and seats required' }, origin);
      const now = Date.now();
      const taken = d => (state.booked[d] || 0) + state.holds.filter(h => h.expires > now && h.dates.includes(d)).reduce((s, h) => s + h.seats, 0);
      const full = b.dates.some(d => state.closed[d] || taken(d) + b.seats > state.capacity);
      if (full) return json(route, 409, { ok: false, full: true }, origin);
      const hold = { holdId: 'H-' + (state.holds.length + 1001), dates: b.dates, seats: b.seats, body: b, expires: now + 20 * 60 * 1000 };
      state.holds.push(hold);
      return json(route, 200, { ok: true, holdId: hold.holdId, expires: new Date(hold.expires).toISOString() }, origin);
    }

    if (url.pathname === '/api/lead' && req.method() === 'POST') {
      let b; try { b = req.postDataJSON(); } catch (e) { return json(route, 400, { ok: false, error: 'bad json' }, origin); }
      if (b.website) return json(route, 400, { ok: false, error: 'rejected' }, origin);          // honeypot
      if (!b.email && !b.phone) return json(route, 400, { ok: false, error: 'Please add an email or phone number.' }, origin);
      const eventId = 'lead-' + (state.leads.length + 1);
      state.leads.push(Object.assign({ eventId }, b));
      return json(route, 200, { ok: true, eventId }, origin);
    }
    return json(route, 404, { ok: false, error: 'not found' }, origin);
  }

  return { HUB, state, install: ctxOrPage => ctxOrPage.route(HUB + '/**', handle) };
}

module.exports = { createMockHub, HUB };
