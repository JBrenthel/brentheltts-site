# TTS Shopify checklist (store 713e42-a8)

Status 12/11: done = owner access (step 0), refund + privacy policies (step 1), helicopter product created and published to Online Store (step 2), shop.brentheltts.com connected (step 8 first half). Gift card done (step 3, variant 68337801232598; site links switched 12/11). Meta + Google apps done (step 6). Products are no-tax; prices stay $5,500 / $10,000 / $14,000 and BlackFriday10 stays on (step 4 closed). Cowlendar: uninstall on GO day.

Written 12/8/2026 so the Shopify items go fast once Jonathan is signed in. Shopify is checkout only (see CLAUDE.md).
Jonathan does every login and every account/billing/app change himself. Claude does the site-side follow-ups marked **Site**.
Menu names are Shopify admin as of late 2026; if one moved, search for it in the admin search bar.

Order matters: do step 0 first, then steps 1-6 any order. Step 7 (webhooks) waits for the Hub endpoint, step 8 waits for GO.

## 0. Make jonathan@brenthel.com the store owner (unblocks everything)
- [ ] Whoever owns the store now: **Settings > Users > (owner) > Transfer ownership** to jonathan@brenthel.com. If that person is unknown, contact Shopify Support from the store's admin with ownership proof (billing card / business docs).
- [ ] Jonathan signs in to Chrome with jonathan@brenthel.com and opens admin.shopify.com, store 713e42-a8.
- [ ] Developers (Albert etc.): **Settings > Users > Collaborators**: they request access with the collaborator code shown there (free, no staff seat needed on Basic).

## 1. Refund policy at checkout
- [ ] **Settings > Policies > Refund policy**: paste the text below (same as /cancellation-policy.html, all paragraphs approved 12/9). Save.

```
No refunds
All Brenthel Trophy Truck School bookings are final. We don't give refunds on courses, add-ons (including the helicopter day) or gift certificates. We hold a truck, a coach and a crew for every seat, and those days can't be resold on short notice.

Reschedule 7+ days out and keep your full credit
If plans change, contact us at least 7 days before your start date. The full amount you paid becomes a credit you can put toward a new date. Credits are good for 12 months from your original start date. Call (949) 566-8555 or email info@brenthel.com with your name, order number and current date. We'll confirm your credit and its expiration date in writing, and help you pick a new date when you're ready.

Less than 7 days' notice or no-show
Changes requested less than 7 days before your start date, and missed bookings, aren't eligible for a credit.

If we have to cancel
If we cancel or cut a day short for weather, course conditions or safety, we'll move you to a new date at no charge, or give you a credit for the time you didn't get.

Gift certificates
Gift certificates aren't refundable. The person who receives one can book and reschedule under the same 7-day rule.

Questions
Email info@brenthel.com or call (949) 566-8555.
```

## 2. $4,000 helicopter add-on product
- [ ] **Products > Add product**: Title "Helicopter for the Day + Aerial Video", price $4,000, no compare-at price.
- [ ] Inventory: uncheck "Track quantity". Shipping: uncheck "This is a physical product". Tax: same setting as the courses.
- [ ] Sales channels: **Online Store** must be on (cart links only work for products published there). Optional: leave it out of collections so it doesn't show in the shop by itself.
- [ ] Save, open the product, click the variant: the number at the end of the URL (`.../variants/<number>`) is the variant id. Send it to Claude.
- [ ] **Site**: set `HELI_VARIANT` in main.js, add the id to `VARIANTS` in js/meta-events.js (value 4000), run tests/site-check.js, push. The calendar then puts the helicopter in the same checkout instead of "billed separately".

## 3. Gift certificate = real Shopify gift card
Right now /products/gift-certificate (variant 47375746138326) is probably a normal product, so the buyer gets a receipt and nothing to redeem.
- [ ] Open the product and check: if it says "Gift card" product type with denominations, it's already right. Skip to the test.
- [ ] If not: **Products > Gift cards > Add gift card product**: title "1-Day Fundamentals Gift Certificate", one denomination $5,500, same photo/description. Keep the handle `gift-certificate` (rename the old product's handle first, e.g. `gift-certificate-old`, then archive it) so the site link keeps working.
- [ ] **Settings > Notifications > Gift card created**: check the email reads well (it carries the code).
- [ ] Test: buy one with a 100% discount code, then use the code at checkout on the 1-day course: total should go to $0. Cancel both orders.
- [ ] **Site**: send Claude the new variant id; Claude updates the gift `/cart/` links and `VARIANTS` in js/meta-events.js.

## 4. $5,383 vs $5,500 checkout price
The 1-day course is $5,500 on the site but showed $5,383 somewhere in checkout (about 2.1% less). Look in this order:
- [ ] **Products > Fundamentals - 1 Day**: variant price and compare-at price.
- [ ] **Discounts**: any active automatic discount, or a code that was left applied in the test.
- [ ] **Settings > Markets**: a price adjustment or rounding rule on the United States market; currency conversion if the test was from another country.
- [ ] **Settings > Taxes and duties**: "Include tax in prices" on/off.
- [ ] Tell Claude what you find; the site prices in main.js `COURSES` and js/meta-events.js `VARIANTS` must match Shopify.

## 5. Abandoned checkout email + Cowlendar
- [ ] **Marketing > Automations** (or **Settings > Notifications > Abandoned checkout**): turn on, send after 1 hour (or 10 hours), to anyone who gave an email. Edit the text to point to info@brenthel.com / (949) 566-8555.
- [ ] **Apps > Cowlendar** (old booking app): look for upcoming bookings and enter them in the Hub Booking desk (they need to count against the 4 trucks/day). Then turn it off and uninstall so customers can't book through two systems, and check that its subscription stops in **Settings > Billing**.

## 6. Ad apps + Shop Pay Installments
- [x] **Facebook & Instagram app** (done 12/10: Ads only, dataset 1053108124498133, Server + Web) (by Meta): install from the Shopify App Store, connect business portfolio Brenthel Industries (1005085086191284), Pixel/dataset 1053108124498133, Data sharing **Maximum**. It sends Purchase to Meta (the site never sends Purchase, so no double counting).
- [x] **Google & YouTube app** (done 12/10: Ads 784-003-0811, Checkout completed = primary, Server + Web): install, sign in with the Google account that has Ads 784-003-0811, turn on conversion tracking. In Google Ads, make sure only one Purchase conversion is set to Primary.
- [ ] **Settings > Payments > Shop Pay Installments**: turn on (needs Shopify Payments). Check the max order amount it allows: the $15,000 and $30,000 group packages may be over the limit, and installments then simply won't show for those.
- [ ] **Site** (optional after it's on): Claude can add "Pay over time with Shop Pay" next to prices.

## 7. Webhooks to the Hub (after the Hub's /api/shopify/webhook is deployed)
- [ ] **Settings > Notifications > Webhooks** (bottom of the page) > Create webhook, format JSON, latest API version, URL `{HUB}/api/shopify/webhook`, one each for: Order payment (orders/paid), Order cancellation, Refund create, Order update.
- [ ] The signing secret shown under the webhook list goes into the Hub's settings (Jonathan enters it; never into this repo).
- [ ] Use "Send test notification" on each, then check the Hub logged it. A sample order body with the attributes the site writes is in `tests/fixtures/shopify-orders-paid.json`.

## 8. Go live (only on Jonathan's GO): see infrastructure.md "Go-live order"
- [ ] **Settings > Domains**: connect shop.brentheltts.com, make it primary. Then the Cloudflare and cutover steps.
- [ ] Test order with a 100% code, then cancel (status.md).
