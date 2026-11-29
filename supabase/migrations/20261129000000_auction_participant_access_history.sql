create table if not exists public.auction_participant_access_history (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete cascade,
  previous_status text not null,
  new_status text not null,
  reason text not null,
  changed_by uuid references auth.users(id) on delete set null,
  changed_by_email text,
  created_at timestamptz not null default now(),
  constraint auction_participant_access_history_status_check
    check (previous_status in ('approved', 'suspended') and new_status in ('approved', 'suspended')),
  constraint auction_participant_access_history_reason_check
    check (length(trim(reason)) between 1 and 2000)
);

create index if not exists auction_participant_access_history_customer_created_idx
  on public.auction_participant_access_history (customer_id, created_at desc);

alter table public.auction_participant_access_history enable row level security;

comment on table public.auction_participant_access_history is
  'Admin audit trail for participant auction access activation and suspension.';
