-- Private proof storage and audit records for vehicle Concierge payments.
ALTER TABLE public.vehicle_enquiries
  ADD COLUMN IF NOT EXISTS inspection_payment_proof_path text,
  ADD COLUMN IF NOT EXISTS dp_payment_proof_path text;

CREATE TABLE IF NOT EXISTS public.vehicle_enquiry_payment_proofs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  enquiry_id uuid NOT NULL REFERENCES public.vehicle_enquiries(id) ON DELETE CASCADE,
  payment_type text NOT NULL CHECK (payment_type IN ('inspection_fee', 'down_payment')),
  storage_path text NOT NULL UNIQUE,
  original_filename text NOT NULL,
  mime_type text NOT NULL CHECK (mime_type IN ('image/jpeg', 'image/png', 'image/webp', 'application/pdf')),
  file_size bigint NOT NULL CHECK (file_size > 0 AND file_size <= 5242880),
  status text NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'verified', 'rejected')),
  review_note text,
  submitted_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz,
  reviewed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS vehicle_enquiry_payment_proofs_enquiry_idx
  ON public.vehicle_enquiry_payment_proofs (enquiry_id, payment_type, submitted_at DESC);

ALTER TABLE public.vehicle_enquiry_payment_proofs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.vehicle_enquiry_payment_proofs FROM anon, authenticated;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'vehicle-enquiry-payment-proofs',
  'vehicle-enquiry-payment-proofs',
  false,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']::text[]
)
ON CONFLICT (id) DO UPDATE SET
  public = false,
  file_size_limit = 5242880,
  allowed_mime_types = EXCLUDED.allowed_mime_types;
