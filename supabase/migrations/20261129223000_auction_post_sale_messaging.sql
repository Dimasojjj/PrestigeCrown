-- PRESTIGE CROWN: two-way messaging for post-sale cases.
-- Messages are administrative communication records; no payment or transfer is executed.

begin;

create table if not exists public.auction_post_sale_messages (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.auction_post_sale_cases(id) on delete cascade,
  sender_type text not null check (sender_type in ('admin', 'customer')),
  message text not null check (char_length(trim(message)) between 1 and 3000),
  created_at timestamptz not null default now()
);

create index if not exists auction_post_sale_messages_case_created_idx
  on public.auction_post_sale_messages (case_id, created_at asc);

alter table public.auction_post_sale_messages enable row level security;
revoke all on public.auction_post_sale_messages from public, anon, authenticated;
grant select, insert, update, delete on public.auction_post_sale_messages to service_role;

commit;
