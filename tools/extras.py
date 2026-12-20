#!/usr/bin/env python3
"""Search-traffic pages, FAQ rich results and old-URL redirects. Safe to re-run.

- Builds landing pages from the About page's header/footer (content lives in PAGES below).
- Adds them to every footer under Programs.
- Adds FAQPage structured data to faq.html (built from the questions already on the page).
- Writes redirect pages for every old Shopify URL so links and Google keep working at cutover.
"""
import html
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BOOK = "options.html"
GIFT = "https://shop.brentheltts.com/cart/68337801232598:1"   # real Shopify gift card "Gift Card - 1 Day Fundamentals" ($5,500)


def log(*a):
    print("[extras]", *a, flush=True)


# ------------------------------------------------------------ landing pages
def cards(items):
    out = []
    for title, body in items:
        out.append(
            '<div style="padding:1.75rem;border:1px solid var(--border-strong);border-radius:12px;">'
            f'<h3 style="margin:0 0 .6rem;font-size:1.15rem;">{title}</h3>'
            f'<p style="margin:0;color:var(--text-2);line-height:1.7;">{body}</p></div>')
    return ('<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:1.25rem;">'
            + "".join(out) + "</div>")


def section(label, title, intro, body, alt=False):
    bg = "var(--bg-alt)" if alt else "var(--bg)"
    return f'''
<section class="section" style="background:{bg};">
  <div class="container">
    <div style="max-width:760px;margin-bottom:2.25rem;">
      <div class="section-label">{label}</div>
      <h2 class="section-title">{title}</h2>
      <p style="color:var(--text-2);line-height:1.8;font-size:1.02rem;">{intro}</p>
    </div>
    {body}
  </div>
</section>'''


def cta(title, sub, primary_href, primary_label):
    return f'''
<section class="cta-banner">
  <div class="cta-banner__bg" style="background-image: url('images/photo-mint400-2022.jpg')"></div>
  <div class="cta-banner__line cta-banner__line--top"></div>
  <div class="cta-banner__line cta-banner__line--bottom"></div>
  <div class="container">
    <div class="cta-banner__content reveal">
      <h2 class="cta-banner__title">{title}</h2>
      <p class="cta-banner__sub">{sub}</p>
      <div class="btn-group" style="justify-content:center;">
        <a class="btn btn--primary btn--lg" href="{primary_href}">{primary_label}</a>
        <a class="btn btn--outline btn--lg" href="contact.html">Ask a Question</a>
      </div>
    </div>
  </div>
</section>
'''


def hero(label, title, sub, image):
    return f'''
<section class="page-hero">
  <div class="page-hero__bg" style="background-image: url('{image}'); background-position: 50% 50%;"></div>
  <div class="page-hero__overlay"></div>
  <div class="container">
    <div class="page-hero__content">
      <div class="page-hero__label">{label}</div>
      <h1 class="page-hero__title">{title}</h1>
      <p class="page-hero__sub">{sub}</p>
      <div class="btn-group" style="margin-top:1.75rem;"><a class="btn btn--primary btn--lg" href="{BOOK}">See Programs &amp; Book</a></div>
    </div>
  </div>
</section>
'''


PROGRAMS = cards([
    ("Ride Along &middot; groups", "Up to 20 guests for $15,000 or 20&ndash;40 guests for $30,000. Pro driver, race-prepped trophy truck, support crew and catered lunch. About 100 miles on a 5-mile loop."),
    ("Arrive &amp; Drive &middot; you drive", "1-Day Fundamentals $5,500 &middot; 2-Day Getting the Hang of It $10,000 &middot; 3-Day Race Ready $14,000. Coached from day one in a 525hp 6100 trophy truck."),
    ("Arrive &amp; Race &middot; compete", "Race a championship-winning Brenthel Trophy Truck or 6100 Spec with our full crew handling prep, pit support and logistics. Priced per race."),
])

