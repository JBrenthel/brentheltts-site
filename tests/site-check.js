/* End-to-end check of the booking calendar and contact forms against a mock Hub.
   Run from the repo root:  node tests/site-check.js
   Needs Playwright + Chromium (preinstalled in Claude Code cloud sessions). No server: the repo's files are
   served through Playwright request routing, every third-party request (fonts, Pixel, Google tag) is blocked,
   Shopify cart links are caught instead of opened. Exit code 1 if any check fails. */
'use strict';
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const { createMockHub } = require('./mock-hub');

const ROOT = path.resolve(__dirname, '..');
const BASE = 'http://tts.local';
const TYPES = { html: 'text/html', css: 'text/css', js: 'application/javascript', json: 'application/json', jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', svg: 'image/svg+xml', mp4: 'video/mp4' };

// ---- date helpers (same rules as main.js: weekdays only, earliest = today + 3) ----
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const nice = d => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }); // what visitors see
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const weekday = d => d.getDay() > 0 && d.getDay() < 6;
const today = new Date(new Date().toDateString());
function nextWeekdays(from, count, pred = () => true) {
  const out = []; let d = new Date(from);
  while (out.length < count) { if (weekday(d) && pred(d)) out.push(new Date(d)); d = addDays(d, 1); }
  return out;
}
const firstOk = addDays(today, 3);
// Test days: pick weekdays a few weeks out so they don't clash with the lead-time rule, and that the
// backup file data/seats.json leaves open (the Hub-down tests fall back to it).
const BACKUP = (() => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, 'data/seats.json'), 'utf8')); } catch (e) { return {}; } })();
const backupOpen = d => !((BACKUP.booked || {})[iso(d)]) && !((BACKUP.closed || {})[iso(d)]);
const [dFull, dClosed, dOneLeft, dFree, dSnipe, dGroupBusy] = nextWeekdays(addDays(today, 14), 6, backupOpen);
const friday = nextWeekdays(addDays(today, 14), 1, d => d.getDay() === 5)[0];

let failed = 0;
function check(name, ok, detail) {
  console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok || !detail ? '' : '  -> ' + detail));
  if (!ok) failed++;
}

function serve(route) {
  const u = new URL(route.request().url());
  let p = decodeURIComponent(u.pathname); if (p.endsWith('/')) p += 'index.html';
  let f = path.join(ROOT, p);
  if (!fs.existsSync(f) && fs.existsSync(f + '.html')) f += '.html';
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return route.fulfill({ status: 404, body: 'not found' });
  return route.fulfill({ status: 200, body: fs.readFileSync(f), contentType: TYPES[path.extname(f).slice(1)] || 'application/octet-stream' });
}

async function newContext(browser, hub, carts) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.route('**/*', route => {
    const u = route.request().url();
    if (u.startsWith(BASE)) return serve(route);
    if (u.startsWith(hub.HUB)) return route.fallback();
    if (/\/cart\//.test(u) && route.request().isNavigationRequest()) { carts.push(u); return route.fulfill({ status: 200, contentType: 'text/html', body: '<title>cart</title>' }); }
    return route.fulfill({ status: 204, body: '' });
  });
  await hub.install(ctx);
  return ctx;
}

async function openCalendar(page, url, selector) {
  await page.goto(BASE + url);
  await page.waitForTimeout(300);                 // let availability load
  await page.click(selector);
  await page.waitForSelector('.bk:not([hidden])');
}
async function showMonthOf(page, d) {
  const want = d.getFullYear() * 12 + d.getMonth();
  for (let i = 0; i < 24; i++) {
    const shown = new Date('1 ' + (await page.textContent('#bkMonth')).trim());
    const at = shown.getFullYear() * 12 + shown.getMonth();
    if (at === want) return;
    await page.click(at < want ? '[data-bk-next]' : '[data-bk-prev]');
  }
}
const dayBtn = (page, d) => page.locator(`.bk__day[data-d="${iso(d)}"]`);
const cartParams = u => { const x = new URL(u); return { path: x.pathname, q: Object.fromEntries(x.searchParams) }; };

