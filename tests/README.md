# Site tests

- `node tests/site-check.js`: booking calendar + contact forms end to end in headless Chromium against a mock Hub
  (`mock-hub.js`, built from .claude/docs/booking-and-hub.md). Covers live seats, Full/Closed/"N left", 2-day and group rules,
  seat hold + order attributes on the Shopify cart link, "date just filled" (409), Hub down / Hub returning HTML, lead posting
  with ad tracking, and the email-app fallback. Run it before pushing changes to main.js, js/hub-form.js or the booking pages.
- `node tests/hub-check.js [hub-url] [--write]`: checks a deployed Hub against the contract (CORS from both site domains,
  availability shape and speed, 400s on bad input). `--write` also makes one real 20-min hold ~11 months out and sends a
  honeypot lead that must be rejected. Needs network access to the Hub.
- `fixtures/shopify-orders-paid.json`: sample orders/paid webhook body with the attributes the site writes, for Hub work.

Needs Node 18+ and Playwright with Chromium (preinstalled in Claude Code cloud sessions; elsewhere `npm i playwright`).
