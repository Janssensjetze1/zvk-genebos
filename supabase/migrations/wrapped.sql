-- ZVK-Wrapped: het verhaal met de cijfers van het eerste halfjaar, en de
-- feedback die leden op het einde geven.

-- ─── Feedback ────────────────────────────────────────────────────────────────
-- Eén antwoord per lid; opnieuw invullen overschrijft het vorige.
create table if not exists public.wrapped_feedback (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  sterren smallint check (sterren between 1 and 5),
  favorieten text[] not null default '{}',
  mist text check (char_length(mist) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.wrapped_feedback enable row level security;

drop policy if exists "Lid leest eigen wrapped-feedback" on public.wrapped_feedback;
create policy "Lid leest eigen wrapped-feedback" on public.wrapped_feedback
  for select using (user_id = auth.uid() or public.is_admin());

drop policy if exists "Lid geeft wrapped-feedback" on public.wrapped_feedback;
create policy "Lid geeft wrapped-feedback" on public.wrapped_feedback
  for insert with check (user_id = auth.uid() and public.is_approved());

drop policy if exists "Lid past wrapped-feedback aan" on public.wrapped_feedback;
create policy "Lid past wrapped-feedback aan" on public.wrapped_feedback
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ─── Cijfers ─────────────────────────────────────────────────────────────────
-- Leden mogen andermans bezoeken, voorspellingen en opgaves niet lezen. Deze
-- functie geeft enkel totalen terug, de namen van de toppers, en de eigen
-- cijfers van wie ze aanroept.
create or replace function public.wrapped_cijfers()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  ik uuid := auth.uid();
  mijn_speler uuid;
  uit jsonb;
begin
  if ik is null or not public.is_approved() then
    raise exception 'Enkel voor goedgekeurde leden';
  end if;

  select player_id into mijn_speler from profiles where id = ik;

  with
  zvk as (
    select m.* from matches m
    join teams h on h.id = m.home_team_id
    join teams a on a.id = m.away_team_id
    where h.is_zvk or a.is_zvk
  ),
  bezoek_per_lid as (
    select user_id, count(*) n from app_bezoeken group by user_id
  ),
  prono as (
    select user_id, naam, punten, voorspellingen from pronostiek_stats
  ),
  zvk_goals as (
    select g.* from goals g join zvk on zvk.id = g.match_id
  ),
  -- Reeksen: opeenvolgende dagen in de app (eilanden van dag - volgnummer)
  reeksen as (
    select user_id, count(*) lengte
    from (select user_id, dag, dag - (row_number() over (partition by user_id order by dag))::int groep from app_bezoeken) d
    group by user_id, groep
  ),
  -- Komen kijken: opgave "kijken" voor een wedstrijd die al gespeeld is
  gekeken as (
    select a.user_id from match_availability a join matches m on m.id = a.match_id
    where a.status = 'kijken' and m.date < current_date
  )
  select jsonb_build_object(
    'start', (select min(created_at) from auth.users),
    'leden', (select count(*) from profiles where approved),
    'bezoeken', (select count(*) from app_bezoeken),
    'actieve_dagen', (select count(distinct dag) from app_bezoeken),
    'drukste_dag', (
      select jsonb_build_object('dag', dag, 'n', count(*))
      from app_bezoeken group by dag order by count(*) desc, dag limit 1),
    'reacties', (select count(*) from match_reactions),
    'emoji', (
      select jsonb_build_object('emoji', emoji, 'n', count(*))
      from match_reactions group by emoji order by count(*) desc limit 1),
    'zvk_matchen', (select count(*) from zvk where home_score is not null),
    'goals', (select count(*) from zvk_goals),
    'topschutter', (
      select jsonb_build_object('naam', coalesce(p.nickname, p.name), 'foto', p.photo_url, 'n', count(*))
      from zvk_goals g join players p on p.id = g.scorer_id
      group by p.id order by count(*) desc, p.name limit 1),
    'assistkoning', (
      select jsonb_build_object('naam', coalesce(p.nickname, p.name), 'foto', p.photo_url, 'n', count(*))
      from zvk_goals g join players p on p.id = g.assist_id
      group by p.id order by count(*) desc, p.name limit 1),
    'mvp_stemmen', (select count(*) from mvp_stemmen),
    'mvp_koning', (
      select jsonb_build_object('naam', coalesce(p.nickname, p.name), 'foto', p.photo_url, 'n', count(*))
      from mvp_stemmen s join players p on p.id = s.player_id
      group by p.id order by count(*) desc, p.name limit 1),
    'voorspellingen', (select count(*) from predictions),
    'beste_voorspeller', (
      select jsonb_build_object('naam', pr.naam, 'foto', pf.avatar_url, 'punten', pr.punten)
      from prono pr left join profiles pf on pf.id = pr.user_id
      where pr.punten is not null
      order by pr.punten desc, pr.naam limit 1),
    'gekste', (
      select jsonb_build_object(
        'naam', coalesce(pf.display_name, pr.naam),
        'home', pr.home_score, 'away', pr.away_score,
        'thuis', h.name, 'uit', a.name)
      from predictions pr
      join matches m on m.id = pr.match_id
      join teams h on h.id = m.home_team_id
      join teams a on a.id = m.away_team_id
      left join profiles pf on pf.id = pr.user_id
      order by pr.home_score + pr.away_score desc, abs(pr.home_score - pr.away_score) desc
      limit 1),
    'opgaves', (select count(*) from match_availability),
    'supporters', jsonb_build_object(
      'keer', (select count(*) from gekeken),
      'mensen', (select count(distinct user_id) from gekeken)),
    'reeks_record', (select coalesce(max(lengte), 0) from reeksen),
    'quote', (
      select jsonb_build_object('tekst', tekst, 'auteur', auteur)
      from quotes where actief order by random() limit 1),
    'ik', jsonb_build_object(
      'naam', (select coalesce(display_name, split_part(email, '@', 1)) from profiles where id = ik),
      'foto', (select avatar_url from profiles where id = ik),
      'bezoeken', coalesce((select n from bezoek_per_lid where user_id = ik), 0),
      'rang_bezoeken', (
        select count(*) + 1 from bezoek_per_lid
        where n > coalesce((select n from bezoek_per_lid where user_id = ik), 0)),
      'leden_met_bezoek', (select count(*) from bezoek_per_lid),
      'voorspellingen', coalesce((select voorspellingen from prono where user_id = ik), 0),
      'punten', coalesce((select punten from prono where user_id = ik), 0),
      'rang_punten', (
        select count(*) + 1 from prono
        where punten > coalesce((select punten from prono where user_id = ik), 0)),
      'spelers_prono', (select count(*) from prono),
      'opgaves', (select count(*) from match_availability where user_id = ik),
      'mee', (select count(*) from match_availability where user_id = ik and status = 'mee'),
      'kijken', (select count(*) from gekeken where user_id = ik),
      'reeks', (select coalesce(max(lengte), 0) from reeksen where user_id = ik),
      'reacties', (select count(*) from match_reactions where user_id = ik),
      'mvp_gestemd', (select count(*) from mvp_stemmen where user_id = ik),
      'speler', mijn_speler is not null,
      'goals', (select count(*) from zvk_goals where scorer_id = mijn_speler),
      'assists', (select count(*) from zvk_goals where assist_id = mijn_speler),
      'matchen', (select count(*) from match_players mp join zvk on zvk.id = mp.match_id where mp.player_id = mijn_speler),
      'mvp_gekregen', (select count(*) from mvp_stemmen where player_id = mijn_speler)
    )
  ) into uit;

  return uit;
end;
$$;

revoke all on function public.wrapped_cijfers() from public, anon;
grant execute on function public.wrapped_cijfers() to authenticated;
