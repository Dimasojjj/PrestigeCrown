-- Concierge purchase completion: final payment proof and vehicle handover tracking.
ALTER TABLE public.vehicle_enquiries
  ADD COLUMN IF NOT EXISTS final_payment_amount bigint,
  ADD COLUMN IF NOT EXISTS final_payment_status text NOT NULL DEFAULT 'not_required',
  ADD COLUMN IF NOT EXISTS final_payment_due_at timestamptz,
  ADD COLUMN IF NOT EXISTS final_payment_proof_path text,
  ADD COLUMN IF NOT EXISTS handover_scheduled_at timestamptz,
  ADD COLUMN IF NOT EXISTS handover_location text,
  ADD COLUMN IF NOT EXISTS handover_status text NOT NULL DEFAULT 'not_scheduled',
  ADD COLUMN IF NOT EXISTS handover_completed_at timestamptz,
  ADD COLUMN IF NOT EXISTS handover_note text;

ALTER TABLE public.vehicle_enquiries
  DROP CONSTRAINT IF EXISTS vehicle_enquiries_final_payment_amount_check,
  ADD CONSTRAINT vehicle_enquiries_final_payment_amount_check
    CHECK (final_payment_amount IS NULL OR final_payment_amount >= 0),
  DROP CONSTRAINT IF EXISTS vehicle_enquiries_final_payment_status_check,
  ADD CONSTRAINT vehicle_enquiries_final_payment_status_check
    CHECK (final_payment_status IN ('not_required', 'pending', 'submitted', 'verified', 'rejected')),
  DROP CONSTRAINT IF EXISTS vehicle_enquiries_handover_status_check,
  ADD CONSTRAINT vehicle_enquiries_handover_status_check
    CHECK (handover_status IN ('not_scheduled', 'scheduled', 'completed', 'cancelled'));

ALTER TABLE public.vehicle_enquiry_payment_proofs
  DROP CONSTRAINT IF EXISTS vehicle_enquiry_payment_proofs_payment_type_check,
  ADD CONSTRAINT vehicle_enquiry_payment_proofs_payment_type_check
    CHECK (payment_type IN ('inspection_fee', 'down_payment', 'final_payment'));

CREATE INDEX IF NOT EXISTS vehicle_enquiries_purchase_completion_idx
  ON public.vehicle_enquiries (final_payment_status, handover_status, updated_at DESC);

CREATE INDEX IF NOT EXISTS vehicle_enquiry_status_history_timeline_idx
  ON public.vehicle_enquiry_status_history (enquiry_id, created_at ASC);
