# PRESTIGE CROWN — Reboot Execution Plan

## Mission
Rebuild the visual and interaction system from the foundations while retaining the live product's data, routes, authentication, and working features. This is a redesign, not a database reset or a feature deletion exercise.

## Five-skill operating model
1. **Frontend Design:** distinctive subject-led art direction, deliberate type, composition, and copy.
2. **UI/UX Pro Max:** product-specific design-system guidance, WCAG, touch, responsive, motion, and Next.js 16 implementation rules.
3. **Taste:** real automotive imagery, clear company voice, section rhythm, no generic AI-template patterns, no unnecessary visual effects.
4. **Impeccable:** product truth, replacement-world discipline, surface modes, craft floor, critique, and rendered verification.
5. **Hue:** a reusable PRESTIGE CROWN visual language and brand-specific design skill.

The brand-specific output is in `PRODUCT.md`, `DESIGN.md`, `design-system/prestige-crown/`, and `.agents/skills/prestige-crown-design/`.

## Current code audit (branch redesign-connected)
- App Router pages exist for public showroom, Collection, vehicle detail, Services, Auctions, customer account, Concierge, and Admin.
- Supabase routes and tables already support inventory, authentication, concierge, auction states, and post-auction records; these are protected product behavior.
- `app/globals.css` contains multiple overlapping `:root` token systems, older navigation/button styles, and later token additions. This must be consolidated in a controlled CSS migration.
- `app/layout.tsx` loads Geist fonts while global CSS falls back to Arial. The new design uses Cormorant Garamond for limited editorial display and Manrope for interface/body; implementation must load fonts consistently through `next/font`.
- Many pages still contain hard-coded brand colors. Migrate them to semantic tokens by shared component/surface, not via blind global replacement.
- Home page is a client component with a scroll-linked hero image recession and featured vehicle loading. Keep the current hero photograph/source/crop and preserve the scroll-only recession requirement.
- Collection page has live API loading, filters, sorting, wishlist, compare, enquiry/configuration states, and a photo gallery. Preserve all of them.
- Admin dashboard query audit found `totalResult` and `preOwnedResult` currently use the same `condition = Pre-Owned` filter. Correct the metric semantics during the Admin pass; do not silently present duplicate counts as different measures.
- The existing vehicle model viewer is optional. Keep the photo-first fallback and avoid loading 3D on the initial viewport.

## Information architecture contract
- Public: Home, Collection, Auctions, Services, Our Story, Contact; utility actions for Wishlist, Compare, Account/Login, and Notifications.
- One canonical vehicle catalogue. Old `/shop`, `/used-cars`, and `/new-cars` URLs remain compatible or redirect intentionally.
- Customer: profile, saved vehicles, Concierge, notifications, auction activity/history, and clearly labeled demo-only auction status views.
- Admin: overview, inventory, 3D model library, Concierge, auction operations, results, and post-sale status management.
- Auction terms must be linked from public auction, customer auction, and Admin auction surfaces.

## Execution order
### Phase 0 — foundation (in progress)
- [x] Establish PRODUCT.md.
- [x] Establish replacement DESIGN.md.
- [x] Generate brand-specific Hue design model and PRESTIGE CROWN design skill.
- [x] Align design-system MASTER and add semantic token source.
- [ ] Verify skill scripts and their local execution requirements after syncing the branch.

### Phase 1 — visual audit and shared shell
- Review all global CSS, fonts, layout, SiteHeader, footer, and shared primitives.
- Consolidate semantic tokens without breaking legacy pages.
- Establish shared type scale, spacing, button, form, navigation, status, skeleton, and surface primitives.
- Check mobile navigation and keyboard behavior.

### Phase 2 — public showroom
- Home (hero image locked), Collection, vehicle detail, Services, Our Story, Contact.
- Keep live inventory and customer actions wired to current APIs.
- Remove duplicate navigation concepts; Services replaces redundant Pre-Owned menu entry.

### Phase 3 — customer workspace
- Account overview, profile, saved vehicles, Concierge, notifications, auction activity, demo deposits/returns/settlements.
- Make every status understandable with next steps and support path.

### Phase 4 — auction experience
- Public auction list/detail/live room, terms, registration/eligibility, history, customer auction center.
- Admin auction setup/monitoring/approval/results/post-sale states.
- Keep every financial and identity-related flow demonstration-only; do not collect sensitive data or execute transactions.

### Phase 5 — Admin operations
- Dashboard, inventory create/edit, model library, Concierge inbox, auction management, result and post-sale management.
- Correct data metric semantics and ensure actions map to authorized server routes.

### Phase 6 — verification and release
- Typecheck, lint, build, route/API contract audit.
- Visual review at 360, 390, 430, 768, 1024, 1280, and 1440px.
- Check keyboard, focus, reduced motion, empty/loading/error/success states, image fallbacks, and low-power 3D behavior.
- Inspect Vercel deployment logs; do not mark release complete from GitHub push alone.

## Definition of done
A page is done only when its content, responsive layout, real data, actions, states, accessibility, and performance have been checked. A static screenshot or decorative mockup is not a substitute for a working flow.
