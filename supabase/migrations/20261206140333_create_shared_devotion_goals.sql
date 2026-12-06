create table public.devotion_goals (
  id uuid primary key default gen_random_uuid(),
  message text not null check (char_length(btrim(message)) between 1 and 300),
  done boolean not null default false,
  created_at timestamptz not null default now()
);
create index devotion_goals_created_at_idx on public.devotion_goals (created_at, id);
alter table public.devotion_goals enable row level security;
revoke all on table public.devotion_goals from public, anon, authenticated;
grant select, insert, update, delete on table public.devotion_goals to service_role;
