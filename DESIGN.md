# PRESTIGE CROWN — Design Direction

## World
**QUIET LUXURY AUTOMOTIVE EDITORIAL** — a private automotive gallery shaped by the visual disciplines of coachbuilding, architectural exhibition design, concours judging, and motorsport instrumentation.

The identity is a restrained dark automotive gallery: deep charcoal surfaces, champagne-metal accents, editorial serif headlines, precise sans-serif vehicle data, and real photography. It must feel considered rather than ornamental.

## First impression
The homepage hero remains the existing photograph, source, and crop. A single restrained left-edge gradient may support copy legibility, but do not alter the photograph, add grain, borders, frames, or decorative lighting. Keep the existing restrained scroll-linked recession only. The hero's copy and controls must remain legible and correctly composed at every viewport.

## Palette
Use semantic tokens, never ad-hoc hex values inside page components.

| Token | Value | Role |
|---|---|---|
| Obsidian | #0D0E11 | Main dark canvas |
| Carbon | #16181D | Raised dark surface |
| Graphite | #22252C | Secondary surface |
| Porcelain | #F3F0E8 | Main light canvas |
| Chalk | #FCFAF5 | Light raised surface |
| Crown Brass | #C8A96E | Restrained brand accent |
| Pale Brass | #E4D1A5 | Accent highlight |
| Steel | #A8ADB7 | Muted text on dark |
| Ink | #202527 | Main text on light |
| Muted Ink | #626875 | Secondary text on light |
| Success | #567A68 | Positive state with text/icon |
| Warning | #A77B3D | Warning state with text/icon |
| Danger | #A9564F | Error state with text/icon |

Gold/brass is for active states, fine rules, and primary actions—not large decorative panels. Status meaning must never rely on color alone.

## Typography
- Display: Cormorant Garamond, used selectively for editorial headlines and short brand moments.
- Interface and body: Manrope, used for navigation, controls, metadata, and readable paragraphs.
- Numeric data: Manrope with tabular numerals.
- Mobile body copy: 16px minimum where practical; supporting metadata may be smaller only when non-essential.
- Avoid excessive tracking, all-caps labels on every section, and oversized display text that crowds mobile.

## Composition
- Editorial asymmetry for public storytelling: split compositions, strong image fields, deliberate text columns, and consistent outer edges.
- Collection: practical search/filter/sort controls and a flexible vehicle grid; imagery and vehicle facts outrank decoration.
- Vehicle detail: real photo gallery, verified facts, condition disclosure, optional model viewer, and one clear enquiry action.
- Services: distinct service narratives and a concierge path; never duplicate the vehicle catalogue.
- Auction: schedule, rules, current state, bid history, and next step must be easy to scan.
- Customer portal: clear status-led workspace with concise activity and actionable next steps.
- Admin: operational workspace with dense but readable tables, compact stats, clear status semantics, and contextual actions. Do not force marketing-page art direction into admin operations.
- Use bento only when content genuinely has different weights. Avoid repeated identical rounded cards and dashboard-card wallpaper.
- Prefer crisp geometry and restrained radii. Reserve glass for navigation, floating controls, and overlays.

## Motion
- One authored visual moment per short page; no more than two per long page.
- Hero entrance and scroll recession are restrained; preserve the locked hero behavior.
- Hover effects are pointer-only enhancements. Every action works by tap and keyboard.
- Use transitions to explain state changes, not to decorate every element.
- Skeleton shimmer reserves final content dimensions for meaningful waits.
- Respect prefers-reduced-motion. Avoid scroll-jacking, auto-rotating content without pause, and continuous 3D animation.
- 3D viewers load on demand, use conservative rendering settings, and always have a photo fallback.

## Interaction and accessibility
- One dominant primary action per screen; secondary actions remain visually subordinate.
- Visible labels, inline errors, clear success/error feedback, disabled states, and prevention of duplicate submissions.
- Keyboard access and visible focus on every interactive element.
- Maintain WCAG AA contrast for normal text (4.5:1) and clear non-text control boundaries.
- Comfortable touch targets (44px or larger where practical) with spacing; do not make visible icons tiny hit areas.
- Use semantic HTML, descriptive accessible names, meaningful alt text, and correct heading order.
- Do not rely on hover, color alone, or motion to communicate important information.

## Responsive and performance rules
- Review 360, 390, 430, 768, 1024, 1280, and 1440 CSS-pixel widths.
- No page-level horizontal overflow, clipped controls, or text over media without sufficient contrast.
- Use Next.js Image where appropriate, stable aspect ratios, lazy loading below the fold, and reserved loading geometry.
- Keep 3D optional and low-cost. Do not add a heavy scene to the homepage or admin.
- Preserve the current Next.js 16 conventions and existing data contracts.

## Non-negotiable product constraints
- Preserve the homepage hero photograph and crop exactly; only the requested scroll recession is allowed.
- Keep one public Collection; do not reintroduce duplicate Shop and Pre-Owned catalogue navigation.
- Services replaces the redundant Pre-Owned navigation entry.
- Preserve all existing features, database integrations, APIs, authentication, and routes unless a compatibility-safe consolidation is explicitly documented.
- Auction deposits, refunds, settlements, and verification remain demo/status-only. No real payments or sensitive identity/bank-data collection.
