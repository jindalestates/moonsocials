# Moon Socials design system

## Direction and evidence

Fashion editorial meets a practical digital studio. Confidence comes from large type, real space between ideas and one decisive colour. Use conversational writing with concrete examples of what the agency does. Carry the moon through the orbital mark and the silver reflection on the lake.

The initial checkout contained a placeholder README only. HTTP requests to moonsocials.in and landonorris.com returned proxy 403s and Chromium could not open either site. The supplied brief is the source for the agency name, founder, positioning, six services and process. The Softfocus reference was also inaccessible during this pass. The accent colour follows the supplied hex value. The logotype, monochrome landscape and campaign studies are original proposals. No reference assets, endorsements, client work or biographical claims have been imported.

Build in this order

1. Establish the type, mark, navigation and art-directed cover.
2. Set the introduction, optional approved portfolio, service index, process, founder profile, social and enquiry sections.
3. Add motion, adapt compositions, secure delivery and metadata, and optimise the media.
4. Inspect the production build across phone, tablet and desktop, refine, record results and document launch requirements.

## Visual language

- Paper `#f6f6f2` and ink `#10110f` alternate across light and dark sections. The silver moon rises over a monochrome mountain lake. Lime `#D4FF3A` traces its orbit and highlights headings, links, buttons and focus states. Use dark type on lime backgrounds. On light pages, use lime as a highlight under dark text.
- DM Sans variable for the tightly tracked, medium to bold grotesk headline, wordmark, UI and body. Instrument Serif italic for a single expressive phrase in a title. Self-host the Latin WOFF2 cuts under OFL. Use fluid sizes, a compact display leading near 0.92, body leading of 1.45–1.6 and 11–13px spaced capitals for small editorial labels.
- Base rhythm of 4, 8, 12, 16, 24, 32, 48, 64, 96 and 144px. Allow 5vw outer gutters, fluid section separation and asymmetric columns. Use fine horizontal rules to group lists. Avoid card frames. Align labels, headings and the footer to shared page edges.
- Recompose the cover below 761px or on a portrait screen, expand navigation at 960px. The moon sits between the two halves of the name on a wide screen. Stack the name above the moon in portrait. Keep the orbit clear of the lettering and the action row off the horizon. No essential type baked into images.
- Use local WebP images with responsive delivery, keeping the full moon and reflected light on one axis. The four art studies are original AI-generated editorial concepts. The imagery is separate from client work and the founder portrait. Until an approved portrait is available, use the typographic profile. Publish work and social links only with approval.

## Interaction contract

- The central moon is a disclosure for Social Media Marketing. On mouse entry it turns and darkens, four editorial prints fan out and service information appears. Leaving restores the wordmark. Click to keep the reveal open. Tap, Enter or Space toggles it. Escape, a second activation or moving to another control dismisses it. Touch users see a tap cue. Preserve the heading and show two prints in portrait. The service link opens the corresponding accordion. This content is also in the ordinary service index.

- Transparent header on the cover, high contrast surface when scrolling. Current section gets a dot. Use a single full-height native dialog on small screens with Escape, explicit close, focus containment and focus return. Retain anchor navigation without script.
- Rounded solid actions with diagonal arrows for key enquiries. Text links with rules for secondary actions, circular controls for vertical movement. Keep icons thin. Every action works with keyboard and touch. Aim for 44px hit areas. Repeat the same numbering and labels throughout.
- Use short 200–350ms state changes and a 500–800ms reveal with a small stagger. Tie image reveals to entry in the viewport. Prefer opacity, clip and transforms. No autoplay, forced wait, scroll traps or essential hover interactions. Use native scrolling and remove motion for reduced motion preferences. Content remains visible if animation support fails.
- Target WCAG 2.2 AA. Keep body contrast at least 4.5:1 and large text at least 3:1, with a visible focus ring and no colour-only form states. Use one h1, ordered section headings, descriptive alternative text, persistent form labels, announced status updates, native field validation and server validation. Keep skip and back-to-top links accessible.
