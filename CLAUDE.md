# Shine Auto Repairs website: notes for Claude

Built by AMBS Solutions. Follow the **ambs-website-design** skill (and **website-chat-bot** if this site has the chat). These are the house rules that matter most for this owner.

## Working style
- Work locally and show screenshots or a short video first. Publish to the live site only when the owner says "push live".
- Never lose a working feature when changing things (form leads, booking, phone links). Start from the latest live version.
- Deploy only `main`.

## Design rules the owner always checks
- Everything fits the screen: 390×844 phones and 1280×720 / 1366×768 / 1440×900 / 1536×864 laptops. No overlapping text, and the hero fits the first screen.
- Centre-align section headings, intros, the hero, the footer and menus. Keep tick lists, FAQs, timelines and forms left-aligned.
- One type scale across all pages, with calm, readable fonts.
- Real logo (vector), and all accent colours taken from the logo. The logo is exactly the owner's image (red car swoosh, navy spanner and gear), traced to vector in its exact flat colours (red #d30201, navy #041a68) with a light embossed edge (the header uses the stronger `logo-mark-emb.svg`, owner asked, plus an embossed wordmark); the header is always white so it shows as is: `assets/logo-mark.svg`, `logo-mark-dark.svg` (dark backgrounds: the workshop uniform's colours, red #e8382f and blue #6074c9, no plate), `favicon.svg`, `logo-lockup.svg` / `logo-lockup-dark.svg`. The wordmark SHINE / AUTO REPAIRS: in the header it uses the crisp display font (Inter Tight 800/700, owner found the stencil fuzzy), navy and red on light, on dark SHINE is the gear blue #6074c9 and AUTO REPAIRS red #ff4b45 (header in dark mode); the footer logo has no panel (transparent, straight on the navy footer) in the dark-background colours, blue SHINE and red AUTO REPAIRS, in both themes; the roller door keeps the uniform's stencil lettering. Never redraw or restyle it. The source image is a watermarked stock preview, so Shine needs to buy the licence (see CONTENT-NEEDED.md). No glow, haloes, highlighter bands or white outer shadows.
- Native motion only: CSS sticky stacking cards (opaque, heading pinned, each card's number and title showing), slow smooth opens (~1.4s), no scroll-jacking or JS pinning, no count-ups, tilt or zoom. Respect reduced motion.
- Declutter: one headline and one main action in the hero; few cards, chips and arrows.
- Doesn't look AI-generated: plain Australian English (this client is in NSW), no em dashes, no exclamation marks, no hype words, no "X. One Y." headings, no eyebrow on every section.
- Real, sharp, uncropped photos (WebP with srcset). Smooth on phones: no live backdrop-blur.
- Header stays visible while scrolling. On phones and tablets, Call / Directions and the Chat button sit together at the bottom; they appear as soon as the drive-in car parks (owner asked for this, overriding the old "hide while the hero shows").
- Dark mode (if offered) built properly, including menus and overlays. It never switches by time of day.
- Never show pink or blue slip prices (owner asked): say "Call us for the price". Never name staff (no "Balli"); the mobile 0433 597 181 is shown as "Mobile".
- Works from phones to 4K TVs: at 2200px+ the page zooms (1.33/1.75/2) and viewport units go through `--vh`/`--vw` so full-screen sections still fit; JS that reads rects divides by the zoom.
- Forms really send. Contact details live in one place. Never invent facts: hide what the client hasn't supplied (`CONTENT-NEEDED.md`).
- Footer credit: "Proudly designed by AMBS Solutions".

## This site
- Design: "Your Mix", modernised. The client picked sections from a five-concept gallery, then asked for a modern, interactive feel like the AMBS site. Dark cinematic roller-door hero with the rego plate lookup; everything below is light and airy: Inter Tight + Inter, white rounded cards, soft shadows, pill buttons. Brand (from 28 Nov 2026): Shine red #d4141c (text on light #b0101a/#a00f16, on dark #ff6b70) and navy #0f2167 (headings, SHINE wordmark, dark surfaces #0b1433). Amber warning lights stay amber (--amber #f39a36); the mechanic wears the Shine uniform: black T-shirt with the logo on the chest, black cap, dark work pants.
- Smoothness: Lenis smooth wheel scrolling on mouse and trackpad only (`assets/vendor/lenis.min.js` 1.1.13, loaded from site.js; phones keep native scrolling; skipped for reduced motion; chat, menu and carousels excluded); section headings rise word by word then a single light sweep ("shine") passes across; intros fade up after; buttons press in; cards lift on hover; theme switch cross-fades.
- Text reveals: section intros, the hero lede, slip and hours titles fade up word by word (`.tx`); service and warning-light titles replay word by word when their card is shown (`.tx-re`). Sections off screen pause their animations (`.zz`). Tablets in portrait centre the hero content.
- Header logo emboss is built from plain vector layers (dark edge below, light edge above, vertical gradient), no SVG filters, because Safari renders filters blurry. Header logo is two layers (`logo-emb-body.svg` + `logo-emb-gear.svg`, dark: `logo-dark-*`); the gear rolls in on page load (one slow turn, CSS, fill backwards) and rotates with scroll (site.js), anticlockwise on scroll down and back on scroll up (owner chose this direction), load turn anticlockwise too, eased and capped at 6 degrees a frame so the 8 teeth never strobe backwards. Tablets (700–1060px) show labelled bottom buttons: Call (02) 8798 5715, Directions, Chat with us.
- Smoothness rules (owner, 29 Nov 2026): no scroll-linked reveals (IntersectionObserver only), no text colour sweeps, timers: the services ring around the card, the warning lights and the pink slip 1-9 numbers keep the filling ring timer (owner asked), not animated custom properties; reviews, FAQ and call card use content-visibility:auto; guide footers are the same navy #0b1433.
- Services carousel loops endlessly: copies of the last and first cards sit at each end (`.sc-clone`, inert, aria-hidden); wrapping glides onto the copy then swaps instantly to the real card. Word reveals (`.tx`, `.tx-re`) rise from behind a mask (transform only, never faded text) so contrast checks always pass.
- Accessibility (30 Nov 2026): every moving part can be paused (services button, pink slip tap, warning lights and reviews hold on hover or keyboard focus, brand-logo strip has a keyboard pause button and pauses on tap). Brand link label matches its visible text. Lighthouse accessibility 100, axe incl. best-practice clean in light and dark.
- Signature pieces: roller door intro with the SUV drive-in that turns into the chat button, rego plate lookup, warning-lights panel (ring timer), Delta-style live pink slip diagram (SVG in index.html, steps in `assets/site.js`; real clips can be added, see FILMING.md), Google reviews carousel, Ask Shine assistant (`chat/`) with a guided "Help me choose" flow in `chat/guide.js` (add-on; `chat.js` stays the shared engine; facts in guide.js must match the site). Page script lives in `assets/site.js` (bump `?v=`).
- Services (owner, 30 Nov 2026): 8 cards incl. Defect clearances (2nd). No puncture repairs: never mention punctures or "losing air" anywhere (page, chat, guides); the puncture review was removed.
- Photos are AI illustrations, labelled on the page. Swap for real photos when supplied.
- NSW fees and rules are sourced from nsw.gov.au and dated. Re-check every 1 July.
- Warning-light wording was safety-reviewed: change it only with care, in the page and in `chat/chat-config.json` together.
- Stack: static HTML (one self-contained `index.html`), no build step. Preview with `python3 -m http.server` in the repo root.
- Facts live in `index.html` (hours appear in the hero status script, the hours card, the FAQ and the JSON-LD; rating is Google 4.7 from 64, 59 of them five-star (92%), as at 16 Nov 2026, from the owner, in the hero badge (Google G, 4.7 stars, "Over 90% 5-star"), the reviews section, guides and chat) and in `chat/chat-config.json` for the assistant: change both together, then rebuild the chat index.
- Rego lookup: `api/rego.mjs`, switched on by Vercel env vars (see README).
- Languages: English (Australia), `lang="en-AU"`. Phones shown as (02) 8798 5715, linked as tel:+61287985715.
- Things to finish before launch: see README.md
