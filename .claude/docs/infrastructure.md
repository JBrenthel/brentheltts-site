# TTS site infrastructure (as of Dec 7 2026)

## Server: brenthel-web (Hetzner Cloud)
- CPX11 (2 vCPU, 2 GB, 40 GB), Hillsboro OR, Ubuntu 26.04, daily backups. ~$25/mo.
- IPv4 5.78.204.36 (Primary IP, survives rebuilds). Built entirely by cloud-init; no SSH key from Claude. Root password was emailed by Hetzner (Jonathan has it).
- Note 12/7: the Hetzner login Jonathan uses shows project 16489380 with no servers, though the server runs. Check which Hetzner account owns it (billing + backups).
- nginx root /srv/brentheltts, config /etc/nginx/sites-available/test.brentheltts.com, server_name "test.brentheltts.com _". Dotfiles denied. Test host sends robots.txt Disallow + X-Robots-Tag noindex.
- systemd `site-sync.timer` (every 60 s) runs /usr/local/bin/site-sync.sh: git fetch + hard reset to origin/main. Ubuntu 26.04 has no cron; use systemd timers.
- The server's own deploy key (read/write) is on the repo; public half at https://test.brentheltts.com/server-deploy-key.pub. Status: /server-status.txt.
- Let's Encrypt via certbot (brenthel-ssl.timer retries until issued). Weekly limit 5 certs per name: avoid repeated rebuilds.
- ufw: 22, 80, 443.
- Lessons: quote every cloud-init runcmd line containing ": "; never put private keys in cloud-init.

## DNS + Cloudflare (account "Jonathan@brenthel.com's Account", id 7e9cac46f1d58bd3d1b75f288144f5d7, free plan)
- Registrar Enom (expires 2027-12-29, transfer-locked). Nameservers ajay/maleah.ns.cloudflare.com. Old Enom NS dns1-5.name-services.com (to undo).
- SSL/TLS Full (strict). Web Analytics on.
- Records: `test A 5.78.204.36` (proxied); `@ A 23.227.38.65` + `www CNAME shops.myshopify.com` (Shopify, DNS only, live old site); `@ TXT google-site-verification=...`; `@ TXT facebook-domain-verification=6j5ur3bmycmq2miu70i6x18ff6bbmt` (keep forever, Meta re-checks).

## Cloudflare Worker: brentheltts-meta-event (Meta Conversions API)
- Source: cloudflare/meta-event-worker.js. Route test.brentheltts.com/api/meta-event (fail open). GET 405, POST 204.
- Variables: META_PIXEL_ID=1053108124498133 (text), META_CAPI_TOKEN (secret, set 12/7), META_TEST_EVENT_CODE=TEST51039 (text; remove at go-live or server events only show under Test events).
- Accepts PageView, ViewContent, AddToCart, InitiateCheckout, Contact from the browser; Lead is sent by the Hub; Purchase by the Shopify Facebook & Instagram app.
- Dashboard API writes from scripts are blocked by Cloudflare's WAF; deploy by pasting into the dashboard editor (or use wrangler from Claude Code with Jonathan's login).

## Tracking IDs
- Meta Pixel / dataset "Brenthel TTS" 1053108124498133, business portfolio Brenthel Industries 1005085086191284. Domain brentheltts.com Verified (12/7, DNS TXT).
- Google Ads 784-003-0811, tag AW-744962714, lead conversion send_to AW-744962714/ZoL9CNGBjsYdEJr1nOMC ("TTS - Lead (contact form)"). Account Active ("{cancelled}" is only in its name), auto-tagging on, enhanced conversions recording. Campaigns paused.
- Cloudflare Web Analytics; no GA4.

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
