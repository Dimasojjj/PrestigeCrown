# PRESTIGE CROWN — ATELIER OF MOTION

## Design authority
This document follows the project-specific `prestige-crown-design` skill and the product truth in `PRODUCT.md`. The project skill is the brand authority; upstream design skills guide craft, not a replacement brand palette.

## Product character
PRESTIGE CROWN is a private automotive gallery for considered pre-owned vehicles, evidence-led product information, and personal concierge assistance. The website should feel like entering a contemporary collector's atelier: part automotive editorial, part engineering studio, part carefully curated archive.

## Combined visual references
Use the following references as design research, never as templates:
- **Porsche — cinematic precision:** disciplined image scale, product-first storytelling, clear configurator steps.
- **Stone Island — material research and archive:** collection stories, experimental detail, product provenance, and a considered editorial voice.
- **Ducati — mechanical interaction:** purposeful controls, technical clarity, and hands-on product exploration.
- **BMW — guided configuration:** progressive choices, clear selected states, and reversible configuration.
- **adidas — product discovery:** efficient category navigation, filters, and shortlist behavior.
- **Ferrari and other coachbuilt marques — occasion and craft:** restrained theatre, confident photography, and material detail.

Do not reproduce any competitor's logo, proprietary imagery, exact layout, copy, or signature brand treatment. Translate useful principles into Prestige Crown's own identity.

## Visual grammar
- **Gallery / coachbuilt:** generous vehicle photography, architectural framing, quiet materials, deliberate negative space.
- **Collector's dossier:** evidence-led vehicle records, collection indexing, condition details, and clear provenance-style information hierarchy.
- **Motorsport engineering:** precise technical labels, useful measurements, mechanical controls, and restrained data visualization.
- **Luxury editorial:** asymmetrical spreads, typographic contrast, image-led storytelling, and varied section compositions.
- **Interactive studio:** 3D vehicle exploration and guided configuration where the model supports it.

The result must not become a generic black-and-gold ecommerce template, a generic green editorial template, or a software dashboard dressed as a car website.

## Palette — fixed brand authority
| Token | Value | Role |
|---|---|---|
| Obsidian | #101416 | Deep gallery canvas |
| Carbon | #171D20 | Primary dark surface |
| Graphite | #252D30 | Raised dark surface and technical panels |
| Porcelain | #F3F0E8 | Main light editorial canvas |
| Chalk | #FCFAF5 | Raised light surface |
| Ink | #202527 | Primary text on light |
| Crown Brass | #C5A66A | Selective focus, active state, and key action |
| Brushed Alloy | #A8B0B2 | Technical neutral |
| Muted Graphite | #626B70 | Secondary text on light |

Status colors remain semantic and distinct: success, warning, and error must include labels or icons. Crown Brass is not a universal status color.

## Typography
- Display: existing Cormorant Garamond for a few editorial statements and short titles.
- Interface: existing Manrope for navigation, body copy, controls, forms, and technical information.
- Numeric: Manrope with tabular figures for prices, counts, and specifications.
- Use sentence case for most headings. Uppercase is reserved for concise technical identifiers.
- Keep body text readable at 16px or larger where practical; avoid tiny labels used only as decoration.

## Surface and composition
- Alternate dark gallery sections and light editorial surfaces according to content.
- Use asymmetric image/text compositions, wide photography, technical specification bands, and a few purposeful bento layouts.
- Vary section composition; do not repeat identical cards down a page.
- Use crisp geometry, controlled radii, clear separators, and limited elevation.
- Glass is reserved for one or two floating controls such as the main header or a modal surface; never make every panel glass.
- No decorative glow, gratuitous gradients, endless ticker, or fake technical grid.

## Interaction contract
Every screen has one clear primary action.
- Collection filters are visible, understandable, and reversible.
- Vehicle cards expose a useful quick preview or clear detail route; hover is never the only way to discover an action.
- Compare and wishlist retain their existing behavior.
- Galleries have visible controls and keyboard/touch alternatives.
- 3D viewers provide camera controls, photo fallback, and a clear loading/error state.
- Configuration controls show selected values and only claim a visual change when the model's named materials support it.
- Forms retain values on errors and show inline feedback.
- Every control has visible focus, pressed, disabled, and loading states where relevant.

## 3D and motion
- Real vehicle photos remain the source of truth for condition, paint, trim, and specifications.
- 3D is optional exploration, never a substitute for actual vehicle photographs.
- Prefer optimized GLB. GLTF may depend on external texture files.
- Load 3D only when the viewer is near/needed; do not run a continuous scene by default.
- Motion should communicate a real state change or create one memorable editorial moment.
- No scroll-jacking, perpetual decorative motion, autoplaying vehicle rotation, or repeated fade-up reveals on every section.
- Hover effects work only for fine pointers; tap and keyboard remain complete.
- Respect `prefers-reduced-motion`.

## Page modes
- Home, Collection, About, Experience, Contact: Persuade / Experience. Vehicle imagery leads; the primary action is immediately clear.
- Vehicle detail and 3D gallery: Experience. Actual photos and verified facts remain primary.
- Customer account: Operate. Status, next action, history, and support are immediately clear.
- Auction terms: Read. Plain language and transparency outrank visual theatre.
- Admin: Operate. Scanability, reliable controls, compact information density, and responsive data views outrank decorative effects.

## Homepage — locked hero
The existing `public/images/hero-prestige.jpg` hero is protected. Preserve its exact source, crop, composition, and existing copy. Do not replace, regenerate, recolor, reframe, overlay, or cover it. Its only permitted motion is the already-approved restrained scroll recession. Improve the sections around it.

## Homepage sequence
1. Locked hero photograph.
2. Editorial introduction with a direct route to Collection.
3. Selected Collection 3D, sourced from the existing `is_selected` inventory subset.
4. Collection discovery with practical category and filter entry points.
5. Experience and showroom assistance.
6. About / brand identity and curation standards.
7. Concierge and clearly labelled auction demonstration information.

## Admin command center
- Preserve the existing server-side admin allowlist and authorization checks.
- Keep Supabase as the canonical data source.
- Replace static metric tiles with a purposeful operational hierarchy: inventory overview, status distribution, recent vehicles, customer request queue, and quick actions.
- Charts must use actual database values; no invented trend lines or placeholder metrics.
- Group navigation by work area and expose the real existing routes only.
- Auction records remain demonstration/status-only. Do not add real payments, bank transfers, refunds, bank-account capture, or identity-document collection.

## Responsive and accessibility
- Mobile-first; review 360, 390, 430, 768, 1024, 1280, and 1440 CSS-pixel widths.
- No page-level horizontal overflow or clipped primary actions.
- WCAG AA text contrast, visible focus, semantic controls, keyboard support, descriptive image alternatives, and labels for icon controls.
- Target at least 44px touch targets for primary controls.
- Do not convey status by color alone.

## Performance and preservation
- Preserve routes, API contracts, Supabase integrations, authentication, authorization, inventory, Concierge, wishlist, compare, notifications, and established customer/admin workflows.
- Supabase remains the single source of truth.
- Keep optional 3D lazy and conservative for integrated graphics and mobile hardware.
- Reserve image dimensions and lazy-load below-fold media.
- Do not add dependencies without a clear need.
- Do not claim a feature is tested unless the relevant test was actually run.

## Review gate
Inspect rendered output on desktop and mobile; check populated, empty, loading, error, disabled, hover, focus, and reduced-motion states. Verify data and route integration. If browser rendering is unavailable, state that visual verification remains outstanding.
