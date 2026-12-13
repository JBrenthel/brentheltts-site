# Go-live playbook: static site from GitHub on a Hetzner server, behind Cloudflare

Written Dec 13 2026 from the brentheltts.com go-live, so the same steps can be reused for the
Brenthel Industries site (brenthel.com, repo JBrenthel/brenthel-industries-site) or any other site.
Hand this file to Claude Code in the other project. Lessons learned are marked **Lesson**.

Placeholders below: `DOMAIN` (e.g. brenthel.com), `NAME` (short folder name, e.g. brenthel),
`REPO` (e.g. JBrenthel/brenthel-industries-site).

## What we have now
Hetzner project "Jonathan Brenthel" (16489380), all CPX11 in Hillsboro, OR:
| Server | IP | Use |
|---|---|---|
| **brenthel-school** (named brenthel-web until Dec 13) | 5.78.204.36 | brentheltts.com + test.brentheltts.com |
| **brenthel-industries** | 5.78.213.157 | Brenthel Industries site (brenthel.com) |
| brenthelstays | 5.78.206.90 | Brenthel Stays (rentals), not a website project |

- **brenthel-school:** Ubuntu 26.04, nginx 1.28. SSH works with Jonathan's PC key `~\.ssh\brenthel_web` (private, never commit;
  public half in the TTS repo `.claude/server/claude-code.pub`). Test: `ssh -i ~/.ssh/brenthel_web root@5.78.204.36 hostname` -> `brenthel-school`.
  Publishing: `/usr/local/bin/site-sync.sh` + `site-sync.timer` (every 60 s) does `git fetch && git reset --hard origin/main`
  in `/srv/brentheltts` (SSH deploy key `/srv/deploy_key.pub`).
- **brenthel-industries:** Claude has no SSH access yet. Do step 0 for it (same PC key is fine: add the same public key
  to that server, then `ssh -i ~/.ssh/brenthel_web root@5.78.213.157 hostname`). Then step 1: it was probably built the same way
  (cloud-init, nginx, site-sync from its own repo, a test host); check before assuming. Step 2 is only needed if it isn't set up yet.
- To rename a server: Hetzner -> server page -> click the name -> type -> OK, then on the server
  `hostnamectl set-hostname <name>` and fix the name in `/etc/hosts` (cloud-init also takes the Hetzner name on reboot).
- Cloudflare: brentheltts.com is in **Jonathan's own Cloudflare account** (the one named after his main login).
  The Cloudflare login opens first on a **different account (named "bp@...")**, which holds **brenthel.com**.
  Use the account switcher (top left) and check which account you are in before changing anything.

## Rules (Jonathan)
- Jonathan logs in himself. Claude never types passwords, tokens or keys into any site. Never put the root password in chat or a repo.
- DNS, Shopify, Meta, Google account changes need Jonathan's OK. Don't switch DNS until he says GO.
- Public repos: no secrets. Public keys and Cloudflare Origin certificates (PEM) are fine; private keys never leave the server.

