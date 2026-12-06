-- Shine website editor: people and levels.
-- Everyone signs in with email and password (Supabase auth in this project). Access comes only from site_editors:
--   owner  = everything, including Editors (invites) and Levels
--   editor = Shine staff: the parts the owner ticks for this level
--   writer = guides and photos only (parts the owner ticks)
-- An owner makes a private one-time link (/admin#invite=<token>, 7 days; only its sha256 is stored), sends it,
-- and the person chooses a password on that link. Nothing is emailed by Supabase.
create extension if not exists pgcrypto with schema extensions;

create table if not exists public.site_editors (
  email text primary key,
  name text not null default '',
  role text not null default 'editor' check (role in ('owner', 'editor', 'writer')),
  invited_by text,
  invited_at timestamptz not null default now(),
  token_hash text,
  token_expires timestamptz,
  accepted_at timestamptz,
  last_seen timestamptz
);
alter table public.site_editors enable row level security;
revoke all on table public.site_editors from anon, authenticated;

create table if not exists public.site_levels (
  role text primary key check (role in ('editor', 'writer')),
  areas text[] not null,
  updated_at timestamptz not null default now(),
  updated_by text
);
alter table public.site_levels enable row level security;
revoke all on table public.site_levels from anon, authenticated;
insert into public.site_levels (role, areas) values
  ('editor', array['wording','business','faq','services','chat','photos','guides','history']),
  ('writer', array['guides','photos','history'])
on conflict (role) do nothing;

create or replace function public.site_parts() returns text[] language sql immutable as $$
  select array['wording','business','faq','services','chat','photos','guides','design','history','leads','visitors','seo','health'] $$;

create or replace function public.site_me() returns text language sql stable as $$
  select lower(coalesce(auth.jwt() ->> 'email', '')) $$;

create or replace function public.site_is_owner() returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from public.site_editors w where w.email = public.site_me() and w.role = 'owner' and w.accepted_at is not null) $$;

create or replace function public.site_editor_access()
returns jsonb language plpgsql volatile security definer set search_path to 'public' as $$
declare r text; a text[]; n text;
begin
  select w.role, w.name into r, n from public.site_editors w where w.email = public.site_me() and w.accepted_at is not null;
  if r is null then return null; end if;
  if r = 'owner' then a := public.site_parts(); else select l.areas into a from public.site_levels l where l.role = r; end if;
  update public.site_editors set last_seen = now() where email = public.site_me() and (last_seen is null or last_seen < now() - interval '5 minutes');
  return jsonb_build_object('role', r, 'name', n, 'areas', coalesce(a, '{}'));
end $$;

create or replace function public.site_editor_invite(p_email text, p_name text, p_role text)
returns text language plpgsql volatile security definer set search_path to 'public', 'extensions' as $$
declare e text := lower(trim(coalesce(p_email, ''))); t text;
begin
  if not public.site_is_owner() then raise exception 'not allowed'; end if;
  if e !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' then raise exception 'That email address doesn''t look right.'; end if;
  if p_role not in ('owner', 'editor', 'writer') then raise exception 'Unknown level.'; end if;
  if e = public.site_me() then raise exception 'That is you.'; end if;
  t := encode(gen_random_bytes(24), 'hex');
  insert into public.site_editors (email, name, role, invited_by, invited_at, token_hash, token_expires)
  values (e, left(trim(coalesce(p_name, '')), 80), p_role, public.site_me(), now(), encode(digest(t, 'sha256'), 'hex'), now() + interval '7 days')
  on conflict (email) do update set name = excluded.name, role = excluded.role, invited_by = excluded.invited_by,
    invited_at = now(), token_hash = excluded.token_hash, token_expires = excluded.token_expires;
  return t;
end $$;

create or replace function public.site_editors_list()
returns table(email text, name text, role text, invited_by text, invited_at timestamptz, link_expires timestamptz, accepted_at timestamptz, last_seen timestamptz)
language plpgsql stable security definer set search_path to 'public' as $$
begin
  if not public.site_is_owner() then raise exception 'not allowed'; end if;
  return query select w.email, w.name, w.role, w.invited_by, w.invited_at, case when w.token_hash is null then null else w.token_expires end, w.accepted_at, w.last_seen
    from public.site_editors w order by w.role = 'owner' desc, w.invited_at;
end $$;

