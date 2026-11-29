-- PRESTIGE CROWN: post-sale administrative follow-up and audit history.
-- This migration stores workflow notes/status only. It does not execute or verify money transfers.

begin;

create table if not exists public.auction_post_sale_cases (
  id uuid primary key default gen_random_uuid(),
  auction_id uuid not null references public.auctions(id) on delete cascade,
  customer_id uuid not null references public.customers(id) on delete cascade,
  outcome text not null check (outcome in ('winner', 'lost')),
  stage text not null check (stage in (
    'winner_review',
    'settlement_followup',
    'payment_review',
    'handover_followup',
    'handover_recorded',
    'result_review',
    'deposit_review',
    'return_followup',
    'return_status_recorded',
    'administration_complete'
  )),
  admin_note text,
  updated_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint auction_post_sale_cases_auction_customer_unique unique (auction_id, customer_id)
);

create index if not exists auction_post_sale_cases_customer_updated_idx
  on public.auction_post_sale_cases (customer_id, updated_at desc);

create index if not exists auction_post_sale_cases_auction_idx
  on public.auction_post_sale_cases (auction_id);

create table if not exists public.auction_post_sale_history (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.auction_post_sale_cases(id) on delete cascade,
  auction_id uuid not null references public.auctions(id) on delete cascade,
  customer_id uuid not null references public.customers(id) on delete cascade,
  outcome text not null check (outcome in ('winner', 'lost')),
  stage text not null check (stage in (
    'winner_review',
    'settlement_followup',
    'payment_review',
    'handover_followup',
    'handover_recorded',
    'result_review',
    'deposit_review',
    'return_followup',
    'return_status_recorded',
    'administration_complete'
  )),
  admin_note text,
  changed_by uuid,
  created_at timestamptz not null default now()
);

create index if not exists auction_post_sale_history_case_created_idx
  on public.auction_post_sale_history (case_id, created_at desc);

create index if not exists auction_post_sale_history_customer_created_idx
  on public.auction_post_sale_history (customer_id, created_at desc);

alter table public.auction_post_sale_cases enable row level security;
alter table public.auction_post_sale_history enable row level security;

revoke all on public.auction_post_sale_cases from public, anon, authenticated;
revoke all on public.auction_post_sale_history from public, anon, authenticated;
grant select, insert, update, delete on public.auction_post_sale_cases to service_role;
grant select, insert, update, delete on public.auction_post_sale_history to service_role;

commit;