PAGES = {
    "trophy-truck-driving-experience.html": dict(
        title="Trophy Truck Driving Experience, Southern California | Brenthel",
        desc="Drive a 525hp trophy truck in Johnson Valley, CA. 1, 2 and 3-day coached Arrive & Drive courses from $5,500, plus group ride-alongs and race rentals.",
        hero=("Southern California", 'Trophy Truck<br><span class="text-accent">Driving Experience</span>',
              "Get behind the wheel of a real 525hp race truck in Johnson Valley, California, coached by the team that builds and races them.",
              "assets/shop/SCHOOLTRUCKS-09.jpg"),
        body=[
            ("What You Get", 'Real Trophy Truck. <span class="text-accent">Real Desert.</span>',
             "This is not a go-kart track or a stock UTV. You drive the same Brenthel trophy trucks that win SCORE, Best in the Desert, Mint 400 and King of the Hammers races, on open desert terrain in Johnson Valley.",
             cards([
                 ("No experience needed", "Day one starts with the fundamentals: vehicle control, braking, throttle and reading terrain, with a pro coach."),
                 ("Built and raced in-house", "Brenthel Industries designs, builds and races these trucks out of our Perris, CA shop."),
                 ("All day in the desert", "Sessions meet at 10:00 AM and wrap up by 3:00 PM at our Johnson Valley course."),
             ])),
            ("Programs", 'Choose Your <span class="text-accent">Level</span>',
             "Three ways in, from passenger seat to race day.", PROGRAMS),
        ],
        cta=('Ready to <span class="text-accent">Drive?</span>', "Pick your course and lock in your date.", BOOK, "Book Now"),
    ),
    "corporate-team-events.html": dict(
        title="Corporate & Team Events — Brenthel Trophy Truck School",
        desc="Corporate off-road events in Johnson Valley, CA: trophy truck ride-alongs for up to 40 guests with pro drivers, crew and catered lunch. Helicopter available.",
        hero=("Corporate &amp; Groups", 'Team Events in a<br><span class="text-accent">Trophy Truck</span>',
              "Give your team, clients or crew a day they will talk about for years: ride-alongs in a real race-prepped trophy truck.",
              "assets/shop/SCHOOLTRUCKS-16.jpg"),
        body=[
            ("Packages", 'Built for <span class="text-accent">Groups</span>',
             "Everything is handled: trucks, pro drivers, support crew and lunch. Your guests just show up and strap in.",
             cards([
                 ("Small Group &middot; up to 20", "$15,000. 1 pro driver, 1 race-prepped trophy truck, 1 support crew member, catered lunch. About 100 miles on a 5-mile loop."),
                 ("Large Group &middot; 20&ndash;40", "$30,000. 2 drivers, 2 race trucks, support crew and lunch, so everyone gets more seat time."),
                 ("Helicopter add-on", "Fly guests to and from Palm Springs Airport for +$1,500."),
             ])),
            ("Good Fit For", 'Great <span class="text-accent">For</span>',
             "Client appreciation days, sales incentives, team offsites, bachelor parties, car clubs and sponsor activations.",
             cards([
                 ("Custom dates", "Group sessions run about once a quarter; ask us about private or custom dates."),
                 ("Safety and media", "Safety and media packages are available for your group; ask when we reach out."),
             ])),
        ],
        cta=('Plan Your <span class="text-accent">Event</span>', "Choose a package or ask us about a custom date.", "ride-along.html", "See Group Packages"),
    ),
    "gift-experience.html": dict(
        title="Trophy Truck Gift Certificate — Brenthel Trophy Truck School",
        desc="The ultimate gift for an off-road fan: a 1-Day Fundamentals trophy truck driving course in Johnson Valley, CA ($5,500). Our team schedules the date after purchase.",
        hero=("Gift Certificates", 'The Ultimate<br><span class="text-accent">Off-Road Gift</span>',
              "A day behind the wheel of a 525hp trophy truck. For birthdays, holidays, retirements and anyone who already has everything.",
              "images/photo-273-dust.jpg"),
        body=[
            ("How It Works", 'Give the <span class="text-accent">Seat</span>',
             "Buy online in a minute. After purchase our team reaches out to set the date that works for them.",
             cards([
                 ("What it covers", "A 1-Day Fundamentals Arrive &amp; Drive course ($5,500): coached driving in a real trophy truck."),
                 ("Upgrade later", "They can step up to the 2-Day or 3-Day course when they book their date."),
                 ("Where", "Our Johnson Valley, CA course. Sessions run 10:00 AM to about 3:00 PM."),
             ])),
        ],
        cta=('Give the <span class="text-accent">Gift</span>', "A 1-Day Fundamentals course, scheduled when they're ready.", GIFT, "Buy a Gift Certificate"),
    ),
    "plan-your-trip.html": dict(
        title="Plan Your Trip to Johnson Valley — Brenthel Trophy Truck School",
        desc="Getting to Brenthel Trophy Truck School in Johnson Valley, CA: drive times from LA, Palm Springs, San Diego and Las Vegas, where to stay and what to bring.",
        hero=("Plan Your Trip", 'Getting to<br><span class="text-accent">Johnson Valley</span>',
              "Our course is in the high desert at 52837 Pistachio Road, Johnson Valley, CA 92285, home of King of the Hammers.",
              "assets/shop/buttes-sunset.jpg"),
        body=[
            ("Drive Times", 'Closer Than <span class="text-accent">You Think</span>',
             "Approximate drive times without traffic. Group packages can add a helicopter to and from Palm Springs Airport.",
             cards([
                 ("Palm Springs", "About 1 hour 15 minutes. Closest airport; helicopter transfer available for groups."),
                 ("Los Angeles", "About 2 to 2.5 hours."),
                 ("San Diego", "About 3 hours."),
                 ("Las Vegas", "About 3.5 hours."),
             ])),
            ("Your Day", 'What to <span class="text-accent">Expect</span>',
             "Meet at 10:00 AM. Most days finish by 1&ndash;2 PM and no later than 3:00 PM. Check the FAQ for what to bring and what we provide.",
             cards([
                 ("Where to stay", "Airbnb homes in Landers / Johnson Valley (10&ndash;20 minutes away), or hotels in Yucca Valley, Joshua Tree, Twentynine Palms and Palm Springs."),
                 ("Desert weather", "Winter days are cool and nights drop near freezing; summer is hot. Check the forecast the week before."),
                 ("Questions", 'See the <a href="faq.html" class="text-accent">FAQ</a> or <a href="contact.html" class="text-accent">contact us</a>.'),
             ])),
        ],
        cta=('Pick Your <span class="text-accent">Date</span>', "See the programs and book your seat.", BOOK, "Book Now"),
    ),
    "privacy.html": dict(
        title="Privacy Policy — Brenthel Trophy Truck School",
        desc="How Brenthel Trophy Truck School (Brenthel Industries) collects, uses and protects your information, and your privacy choices.",
        hero=("Legal", 'Privacy <span class="text-accent">Policy</span>',
              "How we collect, use and protect your information, and the choices you have.",
              "assets/shop/buttes-sunset.jpg"),
        body=[("Privacy", "Our Privacy Policy", "", (ROOT / "tools" / "privacy_body.html").read_text(encoding="utf-8"))],
        cta=('Questions? <span class="text-accent">Ask Us</span>', "Email info@brenthel.com or use the contact form.", "contact.html", "Contact Us"),
    ),
    "cancellation-policy.html": dict(
        title="Cancellation & Reschedule Policy — Brenthel Trophy Truck School",
        desc="No refunds. Reschedule at least 7 days before your start date and the full amount becomes a credit toward a new date.",
        hero=("Legal", 'Cancellation &amp; <span class="text-accent">Reschedule</span>',
              "No refunds. Give us 7 days' notice and your full payment becomes a credit for a new date.",
              "assets/shop/buttes-sunset.jpg"),
        body=[("Policy", "Cancellation &amp; Reschedule Policy", "", (ROOT / "tools" / "cancellation_body.html").read_text(encoding="utf-8"))],
        cta=('Ready to <span class="text-accent">Book?</span>', "Pick your days and lock in a truck.", BOOK, "Book Now"),
    ),
}


