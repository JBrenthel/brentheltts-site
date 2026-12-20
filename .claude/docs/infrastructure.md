# TTS site infrastructure (as of Dec 7 2026)

## Server: brenthel-school (Hetzner Cloud; named brenthel-web until Dec 13 2026)
- CPX11 (2 vCPU, 2 GB, 40 GB), Hillsboro OR, Ubuntu 26.04, daily backups. ~$25/mo.
- IPv4 5.78.204.36 (Primary IP, survives rebuilds). Hetzner project 16489380, server id 179168438. Root password reset by Jonathan 12/13 (he has it). SSH: `ssh -i ~/.ssh/brenthel_web root@5.78.204.36` (key on Jonathan's PC; public half .claude/server/claude-code.pub). The Hetzner web console mistypes shifted symbols (~ & > _): run repo scripts instead of typing them (e.g. .claude/server/add-key.sh).
- Production nginx site /etc/nginx/sites-available/brentheltts.com (from setup-prod.sh) with Cloudflare Origin CA cert /etc/ssl/brentheltts/origin.pem (expires 2041-12-09); test site file unchanged.
- nginx root /srv/brentheltts, config /etc/nginx/sites-available/test.brentheltts.com, server_name "test.brentheltts.com _". Dotfiles denied. Test host sends robots.txt Disallow + X-Robots-Tag noindex.
- systemd `site-sync.timer` (every 60 s) runs /usr/local/bin/site-sync.sh: git fetch + hard reset to origin/main. Ubuntu 26.04 has no cron; use systemd timers.
- The server's own deploy key (read/write) is on the repo; public half at https://test.brentheltts.com/server-deploy-key.pub. Status: /server-status.txt.
- Let's Encrypt via certbot (brenthel-ssl.timer retries until issued). Weekly limit 5 certs per name: avoid repeated rebuilds.
- ufw: 22, 80, 443.
- Lessons: quote every cloud-init runcmd line containing ": "; never put private keys in cloud-init.

## DNS + Cloudflare (account "Jonathan@brenthel.com's Account", id 7e9cac46f1d58bd3d1b75f288144f5d7, free plan)
- Registrar Enom (expires 2027-12-29, transfer-locked). Nameservers ajay/maleah.ns.cloudflare.com. Old Enom NS dns1-5.name-services.com (to undo).
- SSL/TLS Full (strict). Web Analytics on.
- Records (live since Dec 13 2026): `@ A 5.78.204.36` + `www CNAME brentheltts.com` + `test A 5.78.204.36` (all proxied); `shop CNAME shops.myshopify.com` (DNS only, Shopify primary); two `@ TXT google-site-verification=...` (the GgeMl... one is Search Console for jonathan@brenthel.com: keep); `@ TXT facebook-domain-verification=6j5ur3bmycmq2miu70i6x18ff6bbmt` (keep forever, Meta re-checks). No MX: brentheltts.com has no email addresses; all email is @brenthel.com (Google Workspace).
- Redirect rules: `https://brentheltts.com/cart*` and `/account*` -> `https://shop.brentheltts.com/...` (302, keep query).
- Rollback: `@ A 23.227.38.65` and `www CNAME shops.myshopify.com`, both DNS only.
- Note: the Cloudflare login opens on account "bp@brenthel" (brenthel.com only); brentheltts.com is under "Jonathan@brenthel.com's Account".

## Cloudflare Worker: brentheltts-meta-event (Meta Conversions API)
- Source: cloudflare/meta-event-worker.js. Routes test.brentheltts.com/api/meta-event and brentheltts.com/api/meta-event (both fail open). GET 405, POST 204.
- Variables: META_PIXEL_ID=1053108124498133 (text), META_CAPI_TOKEN (secret, set 12/7). META_TEST_EVENT_CODE deleted at go-live 12/13.
- Accepts PageView, ViewContent, AddToCart, InitiateCheckout, Contact from the browser; Lead is sent by the Hub; Purchase by the Shopify Facebook & Instagram app.
- Dashboard API writes from scripts are blocked by Cloudflare's WAF; deploy by pasting into the dashboard editor (or use wrangler from Claude Code with Jonathan's login).

