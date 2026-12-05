#!/usr/bin/env python3
"""GO-LIVE ONLY. Points every Shopify link at shop.brentheltts.com.

Run this (Actions -> "Cutover: Shopify links to shop subdomain" -> Run workflow) only after
Shopify's primary domain is shop.brentheltts.com, at the same time brentheltts.com moves to
our server. Safe to run twice. Undo = revert its commit in GitHub.
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OLD, NEW = "https://brentheltts.com", "https://shop.brentheltts.com"
SWAPS = [
    (f"{OLD}/cart/", f"{NEW}/cart/"),                                   # course + gift cart links
    (f"{OLD}/products/gift-certificate", f"{NEW}/products/gift-certificate"),
    (f"const STORE = '{OLD}';", f"const STORE = '{NEW}';"),            # booking calendar checkout
    (f'GIFT = "{OLD}/products/gift-certificate"', f'GIFT = "{NEW}/products/gift-certificate"'),
]
files = [p for p in ROOT.glob("*.html") if "?" not in p.name] + [ROOT / "main.js", ROOT / "tools" / "extras.py"]
changed = 0
for f in files:
    t = f.read_text(encoding="utf-8")
    n = t
    for a, b in SWAPS:
        n = n.replace(a, b)
    if n != t:
        f.write_text(n, encoding="utf-8")
        changed += 1
        print("[cutover] updated", f.name)
print("[cutover] files changed:", changed)
