-- PRESTIGE CROWN: persistent, non-binding auction demonstration bids.
-- All bid amounts and participant identities are fictional demonstration data.
-- This function is service-role only and never creates a payment or legal obligation.

CREATE OR REPLACE FUNCTION public.place_auction_demo_bid(
    p_auth_user_id uuid,
    p_auction_id uuid,
    p_amount bigint
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_auction public.auctions%ROWTYPE;
    v_customer_id uuid;
    v_display_name text;
    v_deposit_status text;
    v_deposit_amount numeric;
    v_highest_bid bigint;
    v_minimum_bid bigint;
    v_bid public.auction_bids%ROWTYPE;
BEGIN
    IF p_auth_user_id IS NULL OR p_auction_id IS NULL OR p_amount IS NULL OR p_amount <= 0 THEN
        RAISE EXCEPTION 'Invalid demonstration bid request' USING ERRCODE = '22023';
    END IF;

    -- Serialize all bids for this auction to prevent concurrent bids using a stale minimum.
    SELECT a.*
      INTO v_auction
      FROM public.auctions AS a
     WHERE a.id = p_auction_id
     FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Auction not found' USING ERRCODE = 'P0002';
    END IF;

    IF v_auction.status <> 'live'
       OR v_auction.start_at > pg_catalog.now()
       OR v_auction.end_at <= pg_catalog.now() THEN
        RAISE EXCEPTION 'Auction is not accepting bids' USING ERRCODE = '55000';
    END IF;

    SELECT c.id, c.auction_display_name
      INTO v_customer_id, v_display_name
      FROM public.customers AS c
     WHERE c.auth_user_id = p_auth_user_id
       AND c.auction_verified = TRUE
       AND c.auction_access_status = 'approved'
     FOR SHARE;

    IF NOT FOUND OR v_display_name IS NULL OR pg_catalog.btrim(v_display_name) = '' THEN
        RAISE EXCEPTION 'Approved participant access is required' USING ERRCODE = '42501';
    END IF;

    SELECT d.status, d.amount
      INTO v_deposit_status, v_deposit_amount
      FROM public.auction_deposits AS d
     WHERE d.auction_id = p_auction_id
       AND d.customer_id = v_customer_id;

    IF NOT FOUND
       OR v_deposit_status <> 'verified'
       OR v_deposit_amount <> v_auction.deposit_amount THEN
        RAISE EXCEPTION 'Verified demonstration deposit is required' USING ERRCODE = '42501';
    END IF;

    SELECT b.amount
      INTO v_highest_bid
      FROM public.auction_bids AS b
     WHERE b.auction_id = p_auction_id
     ORDER BY b.amount DESC, b.created_at DESC
     LIMIT 1;

    IF v_highest_bid IS NULL THEN
        v_minimum_bid := v_auction.starting_bid;
    ELSE
        IF v_highest_bid > 9223372036854775807 - v_auction.bid_increment THEN
            RAISE EXCEPTION 'Bid increment exceeds supported range' USING ERRCODE = '22003';
        END IF;
        v_minimum_bid := v_highest_bid + v_auction.bid_increment;
    END IF;

    IF p_amount < v_minimum_bid
       OR (p_amount - v_minimum_bid) % v_auction.bid_increment <> 0 THEN
        RAISE EXCEPTION 'Bid must meet the current minimum and increment' USING ERRCODE = '22023';
    END IF;

    IF p_amount > 9223372036854775807 - v_auction.bid_increment THEN
        RAISE EXCEPTION 'Bid increment exceeds supported range' USING ERRCODE = '22003';
    END IF;

    INSERT INTO public.auction_bids (
        auction_id,
        bidder_id,
        bidder_display_name,
        amount
    ) VALUES (
        p_auction_id,
        v_customer_id,
        pg_catalog.btrim(v_display_name),
        p_amount
    )
    RETURNING * INTO v_bid;

    RETURN pg_catalog.jsonb_build_object(
        'id', v_bid.id,
        'auction_id', v_bid.auction_id,
        'bidder_display_name', v_bid.bidder_display_name,
        'amount', v_bid.amount::text,
        'created_at', v_bid.created_at,
        'minimum_next_bid', (v_bid.amount + v_auction.bid_increment)::text
    );
END;
$$;

REVOKE ALL ON FUNCTION public.place_auction_demo_bid(uuid, uuid, bigint)
    FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.place_auction_demo_bid(uuid, uuid, bigint)
    TO service_role;