## Tracking IDs
- Meta Pixel / dataset "Brenthel TTS" 1053108124498133, business portfolio Brenthel Industries 1005085086191284. Domain brentheltts.com Verified (12/7, DNS TXT).
- Google Ads 784-003-0811, tag AW-744962714, lead conversion send_to AW-744962714/ZoL9CNGBjsYdEJr1nOMC ("TTS - Lead (contact form)"). Account Active ("{cancelled}" is only in its name), auto-tagging on, enhanced conversions recording. Campaigns paused.
- Google Analytics 4: measurement ID G-L9NX5LM9FT, property 569844600, linked to Ads 784-003-0811 (12/15). It's configured on the existing AW-744962714 gtag.js loader (one loader, no second script) in the head block that tools/extras.py writes (GOOGLE_ADS_ID / GA4_ID).
- GA4 booking funnel (12/20, js/meta-events.js, sent with send_to G-L9NX5LM9FT so Google Ads never sees them): view_item (course page), check_dates (Book/Check Dates opened the calendar), add_to_cart (start date picked), begin_checkout (Continue to Shopify, value + items incl. helicopter), generate_lead (Hub saved a contact form / Ask-about-dates lead), click_to_call (phone link). purchase comes from Shopify only if the Google & YouTube app is connected to the GA4 property. meta-events.js is loaded as meta-events.js?v=YYYYMMDD (set in tools/extras.py): bump it when the file changes.
- Before 12/15 the pages loaded gtag.js for AW-744962714, but nothing set up gtag() or configured it, so the Google Ads page tag and brenthelGoogleLead() (the lead conversion) never fired. The extras.py block now adds dataLayer/gtag plus config for both AW-744962714 and G-L9NX5LM9FT.
- Cloudflare Web Analytics stays on.

## Shopify (store 713e42-a8, checkout only)
- Access (12/10): Jonathan is store owner with his own brenthel.com login; store email jonathan@brenthel.com; Albert and Brian are collaborators. shop.brentheltts.com connected (not primary until GO). Products no-tax.
- Course variants (no tax): 1-day 45647580823766 ($5,500) · 2-day 45775844475094 ($10,000) · 3-day 45775847686358 ($14,000) · Small Group 47007964430550 ($15,000; +heli 47007964266710 $16,500) · Large Group 47007965053142 ($30,000; +heli 47007965085910 $31,500) · Gift card "Gift Card - 1 Day Fundamentals" $5,500 /cart/68337801232598:1 (old non-gift-card "Gift Certificate - 1 Day" 47375746138326: archive at GO).
- Helicopter add-on 68337447993558 published to Online Store (12/11).
- Apps (12/10): Google & YouTube under jonathan@brenthel.com -> Ads 784-003-0811 (Checkout completed = primary conversion); Facebook & Instagram, Ads only, dataset 1053108124498133. Both: customer events Server + Web, Optimized. Discounts: BlackFriday10 automatic 10% (keep).
- Still to do: abandoned-checkout email, Shop Pay Installments, webhooks to the Hub (once the Hub endpoint is live), ownership to the main login (Support case). Cowlendar: uninstall on GO day.

## Go-live order (don't start until Jonathan says GO)
1. Shopify: add shop.brentheltts.com, make it the primary domain.
2. Cloudflare DNS: `shop CNAME shops.myshopify.com` (DNS only).
3. Run GitHub Action "Cutover" (type GO-LIVE): /cart/ + gift links, main.js STORE, extras.py GIFT -> https://shop.brentheltts.com.
4. Cloudflare: `@` and `www` -> 5.78.204.36 proxied; Worker route brentheltts.com/api/meta-event; redirect rule brentheltts.com/cart/* and /account/* -> https://shop.brentheltts.com (302, keep query); remove META_TEST_EVENT_CODE.
5. Server: add brentheltts.com + www to nginx server_name, get the certificate, drop noindex/robots Disallow (needs a server console session or cloud-init rebuild).
6. Switch the Hub URL from the test Hub to the live Hub: `HUB` in main.js and `HUB_LEAD_URL` in js/hub-form.js.
7. Search Console: submit sitemap.xml. Run the go-live test order (see status.md).
