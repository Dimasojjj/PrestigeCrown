ALTER TABLE public.vehicles
ADD COLUMN IF NOT EXISTS is_selected boolean NOT NULL DEFAULT false;

COMMENT ON COLUMN public.vehicles.is_selected IS
'Controls whether a published vehicle appears in the homepage Selected Collection. Selected vehicles remain in the full Shop catalogue.';