create or replace function public.site_editor_set_role(p_email text, p_role text)
returns void language plpgsql volatile security definer set search_path to 'public' as $$
begin
  if not public.site_is_owner() then raise exception 'not allowed'; end if;
  if p_role not in ('owner', 'editor', 'writer') then raise exception 'Unknown level.'; end if;
  if lower(trim(p_email)) = public.site_me() then raise exception 'You can''t change your own level.'; end if;
  update public.site_editors set role = p_role where email = lower(trim(p_email));
end $$;

create or replace function public.site_editor_remove(p_email text)
returns void language plpgsql volatile security definer set search_path to 'public' as $$
declare e text := lower(trim(coalesce(p_email, '')));
begin
  if not public.site_is_owner() then raise exception 'not allowed'; end if;
  if e = public.site_me() then raise exception 'You can''t remove yourself.'; end if;
  delete from public.site_editors where email = e;
  delete from auth.users where lower(email) = e;
end $$;

create or replace function public.site_levels_list()
returns table(role text, areas text[], updated_at timestamptz, updated_by text)
language plpgsql stable security definer set search_path to 'public' as $$
begin
  if not public.site_is_owner() then raise exception 'not allowed'; end if;
  return query select l.role, l.areas, l.updated_at, l.updated_by from public.site_levels l order by l.role;
end $$;

create or replace function public.site_level_set(p_role text, p_areas text[])
returns void language plpgsql volatile security definer set search_path to 'public' as $$
begin
  if not public.site_is_owner() then raise exception 'not allowed'; end if;
  if p_role not in ('editor', 'writer') then raise exception 'Unknown level.'; end if;
  if exists (select 1 from unnest(coalesce(p_areas, '{}')) x where x <> all(public.site_parts())) then raise exception 'Unknown part.'; end if;
  update public.site_levels set areas = (select coalesce(array_agg(distinct x), '{}') from unnest(coalesce(p_areas, '{}')) x), updated_at = now(), updated_by = public.site_me() where role = p_role;
end $$;

create or replace function public.site_invite_info(p_token text)
returns table(email text, name text, role text, invited_by text, has_account boolean, expired boolean)
language plpgsql stable security definer set search_path to 'public', 'extensions' as $$
begin
  return query select w.email, w.name, w.role, w.invited_by, exists (select 1 from auth.users u where lower(u.email) = w.email), w.token_expires < now()
    from public.site_editors w where w.token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex');
end $$;

create or replace function public.site_invite_accept(p_token text, p_password text)
returns text language plpgsql volatile security definer set search_path to 'public', 'extensions' as $$
declare w public.site_editors; uid uuid;
begin
  select * into w from public.site_editors where token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex');
  if w.email is null then raise exception 'This invite link has already been used or was replaced by a newer one.'; end if;
  if w.token_expires < now() then raise exception 'This invite link has expired. Ask for a new one.'; end if;
  if length(coalesce(p_password, '')) < 10 then raise exception 'Use at least 10 characters.'; end if;
  select id into uid from auth.users where lower(email) = w.email limit 1;
  if uid is null then
    uid := gen_random_uuid();
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
      created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change, email_change_token_current, phone_change, phone_change_token, reauthentication_token)
    values ('00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated', w.email, crypt(p_password, gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('name', w.name), now(), now(), '', '', '', '', '', '', '', '');
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (gen_random_uuid(), uid, uid::text, jsonb_build_object('sub', uid::text, 'email', w.email, 'email_verified', true), 'email', now(), now(), now());
  else
    update auth.users set encrypted_password = crypt(p_password, gen_salt('bf')), email_confirmed_at = coalesce(email_confirmed_at, now()), updated_at = now() where id = uid;
  end if;
  update public.site_editors set accepted_at = now(), token_hash = null, token_expires = null where email = w.email;
  return w.email;
end $$;

revoke all on function public.site_editor_access(), public.site_editor_invite(text, text, text), public.site_editors_list(),
  public.site_editor_set_role(text, text), public.site_editor_remove(text), public.site_levels_list(), public.site_level_set(text, text[]),
  public.site_invite_info(text), public.site_invite_accept(text, text), public.site_is_owner() from public, anon;
grant execute on function public.site_editor_access(), public.site_editor_invite(text, text, text), public.site_editors_list(),
  public.site_editor_set_role(text, text), public.site_editor_remove(text), public.site_levels_list(), public.site_level_set(text, text[]),
  public.site_is_owner() to authenticated;
grant execute on function public.site_invite_info(text), public.site_invite_accept(text, text) to anon, authenticated;
grant execute on function public.site_parts(), public.site_me() to authenticated;
