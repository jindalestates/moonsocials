# Launching moonsocials.in

This handoff stops at local verification. Publishing, paid plans, sender setup and DNS changes need owner approval. Retain the current host and an export of the current site through the rollback window.

## 1. Confirm content and URLs

- Obtain access to the existing site or a full export. This environment could not inspect its routes, assets or integrations. Capture the sitemap, Search Console pages, analytics landing pages and inbound links. Compare forms, phone links and any other legacy actions with the new site. Restore or migrate required behaviour before cutover.
- The new routes are `/`, `/privacy`, `/robots.txt`, `/sitemap.xml` and `POST /api/enquiry`. Home sections include `#about`, `#services`, `#social-media-marketing`, `#founder` and `#contact`. Add confirmed old page mappings using permanent redirects in `next.config.ts` and test each destination. Preserve known legacy fragment IDs in markup since servers do not receive them.
- Approve the proposed wordmark, moonlit landscape, generated concept imagery, service descriptions, founder profile, privacy/retention terms, public contact details and verified social links. Obtain rights for portraits and client projects. Exclude employer work from the portfolio unless specifically credited to Moon Socials.

## 2. Prepare the source

Use Node 24 LTS. Run `npm ci`, then `npm run dev` and check localhost on port 3000. Run the tests in [README.md](README.md). Keep the lockfile and leave real settings in ignored local files or host secrets. Inspect `git status`, `git diff` and `git remote -v`. Use the existing Moon Socials repository after confirming ownership and write access. If starting from a source archive, create a private GitHub repository under the approved owner, initialise Git, add its HTTPS URL as origin, then stage and review the project files. Commit only the reviewed source. With approval, push a review branch, create a pull request and check the branch Vercel designates for production before merging.

## 3. Create a protected preview

1. In the approved Vercel team, import the GitHub repository with access scoped to that repo. Use the Next.js preset, repository root, npm lockfile and Node 24. Keep the default Next output. This application needs a server for nonces, image optimisation and enquiries.
2. Check commercial plan eligibility, expected usage and costs with the owner first. No paid account is required to run locally. Importing a project can immediately publish a default deployment. Enable protection or use a separate protected review project before sharing. Do not attach the live domain yet.
3. Use a preview branch. Verify that the build sees Vercel system variables, particularly `VERCEL_ENV`. A preview must return `X-Robots-Tag: noindex, nofollow` and disallow crawling. A production deployment permits crawling of public pages. On another host, set `INDEX_SITE=true` only for the final production build and runtime. Rebuild after changing settings. Exclude protected preview hosts from sitemaps.
4. Check the preview in real iOS Safari and Android Chrome. Test fast taps, repeated hover, Escape, keyboard-only navigation, text zoom, reduced motion and the smallest supported phone. Confirm headers and Open Graph image on the production hostname after launch.

## 4. Enable enquiries

- Obtain a verified public inbox. Enter it as `CONTACT_EMAIL` in environment settings. With only this value the website offers a direct email link and a prefilled draft.
- If the client approves Resend, verify a dedicated sending subdomain under the client's control. Add only the provider-requested sender records after DNS review. Use a sender like `website@<verified-subdomain>` for `RESEND_FROM` and a sending-only `RESEND_API_KEY` stored server-side. Use separate test and live settings. Do not give public preview branches a production key.
- At the hosting firewall, rate-limit POST requests to `/api/enquiry` by client IP across instances. Start at five per minute and tune for shared networks. Check plan availability first. If unavailable, use a supported shared limit or the email-only mode until approved. The app’s in-process limiter is local to each warm instance and resets on restart. On Vercel it uses the provider IP header. Elsewhere it uses one shared local bucket. Check actual ingress headers on the chosen host.
- Redeploy to the protected test environment. With permission, submit a uniquely labelled test brief to an approved test mailbox. Verify sender authentication, inbox arrival, Reply-To, spam placement, error messaging and duplicate prevention. Provider acceptance is not a delivery receipt. Resend deduplicates identical payloads via the idempotency key within its retention window.
- Activate live sending only after owner sign-off and an inbox test. To disable the hosted form, remove the provider settings, keep the public email and redeploy.

## 5. Record DNS before touching it

Read-only lookups here timed out or were refused. No DNS record values or DKIM selectors have been verified. Export the full zone and current TTLs from the authoritative DNS provider. Record the time, account owner, existing web target, current nameservers and exact rollback values. Cross-check with a working public resolver.

```sh
dig moonsocials.in NS
dig moonsocials.in A
dig moonsocials.in AAAA
dig www.moonsocials.in CNAME
dig www.moonsocials.in A
dig www.moonsocials.in AAAA
dig moonsocials.in MX
dig moonsocials.in TXT
dig _dmarc.moonsocials.in TXT
dig moonsocials.in CAA
```

For each DKIM selector obtained from the mail provider or a signed message, query TXT and CNAME at `<selector>._domainkey.moonsocials.in`. Check whether MX points to the site apex or SPF uses an `a` mechanism. Coordinate with the mail administrator first if web IP changes could affect email. Preserve MX priorities, SPF, DKIM, DMARC, provider validation tokens, autodiscover and unrelated subdomains. Avoid duplicate SPF records. Test inbound and outbound business mail before changing anything.

## 6. Cut over only with explicit approval

1. Record the production commit and last working deployment. If appropriate, lower only website record TTLs one old TTL in advance.
2. Add `moonsocials.in` and `www.moonsocials.in` in Vercel Domains. Make the apex canonical. Use the exact apex A or supported alias and www CNAME shown for this project. Resolve conflicting web A/AAAA records with the DNS owner. Do not change nameservers, copy generic IP addresses or remove email records. Add a verification TXT only if requested.
3. Redirect www permanently to the HTTPS apex, preserving path and query. Confirm both hosts get valid certificates, CAA permits issuance and HTTP reaches HTTPS without loops. Check for mixed content and verify that the site remains usable under CSP.
4. Smoke-test the homepage, moon on tap and hover, all six services, founder, form, privacy, 404, old links, sitemap, robots and sharing metadata. Verify business mail again. Restore normal TTLs once stable. If a release fails, revert to the last good deployment. For a domain migration failure, restore the recorded web records and check both hosts and mail again.
5. Verify a Google Search Console domain property using a separate TXT value if needed. Submit `https://moonsocials.in/sitemap.xml`, inspect the canonical homepage, check for unintended noindex headers, then monitor crawl errors and field Core Web Vitals. Measure performance again over the real CDN and mobile networks.