(async () => {
  const browser = await chromium.launch();
  const booked = { [iso(dFull)]: 4, [iso(dOneLeft)]: 3, [iso(dGroupBusy)]: 1 };
  const closed = { [iso(dClosed)]: 'Race week' };

  // ---------- 1. 1-day booking with helicopter, live seats, hold ----------
  {
    const hub = createMockHub({ booked, closed }); const carts = [];
    const ctx = await newContext(browser, hub, carts); const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    // GA4: record every gtag('event', ...) (dataLayer pushes), even across the jump to the cart.
    const ga = [];
    await page.exposeFunction('__gaLog', (ev, p) => ga.push({ ev, p }));
    await page.addInitScript(() => {
      const dl = window.dataLayer = window.dataLayer || [];
      const push = dl.push.bind(dl);
      dl.push = function (a) { if (a && a[0] === 'event') window.__gaLog(a[1], JSON.parse(JSON.stringify(a[2] || {}))); return push(a); };
    });
    await openCalendar(page, '/you-drive.html?utm_source=facebook&utm_campaign=winter&fbclid=abc123', '[data-book="1d"]');
    check('availability fetched from Hub', hub.state.log.some(l => l.startsWith('GET /api/availability')));

    const firstEnabled = await page.locator('.bk__day:not([disabled])').first().getAttribute('data-d');
    check('earliest bookable day is today+3 or later (weekday)', firstEnabled >= iso(firstOk) && weekday(new Date(firstEnabled + 'T12:00')), firstEnabled);
    await showMonthOf(page, dFull);
    check('fully booked day shows Full and is disabled', (await dayBtn(page, dFull).isDisabled()) && /Full/.test(await dayBtn(page, dFull).textContent()));
    await showMonthOf(page, dClosed);
    check('closed day shows Closed and is disabled', (await dayBtn(page, dClosed).isDisabled()) && /Closed/.test(await dayBtn(page, dClosed).textContent()));
    await showMonthOf(page, dOneLeft);
    check('day with 3 of 4 booked shows "1 left"', /1 left/.test(await dayBtn(page, dOneLeft).textContent()));

    await showMonthOf(page, dFree);
    await dayBtn(page, dFree).click();
    const metaEvents = [];
    await page.route(BASE + '/api/meta-event', r => { try { metaEvents.push(r.request().postDataJSON()); } catch (e) {} return r.fulfill({ status: 204, body: '' }); });
    await page.check('#bkHeli');
    check('summary shows course + helicopter total', /\$9,500/.test(await page.textContent('#bkSum')), await page.textContent('#bkSum'));
    await page.click('#bkGo');
    // Step before checkout (12/18): one click to continue, or ask for a call.
    check('checkout step shows price', /Continue to checkout — \$9,500/.test(await page.textContent('.ask:not([hidden])').catch(() => '')));
    check('checkout step: no InitiateCheckout until Continue', !metaEvents.some(e => e.event_name === 'InitiateCheckout'));
    await page.click('[data-ask-continue]');
    await page.waitForTimeout(800);
    check('Continue goes to Shopify cart', carts.length === 1, carts.join(' '));
    if (carts[0]) {
      const { path: p, q } = cartParams(carts[0]);
      check('cart has the 1-day course + helicopter add-on', p === '/cart/45647580823766:1,68337447993558:1', p);
      check('order attribute Start date', q['attributes[Start date]'] === iso(dFree), q['attributes[Start date]']);
      check('order attribute Hold from Hub', q['attributes[Hold]'] === 'H-1001', q['attributes[Hold]']);
      check('order attribute Add-on (heli in checkout, not billed separately)', /Helicopter/.test(q['attributes[Add-on]'] || '') && !/billed separately/.test(q['attributes[Add-on]']));
      check('order attribute Ad source / Ad click', q['attributes[Ad source]'] === 'facebook' && q['attributes[Ad click]'] === 'Meta', JSON.stringify(q));
      check('order attribute Ad campaign', q['attributes[Ad campaign]'] === 'winter');
    }
    const ic = metaEvents.find(e => e.event_name === 'InitiateCheckout');
    check('InitiateCheckout value = course + helicopter ($9,500)', ic && ic.custom_data && ic.custom_data.value === 9500, JSON.stringify(ic && ic.custom_data));
    const gaEv = n => ga.find(x => x.ev === n);
    check('GA4 view_item on course page', gaEv('view_item') && gaEv('view_item').p.send_to === 'G-L9NX5LM9FT', JSON.stringify(ga.map(x => x.ev)));
    check('GA4 check_dates when the calendar opens', gaEv('check_dates') && gaEv('check_dates').p.course === '1d');
    check('GA4 add_to_cart with start date', gaEv('add_to_cart') && gaEv('add_to_cart').p.start_date === iso(dFree), JSON.stringify(gaEv('add_to_cart')));
    const bc = gaEv('begin_checkout');
    check('GA4 begin_checkout = $9,500, course + helicopter items', bc && bc.p.value === 9500 && bc.p.items.length === 2, JSON.stringify(bc));
    check('GA4 events only go to GA4 (not Google Ads)', ga.every(x => x.p.send_to === 'G-L9NX5LM9FT'));
    const h = hub.state.holds[0];
    check('hold request matches contract', h && h.body.site === 'tts' && h.body.courseKey === '1d' && h.body.seats === 1 && h.body.variant === 45647580823766 && h.dates[0] === iso(dFree), JSON.stringify(h && h.body));
    check('no JavaScript errors', !errors.length, errors.join(' | '));
    await ctx.close();
  }

  // ---------- 2. 2-day: Friday start blocked, two back-to-back dates ----------
  {
    const hub = createMockHub(); const carts = [];
    const ctx = await newContext(browser, hub, carts); const page = await ctx.newPage();
    await openCalendar(page, '/you-drive.html', '[data-book="2d"]');
    await showMonthOf(page, friday);
    check('2-day course cannot start on a Friday', await dayBtn(page, friday).isDisabled());
    const mon = nextWeekdays(addDays(friday, 1), 1)[0];
    await showMonthOf(page, mon);
    await dayBtn(page, mon).click();
    await page.click('#bkGo'); await page.click('[data-ask-continue]'); await page.waitForTimeout(800);
    const q = carts[0] ? cartParams(carts[0]).q : {};
    check('2-day order lists both dates', q['attributes[Dates]'] === iso(mon) + ', ' + iso(addDays(mon, 1)), q['attributes[Dates]']);
    check('2-day hold covers both dates', hub.state.holds[0] && hub.state.holds[0].dates.length === 2);
    await ctx.close();
  }

  // ---------- 3. Small Group takes all 4 trucks ----------
  {
    const hub = createMockHub({ booked }); const carts = [];
    const ctx = await newContext(browser, hub, carts); const page = await ctx.newPage();
    await openCalendar(page, '/ride-along.html', '#gBookBtn');
    await showMonthOf(page, dGroupBusy);
    check('group cannot book a day with any seat taken', await dayBtn(page, dGroupBusy).isDisabled());
    await showMonthOf(page, dFree);
    await dayBtn(page, dFree).click();
    await page.click('#bkGo'); await page.click('[data-ask-continue]'); await page.waitForTimeout(800);
    check('group hold asks for 4 seats', hub.state.holds[0] && hub.state.holds[0].seats === 4, JSON.stringify(hub.state.holds[0]));
    check('group cart uses Small Group variant', carts[0] && cartParams(carts[0]).path === '/cart/47007964430550:1', carts[0]);
    await ctx.close();
  }

  // ---------- 4. Last seat taken while choosing (409) ----------
  {
    const hub = createMockHub(); const carts = [];
    const ctx = await newContext(browser, hub, carts); const page = await ctx.newPage();
    await openCalendar(page, '/you-drive.html', '[data-book="1d"]');
    await showMonthOf(page, dSnipe);
    await dayBtn(page, dSnipe).click();
    hub.state.booked[iso(dSnipe)] = 4;                // someone else buys the last truck
    await page.click('#bkGo'); await page.click('[data-ask-continue]'); await page.waitForTimeout(800);
    check('409 full: customer stays on the calendar', carts.length === 0, carts.join(' '));
    check('409 full: "just filled up" message shown', /just filled up/i.test(await page.textContent('#bkSum')));
    await page.waitForTimeout(300);
    check('409 full: seats reloaded and day now Full', await dayBtn(page, dSnipe).isDisabled());
    await ctx.close();
  }

  // ---------- 5. Hub down / Hub returns HTML: fallbacks ----------
  for (const mode of ['down', 'html']) {
    const hub = createMockHub(); hub.state.mode = mode; const carts = [];
    const ctx = await newContext(browser, hub, carts); const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await openCalendar(page, '/you-drive.html', '[data-book="1d"]');
    await showMonthOf(page, dFree);
    await dayBtn(page, dFree).click();
    await page.click('#bkGo'); await page.click('[data-ask-continue]'); await page.waitForTimeout(1500);
    check(`Hub ${mode}: checkout still works`, carts.length === 1, carts.join(' '));
    check(`Hub ${mode}: no Hold attribute`, carts[0] && !cartParams(carts[0]).q['attributes[Hold]']);
    check(`Hub ${mode}: no JavaScript errors`, !errors.length, errors.join(' | '));
    await ctx.close();
  }

  // ---------- 6. Contact form -> Hub lead ----------
  {
    const hub = createMockHub(); const carts = [];
    const ctx = await newContext(browser, hub, carts); const page = await ctx.newPage();
    await page.goto(BASE + '/contact.html?gclid=g-123&utm_source=google');
    await page.fill('#tts-contact-name', 'Test Person');
    await page.fill('#tts-contact-email', 'test@example.com');
    await page.fill('#tts-contact-msg', 'Automated site check');
    await page.click('#tts-contact [type=submit]');
    await page.waitForTimeout(600);
    const lead = hub.state.leads[0];
    check('lead posted to Hub', !!lead);
    check('lead matches contract', lead && lead.site === 'brentheltts.com' && lead.type === 'TTS inquiry' && lead.email === 'test@example.com' && Array.isArray(lead.interests), JSON.stringify(lead));
    check('lead carries gclid + utm', lead && lead.tracking && lead.tracking.gclid === 'g-123' && lead.tracking.utm_source === 'google', JSON.stringify(lead && lead.tracking));
    check('thank-you message shown', /Thanks, Test/.test(await page.textContent('#tts-contact .hub-note')));
    await ctx.close();
  }
  {
    const hub = createMockHub(); hub.state.mode = 'down'; const carts = [];
    const ctx = await newContext(browser, hub, carts); const page = await ctx.newPage();
    await page.goto(BASE + '/arrive-race.html');
    await page.fill('#arrive-race-name', 'Test Person');
    await page.fill('#arrive-race-phone', '555-0100');
    await page.click('#arrive-race [type=submit]');
    await page.waitForTimeout(800);
    check('Hub down: form falls back to email app', /email app should open/i.test(await page.textContent('#arrive-race .hub-note')));
    await ctx.close();
  }

  // ---------- 7. "Ask about dates" (12/18) ----------
  {
    const hub = createMockHub(); const carts = [];
    const ctx = await newContext(browser, hub, carts); const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    const metaEvents = [];
    await page.route(BASE + '/api/meta-event', r => { try { metaEvents.push(r.request().postDataJSON()); } catch (e) {} return r.fulfill({ status: 204, body: '' }); });
    await page.goto(BASE + '/you-drive.html?fbclid=fb-1&utm_campaign=Winter&utm_content=Book%20Online');
    const asks = await page.$$eval('[data-ask]', b => b.map(x => x.getAttribute('data-ask')));
    check('ask buttons next to each booking button', asks.filter(a => a === '2-Day').length >= 1 && asks.length >= 4, asks.join(','));
    check('phone in mobile bar exists', await page.$$eval('.askbar a[href^="tel:"]', a => a.length) === 1);
    await page.click('[data-ask="2-Day"]');
    check('ask form prefills program', await page.inputValue('#askProg') === '2-Day');
    await page.click('.ask [type=submit]');
    check('ask form needs name/phone/email', /name, phone and email/.test(await page.textContent('.ask__note')));
    await page.fill('#askName', 'Test Person'); await page.fill('#askPhone', '555-0100'); await page.fill('#askEmail', 'test@example.com');
    await page.click('.ask [type=submit]'); await page.waitForTimeout(600);
    const lead = hub.state.leads[0] || {};
    check('ask lead posted with program + source page', lead.type === 'TTS inquiry' && lead.program === '2-Day' && /^you-drive · Ask next to/.test(lead.lead_source_page || ''), JSON.stringify(lead).slice(0, 300));
    check('ask lead carries fbclid + ad', lead.tracking && lead.tracking.fbclid === 'fb-1' && lead.tracking.utm_content === 'Book Online');
    check('ask thank-you shown', /Thanks Test!/.test(await page.textContent('.ask')));
    // Calendar: dates carried into the form.
    await page.click('.ask__x');
    await openCalendar(page, '/you-drive.html', '[data-book="1d"]');
    await showMonthOf(page, dFree); await dayBtn(page, dFree).click();
    await page.click('.ask-link');
    check('calendar ask prefills picked date', await page.inputValue('#askDates') === nice(dFree), await page.inputValue('#askDates'));
    // Gift link: step before checkout, then checkout.
    await page.goto(BASE + '/gift-experience.html');
    await page.click('a[href*="/cart/68337801232598"]');
    check('gift: step before checkout shows $5,500', /Continue to checkout — \$5,500/.test(await page.textContent('.ask')));
    check('gift: no cart yet', carts.length === 0);
    await page.click('[data-ask-continue]'); await page.waitForTimeout(600);
    check('gift: continue opens the cart', carts.length === 1, carts.join(' '));
    check('ask: no JavaScript errors', !errors.length, errors.join(' | '));
    await ctx.close();
  }

  // ---------- 8. Arrive & Race landing page (12/27) ----------
  {
    const hub = createMockHub({ races: [{ name: 'Mint', start: '2027-03-03', left: 4 }, { name: 'Baja 500', start: '2027-06-02', left: 2 }, { name: 'Laughlin', start: '2027-10-13', left: 0 }] });
    const carts = []; const ctx = await newContext(browser, hub, carts); const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.route(BASE + '/api/meta-event', r => r.fulfill({ status: 204, body: '' }));
    await page.goto(BASE + '/race.html?race=mint400&fbclid=fb-1&utm_source=meta&utm_campaign=ar-mint400-2027-03&utm_content=Feed'); await page.waitForTimeout(400);
    check('race: opens on the race in the link', await page.textContent('#rHead') === 'Race the Mint 400' && await page.textContent('#rPrice') === '$66,000');
    check('race: 4 open shows no count', await page.isHidden('#rOpen'));
    const url = new URL(await page.getAttribute('#resGo', 'href'));
    check('race: deposit link has variant, race, ad', /68881238917334:1/.test(url.pathname) && url.searchParams.get('attributes[Race]') === 'mint400' && url.searchParams.get('attributes[Ad campaign]') === 'ar-mint400-2027-03' && !url.searchParams.get('attributes[Start date]'), url.href);
    await page.click('#raceForm [type=submit]');
    check('race: form needs name/phone/email', /name, phone and email/.test(await page.textContent('#raceNote')));
    await page.fill('[name=name]', 'Test Person'); await page.fill('[name=phone]', '555-0100'); await page.fill('[name=email]', 'test@example.com');
    await page.selectOption('[name=experience]', 'New to racing'); await page.click('#raceForm [type=submit]'); await page.waitForTimeout(500);
    const lead = hub.state.leads[0] || {};
    check('race: lead has race, program, ad', lead.race === 'mint400' && lead.program === 'Arrive & Race: Mint 400' && lead.tracking.utm_campaign === 'ar-mint400-2027-03' && /New to racing/.test(lead.message), JSON.stringify(lead).slice(0, 300));
    check('race: thank-you shown', await page.isVisible('#thanks') && await page.isHidden('#asking'));
    await page.click('[data-r=baja500]'); check('race: 2 left shown', await page.textContent('#rOpen') === '2 trucks left' && await page.isVisible('#asking'));
    await page.click('[data-r=parker400]'); check('race: Parker shows 2 trucks left', await page.textContent('#rOpen') === '2 trucks left');
    check('race: Parker has a Text button to Mark', await page.isVisible('.bar .txt') && /^sms:\+13175003337\?&body=.*Parker/.test(await page.getAttribute('.bar .txt', 'href')));
    await page.click('[data-r=koh]'); check('race: no Text button on other races', !(await page.isVisible('.bar .txt')) && !(await page.isVisible('.row .txt'))); check('race: KOH shows its own count and takes a deposit', await page.textContent('#rOpen') === '2 trucks left' && /68881556570326:1/.test(await page.getAttribute('#resGo', 'href')));
    await page.click('[data-r=laughlin]'); check('race: full race turns deposit off', await page.isHidden('#resPay') && await page.isVisible('#resAsk'));
    for (const w of [390, 1280]) { await page.setViewportSize({ width: w, height: 800 }); check('race: no sideways scroll at ' + w, await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); }
    check('race: no JavaScript errors', !errors.length, errors.join(' | '));
    await ctx.close();
  }

  await browser.close();
  console.log(failed ? `\n${failed} check(s) FAILED` : '\nAll checks passed');
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
