# Moon Socials handoff

## Review the site

1. On the homepage, check the wordmark and menu, then choose **Watch the reels**. The phone stays centred and the space backdrop fades out as the reel settles.
2. Open **Gallery** to see supporting work without losing the current reel. Choose **View project** for the complete client page.
3. Try `/work/disney` for two films and campaign artwork, `/work/ll` for the feed redesign and `/work/maison` for details from a single presentation board.
4. Open client pages from the reels, services and photo spiral on the homepage. There is no separate work index. The collection contains 12 films and 63 stills. Five clients have one supplied board each. Close-ups of those boards do not increase the project or artwork count.
5. Check the email, WhatsApp and Instagram links on `/contact`. With delivery unconfigured, **Prepare email** creates a draft. The visitor can copy the brief or open it in an email app and send it from there.

## Verification for this portfolio update

- The production build, ESLint, TypeScript and nine Node tests passed. The content checks cover media paths, film ownership, gallery items, board coordinates and all three before-and-after pairs.
- Both Playwright suites passed against a local production build in Chromium. Coverage includes the intro, service dialogs, menu, reel playback and pause, reduced motion, WebGL fallback, keyboard navigation, touch, gallery focus return, filters, the final reel handoff and contact drafts. All 30 project routes returned successfully with the expected media links.
- The browser suite checks widths of 320, 390, 768, 1024, 1440 and 1920 pixels. A separate sizing pass checked six reels across 34 emulated viewports from 320 × 480 to 3840 × 2160. All 204 layouts passed the spacing checks. A second pass checked the 30 client pages at widths of 320, 390, 768, 1280 and 1920 pixels. All 150 layouts passed after adjusting the client heading and result widths.
- The delivery test used an intercepted request and dummy provider settings. It covered rejection, retry, duplicate prevention, acceptance and form reset. No live email was sent.

## Before publishing

- Confirm the client names, campaign results, artwork permissions and public contact details with the studio. Additional assets for the five single-board projects can be added in [lib/portfolio.ts](lib/portfolio.ts).
- For direct submission, configure the three delivery values in [README.md](README.md#contact-settings). Test with the approved sender and inbox. The current rate limit is per process. Review the hosting configuration before enabling delivery across multiple instances.
- Check the site on physical iOS and Android devices, including screen-reader use, and measure the deployed site on a mobile connection. Browser emulation does not cover hardware video playback or real email apps.
- See [DEPLOYMENT.md](DEPLOYMENT.md) for environment, domain and rollback notes. This update was reviewed locally. No production or DNS changes were made.

## Earlier performance baseline

The following Lighthouse figures came from the previous design and predate the new portfolio, galleries and contact flow. They are retained for comparison only. Measure the current site separately before reporting performance.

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