## 0. SSH access (for any server Claude can't reach yet, e.g. brenthel-industries)
1. On the PC: `ssh-keygen -t ed25519 -f ~/.ssh/<name> -C claude-code-<server>` (no passphrase).
2. Commit only the `.pub` file to the repo the server pulls; wait 60 s.
3. Jonathan: Hetzner -> server -> **`>_`** button (top right, next to Actions) = web console. Log in as root.
   - If the password fails: **Rescue tab -> Reset root password** (NOT "Enable rescue & power cycle": that boots a rescue system).
   - **Lesson:** the Hetzner web console mistypes shifted symbols (`~ & > _` came out as `` ` 7 . -``).
     Don't make Jonathan type long commands. Put a small script in the repo and have him type only
     `bash /srv/<folder>/.claude/server/add-key.sh` (letters, slashes, dots, dashes only). Our script:
     ```bash
     #!/bin/bash
     set -e
     K=/srv/brentheltts/.claude/server/claude-code.pub
     A=/root/.ssh/authorized_keys
     mkdir -p /root/.ssh; chmod 700 /root/.ssh; touch "$A"
     grep -qxF "$(cat "$K")" "$A" || cat "$K" >> "$A"
     chmod 600 "$A"; tail -1 "$A"; echo "KEY OK"
     ```
4. `ssh -i ~/.ssh/<name> -o BatchMode=yes root@<ip> hostname` must print the host name.

**Lesson (Windows):** Git may need installing (`winget install --id Git.Git`); clone with
`git -c core.longpaths=true clone -c core.longpaths=true ...`. PowerShell 5.1 strips double quotes inside
`ssh 'remote command'`; for anything complex, write a script with LF endings, `scp` it to /tmp, run it, delete it.

## 1. Look first (read-only)
```
ssh ... 'ls /etc/nginx/sites-enabled; cat /etc/nginx/sites-available/*; systemctl list-timers --no-pager | grep -E "site-sync|brenthel"; ls /srv'
```
And from outside: `curl -sI https://DOMAIN/` (who answers today? Shopify, Wix, another host?) and list the
current Cloudflare DNS records. **Write them all down before changing anything** (that is the rollback).
For brenthel.com in particular, keep every mail record untouched: MX (Google Workspace), SPF/DKIM/DMARC TXT,
and subdomains in use: `hub.brenthel.com` (the Hub), `mail.brenthel.com` (marketing email sender),
`portal.brenthel.com` (Brian's portal). Only the website records (`@` and `www`) change at GO.

## 2. Put the site on the server (skip if step 1 shows it is already there and syncing)
1. Folder: `git clone https://github.com/REPO.git /srv/NAME` if the repo is public.
   If private: make a deploy key on the server (`ssh-keygen -t ed25519 -f /root/.ssh/NAME_deploy -N ""`),
   Jonathan adds the `.pub` in GitHub -> repo -> Settings -> Deploy keys (read-only), clone with
   `GIT_SSH_COMMAND="ssh -i /root/.ssh/NAME_deploy" git clone git@github.com:REPO.git /srv/NAME`.
2. Sync every minute: extend `/usr/local/bin/site-sync.sh` with a second block (or a second script + timer):
   ```bash
   cd /srv/NAME && git fetch -q origin main && git reset -q --hard origin/main
   git log -1 --format='%h %s' > /srv/NAME-status.txt
   ```
   Don't break the existing brentheltts block. Test: push a commit, see it on the server within 60 s.
3. Optional test host (like test.brentheltts.com): `test.DOMAIN` with `X-Robots-Tag: noindex` and
   `robots.txt` = `Disallow: /`. Needs a DNS record `test A 5.78.204.36` (proxied) and the same Origin certificate.

## 3. Certificate: Cloudflare Origin CA (works before DNS points at the server)
1. On the server (key never leaves it):
   ```bash
   D=/etc/ssl/NAME; mkdir -p $D; chmod 700 $D
   openssl req -new -newkey rsa:2048 -nodes -keyout $D/origin.key -out $D/origin.csr \
     -subj "/CN=DOMAIN" -addext "subjectAltName=DNS:DOMAIN,DNS:*.DOMAIN"
   chmod 600 $D/origin.key; cat $D/origin.csr
   ```
2. Cloudflare (right account!) -> DOMAIN -> SSL/TLS -> Origin Server -> Create Certificate ->
   "Use my private key and CSR" -> paste CSR -> hostnames `DOMAIN`, `*.DOMAIN` -> 15 years -> Create.
   Claude in Chrome can do this once Jonathan has signed in to Cloudflare.
3. Save the PEM Cloudflare shows as `/etc/ssl/NAME/origin.pem` and check it matches the key:
   ```bash
   [ "$(openssl x509 -noout -pubkey -in $D/origin.pem | sha256sum)" = "$(openssl pkey -pubout -in $D/origin.key | sha256sum)" ] && echo MATCH
   ```
4. Cloudflare SSL/TLS mode must be **Full (strict)** for DOMAIN before GO.

## 4. nginx site (indexable production)
Copy of what brentheltts.com uses (`.claude/server/setup-prod.sh` in the TTS repo), with placeholders:
```nginx
server { listen 80; listen [::]:80; server_name DOMAIN www.DOMAIN; return 301 https://DOMAIN$request_uri; }
server {
    listen 443 ssl; listen [::]:443 ssl;
    server_name www.DOMAIN;
    ssl_certificate /etc/ssl/NAME/origin.pem; ssl_certificate_key /etc/ssl/NAME/origin.key;
    return 301 https://DOMAIN$request_uri;
}
server {
    listen 443 ssl; listen [::]:443 ssl;
    server_name DOMAIN;
    ssl_certificate /etc/ssl/NAME/origin.pem; ssl_certificate_key /etc/ssl/NAME/origin.key;
    root /srv/NAME; index index.html;
    location = /robots.txt { default_type text/plain; return 200 "User-agent: *\nAllow: /\nSitemap: https://DOMAIN/sitemap.xml\n"; }
    location ~ /\. { deny all; }            # hides .claude/, .git/, .github/
    location ~ ^/tools/ { return 404; }     # add any other source-only folders
    location / { try_files $uri $uri.html $uri/ =404; }
    location ~* \.(jpe?g|png|webp|avif|gif|svg|mp4|webm|woff2?|ico)$ { expires 30d; add_header Cache-Control "public"; }
    location ~* \.(css|js)$ { expires 7d; add_header Cache-Control "public"; }
    gzip on; gzip_types text/css application/javascript application/json image/svg+xml text/plain text/xml;
}
```
Write it to `/etc/nginx/sites-available/DOMAIN`, `ln -sf` into `sites-enabled`, then `nginx -t && systemctl reload nginx`.
If the site has its own robots.txt/sitemap.xml in the repo, drop the robots `location` line.

**Check on the server before GO** (DNS still points elsewhere, so this tests the server directly):
```bash
for h in DOMAIN www.DOMAIN; do curl -sk --resolve "$h:443:127.0.0.1" -o /dev/null -w "$h %{http_code} %{redirect_url}\n" "https://$h/"; done
curl -skI --resolve DOMAIN:443:127.0.0.1 https://DOMAIN/ | grep -i x-robots   # must print nothing
```
Expect: DOMAIN 200, www 301 to https://DOMAIN/, no noindex.
**Lesson:** run the check a few seconds after the reload; our first check ran too early and showed the old answers.
Make sure the existing `test.brentheltts.com` block still answers 200 (it is the catch-all `_` server).

## 5. Back up the old site, then make every old URL land somewhere (before GO)
**5a. Backup.** Save a copy of the old site on the server, outside the web root (not public). We did this for TTS on
Dec 13 (`/root/backup-old-shopify-site-2026-12-13.tar.gz` on brenthel-school). Put the old URLs in `urls.txt`, then:
```bash
B=/root/backup-old-site-$(date +%F); mkdir -p $B && cd $B
wget -q -i urls.txt --page-requisites --convert-links --adjust-extension --span-hosts \
  --domains=OLDHOST,cdn.shopify.com -e robots=off --wait=0.3 -U "Mozilla/5.0 (backup)"
curl -s https://OLDHOST/sitemap.xml > sitemap.xml
cd /root && tar czf $B.tar.gz $(basename $B)
```
(`OLDHOST` = wherever the old site still answers; add its image host to `--domains`.) If the old site is in a
builder (Shopify, Wix, Squarespace), also use its own export (Shopify: Online Store -> Themes -> ... -> Download theme file).

**5b. List every old URL.** Sources: the old sitemap.xml and its sub-sitemaps (pages, products, collections, blogs),
Google Search Console (Pages and Performance reports, last 16 months), menus, ads, printed links. Add the builder's
standard paths too (Shopify: `/policies/*`, `/collections`, `/collections/all`, `/products`, `/pages`, `/search`,
`/blogs/news`, `/cart`, `/account`). **Lesson:** on TTS, items added last (helicopter add-on, gift card) and archived items
(old gift certificate) were missed until we checked.

**5c. Point each one at the best new page** (redirect stub page or an nginx `return 301`; never leave a 404 or 403 for a
URL Google knows).

**5d. Test them all, following redirects to the final page** (run after the new site is live on the server):
```powershell
foreach ($p in Get-Content urls-paths.txt) { $r = curl.exe -s -L -m 20 -o p.html -w "%{http_code}|%{url_effective}" "https://DOMAIN$p"; "$p  $r" }
```
Every line must end in 200 on the right page. Re-run after GO and again a week later.

**5e. Old copy still online?** If the old host keeps running (TTS: the Shopify storefront still answers at
shop.brentheltts.com for checkout), check it isn't a second, indexable copy of the site competing in Google.

## 6. GO (only when Jonathan says GO), in this order
1. Anything that must move off the old host first (on TTS: Shopify primary domain -> shop subdomain, then the Cutover Action for links).
2. Cloudflare DNS (right account): `@ A 5.78.204.36` **proxied**, `www CNAME DOMAIN` **proxied**. Touch nothing else (MX/TXT/other subdomains stay).
3. Cloudflare Rules -> Redirect Rules for any old-host paths that must keep working (TTS: `/cart*`, `/account*` -> shop subdomain, 302, keep query).
4. Workers/routes the site needs (TTS: `DOMAIN/api/meta-event`, fail open; delete any test event codes).
5. Check from outside (not from the server): home 200 with no noindex, www 301, robots.txt, sitemap.xml 200,
   a few old URLs, forms submit, `/.claude/` 403, `/.git/` 403/404. **Lesson:** `www` kept an old cached 301 for ~1 minute.
6. Google Search Console with Jonathan's main Google login: add the Domain property (DNS TXT record), verify, submit sitemap.xml.
   Decline Google's "connect Cloudflare" OAuth; add the TXT by hand. Keep any older verification TXT records.
7. Send a real test through every form and confirm it lands where it should (TTS: Hub Requests & Reports).

**Rollback:** put the old `@` and `www` records back exactly as written down in step 1. The server needs no change.

## 7. After
- Update the project's docs (status, infrastructure) with what changed and when.
- Account cleanup Jonathan asked for: everything under his own main login. brenthel.com still sits in the other
  Cloudflare account ("bp@..."): moving a zone between Cloudflare accounts is its own job
  (add zone in the new account, recreate records, change nameservers at the registrar), so plan it separately
  from go-live, and never on the same day as a DNS switch.
