create table public.selected_collection_vehicles (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null unique
    references public.vehicles(id) on delete cascade,
  display_order integer not null default 0,
  presentation_mode text not null default 'photo'
    check (presentation_mode in ('photo', '3d')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index selected_collection_vehicles_order_idx
  on public.selected_collection_vehicles (display_order, created_at);

alter table public.selected_collection_vehicles enable row level security;

revoke all on public.selected_collection_vehicles from anon, authenticated;
grant all on public.selected_collection_vehicles to service_role;
