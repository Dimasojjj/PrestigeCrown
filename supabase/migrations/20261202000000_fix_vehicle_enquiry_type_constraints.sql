-- Allow the two Concierge workflow request types already exposed by the customer form.
ALTER TABLE public.vehicle_enquiries
  DROP CONSTRAINT IF EXISTS vehicle_enquiries_enquiry_type_check;

ALTER TABLE public.vehicle_enquiries
  ADD CONSTRAINT vehicle_enquiries_enquiry_type_check
  CHECK (
    enquiry_type IN (
      'availability',
      'pricing',
      'specifications',
      'test_drive',
      'vehicle_inspection',
      'purchase_intention',
      'financing',
      'other'
    )
  );
