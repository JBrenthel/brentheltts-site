# Brenthel Trophy Truck School site (brentheltts.com)

Owner: Jonathan Brenthel. Static marketing + booking site for the Brenthel Trophy Truck School in Johnson Valley, CA.
Goals: get traffic (SEO, ads), make booking/buying fast, make info and contact forms quick.
This repo is the TTS site only. The Brenthel Industries site is a separate repo (JBrenthel/brenthel-industries-site) - don't touch it from here.

Built Dec 2026 in Claude Cowork; moved to Claude Code for ongoing work. Background docs are in `.claude/docs/`:
- `status.md` - phases, what's done, what's open (start here)
- `infrastructure.md` - server, publishing, DNS/Cloudflare, Workers, tracking IDs, go-live/cutover steps
- `booking-and-hub.md` - booking calendar rules, policies, and the site <-> Brenthel Hub contract
- `race-results.md` - master race results list (wins page)
- `server-go-live.md` - step-by-step server prep for brentheltts.com (SSH access, certificate, nginx) and the GO-day switch; script in `.claude/server/setup-prod.sh`
- `go-live-playbook.md` - reusable steps (server, certificate, nginx, DNS, checks, lessons) from the Dec 13 go-live, for the Industries site or any other site on brenthel-school
- `shopify-checklist.md` - step-by-step Shopify admin tasks for Jonathan (owner transfer, refund policy, heli product, gift card, apps, webhooks)

## How publishing works
- Plain static HTML/CSS/JS. No build step, no framework. Pages are `*.html` in the repo root; shared JS in `main.js`, styles in `styles.css`.
- Push to `main` = live on https://test.brentheltts.com within ~60 s (server `brenthel-school` pulls the repo every minute with `git fetch && git reset --hard origin/main`). Check https://test.brentheltts.com/server-status.txt for the commit it's on.
- Since Dec 13 2026 production https://brentheltts.com is served by the same server and the same commit (push to `main` = live on both within ~60 s). Shopify checkout lives at shop.brentheltts.com. The test host stays noindex.
- Repo is PUBLIC: never commit secrets, tokens, passwords or personal home addresses. Secrets live only in Cloudflare Worker settings.
- Caching: Cloudflare and browsers keep .js/.css for 7 days. Pages load `styles.css?v=YYYYMMDD`, `main.js?v=YYYYMMDD` and `/js/hub-form.js?v=YYYYMMDD`: when you change either file, bump the `?v=` in every *.html (and check from outside with `curl -sI`, look at `cf-cache-status`). A change pushed without it stays invisible for up to a week (happened 12/13).
- `.claude/` (dot folder) is not served by nginx (dotfiles denied), so docs here stay off the website.

## Generated content - edit the source, not the output
GitHub Action `Site tasks` (.github/workflows/site-tasks.yml) runs on push to `tools/*.py` (or manually) and commits the result as brenthel-site-bot:
1. `tools/extras.py` - 4 landing pages built from about.html (trophy-truck-driving-experience, corporate-team-events, gift-experience, plan-your-trip), footer links (`<li data-extra>`), FAQPage JSON-LD on faq.html, Meta Pixel + Google tag head block between `<!-- meta:start -->`/`<!-- meta:end -->` on every page, privacy + cancellation pages from `tools/privacy_body.html` / `tools/cancellation_body.html`, and redirect stubs for old Shopify URLs (pages/, products/, collections/, policies/, blogs/, search/).
2. `tools/site_tasks.py` - copies any Shopify CDN images/video into assets/, compresses images once (tools/optimized.json), SEO block between `<!-- seo:start -->`/`<!-- seo:end -->` (canonical, og, twitter, JSON-LD on home), sitemap.xml.
Don't hand-edit inside those marker blocks or the generated pages; change the Python and push. Run locally with `python3 tools/extras.py && python3 tools/site_tasks.py --no-download`.

## Key code
- `main.js`
  - `window.TTS` config at top (availabilityUrl etc.).
  - Booking calendar (search "Seats per day"): `data-book="1d|2d|3d|small|large"` opens it; `data-avail` links open it too. Course variants/prices in `COURSES`. `STORE` = Shopify host for cart permalinks. `HUB` = Brenthel Hub base URL. `HELI_VARIANT` = 68337447993558, the $4,000 helicopter add-on (same checkout as the course). `LEAD_DAYS = 3`, weekdays only, 4 trucks/day.
  - Live seats from `{HUB}/api/availability`, fallback `data/seats.json`; seat hold `{HUB}/api/hold` on Continue; order attributes (Start date, Course, Dates, Add-on, Hold, Ad source/campaign/click, Referrer, Landing page) go on the Shopify cart permalink.
- `js/meta-events.js` - Meta Pixel events (PageView, ViewContent, AddToCart, InitiateCheckout, Lead) with event IDs shared with the server copy; `brenthelGoogleLead()` for the Google Ads lead conversion. `?metadebug=1` logs events.
- `js/hub-form.js` - any `<form data-hub-lead>` (contact.html, arrive-race.html) posts to `{HUB}/api/lead`; on success fires Meta Lead + Google lead with the Hub's eventId; if the Hub is down, opens the visitor's email app to info@brenthel.com.
- `cloudflare/meta-event-worker.js` - source of the Cloudflare Worker `brentheltts-meta-event` (Conversions API). Deployed by pasting into the Cloudflare dashboard; keep this file in sync with what's deployed.
- `tools/cutover.py` + `.github/workflows/cutover.yml` - go-live switch of Shopify links to shop.brentheltts.com. Manual only, requires typing GO-LIVE. Never run without Jonathan saying so.

## Rules from Jonathan
- Shopify is only for checkout (courses, gift card, parts/apparel). Leads and bookings live in the Brenthel Hub, which Jonathan builds himself (repo JBrenthel/brenthel-hub; website lead work on branch `website-leads`, not merged/deployed as of 12/7). Brian has nothing to do with the website, Hub or CRM.
- Jonathan logs in himself. Never enter passwords, tokens or API keys anywhere. DNS, Shopify, Meta and Google account changes need his OK first.
- Don't switch production / run the cutover until Jonathan says GO.
- Courses are paid in full at booking. No refunds; reschedule 7+ days out = credit good 12 months.
- Ask before anything that spends money, changes billing, sends messages, or deletes data.
- Testimonials show first name + last initial.
- Keep explanations short and plain; Jonathan isn't a developer. Emails drafted for him: short, polite, asking rather than telling.

## Testing
- Quick local check: `python3 -m http.server` in the repo root, open http://localhost:8000. Playwright (chromium) works for scripted checks of the booking calendar (mock `{HUB}/api/*` routes).
- `node --check main.js` before pushing JS.
- `node tests/site-check.js` = booking calendar + forms end to end against a mock Hub (tests/mock-hub.js). Run before pushing booking/form changes. `node tests/hub-check.js` checks the deployed Hub against the contract. See tests/README.md.
