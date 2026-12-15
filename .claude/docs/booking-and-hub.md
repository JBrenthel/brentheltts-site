# Booking rules and the site <-> Brenthel Hub contract

The Hub (Jonathan's own app; live at https://hub.brenthel.com since Dec 13 2026, which the site uses; old test instance https://brenthel-hub-test.web.app) is the system of record for leads and bookings. Shopify only takes payment. The Hub side is built by Jonathan in his Hub project; this file is the shared contract, so keep it in sync with the Hub when either side changes.

## Decisions (Jonathan, Dec 5-6 2026)
- Paid in full at booking (no deposits). Checkout charges full price.
- 4 trucks per day, weekdays only, earliest start = today + 3 days. Multi-day courses run on back-to-back days.
- Small / Large Group days take every truck that day.
- Helicopter for the day + aerial video: $4,000 add-on for 1/2/3-day courses (checkbox in the calendar). Shopify product "Helicopter for the Day + Aerial Video", variant 68337447993558 (`HELI_VARIANT` in main.js), goes in the same checkout as the course. Groups keep their own heli variants.
- Gift = a real Shopify gift card "Gift Card - 1 Day Fundamentals", $5,500, no tax, variant 68337801232598 (since 12/10; Shopify issues and emails the code, redeemed at checkout). The old "Gift Certificate - 1 Day" (variant 47375746138326) is retired. No any-amount gift cards. In webhooks the gift line has `gift_card: true`: record buyer/recipient, take no seats.
- Cancellation policy (cancellation-policy.html, source tools/cancellation_body.html): no refunds (courses, add-ons, gift certificates); reschedule with 7+ days' notice -> full credit good 12 months from the original start date; under 7 days or no-show -> no credit. If the school cancels for weather/safety: free reschedule or credit (approved by Jonathan 12/9). Still to paste into Shopify > Settings > Policies > Refund policy.
- Approved additions (12/6): Shopify order webhooks to the Hub, live seats, closed/blackout days, seat holds, helicopter Shopify product, post-purchase confirmation email/text with waiver + client page, reschedule/credit flow in the Hub, gift card check, Shop Pay Installments, go-live test order.
- Home page: action hero photo (images/photo-6123-jump.jpg), spec card (from $5,500 · 525 HP · 30-mile loop · pro coach), sticky mobile "Check Dates" bar. Partner logos use trimmed files assets/shop/1-, 3-, 4-trim.png (BajaKits logo 2-trim removed 12/14: no longer affiliated).

Hub URL lives in two places: `HUB` in main.js and `HUB_LEAD_URL` in js/hub-form.js. CORS on every Hub endpoint must allow https://brentheltts.com and https://test.brentheltts.com (and answer the OPTIONS preflight for Content-Type: application/json).

## 1. Leads - POST {HUB}/api/lead (site side DONE)
Body: `{ site:"brentheltts.com", type:"TTS inquiry", program, interests[], name, email, phone, group_size, dates, message, tracking{utm_*, fbclid, gclid, fbp, fbc, landing_page, page_url}, website }`
- `website` is a honeypot: reject if filled. Rate-limit by IP.
- Hub saves the lead (status New, matched to a client by email/phone), emails info@brenthel.com, sends Meta Lead via CAPI with an event ID, saves gclid for later offline conversions.
- Reply `{ ok:true, eventId }`; on bad input 400 `{ ok:false, error }`. The page then fires the browser Lead (Meta) and the Google lead conversion with the same eventId.

## 2. Live seats - GET {HUB}/api/availability?site=tts (site side DONE)
Reply, no caching or max 60 s:
```json
{ "capacity": 4,
  "booked": { "2027-01-12": 3, "2027-01-13": 4 },
  "closed": { "2027-02-03": "Race week", "2027-12-25": "Holiday" } }
```
- `booked` = seats taken per day: paid bookings + active holds. A group day = 4.
- `closed` = days blocked from the Booking desk; calendar shows "Closed".
- Fallback when the Hub doesn't answer in 4 s: data/seats.json (same shape), then every weekday open.

## 3. Seat hold - POST {HUB}/api/hold (site side DONE)
Sent on "Continue to checkout". Body: `{ site:"tts", course:"Fundamentals - 1 Day", courseKey:"1d", variant:45647580823766, dates:["2027-01-12"], seats:1 }` (groups send 4).
- Free -> create a 20-min hold, reply `{ ok:true, holdId:"H-...", expires:"ISO" }`; the site adds `Hold=<holdId>` to the Shopify order attributes.
- Taken -> 409 `{ ok:false, full:true }`; the site tells the customer the date just filled and reloads seats.
- No answer in 5 s -> checkout goes ahead without a Hold; the Hub books it from the dates.

## 4. Shopify -> Hub webhooks (Hub side TO BUILD)
Shopify admin > Settings > Notifications > Webhooks: `orders/paid`, `orders/cancelled`, `refunds/create`, `orders/updated` -> `{HUB}/api/shopify/webhook`. Verify `X-Shopify-Hmac-Sha256`; ignore duplicate order ids.
Order attributes the site writes (`note_attributes`): Start date (YYYY-MM-DD), Course, Dates (comma list), Booked via ("brenthel-tts website"), Add-on, Hold, Ad source, Ad campaign, Ad, Ad click (Meta/Google Ads), Referrer, Landing page. Variant ids are in infrastructure.md.
- Helicopter line (variant 68337447993558, $4,000) rides in the same order as a 1/2/3-day course: it is an add-on (also in the "Add-on" attribute), never a seat. Purchase events to Meta/Google come from the Shopify apps, so the Hub must not send its own Purchase (double count).
- orders/paid: create/confirm the booking, turn the hold into seats, mark the lead Booked/Won with the total, send confirmation email + text (Twilio): dates, arrival, directions (school at Pistachio Rd, Johnson Valley), what to bring, .ics invite, client-page link (waiver, rider info, emergency contact, license). Gift orders: record the code/recipient, no seats.
- orders/cancelled / refunds/create: free the seats.

## 5. Booking desk in the Hub (TO BUILD)
Seats per day, holds, closed days, group days; reschedule (7+ days -> move or 12-month credit); phone/walk-in bookings count against the same 4 seats. Every change shows up through /api/availability.

## Go-live sync checklist
1. Hub endpoints 1-4 live on the live Hub URL with CORS for brentheltts.com.
2. Change `HUB` (main.js) and `HUB_LEAD_URL` (js/hub-form.js).
3. Shopify webhooks point at the live Hub.
4. Cutover (infrastructure.md).
5. Test order with a 100% discount code: booking in the Hub, seat count drops on the site, confirmation email/text, Meta + Google Purchase. Cancel it and check the seat comes back.
