-- Participant registration v2: 16-digit participant reference and private document storage.
ALTER TABLE public.auction_verification_submissions
  ADD COLUMN IF NOT EXISTS identity_number_reference text,
  ADD COLUMN IF NOT EXISTS profile_document_path text;

ALTER TABLE public.auction_verification_submissions
  DROP CONSTRAINT IF EXISTS auction_verification_submissions_identity_number_reference_check;

ALTER TABLE public.auction_verification_submissions
  ADD CONSTRAINT auction_verification_submissions_identity_number_reference_check
  CHECK (
    identity_number_reference IS NULL
    OR identity_number_reference ~ '^[0-9]{16}$'
  );

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'auction-participant-documents',
  'auction-participant-documents',
  false,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']::text[]
)
ON CONFLICT (id) DO UPDATE SET
  public = false,
  file_size_limit = 5242880,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

CREATE OR REPLACE FUNCTION public.submit_auction_participant_registration_v2(
  p_auth_user_id uuid,
  p_display_name text,
  p_legal_name text,
  p_date_of_birth date,
  p_address text,
  p_identity_number_reference text,
  p_identity_document_path text,
  p_profile_document_path text,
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
  IF p_auth_user_id IS NULL
     OR p_display_name IS NULL
     OR pg_catalog.char_length(pg_catalog.btrim(p_display_name)) < 2
     OR pg_catalog.char_length(pg_catalog.btrim(p_display_name)) > 40
     OR p_legal_name IS NULL
     OR pg_catalog.char_length(pg_catalog.btrim(p_legal_name)) < 2
     OR pg_catalog.char_length(pg_catalog.btrim(p_legal_name)) > 80
     OR p_date_of_birth IS NULL
     OR p_date_of_birth > CURRENT_DATE
     OR p_date_of_birth < DATE '1900-01-01'
     OR pg_catalog.age(CURRENT_DATE, p_date_of_birth) < INTERVAL '18 years'
     OR p_address IS NULL
     OR pg_catalog.char_length(pg_catalog.btrim(p_address)) < 5
     OR pg_catalog.char_length(pg_catalog.btrim(p_address)) > 200
     OR p_identity_number_reference IS NULL
     OR p_identity_number_reference !~ '^[0-9]{16}$'
     OR p_identity_document_path IS NULL
     OR p_profile_document_path IS NULL
     OR p_consent IS DISTINCT FROM TRUE THEN
    IF p_date_of_birth IS NOT NULL
       AND p_date_of_birth <= CURRENT_DATE
       AND pg_catalog.age(CURRENT_DATE, p_date_of_birth) < INTERVAL '18 years' THEN
      RAISE EXCEPTION 'Participants must be at least 18 years old' USING ERRCODE = '22023';
    END IF;
    RAISE EXCEPTION 'Invalid participant registration data' USING ERRCODE = '22023';
  END IF;

  IF p_identity_document_path NOT LIKE p_auth_user_id::text || '/%'
     OR p_profile_document_path NOT LIKE p_auth_user_id::text || '/%' THEN
    RAISE EXCEPTION 'Invalid participant document ownership' USING ERRCODE = '22023';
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

  SELECT s.status INTO v_latest_status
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
    identity_number_reference,
    identity_document_path,
    profile_document_path,
    status,
    consent_given,
    consent_at
  ) VALUES (
    v_customer_id,
    pg_catalog.btrim(p_legal_name),
    p_date_of_birth,
    pg_catalog.btrim(p_address),
    pg_catalog.right(p_identity_number_reference, 4),
    p_identity_number_reference,
    p_identity_document_path,
    p_profile_document_path,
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

REVOKE ALL ON FUNCTION public.submit_auction_participant_registration_v2(uuid, text, text, date, text, text, text, text, boolean)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.submit_auction_participant_registration_v2(uuid, text, text, date, text, text, text, text, boolean)
  TO service_role;
