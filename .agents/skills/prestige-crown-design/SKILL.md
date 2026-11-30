---
name: prestige-crown-design
description: Brand-specific design language for PRESTIGE CROWN. Use whenever creating, redesigning, reviewing, or polishing public showroom pages, Collection, vehicle details, Services, auction experiences, Customer Portal, or Admin UI.
---

# PRESTIGE CROWN — Atelier of Motion

This is the project's brand authority. Read root `PRODUCT.md` and `DESIGN.md` before any visual implementation. Use this skill together with the five upstream design skills; it does not replace them.

## Brand premise
A private automotive gallery built around curated pre-owned vehicles, evidence-led product information, and personal concierge assistance. The experience combines coachbuilt material restraint, architectural exhibition composition, concours-level attention to detail, and motorsport-grade information clarity.

## Visual grammar
- Dark gallery canvas: Obsidian `#101416`, Carbon `#171D20`, Graphite `#252D30`.
- Light editorial canvas: Porcelain `#F3F0E8`, Chalk `#FCFAF5`, Ink `#202527`.
- Accent: Crown Brass `#C5A66A`; use sparingly for focus, active navigation, key actions, and selected metadata.
- Display typography: Cormorant Garamond for a few editorial statements.
- Interface typography: Manrope for body, navigation, forms, tables, and numeric information.
- Use architectural asymmetry, aligned outer edges, generous but controlled whitespace, real vehicle photography, precise data labels, and purposeful rules.
- Do not make every page dark. Public storytelling may alternate dark and light editorial surfaces; operational screens prioritize readability and scanability.
- Do not use repeated generic rounded cards, gratuitous gradients, decorative glows, generic glass panels, or oversized all-caps eyebrows.

## Page modes
- Home, Collection, Services, About, Contact: Persuade/Experience. Product imagery and a distinctive first viewport lead.
- Vehicle detail and 3D gallery: Experience. The real vehicle photo and verified facts remain primary; 3D is optional exploration.
- Auction terms and guidance: Read. Clear hierarchy and plain language outrank visual drama.
- Customer account and auction center: Operate. Status, next action, history, and support are immediately clear.
- Admin: Operate. Fast scanning, reliable controls, compact density, clear status, and responsive tables outrank expressive effects.

## Interaction rules
- Every screen has one clear primary action.
- Vehicle image galleries have visible controls and keyboard/touch alternatives.
- Filters are understandable and reversible; no redundant filter toggles.
- Forms use visible labels, inline validation, retained values on error, and explicit success/error feedback.
- Loading states use stable skeletons for meaningful waits; avoid layout shifts.
- All controls have hover, focus-visible, pressed, disabled, and loading states as appropriate.
- Respect reduced motion; no critical information may depend on animation.

## Vehicle truth
- Actual photos show the actual vehicle and condition.
- A generic 3D model is illustrative only and must never imply exact vehicle condition, trim, color, or specification.
- A vehicle with no 3D model must still have a complete and polished photo-first detail experience.

## Operational integrity
- Supabase remains the canonical data source.
- Preserve existing API contracts and authorization boundaries.
- Admin and customer status language must describe the same canonical state.
- Auction deposit, refund, settlement, and verification screens are demonstrations only. Never collect bank details, payment credentials, government IDs, NPWP, or identity-document uploads. Never claim that a real transaction occurred.

## Review gate
Before calling a page complete, inspect its rendered output at mobile and desktop sizes, check all states (loading, empty, error, populated, disabled), keyboard access, reduced motion, text contrast, and route/data integration. If browser rendering is unavailable, state that visual verification remains outstanding.
