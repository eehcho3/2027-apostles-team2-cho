create table public.devotion_notices (
  id uuid primary key default gen_random_uuid(),
  message text not null check (char_length(btrim(message)) between 1 and 1200),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index devotion_notices_created_at_idx on public.devotion_notices (created_at desc, id desc);
alter table public.devotion_notices enable row level security;
revoke all on public.devotion_notices from public, anon, authenticated;
grant select, insert, update, delete on public.devotion_notices to service_role;
insert into public.devotion_notices (message, created_at, updated_at)
select message, updated_at, updated_at from public.devotion_notice where id = 1 and char_length(btrim(message)) > 0;
