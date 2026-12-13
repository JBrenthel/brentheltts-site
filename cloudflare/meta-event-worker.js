/* ============================================================
   Cloudflare Worker: POST /api/meta-event for brentheltts.com (and test.)
   Our site is static files on nginx (brenthel-school), so the Conversions API
   endpoint runs here on Cloudflare instead of an Express server.

   Routes:   test.brentheltts.com/api/meta-event   (now)
             brentheltts.com/api/meta-event        (add at go-live)
   Settings -> Variables and secrets:
     META_PIXEL_ID        = 1053108124498133        (text)
     META_CAPI_TOKEN      = <Conversions API token> (SECRET; paste in Cloudflare only)
     META_TEST_EVENT_CODE = <TEST...>               (text; delete after testing)
   Source of truth: this file in the brentheltts-site repo. Body below is
   lib/meta-capi.js from the Meta kit, unchanged except for removing exports.
   ============================================================ */

/* ============================================================
   BRENTHEL TTS — Meta Conversions API (server side)
   ES module. Runs on Node 18+ (own server) or Cloudflare Pages/Workers.

   Env vars (never commit these; .env on the server, or Cloudflare project settings):
     META_PIXEL_ID=1053108124498133
     META_CAPI_TOKEN=<token from Events Manager → Brenthel TTS → Settings → Conversions API>
     META_TEST_EVENT_CODE=<only while testing; remove after>
     META_API_VERSION=v24.0   (optional; use a current Graph API version)
   ============================================================ */

const PUBLIC_EVENTS = new Set(['PageView', 'ViewContent', 'AddToCart', 'InitiateCheckout', 'Contact']);

async function sha256(s) {
  const buf = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}
const NORMALIZE = {
  em: s => s.trim().toLowerCase(),
  ph: s => { const d = s.replace(/\D/g, ''); return d.length === 10 ? '1' + d : d; },   // US numbers
  fn: s => s.trim().toLowerCase(),
  ln: s => s.trim().toLowerCase(),
  ct: s => s.trim().toLowerCase().replace(/\s+/g, ''),
  st: s => s.trim().toLowerCase(),
  zp: s => s.trim().slice(0, 5),
  external_id: s => s.trim()
};

/** Send one event. `ev` = { event_name, event_id, event_source_url, custom_data, fbp, fbc, user:{em,ph,fn,ln,...} }
 *  `client` = { ip, ua } of the visitor (not of your server). */
async function sendMetaEvent(env, ev, client = {}) {
  const user_data = {};
  if (client.ip) user_data.client_ip_address = client.ip;
  if (client.ua) user_data.client_user_agent = client.ua;
  if (ev.fbp) user_data.fbp = ev.fbp;
  if (ev.fbc) user_data.fbc = ev.fbc;
  for (const [k, norm] of Object.entries(NORMALIZE)) {
    const v = ev.user && ev.user[k];
    if (v) user_data[k] = [await sha256(norm(String(v)))];
  }
  const payload = {
    data: [{
      event_name: ev.event_name,
      event_time: Math.floor(Date.now() / 1000),
      event_id: ev.event_id,
      event_source_url: ev.event_source_url,
      action_source: 'website',
      user_data,
      custom_data: ev.custom_data || {}
    }]
  };
  if (env.META_TEST_EVENT_CODE) payload.test_event_code = env.META_TEST_EVENT_CODE;

  const v = env.META_API_VERSION || 'v24.0';
  const url = `https://graph.facebook.com/${v}/${env.META_PIXEL_ID}/events?access_token=${encodeURIComponent(env.META_CAPI_TOKEN)}`;
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
  const text = await r.text();
  if (!r.ok) console.error('[meta-capi]', r.status, text);
  return { status: r.status, body: text };
}

/** For the public /api/meta-event route the website calls.
 *  Only browsing events are accepted here — no personal data, no Purchase
 *  (Purchase comes from Shopify's Facebook & Instagram app; Lead comes from the portal). */
async function handlePublicEvent(env, body, client) {
  if (!body || typeof body !== 'object' || !PUBLIC_EVENTS.has(body.event_name)) return { status: 400 };
  const id = String(body.event_id || '').slice(0, 64);
  if (!id) return { status: 400 };
  const custom = {};
  for (const [k, val] of Object.entries(body.custom_data || {})) {
    if (['string', 'number'].includes(typeof val)) custom[k.slice(0, 40)] = typeof val === 'string' ? val.slice(0, 200) : val;
    else if (Array.isArray(val)) custom[k.slice(0, 40)] = val.slice(0, 10).map(String);
  }
  let src = String(body.event_source_url || '');
  // Only accept page URLs from our own sites. SITE_URL is the fallback.
  if (!/^https:\/\/(test\.)?(brentheltts|brenthelindustries)\.com\//.test(src)) src = env.SITE_URL || 'https://brentheltts.com/';
  return sendMetaEvent(env, {
    event_name: body.event_name, event_id: id, event_source_url: src.slice(0, 500),
    custom_data: custom, fbp: body.fbp || undefined, fbc: body.fbc || undefined
  }, client);
}


export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname !== '/api/meta-event') return new Response('Not found', { status: 404 });
    if (request.method !== 'POST') return new Response(null, { status: 405, headers: { Allow: 'POST' } });
    if (!env.META_PIXEL_ID || !env.META_CAPI_TOKEN) return new Response(null, { status: 204 });
    const body = await request.json().catch(() => null);
    ctx.waitUntil(handlePublicEvent(env, body, {
      ip: request.headers.get('CF-Connecting-IP'),
      ua: request.headers.get('User-Agent')
    }));
    return new Response(null, { status: 204 });
  }
};
