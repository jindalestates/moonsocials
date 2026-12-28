# Moon Socials

Moon Socials is a portfolio built with Next.js App Router, TypeScript and React. The homepage introduces the studio, its services and six featured reels. Visitors can explore the full portfolio by industry, open individual campaigns and enquire about a project.

## Run locally

Use Node 24 LTS and npm in the repository root. Node 22.18 or newer is required for the TypeScript unit tests.

```sh
npm ci
npm run dev
```

Open [the homepage](http://localhost:3000). Drag the moon horizontally or use the left and right arrow keys when it has focus. Open the hamburger menu for section links.

- [Featured reels](http://localhost:3000/#work) keeps the phone centred. Use the next reel link, scroll or swipe to change films. Tap the film to pause it.
- [Our work](http://localhost:3000/#selected-work) links to 20 client projects. For individual pages, try [Disney](http://localhost:3000/work/disney) for films and posters or [Living Liquidz](http://localhost:3000/work/ll) for a before and after comparison.
- [Contact us](http://localhost:3000/contact) provides email, WhatsApp, Instagram and the project enquiry form.

To exercise the built app on a separate local port, run the following in order.

```sh
npm run build
npm start -- -H 127.0.0.1 -p 3001
```

## Contact settings

Copy [.env.example](.env.example) to `.env.local` for local testing. Restart after changes. No secrets are needed for viewing the site.

| Configuration | What happens |
| --- | --- |
| Delivery is not configured | Prepare email creates a draft in the browser. Visitors can copy it or open their email app to review and send it. |
| `CONTACT_EMAIL`, `RESEND_FROM` and `RESEND_API_KEY` | The server submits validated enquiries through Resend. Use only approved sender and recipient addresses. |

The sender must be a bare email address at a verified domain. The public inbox is visible on the page. The sending key stays on the server. Never prefix secrets with `NEXT_PUBLIC_`. Keep `INDEX_SITE` false outside a non-Vercel production environment. Vercel uses `VERCEL_ENV`.

## Update content

- [lib/content.ts](lib/content.ts) holds studio details, service copy, campaign stories, results, films and contact links. Use approved local assets with descriptive text.
- [lib/portfolio.ts](lib/portfolio.ts) assembles the individual project galleries. Pair each video in `public/reels` with a matching poster. Add stills to `public/work`. When detailing a single campaign board, define the regions in the original 1200 × 675 coordinate system. The portfolio counts the original once.
- [lib/reel-tour.ts](lib/reel-tour.ts) sets the featured film order. [lib/reel-clients.ts](lib/reel-clients.ts) links each featured film to a caption, project and gallery. The brand name must match the project name.
- [components/hero.tsx](components/hero.tsx) and [components/space-background.tsx](components/space-background.tsx) set up the opening scene. [components/reel-sequence.tsx](components/reel-sequence.tsx) controls playback and the supporting gallery. [components/project-gallery.tsx](components/project-gallery.tsx) provides the project viewer.
- [components/enquiry-form.tsx](components/enquiry-form.tsx) powers the home and contact-page enquiry forms. [app/api/enquiry/route.ts](app/api/enquiry/route.ts) handles delivery and [lib/enquiry.ts](lib/enquiry.ts) shares input rules and plain-text formatting. There is no database.

## Check changes

```sh
npm run lint
npm run typecheck
npm test
npm run build
```

For browser checks, install Playwright Chromium once with `npx playwright install chromium` or set `CHROMIUM_PATH` to a compatible executable. Run the built app at the local port above, then use a second terminal.

```sh
npm run test:browser
npm run test:delivery
```

The first command uses `TEST_URL` or `http://127.0.0.1:3001` and writes screenshots to the ignored `qa-output/` directory. Use a local instance without email credentials to exercise the draft flow. The browser suites cover the intro, reels, galleries, filters, client pages and contact routes. The second launches a separate loopback server on port 3039 with dummy settings and an intercepted provider request. It checks both failure and success without sending mail.

See [QA.md](QA.md) for the measured results and [DEPLOYMENT.md](DEPLOYMENT.md) for approvals, environment setup, domain migration and rollback.
