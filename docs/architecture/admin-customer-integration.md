# PRESTIGE CROWN — Admin / Customer Integration Map

## Canonical data sources

| Domain | Canonical Supabase tables | Admin endpoints | Customer endpoints |
|---|---|---|---|
| Vehicle inventory | `vehicles`, `vehicle_status_history` | `/api/admin/vehicles` | `/api/vehicles` |
| Concierge | `customers`, `configuration_requests`, `vehicle_enquiries`, `conversations`, `messages` | `/api/admin/concierge/messages` | `/api/concierge`, `/api/account/concierge` |
| Auction deposits | `auction_deposits`, `auctions`, `customers`, `vehicles` | `/api/admin/auction-deposits` | `/api/account/auction-deposits` |
| Auction settlements | `auction_settlements` plus auction/customer relations | `/api/admin/auction-settlements` | `/api/account/auction-settlements` |
| Auction post-sale | `auction_post_sale_cases`, `auction_post_sale_messages`, `auction_post_sale_history` and related auction tables | `/api/admin/post-sale` | `/api/account/post-sale` |

Admin and customer endpoints above were inspected on the `redesign-connected` branch. They read and write the same canonical records; they are not separate copies of customer or auction data.

## Vehicle configuration contract

For a pre-owned vehicle, exterior colour, wheel design, and interior trim describe the actual vehicle in inventory. They are not customer-selectable factory options.

1. Admin enters the recorded specifications in Add Vehicle or Edit Vehicle.
2. `/api/admin/vehicles` persists those values on the `vehicles` row.
3. `/api/vehicles` exposes the same values to the customer-facing catalog.
4. Homepage, Shop, Vehicle Detail, and Compare read from that public inventory endpoint.
5. A customer specification request is resolved server-side from the vehicle slug. The API does not trust client-supplied paint/wheel/interior values.
6. The same recorded snapshot is written to the Concierge request and displayed to the Admin/Customer conversation flow.

## 3D vehicle asset contract

- Admin may attach an optional self-contained `.glb` model to a vehicle.
- Maximum upload size: 25 MB.
- Files are stored in the public Supabase Storage bucket `vehicle-models`.
- `vehicles.model_3d_url` and `vehicles.model_3d_file_name` are the canonical references.
- Customer Vehicle Detail and the homepage featured collection use an interactive WebGL model viewer when a GLB exists.
- The original vehicle photo gallery remains available as the fallback and as the primary reference for real vehicle condition.
- Vehicles without a GLB continue to work in photo-gallery mode.

## Access boundaries

- Admin mutations remain behind the existing admin authentication and `ADMIN_EMAIL` allowlist.
- Account endpoints require an authenticated customer and resolve records through the authenticated customer relationship. The public Concierge request flow may also accept guest enquiries under its existing guest-access workflow.
- Public inventory only exposes `Pre-Owned` vehicles with customer-visible statuses.
- Draft and unpublished vehicles are not exposed to customer pages or Concierge requests.
- Deposit and settlement screens are status/record-management workflows only; they do not claim to execute bank transfers or process real-money payments.

## UI consistency

- One global token layer controls colour, spacing, radius, elevation, and motion.
- Shared shimmer skeletons reserve content geometry during loading.
- Glass surfaces are limited to navigation and floating overlays.
- Bento layouts are used for editorial/dashboard summaries; dense operational tables remain conventional.
- Reduced-motion and reduced-transparency preferences are respected.
- 3D assets load progressively and always retain a photo fallback.

## Remaining implementation / verification checklist

- [ ] Apply migration `20261130190000_vehicle_actual_specifications.sql` in Supabase before testing new vehicle fields and GLB uploads.
- [ ] Run `npx tsc --noEmit`, ESLint, and `npm run build` on the branch.
- [ ] Verify Supabase bucket creation and a sample GLB upload using a non-sensitive test vehicle.
- [ ] Verify the customer pages show the exact Admin-entered vehicle specifications after refresh.
- [ ] Complete a mobile/desktop pass on Admin inventory, Customer Shop, Vehicle Detail, Compare, and live Auction.
- [ ] Continue applying the design system to the remaining Concierge, auction, account, and operational Admin screens.
