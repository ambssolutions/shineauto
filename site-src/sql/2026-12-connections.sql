-- Connection keys (Settings → Connections), kept encrypted in Supabase Vault as "site:<NAME>". Owners only.
create or replace function public.site_secret_names() returns text[] language sql immutable as $$
  select array['GA_MEASUREMENT_ID', 'GA_PROPERTY_ID', 'GA_SERVICE_ACCOUNT', 'GSC_SITE', 'PAGESPEED_KEY', 'PLACES_KEY', 'PLACE_ID'] $$;

create or replace function public.site_secret_set(p_name text, p_value text)
returns void language plpgsql volatile security definer set search_path to 'public', 'vault' as $$
declare sid uuid;
begin
  if not public.site_is_owner() then raise exception 'not allowed'; end if;
  if not (p_name = any (public.site_secret_names())) then raise exception 'Unknown connection.'; end if;
  select id into sid from vault.secrets where name = 'site:' || p_name;
  if coalesce(p_value, '') = '' then
    if sid is not null then delete from vault.secrets where id = sid; end if;
    return;
  end if;
  if sid is null then perform vault.create_secret(p_value, 'site:' || p_name, 'by ' || public.site_me());
  else perform vault.update_secret(sid, p_value, 'site:' || p_name, 'by ' || public.site_me()); end if;
end $$;

create or replace function public.site_secret_status()
returns table(name text, hint text, note text, updated_at timestamptz)
language plpgsql stable security definer set search_path to 'public', 'vault' as $$
begin
  if not public.site_is_owner() then raise exception 'not allowed'; end if;
  return query select substr(d.name, 6),
      case when substr(d.name, 6) in ('GA_PROPERTY_ID', 'GSC_SITE', 'PLACE_ID', 'GA_MEASUREMENT_ID') then d.decrypted_secret
      when substr(d.name, 6) = 'GA_SERVICE_ACCOUNT' then coalesce((d.decrypted_secret::jsonb ->> 'client_email'), '••••')
      else '••••' || right(d.decrypted_secret, 4) end, d.description, d.updated_at
    from vault.decrypted_secrets d where d.name like 'site:%';
end $$;

create or replace function public.site_secret_get()
returns table(name text, value text)
language plpgsql stable security definer set search_path to 'public', 'vault' as $$
begin
  if not public.site_is_owner() then raise exception 'not allowed'; end if;
  return query select substr(d.name, 6), d.decrypted_secret from vault.decrypted_secrets d where d.name like 'site:%';
end $$;

revoke all on function public.site_secret_set(text, text), public.site_secret_status(), public.site_secret_get() from public, anon;
grant execute on function public.site_secret_set(text, text), public.site_secret_status(), public.site_secret_get() to authenticated;
