#!/usr/bin/env python3
"""Site maintenance tasks for brentheltts-site. Safe to run repeatedly.

1. Copy every photo/video still served from Shopify (brentheltts.com/cdn/...)
   into assets/, resize photos, compress the hero video, and point the pages
   at the local copies (so nothing breaks when the domain leaves Shopify).
2. Fix the mangled Large Group link and drop the duplicate page it created.
3. Search/social basics: canonical URL, Open Graph + Twitter tags,
   business structured data on the home page, sitemap.xml.

Run from the repo root:  python3 tools/site_tasks.py [--no-download]
"""
import json
import os
import re
import subprocess
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://brentheltts.com"          # production address (used in canonical/sitemap)
OG_IMAGE = f"{SITE}/img-hero.jpg"
DOWNLOAD = "--no-download" not in sys.argv

PAGES = sorted(p for p in ROOT.glob("*.html") if "?" not in p.name)
TEXT_FILES = PAGES + [ROOT / "styles.css", ROOT / "main.js"]

CDN_FILE = re.compile(r"https://brentheltts\.com/cdn/shop/files/([^\"'?)\s]+)(\?[^\"')\s]*)?")
CDN_VIDEO = re.compile(r"https://brentheltts\.com/cdn/shop/videos/[^\"')\s]+?\.mp4(\?[^\"')\s]*)?")


def log(*a):
    print("[site_tasks]", *a, flush=True)


# ---------------------------------------------------------------- 1. assets
def fetch(url, dest):
    dest.parent.mkdir(parents=True, exist_ok=True)
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 brenthel-site-tasks"})
    with urllib.request.urlopen(req, timeout=120) as r, open(dest, "wb") as f:
        f.write(r.read())


