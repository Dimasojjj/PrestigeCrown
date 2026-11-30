# PRESTIGE CROWN — Design System Master

This file is the token and implementation companion to the brand direction in root `DESIGN.md`. Product truth lives in root `PRODUCT.md`. If older page CSS conflicts with these decisions, the new system wins during an explicitly scoped redesign; working behavior and data contracts do not.

## Design world: Atelier of Motion

A private automotive gallery shaped by coachbuilding, architectural exhibition design, concours judging catalogues, motorsport instrumentation, premium print editorial, precision watchmaking, and automotive photography studios.

The identity is not a generic black-and-gold ecommerce template. It is defined by editorial asymmetry, real vehicle photography, mineral-paper light surfaces, a quiet graphite gallery, restrained brass details, and precise vehicle information.

## UI/UX Pro Max selection

The repository dataset's **E-commerce Luxury** and **Luxury/Premium Brand** profiles support premium imagery, restrained accents, storytelling, and selective 3D/glass treatment. The system deliberately rejects full-page glassmorphism, decorative gradients, repeated SaaS cards, and heavy 3D as defaults.

- Public storytelling: editorial composition, photography, strong typography, clear enquiry.
- Collection/detail: practical product discovery and trustworthy vehicle facts.
- Customer/Admin: Operate mode; status clarity and task completion outrank visual spectacle.
- Auction terms: Read mode; plain language and clear sequence outrank visual spectacle.

## Core tokens

| Token | Value | Purpose |
|---|---|---|
| Obsidian | #101416 | Dark gallery canvas |
| Carbon | #171D20 | Raised dark surface |
| Graphite | #252D30 | Secondary dark surface |
| Porcelain | #F3F0E8 | Main light canvas |
| Chalk | #FCFAF5 | Light raised surface |
| Crown Brass | #C5A66A | Restrained active/action accent |
| Pale Brass | #E0CCA0 | Accent highlight |
| Steel | #A5ADAE | Muted text on dark |
| Ink | #202527 | Main text on light |
| Muted Ink | #626C6F | Secondary text on light |

Semantic success, warning, and danger states must include visible text or icons and must not rely on color alone.

## Typography

- Display: Cormorant Garamond for short editorial statements only.
- Interface/body: Manrope for navigation, controls, paragraphs, forms, and tables.
- Numeric information: tabular figures.
- Mobile body copy: 16px minimum where practical.
- Keep body measure around 65–75 characters; avoid tiny tracking-heavy essential labels.

## Geometry and layout

- 12-column editorial grid with consistent outer gutters.
- Public pages may use asymmetric image/text compositions and full-bleed photography.
- Collection is a single catalogue with practical filters and sort controls.
- Vehicle details lead with real photos and verified facts; optional 3D is secondary.
- Services is a distinct service journey, never another inventory category.
- Admin is a clear operational workspace, not a marketing page disguised as a dashboard.
- Use crisp rectangular geometry with restrained radii: 2px controls, 4px cards, 8px overlays.
- Glass is limited to navigation, floating controls, and overlays.
- Avoid repetitive rounded card grids, decorative gradients, glows, and arbitrary border/shadow treatments.

## Motion

- Fast feedback: 160ms; standard transitions: 260ms; one-time editorial reveal: up to 650ms.
- Use one focal authored moment per short page and no more than two on long pages.
- Hover is a pointer-only enhancement; all actions work with tap and keyboard.
- Skeleton shimmer reserves final geometry for meaningful asynchronous waits.
- Respect reduced motion. Avoid scroll-jacking, autoplaying 3D, and continuous decorative animation.
- Preserve the locked homepage hero image and crop; only restrained scroll recession is allowed.

## Accessibility and quality

- WCAG AA contrast: 4.5:1 for normal text.
- Visible focus, semantic controls, keyboard navigation, meaningful image alternatives, proper labels, and inline form errors.
- Touch targets 44px or larger where practical with adequate spacing.
- No horizontal page overflow or clipped actions at 360, 390, 430, 768, 1024, 1280, and 1440px.
- Reserve image dimensions, lazy-load below-fold media, and use Next.js image optimization where appropriate.
- Keep 3D optional, lazy, low-cost, and backed by a real-photo fallback.

## Data and prototype integrity

- Supabase remains the source of truth.
- Preserve route contracts, authentication, authorization, and database integrations.
- Admin and customer status labels must represent the same canonical state.
- Auction deposits, returns, settlements, and verification remain demo/status-only. No real money movement, payment credentials, bank-account capture, government-ID/NPWP capture, or identity-document uploads.
