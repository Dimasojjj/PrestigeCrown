# PRESTIGE CROWN — Collector's World Design System

This is the implementation companion to root DESIGN.md. Product truth and data contracts remain in PRODUCT.md. When a page is redesigned, this system replaces the former Quiet Luxury visual language while preserving its working behavior.

## Design world
**THE COLLECTOR'S WORLD** — a collector's dossier shaped by motorsport engineering, industrial atelier materials, and luxury automotive editorial.

The primary design grammar is archival but contemporary: deep forest-green fields, warm limestone paper, restrained brushed-brass accents, technical indexing, confident photography, and carefully paced motion. It must not collapse into a generic black-and-gold template.

## Palette tokens

| Token | Value | Purpose |
|---|---|---|
| Archive Ink | #18211D | Deep anchor surface |
| Racing Green | #26372F | Primary brand field |
| Workshop Slate | #39463F | Secondary dark surface |
| Limestone | #F0EEE7 | Main light canvas |
| Archive Paper | #FAF9F5 | Raised light surface |
| Oxide | #A98D5C | Selective brand accent |
| Brushed Alloy | #B8BDB6 | Technical neutral |
| Carbon Text | #252D28 | Main text on light |
| Muted Graphite | #747A73 | Secondary text on light |

Semantic status colors must pair with readable labels/icons; never rely on color alone.

## Typography
- Display: existing Cormorant family for short editorial titles.
- Interface/body: existing Manrope family for controls, paragraphs, forms, and tables.
- Numeric: Manrope tabular figures.
- Use a clear scale and comfortable line-height. Uppercase is reserved for genuine technical labels, not every section heading.

## Layout and geometry
- Use a consistent content grid and equal outer edges.
- Editorial surfaces may use asymmetrical image/text compositions, full-bleed photography, and technical information bands.
- Vary composition according to content; avoid repeated identical cards.
- Prefer crisp geometry and restrained radii. Avoid full-page glassmorphism and decorative glow.
- Collection remains one practical catalogue.
- Vehicle detail prioritizes real photos, verified facts, condition disclosure, optional 3D, and enquiry.
- Services/Experience describe the customer journey and assistance, not another catalogue.
- About and Identity explain who the showroom is, what it stands for, and how it curates vehicles.
- Admin remains an operational workspace; customer pages remain status-led and actionable.

## Homepage composition
1. Existing hero: locked source, crop, and composition; do not redesign it.
2. Selected Collection: a featured 3D experience powered by existing selected inventory records, with photography fallback.
3. Collection preview: practical access to the canonical catalogue.
4. Experience: the showroom and ownership journey.
5. About/Identity: purpose, standards, and brand philosophy.
6. Auction/demo and Concierge: clear, honest next actions.

## 3D model behavior
- Extend the existing Admin 3D Model Library; do not build a second asset manager.
- Keep existing is_selected, model_3d_url, and model_3d_file_name data contracts.
- Prefer optimized GLB; explain external texture requirements if GLTF is accepted.
- Lazy-load model viewers and preserve photo fallbacks.
- Support pointer, touch, and keyboard interaction where applicable; avoid continuous autoplay.

## Motion
- Fast interaction feedback: 160ms.
- Standard state transition: 260ms.
- Editorial reveal: up to 650ms.
- Use motion to communicate state or create a single memorable editorial moment.
- No scroll-jacking, perpetual decorative loops, or auto-rotating product scenes.
- Skeleton shimmer must preserve final content dimensions.
- Respect reduced-motion preferences.

## Accessibility and performance
- WCAG AA text contrast, visible focus, semantic controls, keyboard support, and meaningful image alternatives.
- Touch targets 44px or larger where practical.
- Validate responsive behavior at 360, 390, 430, 768, 1024, 1280, and 1440px.
- Lazy-load below-fold media and optional 3D.
- Avoid unnecessary client components, large blur filters, and heavy WebGL scenes.

## Preservation contract
- Supabase remains the source of truth.
- Keep routes, APIs, authentication, authorization, database schemas, and existing customer/admin workflows.
- Do not duplicate the public Collection or Admin model manager.
- Auction stays a non-monetary demonstration experience.
