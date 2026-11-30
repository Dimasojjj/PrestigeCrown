ALTER TABLE public.vehicles
  ADD COLUMN IF NOT EXISTS exterior_color text,
  ADD COLUMN IF NOT EXISTS wheel_design text,
  ADD COLUMN IF NOT EXISTS interior_trim text;

COMMENT ON COLUMN public.vehicles.exterior_color IS
  'Recorded exterior colour of this specific pre-owned vehicle.';
COMMENT ON COLUMN public.vehicles.wheel_design IS
  'Recorded wheel design fitted to this specific vehicle.';
COMMENT ON COLUMN public.vehicles.interior_trim IS
  'Recorded interior trim fitted to this specific vehicle.';
