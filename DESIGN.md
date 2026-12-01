# PRESTIGE CROWN — THE COLLECTOR'S WORLD

## Design premise
**THE COLLECTOR'S WORLD** is a contemporary automotive collector's dossier: part private collection archive, part precision engineering atelier, part editorial journal. It should feel like entering a considered world built around exceptional vehicles—not a generic luxury ecommerce template.

The visual language combines four disciplines:
- **Collector's Dossier (primary):** archival indexing, provenance-inspired information hierarchy, collection records, considered typography, and deliberate sequencing.
- **Motorsport Engineering:** precision markings, technical annotations, measured motion, engineering-inspired layouts, and clear vehicle specifications.
- **Industrial Atelier:** tactile material references, architectural space, workshop craft, brushed metal, dark racing green, paper, and restrained oxide accents.
- **Luxury Editorial:** confident image scale, expressive typography, asymmetrical spreads, and purposeful negative space.

Do not reproduce another automotive brand's website, logo, signature layout, or proprietary visual assets. Use references as quality benchmarks only.

## First impression — locked hero
The existing homepage hero is a protected asset. Keep its exact source image, source path, crop, composition, and existing copy unless the user explicitly requests a change. Do not replace, regenerate, recolor, reframe, or cover it. If layout changes are needed, adjust the sections around it. Keep the current responsive focal point intact.

## Palette — Archive / Atelier
The new palette must move away from the previous charcoal-and-brass luxury template.

| Token | Value | Role |
|---|---|---|
| Archive Ink | #171C19 | Deep green-black anchor |
| Racing Green | #263B32 | Primary brand field |
| Workshop Slate | #424A45 | Secondary dark surface |
| Limestone | #E8E3D7 | Main light canvas |
| Archive Paper | #F5F2E9 | Raised light surface |
| Oxide | #A64F3D | Small, purposeful accent |
| Brushed Alloy | #A9AEA8 | Technical neutral |
| Carbon Text | #202723 | Main text on light |
| Muted Graphite | #68716B | Secondary text on light |
| Signal Green | #557A62 | Positive state |
| Caution Ochre | #98713A | Warning state |
| Alert Red | #A64F3D | Error state |

Use Racing Green and Archive Ink as structural colors, Limestone and Archive Paper as generous editorial surfaces, and Oxide only for selective emphasis. Do not use gold as the default brand accent. Status meaning must never rely on color alone.

## Typography
- Display: existing Cormorant family, used for short editorial titles and collector-story moments.
- Interface/body: existing Manrope family for navigation, controls, body copy, forms, and technical facts.
- Numeric data: Manrope with tabular numerals.
- Use mixed case for most section headings. Reserve uppercase for actual identifiers, vehicle codes, and compact technical labels.
- Maintain readable line lengths and comfortable mobile sizing. Do not add font dependencies without a clear reason.

## Composition
- Use an editorial dossier grid: broad image fields paired with compact, well-structured vehicle records.
- Vary section composition. Alternate full-width imagery, split spreads, precise technical bands, and selective multi-column layouts; do not repeat one card pattern down the page.
- Use crisp geometry, subtle rules, and material contrast. Rounded cards are not the default.
- Real vehicle photography is the primary evidence. 3D is an interactive enhancement, not a replacement for real condition photography.
- Collection: one canonical catalogue with practical search, filters, sort, and clear vehicle facts.
- Vehicle detail: photo gallery, verified specifications, condition disclosure, optional 3D viewer, and one clear enquiry action.
- Services/Experience: explain the ownership and showroom journey; never duplicate the vehicle catalogue.
- About: communicate the showroom's purpose, values, curation standards, and identity.
- Homepage: preserve hero, then feature the Selected Collection 3D experience, followed by collection discovery, Experience, About/Identity, and useful next actions.
- Admin/customer: preserve familiar task flows and prioritize clarity. Apply the new identity through typography, spacing, surfaces, and details—not decorative marketing layouts.

## Selected Collection and 3D
- Keep the existing Selected Collection data flow and is_selected selection behavior.
- Keep the existing Admin 3D Model Library and extend it rather than creating a parallel uploader.
- Admin-managed models should support upload/replace/preview and selection where the current schema and storage permit.
- Prefer optimized .glb models. Treat .gltf external texture dependencies carefully and do not imply they are self-contained.
- Load the 3D viewer on demand, provide a real-photo fallback, and keep touch interaction usable on mobile.
- Never make a continuous animated 3D scene the only way to view a vehicle.

## Motion
- Motion should express mechanical precision and editorial pacing: controlled reveals, purposeful section transitions, responsive interaction feedback, and restrained model interaction.
- Use one signature motion moment per short page and at most two on long pages.
- Do not add perpetual animation, scroll-jacking, or autoplaying 3D.
- Hover is enhancement only; all actions must work with touch and keyboard.
- Use skeleton shimmer for meaningful loading states while reserving final layout geometry.
- Respect prefers-reduced-motion.

## Accessibility and responsive behavior
- Meet WCAG AA contrast for normal text.
- Keep visible focus, semantic controls, labels, inline errors, keyboard support, and meaningful alt text.
- Aim for touch targets of at least 44px.
- Review 360, 390, 430, 768, 1024, 1280, and 1440 CSS-pixel widths.
- Prevent page-level horizontal overflow, clipped controls, and text over busy photography without sufficient contrast.

## Performance
- Preserve image dimensions and lazy-load below-fold assets.
- Use Next.js image optimization where appropriate.
- Keep 3D optional, lazy, and conservative for integrated graphics and mobile devices.
- Avoid large shader scenes, expensive blur stacks, and unnecessary client-side animation.
- Preserve existing Next.js 16 conventions and all established data contracts.

## Product and implementation constraints
- Preserve existing routes, APIs, Supabase integrations, authentication, authorization, inventory, concierge, wishlist, compare, notifications, and admin workflows.
- Do not duplicate Collection, Services, About, Experience, or Admin model management routes.
- The auction interface remains a clearly labelled classroom/demo workflow; do not implement real deposits, payments, bank transfers, refunds, or sensitive identity-data collection.
- Do not claim a feature is tested unless the relevant test was actually run.

## Design review checklist
- Does the page feel like a collector's archive and engineering atelier rather than a generic luxury shop?
- Is the real vehicle or real showroom experience the visual focus?
- Does each section have its own composition and hierarchy?
- Does the mobile layout preserve the same design intent without clipping?
- Is 3D useful, optional, and performant?
- Are all existing workflows and data contracts still intact?
