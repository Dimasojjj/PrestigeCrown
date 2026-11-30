ALTER TABLE public.vehicles
  ADD COLUMN IF NOT EXISTS exterior_color text,
  ADD COLUMN IF NOT EXISTS wheel_design text,
  ADD COLUMN IF NOT EXISTS interior_trim text,
  ADD COLUMN IF NOT EXISTS model_3d_url text,
  ADD COLUMN IF NOT EXISTS model_3d_file_name text;

COMMENT ON COLUMN public.vehicles.exterior_color IS
  'Recorded exterior colour of this specific pre-owned vehicle.';
COMMENT ON COLUMN public.vehicles.wheel_design IS
  'Recorded wheel design fitted to this specific vehicle.';
COMMENT ON COLUMN public.vehicles.interior_trim IS
  'Recorded interior trim fitted to this specific vehicle.';
COMMENT ON COLUMN public.vehicles.model_3d_url IS
  'Optional public GLB model URL assigned to this vehicle.';
COMMENT ON COLUMN public.vehicles.model_3d_file_name IS
  'Original filename of the assigned GLB model.';

INSERT INTO storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
VALUES (
  'vehicle-models',
  'vehicle-models',
  true,
  26214400,
  ARRAY['model/gltf-binary', 'application/octet-stream']
)
ON CONFLICT (id) DO UPDATE
SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;
