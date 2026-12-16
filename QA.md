# Moon Socials handoff

## What changed

Visitors now meet the studio through a large interactive moon. A hover or tap reveals Social Media Marketing, with imagery that opens out like a set of photo prints. The next action leads straight to the service details. All six services, the agency’s approach, the founder and the enquiry form live on one page. The current cover pairs a silver moon and a monochrome mountain lake with a `#D4FF3A` orbit. The same lime appears on the buttons, section headings, focus states and founder panel. The page avoids third-party embeds and video downloads. Once the approved inbox and sender are connected, the enquiry form will route project briefs to the agency.

## Verification

Tests used a local Next.js production build, headless Chromium and the dependency versions in the lockfile. The production-mode SEO run set `INDEX_SITE=true` on a loopback server only. No production deployment or public DNS change was made.

| Lighthouse 13.8.0 | Mobile | Desktop |
| --- | ---: | ---: |
| Performance | 99 | 100 |
| Accessibility | 100 | 100 |
| Best practices | 100 | 100 |
| SEO | 100 | 100 |
| First contentful paint | 0.9 s | 0.3 s |
| Largest contentful paint | 2.12 s | 0.50 s |
| Cumulative layout shift | 0 | 0 |
| Total blocking time | 60 ms | 0 ms |
| Initial transfer | 421 KiB | 421 KiB |

These are single lab runs with simulated throttling. Mobile and desktop LCP were below the 2.5 s target. Real network latency, server cold starts and image cache misses may increase it. Lighthouse still identified image compression and render-blocking CSS opportunities. Reassess on the live CDN before changing image quality. The recorded desktop service-link click produced a 64 ms Event Timing entry during screen capture. Site-wide INP requires field data and the 200 ms target remains unverified. The separate preview build returned noindex and a disallow rule as intended.

- Production build, ESLint, strict type check, four Node tests, browser suite and mock delivery test passed. No console errors in the production browser suite.
- Checked widths 320, 375, 390, 393, 430, 768, 1024, 1280, 1440 and 1920px. Verified the computed accent on the hero button, orbit and preview title at each width. Exercised hover and exit, mobile tap and close, keyboard open and Escape, focus return, the direct service link, all service rows, mobile dialog navigation and the enquiry CTA. Inspected the rendered homepage and alternate reveal states, plus full-page desktop and mobile captures.
- Checked invalid and missing fields, local text download, inaccessible paths, same-page links, direct navigation and reduced motion. Checked normal animation and delayed loading with 150 ms latency and a 200,000 bytes/s simulated download. Without script the heading, anchors and service disclosures remain accessible.
- Verified 200 responses for the homepage, privacy, icon, Open Graph image, robots and sitemap. Unknown paths return 404. Verified the canonical and social image URLs against the intended domain. Legacy URLs and external social profiles require the original site inventory.
- Refinements included closing mobile menu controls at desktop sizes, aligning the orbit at narrow widths, preserving the landscape aspect ratio, improving contrast during text entrance and keeping the service preview separate from the mobile action area.

## Security and delivery

- `npm audit` reported zero known vulnerabilities at test time. Recheck on every release. No paid services were activated and no real credentials were supplied.
- The local API checks returned 403 on a different origin, 415 on the wrong content type, 422 on spam or blank required text, 413 for an oversized body, 503 without delivery settings and 429 after the request limit. The handler caps the streamed body, validates field types, lengths, email and service names, and uses a fixed recipient, sender, subject and plain text. It does not expose raw provider failures.
- The test provider validated the recipient, reply address and hashed idempotency key. Simulated rejection, resubmission, duplicate prevention, provider acceptance and form reset passed. SMTP/inbox delivery, deliverability, the visitor’s email app and provider credentials remain untested.
- CSP uses per-request script nonces and strict dynamic loading. Inline styles remain enabled for framework image styles. Same-origin connections, frame restrictions, Referrer Policy, Permissions Policy and content-type protection are configured. Structured data escapes HTML opening characters. Third-party social links open with isolation.
- The limiter is per process. Configure a distributed edge limit before enabling email. Same-origin checks and a honeypot reduce abuse but cannot reliably identify bots. Keep provider credentials restricted, rotate compromised keys, review application logs and confirm privacy and retention terms with the owner. This was an application review with automated checks, without live infrastructure testing or a formal accessibility audit.

## Client sign-off and limits

The workspace network policy blocked moonsocials.in, landonorris.com and rbp-softfocus-template.vercel.app. Direct visual comparison with Softfocus remains pending. The hover interaction follows the user’s description. The original brand files, exact copy, prior URLs and integrations could not be reconciled. The DNS resolver returned timeouts or connection failures, so the current DNS and mail records remain unknown. Review [DEPLOYMENT.md](DEPLOYMENT.md) before any migration.

1. Supply the public enquiry inbox, social URLs, approved business details and sending-domain settings. Until then the form saves a brief on the visitor's device and explains that it has not sent an enquiry.
2. Approve the generated art, wordmark, service descriptions and proposed brand story. Provide an authentic founder photograph, verified biography and any approved experience or credentials. The current profile uses a monogram.
3. Supply client-approved projects, credits, photos, outcomes and post links. The portfolio and its navigation item stay hidden until genuine projects are added. Social studies are original concept imagery.
4. Verify on physical iOS and Android devices, including screen-reader use, and check delivery from a protected preview before release. The browser tests used Chromium emulation.

Optional future work includes approved individual case studies, real social post deep links and privacy-reviewed field performance monitoring. Each can be added separately once content, cost and consent are clear.