def shrink_image(path):
    try:
        from PIL import Image
    except ImportError:
        log("Pillow missing, keeping original", path.name)
        return
    with Image.open(path) as im:
        if im.width <= 1920 and path.stat().st_size < 600_000:
            return
        im.thumbnail((1920, 1920))
        if path.suffix.lower() in (".jpg", ".jpeg"):
            im.convert("RGB").save(path, "JPEG", quality=80, optimize=True, progressive=True)
        else:
            im.save(path, optimize=True)
    log("resized", path.name, path.stat().st_size // 1024, "KB")


def optimize_all_images():
    """Shrink photos over 250 KB once (max 1600 px, quality 76).
    tools/optimized.json remembers what was done so photos are never re-compressed."""
    try:
        from PIL import Image
    except ImportError:
        return
    manifest_path = ROOT / "tools" / "optimized.json"
    done = json.loads(manifest_path.read_text()) if manifest_path.exists() else {}
    for path in list(ROOT.glob("*.jpg")) + list(ROOT.glob("images/*")) + list(ROOT.glob("assets/shop/*")):
        rel = str(path.relative_to(ROOT))
        size = path.stat().st_size
        if path.suffix.lower() not in (".jpg", ".jpeg", ".webp") or size < 250_000 or done.get(rel) == size:
            continue
        with Image.open(path) as im:
            im.thumbnail((1600, 1600))
            im = im.convert("RGB")
            if path.suffix.lower() == ".webp":
                im.save(path, "WEBP", quality=76, method=6)
            else:
                im.save(path, "JPEG", quality=76, optimize=True, progressive=True)
        done[rel] = path.stat().st_size
        log("optimized", rel, size // 1024, "->", done[rel] // 1024, "KB")
    manifest_path.write_text(json.dumps(done, indent=1, sort_keys=True))


def import_assets():
    names, video_url = set(), None
    for f in TEXT_FILES:
        t = f.read_text(encoding="utf-8")
        names.update(m.group(1) for m in CDN_FILE.finditer(t))
        m = CDN_VIDEO.search(t)
        if m:
            video_url = m.group(0).split("?")[0]
    for n in sorted(names):
        dest = ROOT / "assets" / "shop" / n
        if not dest.exists():
            log("download", n)
            fetch(f"{SITE}/cdn/shop/files/{n}", dest)
            shrink_image(dest)
    if video_url:
        out = ROOT / "assets" / "video" / "hero-720.mp4"
        if not out.exists():
            raw = ROOT / "assets" / "video" / "hero-source.mp4"
            log("download video")
            fetch(video_url, raw)
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(raw),
                            "-vf", "scale=-2:720", "-c:v", "libx264", "-preset", "slow",
                            "-crf", "28", "-an", "-movflags", "+faststart", str(out)], check=True)
            raw.unlink()
            log("video", out.stat().st_size // 1024, "KB")


def rewrite_refs():
    for f in TEXT_FILES:
        t = f.read_text(encoding="utf-8")
        n = CDN_FILE.sub(lambda m: f"assets/shop/{m.group(1)}", t)
        n = CDN_VIDEO.sub("assets/video/hero-720.mp4", n)
        if n != t:
            f.write_text(n, encoding="utf-8")
            log("local assets ->", f.name)


# ---------------------------------------------------------- 2. broken link
def fix_large_group_link():
    for f in PAGES:
        t = f.read_text(encoding="utf-8")
        n = t.replace("ride-along%3Fpkg=large.html", "ride-along.html?pkg=large")
        if n != t:
            f.write_text(n, encoding="utf-8")
            log("fixed large-group link in", f.name)
    dup = ROOT / "ride-along?pkg=large.html"
    if dup.exists():
        dup.unlink()
        log("removed duplicate page", dup.name)


# ------------------------------------------------------------------ 3. SEO
BUSINESS = {
    "@context": "https://schema.org",
    "@type": "SportsActivityLocation",
    "name": "Brenthel Trophy Truck School",
    "description": "Ride along, drive or race a championship-winning 525hp Brenthel trophy truck in Johnson Valley, California.",
    "url": SITE + "/",
    "image": OG_IMAGE,
    "logo": f"{SITE}/logo.png",
    "telephone": "+1-949-566-8555",
    "email": "info@brenthel.com",
    "priceRange": "$5,500 - $30,000",
    "address": {"@type": "PostalAddress", "streetAddress": "52837 Pistachio Road",
                "addressLocality": "Johnson Valley", "addressRegion": "CA",
                "postalCode": "92285", "addressCountry": "US"},
    "parentOrganization": {"@type": "Organization", "name": "Brenthel Industries",
                           "url": "https://brenthel.com",
                           "address": {"@type": "PostalAddress", "streetAddress": "2050 Trumble Rd",
                                       "addressLocality": "Perris", "addressRegion": "CA",
                                       "postalCode": "92571", "addressCountry": "US"}},
    "sameAs": ["https://www.instagram.com/brenthelindustries/",
               "https://www.youtube.com/@brenthelindustries27"],
    "makesOffer": [
        {"@type": "Offer", "name": n, "price": p, "priceCurrency": "USD", "url": f"{SITE}/{u}"}
        for n, p, u in [
            ("Arrive & Drive: 1-Day Fundamentals", "5500", "you-drive.html"),
            ("Arrive & Drive: 2-Day Getting the Hang of It", "10000", "you-drive.html"),
            ("Arrive & Drive: 3-Day Race Ready", "14000", "you-drive.html"),
            ("Ride Along: Small Group (up to 20)", "15000", "ride-along.html"),
            ("Ride Along: Large Group (20-40)", "30000", "ride-along.html"),
            ("Gift Certificate: 1-Day Fundamentals", "5500", "options.html"),
        ]],
}


def attr(s):
    return s.replace("&", "&amp;").replace('"', "&quot;")


def seo():
    for f in PAGES:
        t = f.read_text(encoding="utf-8")
        if "<!-- seo:start -->" in t:
            t = re.sub(r"\s*<!-- seo:start -->.*?<!-- seo:end -->", "", t, flags=re.S)
        title = re.search(r"<title>(.*?)</title>", t, re.S)
        desc = re.search(r'<meta name="description" content="([^"]*)"', t)
        title = title.group(1).strip() if title else "Brenthel Trophy Truck School"
        desc = desc.group(1) if desc else ""
        url = SITE + "/" + ("" if f.name == "index.html" else f.name)
        tags = [
            f'<link rel="canonical" href="{url}">',
            '<meta property="og:type" content="website">',
            '<meta property="og:site_name" content="Brenthel Trophy Truck School">',
            f'<meta property="og:title" content="{title}">',
            f'<meta property="og:description" content="{desc}">',
            f'<meta property="og:url" content="{url}">',
            f'<meta property="og:image" content="{OG_IMAGE}">',
            '<meta name="twitter:card" content="summary_large_image">',
            f'<meta name="twitter:image" content="{OG_IMAGE}">',
        ]
        if f.name == "index.html":
            tags.append('<script type="application/ld+json">' + json.dumps(BUSINESS, ensure_ascii=False) + "</script>")
        block = "\n  <!-- seo:start -->\n  " + "\n  ".join(tags) + "\n  <!-- seo:end -->"
        t = t.replace("</head>", block + "\n</head>", 1)
        f.write_text(t, encoding="utf-8")
    urls = [SITE + "/"] + [f"{SITE}/{p.name}" for p in PAGES if p.name != "index.html"]
    (ROOT / "sitemap.xml").write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + "".join(f"  <url><loc>{u}</loc></url>\n" for u in urls) + "</urlset>\n", encoding="utf-8")
    log("seo tags on", len(PAGES), "pages; sitemap", len(urls), "urls")


if __name__ == "__main__":
    fix_large_group_link()
    PAGES[:] = sorted(p for p in ROOT.glob("*.html") if "?" not in p.name)
    if DOWNLOAD:
        import_assets()
    rewrite_refs()
    if DOWNLOAD:
        optimize_all_images()
    seo()
