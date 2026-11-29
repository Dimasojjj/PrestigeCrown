CREATE OR REPLACE FUNCTION public.admin_review_auction_verification(
    p_submission_id uuid,
    p_status text,
    p_admin_note text,
    p_admin_user_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_customer_id uuid;
    v_current_status text;
    v_auction_display_name text;
    v_customer_status text;
BEGIN
    IF p_status IS NULL OR p_status NOT IN ('approved', 'needs_revision', 'rejected') THEN
        RAISE EXCEPTION 'Invalid verification status'
            USING ERRCODE = '22023';
    END IF;

    IF p_admin_user_id IS NULL THEN
        RAISE EXCEPTION 'Admin user is required'
            USING ERRCODE = '22023';
    END IF;

    IF p_status IN ('needs_revision', 'rejected')
       AND COALESCE(NULLIF(pg_catalog.btrim(p_admin_note), ''), '') = '' THEN
        RAISE EXCEPTION 'Admin note is required'
            USING ERRCODE = '22023';
    END IF;

    SELECT s.customer_id, s.status
      INTO v_customer_id, v_current_status
      FROM public.auction_verification_submissions AS s
     WHERE s.id = p_submission_id
     FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Verification submission not found'
            USING ERRCODE = 'P0002';
    END IF;

    IF v_current_status NOT IN ('pending', 'needs_revision') THEN
        RAISE EXCEPTION 'Verification submission is no longer reviewable'
            USING ERRCODE = '55000';
    END IF;

    SELECT c.auction_display_name
      INTO v_auction_display_name
      FROM public.customers AS c
     WHERE c.id = v_customer_id
     FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Customer not found'
            USING ERRCODE = 'P0002';
    END IF;

    IF p_status = 'approved'
       AND COALESCE(pg_catalog.btrim(v_auction_display_name), '') = '' THEN
        RAISE EXCEPTION 'Customer auction display name is required'
            USING ERRCODE = '23514';
    END IF;

    v_customer_status := CASE
        WHEN p_status = 'approved' THEN 'approved'
        WHEN p_status = 'rejected' THEN 'rejected'
        ELSE 'pending'
    END;

    UPDATE public.auction_verification_submissions
       SET status = p_status,
           admin_note = NULLIF(pg_catalog.btrim(p_admin_note), ''),
           reviewed_by = p_admin_user_id,
           reviewed_at = pg_catalog.now(),
           updated_at = pg_catalog.now()
     WHERE id = p_submission_id;

    UPDATE public.customers
       SET auction_access_status = v_customer_status,
           auction_verified = (p_status = 'approved')
     WHERE id = v_customer_id;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_review_auction_verification(uuid, text, text, uuid)
    FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_review_auction_verification(uuid, text, text, uuid)
    TO service_role;
