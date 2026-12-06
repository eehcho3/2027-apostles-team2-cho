create domain public.devotion_member as text
  check (value in ('seonghee', 'yena', 'juhyeon', 'hyosang', 'taeyeon'));

create table public.devotion_checks (
  day date not null check (day >= date '2000-01-01' and day < date '2100-01-01'),
  member public.devotion_member not null,
  habit text not null check (habit in ('bible', 'worship', 'dawn', 'qt', 'prayer')),
  primary key (day, member, habit)
);

create table public.devotion_prayers (
  id uuid primary key default gen_random_uuid(),
  week date not null check (extract(dow from week) = 0),
  member public.devotion_member not null,
  message text not null check (char_length(btrim(message)) between 1 and 300),
  created_at timestamptz not null default now()
);
create index devotion_prayers_week on public.devotion_prayers (week, created_at, id);

create table public.devotion_notice (
  id integer primary key check (id = 1),
  message text not null check (char_length(btrim(message)) between 1 and 1200),
  updated_at timestamptz not null default now()
);

alter table public.devotion_checks enable row level security;
alter table public.devotion_prayers enable row level security;
alter table public.devotion_notice enable row level security;
revoke all on public.devotion_checks, public.devotion_prayers, public.devotion_notice from public, anon, authenticated;
grant select, insert, update, delete on public.devotion_checks to service_role;
grant select, insert on public.devotion_prayers to service_role;
grant select, insert, update on public.devotion_notice to service_role;

create function public.devotion_add_prayer(p_week date, p_member public.devotion_member, p_message text)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  result jsonb;
begin
  -- Serialize the quota check and insert for this member and week.
  perform pg_advisory_xact_lock(hashtextextended('devotion-prayer/' || p_week::text || '/' || p_member, 0));
  if (select count(*) from public.devotion_prayers where week = p_week and member = p_member) >= 30 then
    return null;
  end if;
  insert into public.devotion_prayers as prayer (week, member, message)
    values (p_week, p_member, p_message)
    returning jsonb_build_object('id', prayer.id, 'member', prayer.member, 'message', prayer.message) into result;
  return result;
end;
$$;

create function public.devotion_save_notice(p_message text)
returns boolean language plpgsql security invoker set search_path = '' as $$
begin
  insert into public.devotion_notice as notice (id, message) values (1, p_message)
    on conflict (id) do update set message = excluded.message, updated_at = now()
    where notice.updated_at <= now() - interval '5 seconds';
  return found;
end;
$$;

revoke all on function public.devotion_add_prayer(date, public.devotion_member, text), public.devotion_save_notice(text) from public, anon, authenticated;
grant execute on function public.devotion_add_prayer(date, public.devotion_member, text), public.devotion_save_notice(text) to service_role;
