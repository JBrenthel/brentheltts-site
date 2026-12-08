# TTS site status (Dec 8 2026)

Source: the "Brenthel Sites Tracker" sheet in Jonathan's claude.ai project (TTS rows only). Keep this file current as items close.

## Phases
| Phase | Status | Left |
|---|---|---|
| 1 Test site on our server | Done | - |
| 2 New site vs old | Done | - |
| 3 Booking features | Mostly done | Hub endpoints (lead, availability, hold, Shopify webhooks, Booking desk) |
| 4 Suggestions and updates | Mostly done | Shopify apps (Meta + Google Purchase), Shop Pay Installments |
| 5 Go live | Ready, not started | Shopify owner login, then Jonathan's GO |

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
| TTS Shopify: jonathan@brenthel.com as store owner, sign in in Chrome | Jonathan | To do | Unblocks every Shopify item; step-by-step in shopify-checklist.md |
| Shopify: Facebook & Instagram app (Pixel 1053108124498133, Maximum) | Both | Blocked | Sends Purchase to Meta |
| Shopify: Google & YouTube app (Ads 784-003-0811) | Both | Blocked | Sends Purchase to Google |
| Shopify: $4,000 helicopter product, then set HELI_VARIANT in main.js | Both | Blocked | |
| Shopify: gift certificate is a real gift card that redeems at checkout | Both | Blocked | |
| Shopify: paste cancellation policy into Refund policy | Both | Blocked | |
| Shopify: $5,383 vs $5,500 checkout price; abandoned-checkout email; Cowlendar review | Both | Blocked | |
| Shopify: Shop Pay Installments / financing | Jonathan | To do | |
| Go live 1-4 + remove META_TEST_EVENT_CODE | Both | To do | Only on Jonathan's GO; steps in infrastructure.md |
| Go-live test order with 100% code, then cancel | Both | To do | |

## Done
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
