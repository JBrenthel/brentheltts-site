# Server items for go-live (for Claude Code)

Goal: make the brenthel-school server (5.78.204.36) ready to serve **brentheltts.com** before the DNS switch:
production nginx site, certificate, no "noindex". The test host keeps its noindex.
All of this is safe to do now: until Cloudflare DNS is switched (Jonathan's GO), brentheltts.com still points at Shopify.

Tools in the repo: `.claude/server/setup-prod.sh` (also on the server at `/srv/brentheltts/.claude/server/setup-prod.sh`,
because the server pulls this repo every minute). The `.claude/` folder is not served by nginx.

## 0. Get shell access (one time, needs Jonathan)
The server was built by cloud-init with no SSH key. Root password was emailed by Hetzner when it was built (Jonathan has it).
Note: the Hetzner login Jonathan used on 12/7 showed no servers in project 16489380. Use the Hetzner account that owns brenthel-school.

1. Claude Code, on Jonathan's PC: make a key (Windows has OpenSSH):
   `ssh-keygen -t ed25519 -f ~/.ssh/brenthel_web -C claude-code-brenthel-web` (no passphrase, or Jonathan's choice).
2. Claude Code: commit the PUBLIC key to `.claude/server/claude-code.pub` and push (public keys are safe in a public repo; never commit the private key). Wait ~60 s for the server to pull.
3. Jonathan: Hetzner Console -> brenthel-school -> "Console" (web terminal) -> log in as root with the password, then type exactly:
   `mkdir -p ~/.ssh && cat /srv/brentheltts/.claude/server/claude-code.pub >> ~/.ssh/authorized_keys && chmod 600 ~/.ssh/authorized_keys`
4. Claude Code: `ssh -i ~/.ssh/brenthel_web root@5.78.204.36 hostname` should print the host name. ufw already allows port 22.
From here Claude Code runs everything over SSH. Never put the root password in the repo or in chat.

## 1. Look before changing
`ssh ... 'cat /etc/nginx/sites-available/test.brentheltts.com; ls /etc/nginx/sites-enabled; nginx -v; systemctl list-timers | grep -E "site-sync|brenthel"'`
Compare with the site block in setup-prod.sh. If the test config has location rules the prod block lacks (other than noindex/robots/status), add them to setup-prod.sh, commit, push, wait a minute.

## 2. Certificate (Cloudflare Origin CA, no DNS change needed)
1. `ssh ... 'bash /srv/brentheltts/.claude/server/setup-prod.sh csr'` -> prints a CSR (the private key stays on the server in /etc/ssl/brentheltts/origin.key).
2. Jonathan (or Claude in Chrome): Cloudflare -> brentheltts.com -> SSL/TLS -> Origin Server -> Create Certificate -> "Use my private key and CSR" -> paste the CSR -> hostnames `brentheltts.com`, `*.brentheltts.com` -> validity 15 years -> Create. Copy the certificate (PEM). It is public, so it can be pasted in chat.
3. Claude Code writes it to the server: `ssh ... 'cat > /etc/ssl/brentheltts/origin.pem' < origin.pem` (or a heredoc).
Why Origin CA and not Let's Encrypt: Let's Encrypt needs DNS already pointing at the server; Origin CA works before the switch and is trusted by Cloudflare's Full (strict) mode. Visitors see Cloudflare's own certificate.

## 3. Enable the production site
`ssh ... 'bash /srv/brentheltts/.claude/server/setup-prod.sh install && bash /srv/brentheltts/.claude/server/setup-prod.sh check'`
Expected from check: brentheltts.com 200; www -> 301 to https://brentheltts.com/; test 200; prod robots.txt says Allow + Sitemap; prod has no X-Robots-Tag; test still has noindex.
If `nginx -t` fails, nothing reloads; fix setup-prod.sh, push, rerun.

## 4. At GO (not before) - Cloudflare + site switches, in this order
Shopify first (shop.brentheltts.com primary + `shop CNAME shops.myshopify.com`), then the Cutover GitHub Action (type GO-LIVE), then:
1. Cloudflare DNS: `@ A 5.78.204.36` proxied (replace 23.227.38.65), `www CNAME brentheltts.com` proxied (replace shops.myshopify.com). Keep the TXT records.
2. Worker route `brentheltts.com/api/meta-event` -> brentheltts-meta-event (fail open). Delete META_TEST_EVENT_CODE from that Worker.
3. Cloudflare redirect rule: `brentheltts.com/cart/*` and `/account/*` -> `https://shop.brentheltts.com` same path, 302, keep query.
4. Check from outside: https://brentheltts.com, a booking (calendar -> Continue lands on shop.brentheltts.com cart), an old URL (/pages/contact), /robots.txt, /sitemap.xml.
5. Google Search Console: add brentheltts.com, submit sitemap.xml.
Rollback: put the two DNS records back to Shopify (`@ A 23.227.38.65`, `www CNAME shops.myshopify.com`, DNS only). The server needs no change to roll back.

## Afterwards
- The server keeps pulling main every minute; nothing else changes about publishing.
- Leave the SSH key in place for future server work, or remove the line from /root/.ssh/authorized_keys when done (Jonathan's call).
- Update status.md and infrastructure.md.
