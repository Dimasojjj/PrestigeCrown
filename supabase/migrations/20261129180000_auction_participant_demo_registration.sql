-- PRESTIGE CROWN: participant registration for the auction demonstration.
-- All identity-like values submitted through this flow must be fictional test data.
-- No identity document or real financial document is uploaded or stored.

CREATE OR REPLACE FUNCTION public.submit_auction_participant_registration(
    p_auth_user_id uuid,
    p_display_name text,
    p_legal_name text,
    p_date_of_birth date,
    p_address text,
    p_identity_number_last4 text,
    p_consent boolean
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_customer_id uuid;
    v_access_status text;
    v_verified boolean;
    v_latest_status text;
    v_submission_id uuid;
BEGIN
    IF p_auth_user_id IS NULL THEN
        RAISE EXCEPTION 'Authenticated user is required' USING ERRCODE = '22023';
    END IF;

    IF p_display_name IS NULL
       OR pg_catalog.char_length(pg_catalog.btrim(p_display_name)) < 2
       OR pg_catalog.char_length(pg_catalog.btrim(p_display_name)) > 40 THEN
        RAISE EXCEPTION 'Invalid display name' USING ERRCODE = '22023';
    END IF;

    IF p_legal_name IS NULL
       OR pg_catalog.char_length(pg_catalog.btrim(p_legal_name)) < 2
       OR pg_catalog.char_length(pg_catalog.btrim(p_legal_name)) > 80 THEN
        RAISE EXCEPTION 'Invalid fictional participant name' USING ERRCODE = '22023';
    END IF;

    IF p_date_of_birth IS NULL
       OR p_date_of_birth > CURRENT_DATE
       OR p_date_of_birth < DATE '1900-01-01' THEN
        RAISE EXCEPTION 'Invalid demonstration birth date' USING ERRCODE = '22023';
    END IF;

    IF p_address IS NULL
       OR pg_catalog.char_length(pg_catalog.btrim(p_address)) < 5
       OR pg_catalog.char_length(pg_catalog.btrim(p_address)) > 200 THEN
        RAISE EXCEPTION 'Invalid fictional address' USING ERRCODE = '22023';
    END IF;

    IF p_identity_number_last4 IS NULL
       OR p_identity_number_last4 !~ '^[0-9]{4}$' THEN
        RAISE EXCEPTION 'A four-digit fictional reference is required' USING ERRCODE = '22023';
    END IF;

    IF p_consent IS DISTINCT FROM TRUE THEN
        RAISE EXCEPTION 'Participant consent is required' USING ERRCODE = '22023';
    END IF;

    SELECT c.id, c.auction_access_status, c.auction_verified
      INTO v_customer_id, v_access_status, v_verified
      FROM public.customers AS c
     WHERE c.auth_user_id = p_auth_user_id
     FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Customer profile not found' USING ERRCODE = 'P0002';
    END IF;

    IF v_access_status = 'suspended' THEN
        RAISE EXCEPTION 'Participant access is suspended' USING ERRCODE = '55000';
    END IF;

    IF v_access_status = 'approved' AND v_verified = TRUE THEN
        RAISE EXCEPTION 'Participant is already approved' USING ERRCODE = '55000';
    END IF;

    SELECT s.status
      INTO v_latest_status
      FROM public.auction_verification_submissions AS s
     WHERE s.customer_id = v_customer_id
     ORDER BY s.created_at DESC
     LIMIT 1
     FOR UPDATE;

    IF v_latest_status = 'pending' THEN
        RAISE EXCEPTION 'A registration is already under review' USING ERRCODE = '55000';
    END IF;

    INSERT INTO public.auction_verification_submissions (
        customer_id,
        legal_name,
        date_of_birth,
        address,
        identity_number_last4,
        status,
        consent_given,
        consent_at
    ) VALUES (
        v_customer_id,
        pg_catalog.btrim(p_legal_name),
        p_date_of_birth,
        pg_catalog.btrim(p_address),
        p_identity_number_last4,
        'pending',
        TRUE,
        pg_catalog.now()
    )
    RETURNING id INTO v_submission_id;

    UPDATE public.customers
       SET auction_display_name = pg_catalog.btrim(p_display_name),
           auction_access_status = 'pending',
           auction_verified = FALSE
     WHERE id = v_customer_id;

    RETURN v_submission_id;
END;
$$;

REVOKE ALL ON FUNCTION public.submit_auction_participant_registration(uuid, text, text, date, text, text, boolean)
    FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.submit_auction_participant_registration(uuid, text, text, date, text, text, boolean)
    TO service_role;
