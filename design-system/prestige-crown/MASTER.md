# PRESTIGE CROWN — Design System Master

## Product direction

Premium pre-owned automotive showroom with a cinematic, spatial showroom experience. The interface should feel editorial, precise, quiet, and tactile—not like a generic ecommerce template.

## UI Pro Max recommendation applied

The repository's UI/UX Pro Max product catalog identifies:
- **Automotive / Car Dealership:** Motion-Driven + 3D & Hyperrealism, with Dark Mode and Glassmorphism as supporting styles.
- **Luxury / Premium Brand:** Liquid Glass + Glassmorphism, supported by Minimalism & Swiss Style and 3D & Hyperrealism.

Implementation interpretation:
- Use 3D for showroom/product exploration, not for dense forms or admin tables.
- Use glass surfaces selectively for floating navigation, overlays, and contextual controls.
- Keep catalog, customer account, and admin data surfaces readable and fast.
- Use motion to communicate state and spatial hierarchy; do not animate every element.

## Brand palette

| Token | Value | Purpose |
|---|---|---|
| Obsidian 950 | #0B0E10 | Deep page background |
| Obsidian 900 | #101416 | Main dark surface |
| Obsidian 850 | #151A1D | Raised dark surface |
| Graphite 800 | #1D2326 | Panels and cards |
| Crown Gold | #D7B76A | Brand accent and key actions |
| Pale Gold | #E5D09B | Highlights and fine details |
| Ivory | #F7F5EF | Primary light text / light surfaces |
| Slate | #A6ADAE | Secondary text |

Gold is an accent, not a large-area fill. Status colors must remain semantic and include text/icons, not color alone.

## Typography

- Display: expressive, restrained headline scale; use short line lengths.
- Interface: legible sans-serif with a consistent scale.
- Body text: 16px minimum on mobile where practical, line-height 1.5–1.7.
- Prices, IDs, bid amounts, and timers use tabular numerals.
- Avoid tiny tracking-heavy labels for essential instructions.

## Layout and components

- Use a 12-column bento grid for editorial dashboards and landing sections.
- Keep content containers consistent and avoid accidental horizontal overflow.
- Use cards with a consistent radius/elevation scale; hover lift only on pointer devices.
- Use glass only where it clarifies layering.
- Forms, tables, and operational admin screens prioritize clarity over decorative effects.
- Mobile is the baseline: reflow cards, retain visible tap controls, and preserve 44px+ comfortable touch targets.

## Motion language

- Split text reveal: short headings only.
- Marquee: decorative brand statements only; pause or disable under reduced motion.
- Scramble: short eyebrow/brand labels only; never use for prices, forms, or important information.
- Parallax: background/decorative layers only; subtle and disabled for reduced motion.
- Pinned sections: at most one or two on a page; avoid pinning critical forms.
- Horizontal rails: only for curated vehicle shelves, with visible controls and vertical-scroll-friendly touch behavior.
- Button feedback: immediate press state, clear loading/disabled states, no double submission.
- Skeleton shimmer: use for asynchronous waits that are long enough to need feedback; reserve final layout geometry.

## Accessibility and performance gates

1. Contrast target WCAG AA (4.5:1 for normal text).
2. Keyboard navigation and visible focus rings on all interactive controls.
3. No hover-only actions; every important interaction works by tap/click.
4. Respect prefers-reduced-motion and prefers-reduced-transparency.
5. Avoid layout shift by reserving media and loading-state dimensions.
6. Lazy-load 3D and below-the-fold media; use a 2D fallback.
7. Limit simultaneous motion to one or two focal elements per viewport.
8. No horizontal overflow on the main mobile page; only intentional, controlled carousels may scroll horizontally.

## 3D implementation guardrails

- 3D showroom scene is progressively enhanced and loaded only when needed.
- Vehicle models are optional per inventory item; photos remain the reliable condition evidence.
- Never imply a generic 3D model depicts the exact used vehicle's condition.
- Provide orbit/zoom controls with keyboard and touch alternatives.
- Reduce pixel ratio, model complexity, texture sizes, and animation on lower-power devices.
- Preserve a static image/2D gallery fallback when WebGL is unavailable.

## Application integration principles

- Supabase remains the source of truth for vehicles, customer records, concierge requests, and auction state.
- Admin and customer screens must read and mutate the same canonical records through authenticated server routes.
- Mutations must validate ownership/role, return explicit state, and trigger appropriate revalidation/refresh.
- A single domain event/status should not be represented by conflicting labels across pages.
- Do not claim external payments, identity verification, or bank transfers are completed by a status-only workflow.
