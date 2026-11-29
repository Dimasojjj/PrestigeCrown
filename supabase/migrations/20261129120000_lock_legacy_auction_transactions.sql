-- PRESTIGE CROWN: keep legacy financial transaction RPCs unavailable.
-- The application currently uses a non-binding auction preview flow.
-- Verification/access RPCs are intentionally NOT revoked by this migration.

begin;

revoke execute on function public.place_auction_bid(uuid, bigint)
  from public, anon, authenticated, service_role;

revoke execute on function public.place_auction_bid(uuid, bigint, text)
  from public, anon, authenticated, service_role;

revoke execute on function public.process_auction_settlement_admin(uuid, text, uuid, text)
  from public, anon, authenticated, service_role;

commit;
