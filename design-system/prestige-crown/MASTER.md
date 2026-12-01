# PRESTIGE CROWN — ATELIER OF MOTION

The implementation companion to root `DESIGN.md`. The project-specific `prestige-crown-design` skill and `PRODUCT.md` are authoritative. This system combines collector editorial, coachbuilt material restraint, motorsport information clarity, and purposeful interactive product exploration.

## Brand premise
A private automotive gallery built around curated pre-owned vehicles, evidence-led information, and personal concierge assistance. The experience is tactile and cinematic on public pages, precise and restrained in operational areas.

## Visual direction
- Collector's Dossier: collection indexing, evidence-led records, considered typography.
- Coachbuilt Gallery: architectural composition, material restraint, generous vehicle photography.
- Motorsport Engineering: technical precision, measurement, useful controls, and readable specifications.
- Luxury Editorial: asymmetry, strong image scale, and varied section rhythm.
- Interactive Studio: optional 3D exploration and guided configuration.

Competitor references inform principles only; do not reproduce their brand assets, exact layouts, copy, or signature visual language.

## Palette tokens
| Token | Value | Purpose |
|---|---|---|
| Obsidian | #101416 | Deep gallery canvas |
| Carbon | #171D20 | Primary dark surface |
| Graphite | #252D30 | Raised dark surface |
| Porcelain | #F3F0E8 | Main light canvas |
| Chalk | #FCFAF5 | Raised light surface |
| Ink | #202527 | Primary text |
| Crown Brass | #C5A66A | Selective accent |
| Brushed Alloy | #A8B0B2 | Technical neutral |
| Muted Graphite | #626B70 | Secondary light-surface text |

Status colors are semantic and distinct from the brand accent. Always pair color with text or an icon.

## Typography
- Cormorant Garamond: short editorial titles only.
- Manrope: interface, navigation, body, forms, technical facts, and numeric data.
- Numeric values use tabular figures.
- Sentence case is the default. Avoid decorative uppercase eyebrows.

## Layout
- Shared outer edges and a stable content grid.
- Vary compositions: image-led spreads, technical specification bands, practical catalogues, and selective bento layouts.
- Avoid repetitive identical cards, full-page glass, gratuitous gradients, and decorative grids.
- Public pages may alternate dark and light surfaces. Admin/customer operate screens prioritize readability and task completion.

## Interactive behavior
- One clear primary action per screen.
- Filters are reversible; state is visible.
- Cards and links respond to hover, focus, and press without relying on hover.
- 3D controls support touch and keyboard; photo fallback is always available.
- Forms use visible labels and inline feedback.
- Loading uses stable skeletons; error and empty states explain recovery.
- Reduced motion is respected.

## 3D and vehicle truth
- Actual photographs remain the evidence of the vehicle and its condition.
- A generic 3D model is illustrative and must not imply exact condition, trim, color, or specification.
- Extend the existing Admin 3D Model Library; do not create a parallel uploader.
- Keep `is_selected`, `model_3d_url`, and `model_3d_file_name` contracts.
- Prefer optimized GLB and lazy-load the viewer.

## Admin command center
- Operate mode, not a marketing page.
- Use real Supabase metrics, inventory status distribution, recent vehicles, customer request queue, and contextual quick actions.
- Navigation is grouped by task and links only to existing routes.
- Charts show actual values, labels, and accessible summaries.
- Keep tables and controls dense enough for work but readable on mobile.

## Motion
- Micro-interactions are quick and purposeful.
- Use one memorable editorial moment per short page and no more than two on a long page.
- No scroll-jacking, autoplaying 3D, or perpetual decorative loops.
- Motion never carries essential information.

## Responsive, accessibility, performance
- Review 360, 390, 430, 768, 1024, 1280, and 1440px.
- WCAG AA text contrast, visible focus, keyboard access, semantic controls, meaningful alt text, and 44px primary touch targets.
- Avoid page-level horizontal overflow and layout shifts.
- Lazy-load below-fold imagery and optional 3D.

## Preservation
Keep existing routes, APIs, Supabase data contracts, authentication, authorization, inventory, Concierge, wishlist, compare, notifications, and customer/admin workflows. Auction stays a non-monetary demonstration/status experience.
