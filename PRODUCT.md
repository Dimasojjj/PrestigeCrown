# PRESTIGE CROWN — Product Brief

## Product identity
PRESTIGE CROWN is a premium automotive showroom and ownership concierge. It presents a curated collection of pre-owned vehicles, supports vehicle discovery and enquiries, explains dealership services, and provides a transparent demonstration auction journey.

## The product's unique mechanism
A visitor moves from a considered, evidence-led vehicle discovery experience to a personal concierge conversation; a separate auction journey demonstrates transparent bidding states and post-event administration without processing real money or sensitive identity documents.

## Audiences and real scenes
- **Prospective buyer:** browsing on a phone, comparing a small shortlist, inspecting real photographs and specifications, then asking the showroom a question.
- **Returning customer:** checking enquiries, saved vehicles, notifications, and the status of a demonstration auction.
- **Auction participant (prototype):** understanding eligibility states, auction timing, bid history, increments, and result status without submitting real payment or identity information.
- **Showroom administrator:** maintaining inventory, responding to enquiries, monitoring auction records, and managing demonstration result statuses.

## Product truth
- The vehicle inventory in Supabase is the single source of truth.
- Every published vehicle belongs in the single public Collection. Homepage selection is a curated subset, not a separate inventory.
- Vehicle detail is the canonical source for vehicle photographs, verified specifications, condition disclosures, optional 3D model, and enquiry action.
- Services explain distinct dealership assistance; they are not a second catalogue.
- Admin and customer surfaces use the same underlying records and server-side authorization.
- Existing routes, APIs, database tables, authentication, and working workflows are product behavior and must be preserved unless a migration is explicitly planned and compatibility is retained.

## Brand commitments
- The name is PRESTIGE CROWN.
- The tone is confident, precise, calm, knowledgeable, and understated. Avoid exaggerated claims, fake scarcity, generic luxury clichés, and filler copy.
- The visual world is automotive editorial and coachbuilt precision: real vehicle photography, purposeful negative space, disciplined typography, material-inspired detail, and clear technical information.
- The homepage hero photograph and its source/crop remain untouched. Its only permitted motion is the already-requested restrained scroll recession.
- Mobile-first; compact but readable. No clipped hero, hidden actions, or page-level horizontal overflow.

## Technical context
- Next.js App Router, TypeScript, Tailwind CSS 4, Motion, Supabase.
- Next.js 16.4.6 with Cache Components; read the repository's Next.js 16 documentation before changing framework behavior.
- Target hardware includes integrated graphics and 8 GB RAM. Avoid heavy continuous WebGL scenes and expensive scroll effects.
- Optional vehicle 3D is progressive enhancement. Real photographs remain the evidence of the actual vehicle and its condition.

## Safety and prototype boundary
Auction deposits, returns, settlements, and verification are demonstration/status-only records. Do not implement real payment collection, bank transfers, refunds, bank-account capture, government-ID/NPWP collection, or identity-document uploads. Clearly label prototype states as demonstrations. Never represent a status record as a completed real-world transaction.

## Success criteria
1. Visitors understand the showroom, its inventory, and next action within seconds.
2. Collection and vehicle details are useful, fast, image-led, and trustworthy.
3. Services are distinct from inventory and have clear enquiry paths.
4. Auction information is understandable and transparent, with demo-only boundaries explicit.
5. Customer and Admin journeys share consistent language and canonical data.
6. Every page is responsive, accessible, and performance-aware.
