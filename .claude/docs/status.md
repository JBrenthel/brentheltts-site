# TTS site status (Dec 11 2026)

Source: the "Brenthel Sites Tracker" sheet in Jonathan's claude.ai project (TTS rows only). Keep this file current as items close.

## Phases
| Phase | Status | Left |
|---|---|---|
| 1 Test site on our server | Done | - |
| 2 New site vs old | Done | - |
| 3 Booking features | Mostly done | Hub endpoints (lead, availability, hold, Shopify webhooks, Booking desk) |
| 4 Suggestions and updates | Mostly done | Shopify apps (Meta + Google Purchase), Shop Pay Installments |
| 5 Go live | Ready, not started | Server prep (server-go-live.md steps 0-3, not verified yet), publish helicopter product, then Jonathan's GO |

## Open
| Task | Who | Status | Notes |
|---|---|---|---|
| Hub lead endpoint live (/api/lead) | Jonathan | To do | Forms already post to brenthel-hub-test.web.app/api/lead; email-app fallback until then |
| Check each Hub endpoint once deployed: `node tests/hub-check.js` | Both | To do | Needs network access to the Hub (blocked in the 12/8 cloud session) |
| Hub /api/availability (live seats) | Jonathan | To do | Site side live |
| Hub /api/hold (seat holds) | Jonathan | To do | Site side live |
| Shopify webhooks (paid/cancelled/refunded) -> Hub | Jonathan | To do | booking-and-hub.md section 4 |
| Hub Booking desk: closed days, group days, reschedule/credit | Jonathan | To do | |
| After purchase: confirmation email/text, waiver, client page | Jonathan | To do | Twilio planned |
| Server prep for brentheltts.com: SSH key, Origin CA cert, prod nginx site without noindex (server-go-live.md steps 0-3) | Both | Not verified | Jonathan thinks it is done. Cloud sessions can't SSH (port 22 blocked, HTTPS only): check from Claude Code on Jonathan's PC, step 1 of server-go-live.md |
| Shopify: publish "Helicopter for the Day + Aerial Video" to the Online Store channel | Jonathan | To do | Product exists (variant 68337447993558, $4,000, no tax) but is on no sales channel (checked 12/11), so cart links with the add-on fail. Then test a 1-day + helicopter checkout from test.brentheltts.com |
| Shopify: Facebook & Instagram app (Pixel 1053108124498133, Maximum) | Jonathan | To do | Sends Purchase to Meta |
| Shopify: Google & YouTube app (Ads 784-003-0811) | Jonathan | To do | Sends Purchase to Google |
| Shopify: gift certificate is a real gift card that redeems at checkout | Jonathan | To do | |
| Shopify: abandoned-checkout email | Jonathan | To do | |
| Cowlendar: move any upcoming bookings to the Hub, then uninstall | Jonathan | GO day | Decided 12/10: uninstall on GO day, not before |
| Shopify: Shop Pay Installments / financing | Jonathan | To do | |
| Go live: Shopify primary domain -> shop.brentheltts.com, cutover, DNS, Worker route, remove META_TEST_EVENT_CODE | Both | To do | Only on Jonathan's GO; server-go-live.md step 4 |
| Go-live test order with 100% code, then cancel | Both | To do | |

## Decisions (12/10)
- Prices stay $5,500 / $10,000 / $14,000 (1 / 2 / 3 day). Discount code BlackFriday10 stays on.
- Shopify products are no-tax.
- Cowlendar is uninstalled on GO day, not before.

## Done
- Dec 10: TTS Shopify access sorted. Owner login is Jonathan's own brenthel.com address (not the old shared Gmail); store email jonathan@brenthel.com. Albert + Brian stay collaborators.
- Dec 10: Shopify refund policy (= cancellation policy, incl. weather/safety paragraph) and privacy policy published.
- Dec 10: shop.brentheltts.com Connected in Shopify > Domains (not primary yet); Cloudflare `shop CNAME shops.myshopify.com` (DNS only).
- Dec 10: Helicopter add-on product created in Shopify (variant 68337447993558, $4,000, no tax). Dec 11: site sends it in the same checkout (`HELI_VARIANT` in main.js, js/meta-events.js counts it in InitiateCheckout value); not live in checkout until the product is published (see Open).
- Dec 11: "Craig Christys" -> "Craig Christy" on wins.html. site-check.js month navigation fixed for months that cross the year; 36 checks pass.
- Hetzner server brenthel-web; GitHub auto-publish every minute; Cloudflare DNS, SSL Full (strict), Web Analytics.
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
