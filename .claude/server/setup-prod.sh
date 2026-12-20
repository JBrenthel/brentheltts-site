#!/bin/bash
# Prepare brentheltts.com + www on the brenthel-school server (Hetzner). Run as root ON THE SERVER.
# Safe before go-live: DNS for brentheltts.com still points at Shopify, so nothing changes for visitors
# until Cloudflare DNS is switched. Uses a Cloudflare Origin CA certificate (works with SSL Full (strict),
# needs no DNS change, valid 15 years). The private key is made here and never leaves the server.
#
#   bash /srv/brentheltts/.claude/server/setup-prod.sh csr       # 1. make key + CSR, print the CSR
#   (paste the CSR into Cloudflare > brentheltts.com > SSL/TLS > Origin Server > Create Certificate >
#    "Use my private key and CSR", hostnames brentheltts.com + *.brentheltts.com, 15 years.
#    Save the certificate Cloudflare shows as /etc/ssl/brentheltts/origin.pem on the server.)
#   bash /srv/brentheltts/.claude/server/setup-prod.sh install   # 2. check cert, write + enable nginx site
#   bash /srv/brentheltts/.claude/server/setup-prod.sh check     # 3. test locally on the server
set -euo pipefail
D=/etc/ssl/brentheltts
SITE=/etc/nginx/sites-available/brentheltts.com

case "${1:-}" in
csr)
  mkdir -p "$D"; chmod 700 "$D"
  if [ ! -f "$D/origin.key" ]; then
    openssl req -new -newkey rsa:2048 -nodes -keyout "$D/origin.key" -out "$D/origin.csr" \
      -subj "/CN=brentheltts.com" -addext "subjectAltName=DNS:brentheltts.com,DNS:*.brentheltts.com"
  fi
  chmod 600 "$D/origin.key"
  cat "$D/origin.csr"
  ;;
install)
  [ -s "$D/origin.pem" ] || { echo "Missing $D/origin.pem (paste the Cloudflare origin certificate there)"; exit 1; }
  openssl x509 -in "$D/origin.pem" -noout -subject -enddate
  a=$(openssl x509 -noout -pubkey -in "$D/origin.pem" | sha256sum); b=$(openssl pkey -pubout -in "$D/origin.key" | sha256sum)
  [ "$a" = "$b" ] || { echo "Certificate does not match $D/origin.key"; exit 1; }
  cat > "$SITE" <<'NGINX'
# brentheltts.com (production). Visitors arrive through Cloudflare (proxied, SSL Full strict).
# test.brentheltts.com keeps its own site file with noindex; this one is indexable.

# Old Shopify URLs -> new pages, permanent (301). Matched on $request_uri (what the visitor asked for),
# so nginx's own internal /index.html lookup for "/" can't loop. Optional trailing slash; query kept.
map $request_uri $tts_old_url {
    default "";
    ~^/index\.html/?(\?.*)?$             /;
    ~^/pages/ride-along/?(\?.*)?$        /ride-along.html;
    ~^/pages/itinerary/?(\?.*)?$         /you-drive.html;
    ~^/products/small-group/?(\?.*)?$    /you-drive.html;
    ~^/collections/frontpage/?(\?.*)?$   /;
    ~^/collections/all/?(\?.*)?$         /;
    ~^/blogs/news/?(\?.*)?$              /;
}
server {
    listen 80; listen [::]:80;
    server_name brentheltts.com www.brentheltts.com;
    return 301 https://brentheltts.com$request_uri;
}
server {
    listen 443 ssl; listen [::]:443 ssl;
    server_name www.brentheltts.com;
    ssl_certificate /etc/ssl/brentheltts/origin.pem;
    ssl_certificate_key /etc/ssl/brentheltts/origin.key;
    return 301 https://brentheltts.com$request_uri;
}
server {
    listen 443 ssl; listen [::]:443 ssl;
    server_name brentheltts.com;
    ssl_certificate /etc/ssl/brentheltts/origin.pem;
    ssl_certificate_key /etc/ssl/brentheltts/origin.key;
    root /srv/brentheltts;
    index index.html;

    if ($tts_old_url) { return 301 https://brentheltts.com$tts_old_url$is_args$args; }

    location = /robots.txt { default_type text/plain; return 200 "User-agent: *\nAllow: /\nSitemap: https://brentheltts.com/sitemap.xml\n"; }
    location = /server-status.txt { return 404; }
    location = /server-deploy-key.pub { return 404; }
    location ~ /\. { deny all; }
    location ~ ^/tools/ { return 404; }
    location ~ ^/cloudflare/ { return 404; }

    location / { try_files $uri $uri.html $uri/ =404; }
    location ~* \.(jpe?g|png|webp|avif|gif|svg|mp4|webm|woff2?|ico)$ { expires 30d; add_header Cache-Control "public"; }
    location ~* \.(css|js)$ { expires 7d; add_header Cache-Control "public"; }

    gzip on;
    gzip_types text/css application/javascript application/json image/svg+xml text/plain text/xml;
}
NGINX
  ln -sf "$SITE" /etc/nginx/sites-enabled/brentheltts.com
  nginx -t && systemctl reload nginx
  echo "brentheltts.com site enabled"
  ;;
check)
  for h in brentheltts.com www.brentheltts.com test.brentheltts.com; do
    printf '%-24s ' "$h"
    curl -sk --resolve "$h:443:127.0.0.1" -o /dev/null -w '%{http_code} %{redirect_url}\n' "https://$h/"
  done
  echo "--- robots (prod)"; curl -sk --resolve brentheltts.com:443:127.0.0.1 https://brentheltts.com/robots.txt
  echo "--- X-Robots-Tag on prod (should be empty)"; curl -skI --resolve brentheltts.com:443:127.0.0.1 https://brentheltts.com/ | grep -i x-robots || true
  echo "--- old Shopify URLs (each: 301 to the new page, which answers 200)"
  for u in /index.html /pages/ride-along /pages/itinerary /products/small-group /collections/frontpage /collections/all /blogs/news; do
    r=$(curl -sk --resolve brentheltts.com:443:127.0.0.1 -o /dev/null -w '%{http_code} %{redirect_url}' "https://brentheltts.com$u")
    t=${r#* }; f=$(curl -sk --resolve brentheltts.com:443:127.0.0.1 -o /dev/null -w '%{http_code}' "$t")
    printf '%-24s %s -> %s\n' "$u" "$r" "$f"
  done
  echo "--- X-Robots-Tag on test (should say noindex)"; curl -skI --resolve test.brentheltts.com:443:127.0.0.1 https://test.brentheltts.com/ | grep -i x-robots || true
  ;;
*) echo "usage: $0 csr|install|check"; exit 1 ;;
esac
