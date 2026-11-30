-- Keep the vehicle configuration fields used by Inventory and Shop in sync.
-- Safe to run on databases where some of these columns already exist.

ALTER TABLE public.vehicles
  ADD COLUMN IF NOT EXISTS exterior_color text,
  ADD COLUMN IF NOT EXISTS wheel_design text,
  ADD COLUMN IF NOT EXISTS interior_trim text,
  ADD COLUMN IF NOT EXISTS model_3d_url text,
  ADD COLUMN IF NOT EXISTS model_3d_file_name text;

NOTIFY pgrst, 'reload schema';
