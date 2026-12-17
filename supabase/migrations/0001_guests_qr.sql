-- Wedding QR: guests + unique QR tokens (names and tokens live in separate tables)
create extension if not exists pgcrypto with schema extensions;

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  event_date timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.guests (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  checked_in_at timestamptz,
  checked_in_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists guests_event_idx on public.guests(event_id, created_at desc);

-- guest_id is the PK => exactly one token per guest; token UNIQUE => one guest per token
create table if not exists public.guest_qr_tokens (
  guest_id uuid primary key references public.guests(id) on delete cascade,
  token text not null unique check (char_length(token) >= 32),
  created_at timestamptz not null default now()
);

alter table public.events enable row level security;
alter table public.guests enable row level security;
alter table public.guest_qr_tokens enable row level security;

drop policy if exists events_owner on public.events;
create policy events_owner on public.events for all
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());

drop policy if exists guests_select on public.guests;
create policy guests_select on public.guests for select
  using (exists (select 1 from public.events e where e.id = event_id and e.owner_id = auth.uid()));
drop policy if exists guests_update on public.guests;
create policy guests_update on public.guests for update
  using (exists (select 1 from public.events e where e.id = event_id and e.owner_id = auth.uid()));
drop policy if exists guests_delete on public.guests;
create policy guests_delete on public.guests for delete
  using (exists (select 1 from public.events e where e.id = event_id and e.owner_id = auth.uid()));
-- no INSERT policy on guests or tokens: guests are created only through add_guest()

drop policy if exists tokens_select on public.guest_qr_tokens;
create policy tokens_select on public.guest_qr_tokens for select
  using (exists (select 1 from public.guests g join public.events e on e.id = g.event_id
                 where g.id = guest_id and e.owner_id = auth.uid()));

-- Create a guest + a random 192-bit URL-safe token in one transaction
create or replace function public.add_guest(p_event_id uuid, p_name text)
returns table (out_guest_id uuid, out_name text, out_token text, out_checked_in_at timestamptz)
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_id uuid; v_token text; v_name text := btrim(regexp_replace(p_name, '\s+', ' ', 'g'));
begin
  if auth.uid() is null
     or not exists (select 1 from events where id = p_event_id and owner_id = auth.uid()) then
    raise exception 'forbidden';
  end if;
  if char_length(v_name) not between 1 and 120 then raise exception 'invalid_name'; end if;
  if (select count(*) from guests where event_id = p_event_id) >= 5000 then
    raise exception 'guest_limit';  -- configurable usage limit per event
  end if;
  insert into guests (event_id, name) values (p_event_id, v_name) returning id into v_id;
  v_token := translate(rtrim(encode(gen_random_bytes(24), 'base64'), '='), '+/', '-_');
  insert into guest_qr_tokens (guest_id, token) values (v_id, v_token);
  return query select v_id, v_name, v_token, null::timestamptz;
end $$;

-- Validate a scanned token; p_confirm=true performs the single-use check-in atomically
create or replace function public.scan_guest(p_token text, p_confirm boolean default false)
returns table (out_status text, out_guest_name text, out_event_title text, out_checked_in_at timestamptz)
language plpgsql security definer set search_path = public as $$
declare
  v_id uuid; v_name text; v_event uuid; v_ts timestamptz; v_title text; v_owner uuid;
begin
  if auth.uid() is null then
    return query select 'unauthorized'::text, null::text, null::text, null::timestamptz; return;
  end if;
  if p_token is null or char_length(p_token) > 100 then
    return query select 'invalid'::text, null::text, null::text, null::timestamptz; return;
  end if;
  select g.id, g.name, g.event_id, g.checked_in_at into v_id, v_name, v_event, v_ts
    from guests g join guest_qr_tokens t on t.guest_id = g.id where t.token = p_token;
  if v_id is not null then
    select e.title, e.owner_id into v_title, v_owner from events e where e.id = v_event;
  end if;
  if v_id is null or v_owner is distinct from auth.uid() then
    return query select 'invalid'::text, null::text, null::text, null::timestamptz; return;
  end if;
  if v_ts is not null then
    return query select 'already_checked_in'::text, v_name, v_title, v_ts; return;
  end if;
  if not p_confirm then
    return query select 'valid'::text, v_name, v_title, null::timestamptz; return;
  end if;
  update guests set checked_in_at = now(), checked_in_by = auth.uid()
    where id = v_id and checked_in_at is null returning checked_in_at into v_ts;
  if v_ts is null then  -- lost a race with another scan
    select g.checked_in_at into v_ts from guests g where g.id = v_id;
    return query select 'already_checked_in'::text, v_name, v_title, v_ts; return;
  end if;
  return query select 'checked_in'::text, v_name, v_title, v_ts;
end $$;

revoke all on function public.add_guest(uuid, text) from public, anon;
revoke all on function public.scan_guest(text, boolean) from public, anon;
grant execute on function public.add_guest(uuid, text) to authenticated;
grant execute on function public.scan_guest(text, boolean) to authenticated;
