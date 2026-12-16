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

The layout follows the Softfocus template (rbp-softfocus-template.vercel.app): a dark, soft-to-sharp product page. Only its visual system is borrowed. All copy and imagery remain Moon Socials' own.

- Ink `#0a0b0e` page, surface `#16181d` cards, paper `#eceef3` type, muted `#8d929c` body copy and `#5f636c` for the second phrase of a heading (set with `em`). Lime `#D4FF3A` stays the single brand accent: primary actions, the orbit, stars, active states and focus rings. Use dark type on lime.
- Geist variable (self-hosted from Fontsource, OFL) for everything. Medium weight headlines with tight tracking (-0.05em) and leading near 0.96. 15px body copy at 1.55–1.6. Small 12–13px labels sit in rounded chips.
- Rounded everything: 28px cards, 44px panels (hero bottom corners, contact and founder panels), fully round pills and icon buttons. Glass surfaces (`#1a1c228c` with backdrop blur) for the header nav, hero card, captions and hints. No hairline-ruled lists; group items as stacked cards.
- The cover is a rounded panel: headline, intro and actions top-left, a glass service card top-right, the interactive moon in the centre and a large faded `moonsocials` wordmark along the bottom edge. Below 761px or in portrait the copy stacks above the moon and the card hides. The footer repeats the faded wordmark.
- Primary actions are lime pills with a dark round icon well on the left. The header action is the same pill in paper.
- Headings and cards come into focus on entry (blur and fade to sharp) using CSS scroll-driven animation, removed for reduced motion.
- Use local WebP images with responsive delivery. The four art studies are original AI-generated editorial concepts, separate from client work and the founder portrait. Until an approved portrait is available, the founder card uses initials. Publish work and social links only with approval.

## Interaction contract

- The central moon is a disclosure for Social Media Marketing. On mouse entry it turns and darkens, four editorial prints fan out and service information appears. Leaving restores the wordmark. Click to keep the reveal open. Tap, Enter or Space toggles it. Escape, a second activation or moving to another control dismisses it. Touch users see a tap cue. Preserve the heading and show two prints in portrait. The service link opens the corresponding accordion. This content is also in the ordinary service index.

- Transparent header on the cover, blurred glass surface when scrolling. The current section is highlighted in the pill navigation. Use a single full-height native dialog on small screens with Escape, explicit close, focus containment and focus return. Retain anchor navigation without script.
- Rounded pill actions with a diagonal arrow in a round well for key enquiries. Text links with rules for secondary actions, circular controls for vertical movement and accordion toggles. Keep icons thin. Every action works with keyboard and touch. Aim for 44px hit areas. Repeat the same numbering and labels throughout.
- Use short 200–350ms state changes and a 500–800ms reveal with a small stagger. Tie image reveals to entry in the viewport. Prefer opacity, clip and transforms. No autoplay, forced wait, scroll traps or essential hover interactions. Use native scrolling and remove motion for reduced motion preferences. Content remains visible if animation support fails.
- Target WCAG 2.2 AA. Keep body contrast at least 4.5:1 and large text at least 3:1, with a visible focus ring and no colour-only form states. Use one h1, ordered section headings, descriptive alternative text, persistent form labels, announced status updates, native field validation and server validation. Keep skip and back-to-top links accessible.
