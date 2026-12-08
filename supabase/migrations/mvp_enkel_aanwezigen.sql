-- MVP: enkel wie erbij was mag stemmen. Dat is wie in de opgave "mee" of
-- "kijken" aanduidde, of wie als speler op het wedstrijdblad staat.
create or replace function public.mvp_mag_stemmen(p_match_id uuid, p_user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from match_availability a
    where a.match_id = p_match_id and a.user_id = p_user_id and a.status in ('mee', 'kijken')
  ) or exists (
    select 1 from match_players mp join profiles p on p.player_id = mp.player_id
    where mp.match_id = p_match_id and p.id = p_user_id
  );
$$;

revoke all on function public.mvp_mag_stemmen(uuid, uuid) from public, anon;
grant execute on function public.mvp_mag_stemmen(uuid, uuid) to authenticated;

create or replace function public.check_mvp_stem()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.updated_at := now();

  -- Admins (en het dashboard) mogen corrigeren, ook na het sluiten
  if is_admin() or auth.uid() is null then
    return new;
  end if;

  if not mvp_open(new.match_id) then
    raise exception 'De MVP-stemming voor deze wedstrijd is niet open'
      using errcode = 'check_violation';
  end if;

  if not mvp_mag_stemmen(new.match_id, new.user_id) then
    raise exception 'Enkel wie erbij was (mee of kijken) mag stemmen'
      using errcode = 'check_violation';
  end if;

  if not exists (
    select 1 from match_players mp where mp.match_id = new.match_id and mp.player_id = new.player_id
  ) then
    raise exception 'Je kan enkel stemmen op iemand die meespeelde'
      using errcode = 'check_violation';
  end if;

  if exists (select 1 from profiles p where p.id = new.user_id and p.player_id = new.player_id) then
    raise exception 'Op jezelf stemmen kan niet'
      using errcode = 'check_violation';
  end if;

  return new;
end;
$$;

revoke execute on function public.check_mvp_stem() from public, anon, authenticated;