def build_pages():
    tpl = (ROOT / "about.html").read_text(encoding="utf-8")
    head_end = tpl.index("<!-- PAGE HERO -->")
    foot = tpl.index('<footer class="footer">')
    for name, p in PAGES.items():
        t = tpl[:head_end] + "<!-- PAGE HERO -->" + hero(*p["hero"])
        for i, (label, title, intro, body) in enumerate(p["body"]):
            t += section(label, title, intro, body, alt=bool(i % 2))
        t += cta(*p["cta"]) + "\n" + tpl[foot:]
        t = re.sub(r"<title>.*?</title>", f"<title>{html.escape(p['title'], quote=False)}</title>", t, count=1, flags=re.S)
        t = re.sub(r'<meta name="description" content="[^"]*">',
                   f'<meta name="description" content="{html.escape(p["desc"])}">', t, count=1)
        t = re.sub(r"\s*<!-- seo:start -->.*?<!-- seo:end -->", "", t, flags=re.S)
        (ROOT / name).write_text(t, encoding="utf-8")
        log("page", name)


FOOTER_LINKS = ('<li data-extra><a href="trophy-truck-driving-experience.html">Driving Experience</a></li>'
                '<li data-extra><a href="corporate-team-events.html">Corporate &amp; Groups</a></li>'
                '<li data-extra><a href="gift-experience.html">Gift Experiences</a></li>'
                '<li data-extra><a href="plan-your-trip.html">Plan Your Trip</a></li>')


