-- Wie heeft ZVK-Wrapped bekeken, hoe vaak en tot welke slide. Beheer toont dit
-- in Gebruik → Wrapped. Leden schrijven enkel via wrapped_gezien().
create table if not exists public.wrapped_bekeken (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  keer integer not null default 1,
  verste_slide smallint not null default 1,
  slides smallint not null default 1,
  eerst_at timestamptz not null default now(),
  laatst_at timestamptz not null default now()
);

alter table public.wrapped_bekeken enable row level security;

drop policy if exists "Admins lezen wrapped_bekeken" on public.wrapped_bekeken;
create policy "Admins lezen wrapped_bekeken" on public.wrapped_bekeken
  for select using (public.is_admin() or user_id = auth.uid());

-- p_nieuw: het verhaal werd net geopend (telt als een keer bekeken)
create or replace function public.wrapped_gezien(p_slide smallint, p_slides smallint, p_nieuw boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or not public.is_approved() then return; end if;
  insert into wrapped_bekeken (user_id, verste_slide, slides)
  values (auth.uid(), greatest(p_slide, 1), greatest(p_slides, 1))
  on conflict (user_id) do update set
    keer = wrapped_bekeken.keer + case when p_nieuw then 1 else 0 end,
    verste_slide = greatest(wrapped_bekeken.verste_slide, excluded.verste_slide),
    slides = excluded.slides,
    laatst_at = now();
end;
$$;

revoke all on function public.wrapped_gezien(smallint, smallint, boolean) from public, anon;
grant execute on function public.wrapped_gezien(smallint, smallint, boolean) to authenticated;
