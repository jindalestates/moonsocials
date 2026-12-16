# Moon Socials

A single-page creative agency site built with Next.js App Router, strict TypeScript, React, Tailwind CSS and custom CSS. The interactive moon opens a Social Media Marketing preview. The site also includes six service descriptions, a founder profile, social studies, an enquiry flow, a privacy page and a custom 404.

## Run locally

Use Node 24 LTS and npm in the repository root. Node 22.18 or newer is required for the TypeScript unit tests.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Use the moon with hover, click, tap, Enter or Space. Click to hold a preview open, then dismiss it with Escape, the close control or an outside click. The service index remains available without JavaScript.

To exercise the built app on a separate local port, run the following in order.

```sh
npm run build
npm start -- -H 127.0.0.1 -p 3001
```

## Contact settings

Copy [.env.example](.env.example) to `.env.local` for local testing. Restart after changes. No secrets are needed for viewing the site.

| Configuration | What happens |
| --- | --- |
| No valid public address | The form can download a text brief locally. No enquiry is transmitted. |
| `CONTACT_EMAIL` only | The public address appears and the form opens the visitor’s email app with a draft. |
| Plus `RESEND_FROM` and `RESEND_API_KEY` | The server submits validated enquiries through Resend. Use only approved sender and recipient addresses. |

The sender must be a bare email address at a verified domain. The public inbox is visible on the page. The sending key stays on the server. Never prefix secrets with `NEXT_PUBLIC_`. Keep `INDEX_SITE` false outside a non-Vercel production environment. Vercel uses `VERCEL_ENV`.

## Update content

- [lib/content.ts](lib/content.ts) holds the site name, URLs, service copy, process, founder, approved projects and social links. The work section and navigation link appear together after the first project is added. Use local image paths and meaningful alt text. Keep the first service tied to the moon.
- [components/hero.tsx](components/hero.tsx) and [app/cover.css](app/cover.css) implement the reveal. The separate hero layers in [public/images](public/images) allow the moon to turn without moving the horizon. The original art is AI-generated and awaits client approval. No model on this site is identified as the founder.
- Add the approved founder portrait via `founder.portrait`. Replace the monogram and proposed biography only with verified material. Use verified HTTPS profile URLs for `socials`.
- [app/globals.css](app/globals.css) holds the core tokens. [DESIGN.md](DESIGN.md) covers visual rules. Local DM Sans and Instrument Serif come from Fontsource under their bundled OFL licences.
- [app/api/enquiry/route.ts](app/api/enquiry/route.ts) handles email. [lib/enquiry.ts](lib/enquiry.ts) shares input rules and plain-text formatting. There is no database.

## Check changes

```sh
npm run lint
npm run typecheck
npm test
npm audit
npm run build
```

For browser checks, install Playwright Chromium once with `npx playwright install chromium` or set `CHROMIUM_PATH` to a compatible executable. Run the built app at the local port above, then use a second terminal.

```sh
npm run test:browser
npm run test:delivery
```

The first command uses `TEST_URL` or `http://127.0.0.1:3001` and writes screenshots to the ignored `qa-output/` directory. Use a local unconfigured instance to cover the download flow. The second launches a separate loopback server on port 3039 with dummy settings and an intercepted provider request. It checks both failure and success without sending mail.

See [QA.md](QA.md) for the measured results and [DEPLOYMENT.md](DEPLOYMENT.md) for approvals, environment setup, domain migration and rollback.