LEGAL = ('<p class="footer__legal" data-extra-legal><a href="privacy.html">Privacy Policy</a> &nbsp;·&nbsp; '
         '<a href="privacy.html#choices">Your Privacy Choices</a> &nbsp;·&nbsp; '
         '<a href="cancellation-policy.html">Cancellation &amp; Reschedule Policy</a></p>')


def footer_links():
    for f in ROOT.glob("*.html"):
        t = f.read_text(encoding="utf-8")
        n = re.sub(r"<li data-extra>.*?</li>", "", t)
        n = re.sub(r'\s*<p class="footer__legal" data-extra-legal>.*?</p>', "", n)
        n = re.sub(r'(<p class="footer__addr">.*?</p>)', lambda m: m.group(1) + "\n      " + LEGAL, n, count=1, flags=re.S)
        n = n.replace('<p class="footer__nav-title">Programs</p>\n        <ul class="footer__nav-list">',
                      '<p class="footer__nav-title">Programs</p>\n        <ul class="footer__nav-list">' + FOOTER_LINKS, 1)
        if n != t:
            f.write_text(n, encoding="utf-8")


# ---------------------------------------------------------------- FAQ data
def faq_schema():
    f = ROOT / "faq.html"
    t = f.read_text(encoding="utf-8")
    t = re.sub(r"\s*<!-- faq-schema:start -->.*?<!-- faq-schema:end -->", "", t, flags=re.S)
    items = re.findall(r'<button class="faq-question">(.*?)<span class="faq-icon">.*?<div class="faq-answer">(.*?)</div>', t, re.S)
    clean = lambda s: re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", s))).strip()
    qa = [{"@type": "Question", "name": clean(q), "acceptedAnswer": {"@type": "Answer", "text": clean(a)}} for q, a in items]
    data = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": qa}
    block = ('\n  <!-- faq-schema:start -->\n  <script type="application/ld+json">'
             + json.dumps(data, ensure_ascii=False).replace("</", "<\\/") + "</script>\n  <!-- faq-schema:end -->")
    f.write_text(t.replace("</head>", block + "\n</head>", 1), encoding="utf-8")
    log("faq schema", len(qa), "questions")


# ------------------------------------------------------------ Meta Pixel
# Domain verification code from Meta Business settings -> Brand safety -> Domains -> brentheltts.com
# (Meta-tag option). Leave empty if verifying with a DNS TXT record in Cloudflare instead.
META_VERIFY = ""
META_PIXEL_ID = "1053108124498133"
# Google tag: the gtag.js loader for AW-744962714 is already in each page's <head> (just above this block);
# this only sets up gtag() and configures Google Ads plus Google Analytics 4 on that one loader.
GOOGLE_ADS_ID = "AW-744962714"          # Brenthel Industries Ads account 784-003-0811
GA4_ID = "G-L9NX5LM9FT"                 # GA4 property 569844600 (linked to Ads 784-003-0811)


