# PRESTIGE CROWN — Master Redesign Plan

## Non-negotiable constraints
- Keep the existing homepage hero photograph and its crop/source. Do not add filters, overlays, grain, borders, frames, decorative lighting, or other image treatments. The only hero-image motion is a restrained sinking/receding effect tied to scroll, on desktop and mobile.
- Build mobile-first and validate narrow screens before expanding layouts. Use compact, proportional type and imagery; avoid oversized headings, controls, and cards.
- Keep tap targets comfortably usable (target 44px or larger where practical), even when the visible icon is small. Do not rely on hover for essential actions.
- Preserve all existing business logic and routes unless a route is deliberately consolidated. Do not replace working flows with decorative mockups.
- Keep 3D optional and performance-aware: lazy load, low DPR on mobile, reduced-motion support, and a clear photo fallback. The laptop target includes integrated graphics and 8GB RAM.
- Auction-related financial/identity flows remain demo/status-only in this prototype. Do not collect real bank details, payment credentials, or identity-document uploads; no real payment or refund is executed.

## Information architecture
### Public navigation
- Home
- Collection (the one and only full vehicle catalogue; replaces duplicate Shop and Pre-Owned navigation)
- Auctions
- Services (replaces the redundant Pre-Owned menu entry)
- Our Story
- Contact
- Utility actions: Wishlist, Compare, Account/Login, Notifications

### Collection rules
- Admin inventory remains the single source of vehicle data.
- Every published vehicle appears in Collection.
- is_selected = true additionally places that same vehicle in the homepage Selected Collection. Selection never removes a vehicle from Collection.
- Vehicle detail remains the canonical place for actual vehicle specifications, condition disclosures, photo gallery, optional 3D model, and enquiry action.
- Remove obsolete New Cars / Used Cars distinctions from customer navigation; preserve old URLs as redirects for compatibility.

### Services page
- Explain distinct dealership services rather than presenting a second inventory: private viewing, vehicle sourcing, condition/inspection consultation, ownership assistance, and concierge enquiry. Only show a service as bookable if a real supported workflow exists; otherwise use a concierge enquiry.

### Auction information architecture
- Customer: Auction overview, auction detail/live room, registration/eligibility state, activity/history, auction center, terms and procedures.
- Admin: auction management, bid monitoring, participant review, result management, demo deposit-status records, settlement-status records, post-auction follow-up, and a link to the same terms page.
- Terms page explains listing disclosures, inspection, starting bid, increments, server-recorded bid order, reserve outcome, closing/result review, and post-auction status. It must clearly mark all payment/deposit/identity workflows as demonstration-only until legally and operationally reviewed.

## Visual direction
- Art direction: restrained automotive editorial, architectural grid, asymmetric image/text compositions, fine rules, generous but controlled whitespace, concise copy, precise metadata, and purposeful negative space.
- Avoid generic SaaS dashboard cards and repetitive rounded tiles. Use editorial sections, data tables, compact stat strips, split panels, side navigation, and context-specific action areas.
- Maintain dark graphite, warm ivory, and muted crown-gold as a restrained palette; use gold for emphasis/status, not decoration everywhere.
- Use a compact type scale: small labels, readable body text, medium page titles, and large display type only for a few deliberate moments.
- Image ratios and crop must be consistent within each page. Vehicle photos remain evidence of the actual car's condition; a generic 3D model must not imply condition or specification not verified by photos/inspection.

## Responsive acceptance
- Validate widths: 360, 390, 430, 768, 1024, 1280, and 1440 CSS px.
- No horizontal overflow, clipped controls, oversized headings, or tiny touch targets.
- Mobile navigation, filters, bid history, account tables, admin tables, forms, and dialogs must each have a deliberate mobile layout; do not merely shrink desktop columns.
- Keep body copy readable and buttons compact visually while preserving usable hit areas.

## Implementation parts
1. Navigation and information architecture; remove duplicate Pre-Owned menu; add Services and Auction Terms.
2. Public customer experience: home sections (hero locked), Collection, vehicle detail, wishlist, compare, Services, About, Contact.
3. Auction customer experience: overview, detail/live room, registration states, history/activity, auction center, terms.
4. Admin experience: shared admin shell, overview, inventory, 3D library, concierge, auction operations, results, post-sale.
5. Account and Concierge: profile, notifications, enquiries, auction activity/status views, responsive forms.
6. Quality pass: preserve routes/data contracts, typecheck, lint, build, responsive review, reduced-motion/performance checks.

## External design references reviewed
- Bertone luxury automotive redesign: editorial structure, restraint, product-led storytelling.
- BN Automotive: custom inventory showroom with editorial content.
- TMD Motors: searchable used inventory integrated with dealership services.
- Porsche used-car gateway: structured search and detailed vehicle profiles.
- W3C WCAG 2.2 / mobile guidance: responsive text, focus visibility, and target sizing.
- IBID / JBA public auction guidance: inspection before bidding, auction steps, bid increments, and transparent result/post-auction rules. These are reference patterns, not copied legal terms.

## Motion and interaction system
Apply the previously requested effects as a coherent toolkit, not as decoration on every section:
- Card hover: restrained lift or image crop change on pointer devices only; no hover-only actions on touch.
- Skeleton shimmer: reserve final layout dimensions and use shimmer for loading states instead of spinners.
- Bento composition: use only where mixed content sizes improve hierarchy, not as a default card grid.
- Glass surfaces: reserve for overlays, floating controls, and navigation; avoid glass on every content panel.
- Grain: optional on selected non-hero background surfaces only. Never place grain over the homepage hero photograph.
- Split text reveal and text scramble: use on short editorial headings only; respect reduced-motion settings.
- Marquee: decorative brand strip only, never as navigation or the only source of information.
- Parallax and pinned sections: use sparingly on non-hero editorial content; disable or simplify on low-performance/mobile contexts.
- Horizontal scrolling: use for purposeful thumbnail rails or compact collections, with visible controls/fallback and no page-level horizontal overflow.
- Button motion: compact press/hover feedback, consistent focus state, and usable touch hit areas.
- Every effect must have a static, accessible final state when reduced motion is enabled or JavaScript is unavailable.
