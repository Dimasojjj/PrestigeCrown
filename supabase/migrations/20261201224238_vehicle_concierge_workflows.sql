-- Structured workflow fields for vehicle inspection, test-drive and purchase-intention requests.
ALTER TABLE public.vehicle_enquiries
  ADD COLUMN IF NOT EXISTS approval_status text NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS scheduled_at timestamptz,
  ADD COLUMN IF NOT EXISTS inspection_fee_amount bigint,
  ADD COLUMN IF NOT EXISTS inspection_payment_status text NOT NULL DEFAULT 'not_required',
  ADD COLUMN IF NOT EXISTS dp_amount bigint,
  ADD COLUMN IF NOT EXISTS dp_payment_status text NOT NULL DEFAULT 'not_required',
  ADD COLUMN IF NOT EXISTS driver_eligibility_confirmed boolean,
  ADD COLUMN IF NOT EXISTS driver_license_confirmed boolean,
  ADD COLUMN IF NOT EXISTS admin_note text,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

ALTER TABLE public.vehicle_enquiries
  DROP CONSTRAINT IF EXISTS vehicle_enquiries_approval_status_check,
  ADD CONSTRAINT vehicle_enquiries_approval_status_check CHECK (approval_status IN ('pending', 'approved', 'rejected', 'schedule_requested')),
  DROP CONSTRAINT IF EXISTS vehicle_enquiries_inspection_payment_status_check,
  ADD CONSTRAINT vehicle_enquiries_inspection_payment_status_check CHECK (inspection_payment_status IN ('not_required', 'pending', 'submitted', 'verified', 'rejected')),
  DROP CONSTRAINT IF EXISTS vehicle_enquiries_dp_payment_status_check,
  ADD CONSTRAINT vehicle_enquiries_dp_payment_status_check CHECK (dp_payment_status IN ('not_required', 'pending', 'submitted', 'verified', 'rejected'));

CREATE TABLE IF NOT EXISTS public.vehicle_enquiry_status_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  enquiry_id uuid NOT NULL REFERENCES public.vehicle_enquiries(id) ON DELETE CASCADE,
  changed_by text NOT NULL DEFAULT 'admin',
  field_name text NOT NULL,
  old_value text,
  new_value text,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS vehicle_enquiry_status_history_enquiry_created_idx ON public.vehicle_enquiry_status_history (enquiry_id, created_at DESC);
CREATE INDEX IF NOT EXISTS vehicle_enquiries_workflow_created_idx ON public.vehicle_enquiries (enquiry_type, approval_status, created_at DESC);
ALTER TABLE public.vehicle_enquiry_status_history ENABLE ROW LEVEL SECURITY;