def meta_head():
    verify = (f'\n  <meta name="facebook-domain-verification" content="{META_VERIFY}" />' if META_VERIFY else "")
    block = (
        "\n  <!-- meta:start -->" + verify + "\n  <script>\n"
        "  window.dataLayer = window.dataLayer || [];\n"
        "  function gtag(){dataLayer.push(arguments);}\n"
        "  gtag('js', new Date());\n"
        f"  gtag('config', '{GOOGLE_ADS_ID}');\n"
        f"  gtag('config', '{GA4_ID}');\n"
        "  </script>\n  <script>\n"
        "  !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?\n"
        "  n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;\n"
        "  n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;\n"
        "  t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,\n"
        "  document,'script','https://connect.facebook.net/en_US/fbevents.js');\n"
        f"  fbq('init', '{META_PIXEL_ID}');\n  </script>\n"
        '  <noscript><img height="1" width="1" style="display:none" alt="" '
        f'src="https://www.facebook.com/tr?id={META_PIXEL_ID}&amp;ev=PageView&amp;noscript=1"/></noscript>\n'
        '  <script src="/js/meta-events.js?v=20261220" defer></script>\n  <!-- meta:end -->')
    n = 0
    for f in ROOT.glob("*.html"):
        if "?" in f.name:
            continue
        t = f.read_text(encoding="utf-8")
        t2 = re.sub(r"\s*<!-- meta:start -->.*?<!-- meta:end -->", "", t, flags=re.S)
        t2 = t2.replace("</head>", block + "\n</head>", 1)
        if t2 != t:
            f.write_text(t2, encoding="utf-8")
            n += 1
    log("meta pixel on", n, "pages")


# --------------------------------------------------------------- redirects
REDIRECTS = {
    "pages/contact": "contact.html", "pages/arrive-drive": "you-drive.html",
    "pages/meet-the-trucks": "meet-the-trucks.html", "pages/about": "about.html",
    "pages/faq": "faq.html", "pages/book-now": "you-drive.html", "pages/options": "options.html",
    "pages/arrive-ride": "ride-along.html", "pages/about-us": "about.html",
    "pages/ride-along": "ride-along.html", "pages/arrive-race": "arrive-race.html",
    "pages/itinerary": "plan-your-trip.html",
    "policies/privacy-policy": "privacy.html", "pages/data-sharing-opt-out": "privacy.html#choices",
    "policies/refund-policy": "cancellation-policy.html", "policies/terms-of-service": "cancellation-policy.html",
    "products/arrive-drive": "you-drive.html", "products/getting-the-hang-of-it-2-day": "you-drive.html",
    "products/basic-training-complete-race-ready": "you-drive.html",
    "products/small-group": "ride-along.html", "products/large-group": "ride-along.html",
    "products/gift-certificate": "gift-experience.html",
    "products/gift-card-1-day-fundamentals": "gift-experience.html",
    "products/helicopter-add-on": "you-drive.html#courses",
    "collections/frontpage": "", "collections/all": "options.html", "collections": "options.html",
    "blogs/news": "", "search": "",
    # Added 12/13 after checking the old Shopify sitemap + common Shopify paths against the live site
    "products/gift-certificate-1-day": "gift-experience.html",
    "policies/shipping-policy": "cancellation-policy.html", "policies/contact-information": "contact.html",
    "products": "options.html", "pages": "",
}


def redirects():
    for old, new in REDIRECTS.items():
        target = "/" + new
        d = ROOT / old
        d.mkdir(parents=True, exist_ok=True)
        (d / "index.html").write_text(
            '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8">'
            f'<title>Moved</title><link rel="canonical" href="https://brentheltts.com{target}">'
            f'<meta name="robots" content="noindex"><meta http-equiv="refresh" content="0; url={target}">'
            f'<script>location.replace("{target}"+location.hash)</script></head>'
            f'<body><a href="{target}">This page has moved.</a></body></html>\n', encoding="utf-8")
    log("redirects", len(REDIRECTS))


if __name__ == "__main__":
    build_pages()
    footer_links()
    faq_schema()
    meta_head()
    redirects()
