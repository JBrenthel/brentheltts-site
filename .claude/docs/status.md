# TTS site status (Dec 15 2026)

Source: the "Brenthel Sites Tracker" sheet in Jonathan's claude.ai project (TTS rows only). Keep this file current as items close.

## Phases
| Phase | Status | Left |
|---|---|---|
| 1 Test site on our server | Done | - |
| 2 New site vs old | Done | - |
| 3 Booking features | Mostly done | Hub endpoints (lead, availability, hold, Shopify webhooks, Booking desk) |
| 4 Suggestions and updates | Mostly done | Shop Pay Installments, abandoned-checkout email (Meta + Google apps done 12/10; they send Purchase, the site never does) |
| 5 Go live | LIVE Dec 13 2026 | Go-live test order; helicopter checkout test |

## Open
(12/13: site now uses the live Hub https://hub.brenthel.com for seats, holds and leads; Shopify webhooks for order paid/cancelled/updated and refunds point at hub.brenthel.com/api/shopify/webhook. Contact-form test lead and order #1012 (Arrive & Drive, Thu 12/17) confirmed in the Hub; Cowlendar uninstalled (last charge on the Jan 9 bill); old Gift Certificate product already archived; Brian emailed for a portal lead address.)
| Task | Who | Status | Notes |
|---|---|---|---|
| Lead email from the Hub to info@brenthel.com | Jonathan | Working | 12/13 22:41 UTC test lead from the live site: saved in the live Hub, emailed to info@brenthel.com (sent from info@ to info@), Meta Lead sent (per Hub project log). Hub project is adding jonathan@, Jordan and Mark to every website lead email. Hub "[TEST copy]" emails are the Hub's own agent tests, not website leads |
| Old Shopify storefront at shop.brentheltts.com | Done 12/13 | Watch | Live theme "Pipeline" layout/theme.liquid (block right after `<head>`, published 12/13 with Jonathan's OK): home, product, collection, page, blog, article and search pages send noindex and redirect to the same path on brentheltts.com; cart, checkout, account, gift card, password and policy pages untouched; theme editor not affected. Checked: home, /pages/contact, /products/arrive-drive, /collections/all redirect; cart link still goes to checkout. Roll back: theme version history. Old site backed up 12/13 on brenthel-school: /root/backup-old-shopify-site-2026-12-13.tar.gz (23 pages + images); all 20 old sitemap URLs + Shopify standard paths checked and land on the right new page |
| Run `node tests/hub-check.js` against hub.brenthel.com | Both | To do | Node not installed on this PC 12/13; curl checks passed (CORS, availability) |
| Hub Booking desk: closed days, group days, reschedule/credit | Jonathan | To do | |
| After purchase: confirmation email/text, waiver, client page | Jonathan | To do | Twilio planned |
| Leads copy to Brian's portal (portal.brenthel.com) as a double check | Jonathan + Brian | To do | Jonathan asked 12/13. Portal is iframe-only (embed/v1.js); needs a lead API/webhook from Brian, then the Hub or hub-form.js can forward a copy |
| Test a 1-day + helicopter checkout from test.brentheltts.com (cart should show $9,500) | Jonathan | To do | Helicopter product published to Online Store 12/11 |
| Shopify ownership to the main jonathan@brenthel.com login | Jonathan | Waiting on Shopify Support | Open support case (number in Jonathan's email / Shopify Support Inbox). Chat closed waiting on "is 713e42-a8 the right store?": reply in Support Inbox or open a new chat citing the case. Keep Shopify Payments on meanwhile |
| Shopify: abandoned-checkout email | Jonathan | To do | |
| Shopify: Shop Pay Installments / financing | Jonathan | To do | |
| Go-live test order with 100% code, then cancel | Jonathan | To do | Single-use test code made in Shopify Discounts 12/13 (2 uses); delete it after. Check the booking lands in the Hub and seats drop |

## Decisions (12/10)
- Prices stay $5,500 / $10,000 / $14,000 (1 / 2 / 3 day). BlackFriday10 (automatic 10% off) stays on; JJtest code deactivated 12/10.
- Shopify products are no-tax (every course, group, helicopter and gift variant taxable = false).
- Cowlendar is uninstalled on GO day, not before.

## Done
- Dec 20: nginx 301s for old Shopify URLs added to .claude/server/setup-prod.sh (map on $request_uri, query kept): /index.html, /collections/frontpage, /collections/all, /blogs/news -> /; /pages/ride-along -> /ride-along.html; /pages/itinerary and /products/small-group -> /you-drive.html (Jonathan's call 12/20; the HTML stubs in tools/extras.py match). Tested on a local nginx with the same config: each is one 301 to a 200 page, / does not loop. LIVE 12/21: install run via the Hetzner web console (Cowork); setup-prod.sh check and an outside check both show each one 301 -> 200. sitemap.xml lists the 16 real pages only (/ plus the .html pages, no index.html, no redirect stubs), all 200. Search Console: the 35 not-indexed URLs are all expected (Shopify cart/account/system paths, old /products/* noindex, http/www redirects, /search/suggest); Validate fix not clicked on purpose. Home/logo links now go to / instead of index.html (no extra hop).
- Dec 20: GA4 booking funnel events added (view_item, check_dates, add_to_cart, begin_checkout, generate_lead, click_to_call), mirrored from the Meta events in js/meta-events.js; tests/site-check.js checks them. To do in GA4 (Jonathan): mark generate_lead as a key event; connect GA4 in the Shopify Google & YouTube app so purchase lands in the same funnel.
- Dec 15: Google Analytics 4 added: G-L9NX5LM9FT (property 569844600, linked to Ads 784-003-0811). Configured on the existing AW-744962714 gtag.js loader through the extras.py head block (GA4_ID). The same change turns on the Google Ads tag itself: before, gtag() was never set up, so the Ads page tag and the contact-form lead conversion were not firing. Verified 12/15: live pages carry it once (one loader, AW + GA4 config); GA4 Realtime showed 1 active user and page_view.
- Dec 15: Mobile menu fixed (Albert flagged it): it was taller than the phone and could not scroll, Home/Ride Along/You Drive hid under the header, Check Availability/Gift Cards fell off the bottom, and the close X sat under the header. Now scrolls, sized to the screen, sits above the header, X is an SVG icon. Tested iPhone SE/13, Pixel 7, iPad Mini. styles.css now loads as styles.css?v=YYYYMMDD: bump it in every *.html when styles change (Cloudflare caches CSS 7 days).
- Dec 13: GO-LIVE. brentheltts.com now served by brenthel-school. Server: Claude Code SSH key (~/.ssh/brenthel_web on Jonathan's PC), Cloudflare Origin CA cert (to 2041), prod nginx site (no noindex). Shopify primary = shop.brentheltts.com; Cutover action ran (commit af0c6cc); Cloudflare `@ A 5.78.204.36` + `www CNAME brentheltts.com` proxied; redirect rules /cart* and /account* -> shop (302, keep query); Worker route brentheltts.com/api/meta-event (fail open); META_TEST_EVENT_CODE deleted. Search Console domain property verified under jonathan@brenthel.com (new TXT), sitemap submitted (16 pages, Success).
- Dec 10: TTS Shopify access sorted. Owner login moved off the old shared Gmail to a plus-address of Jonathan's brenthel.com inbox (that login also owns one other store); store contact email jonathan@brenthel.com (was mark@). Albert + Brian stay collaborators.
- Dec 10: Gift card: real Shopify gift card "Gift Card - 1 Day Fundamentals", $5,500, no tax, variant 68337801232598. Dec 11: every site gift link switched: Buy buttons -> /cart/68337801232598:1, nav/footer "Gift Cards" + Details -> gift-experience.html (GIFT in tools/extras.py, VARIANTS in js/meta-events.js, cutover.py simplified).
- Dec 10: Google & YouTube app moved from bp@ / Ads 256-093-0996 to jonathan@brenthel.com / Ads 784-003-0811, conversion measurement on (Checkout completed = primary, others secondary), customer events Server + Web (Optimized). Merchant Center not connected (not needed).
- Dec 13: Home page "See It In Action" section with Jonathan's Instagram video (post DgBxuGmPthM), official Instagram embed, placed above the Google reviews. Falls back to a "Watch on Instagram" link if Instagram is blocked.
- Dec 10: Facebook & Instagram app installed, "Ads only" setup, portfolio Brenthel Industries, dataset Brenthel TTS 1053108124498133, catalog created (no FB shop), customer events Server + Web (Optimized). Sends Purchase to Meta.
- Dec 10: Shopify refund policy (= cancellation policy, incl. weather/safety paragraph) and privacy policy published.
- Dec 10: shop.brentheltts.com Connected in Shopify > Domains (not primary yet); Cloudflare `shop CNAME shops.myshopify.com` (DNS only).
- Dec 10: Helicopter add-on product created in Shopify (variant 68337447993558, $4,000, no tax). Dec 11: site sends it in the same checkout (`HELI_VARIANT` in main.js, js/meta-events.js counts it in InitiateCheckout value); published to the Online Store channel 12/11 (product page /products/helicopter-add-on exists on the old Shopify site; it's in no collection).
- Dec 11: "Craig Christys" -> "Craig Christy" on wins.html. site-check.js month navigation fixed for months that cross the year; 36 checks pass.
- Hetzner server brenthel-school; GitHub auto-publish every minute; Cloudflare DNS, SSL Full (strict), Web Analytics.
- New vs old site review. Photos + hero video on our server (home page 14.4 MB -> 2.6 MB; video 14 MB -> 1.4 MB).
- SEO: tags, business JSON-LD, sitemap, 4 landing pages, FAQ schema, Google reviews section. Redirects for all old Shopify URLs.
- On-site booking calendar; ad source/campaign/referrer/landing page saved on Shopify orders.
- Live seats + closed days + group days + seat hold (site side, commit 17f250f, Dec 7).
- Meta Pixel, domain tag and Google Ads tag on every page; Meta domain verified (DNS TXT); Conversions API Worker live with token (test events accepted Dec 7).
- Google Ads account checked: active, auto-tagging, enhanced conversions on.
- Contact + Arrive & Race forms post to the Hub (replaced portal.brenthel.com iframes).
- Cancellation & reschedule policy page; privacy policy page.
- Dec 8: tests/ added: site-check.js (booking + forms end to end vs. mock Hub, 35 checks passing), hub-check.js (contract check for the real Hub), sample Shopify webhook body. Full crawl of all 16 pages at desktop + phone: no JS errors, broken images or sideways scrolling.
- Dec 8: Check Dates / Check Availability links (58) now point to you-drive.html#courses in the HTML instead of a private claude.ai artifact. Shorter, keyword-led titles/descriptions on 11 pages. Calendar can no longer hang if the Hub marks every day full. Shopify checklist written (shopify-checklist.md).
- Sticky mobile Check Dates bar, action hero, spec card. Cutover action prepared (not run).
