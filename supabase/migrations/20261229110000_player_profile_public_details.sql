-- Public athlete biography and social handles.
-- Official identity, team assignments and competition records remain in their
-- existing protected tables; athletes can edit only these personal fields.

create table if not exists public.player_profile_public_details (
  player_profile_id uuid primary key references public.player_profiles(id) on delete cascade,
  bio text,
  instagram_handle text,
  tiktok_handle text,
  facebook_handle text,
  updated_at timestamptz not null default now(),
  constraint player_profile_public_details_bio_length check (bio is null or char_length(bio) <= 1200),
  constraint player_profile_public_details_instagram_length check (instagram_handle is null or char_length(instagram_handle) <= 100),
  constraint player_profile_public_details_tiktok_length check (tiktok_handle is null or char_length(tiktok_handle) <= 100),
  constraint player_profile_public_details_facebook_length check (facebook_handle is null or char_length(facebook_handle) <= 100)
);

alter table public.player_profile_public_details enable row level security;
revoke all on table public.player_profile_public_details from anon, authenticated;
grant select on table public.player_profile_public_details to anon, authenticated;
grant insert, update on table public.player_profile_public_details to authenticated;

create policy "Public can read public player profile details"
on public.player_profile_public_details for select
to anon
using (
  exists (
    select 1 from public.player_profiles pp
    where pp.id = player_profile_public_details.player_profile_id
      and pp.profile_visibility = 'public'
  )
);

create policy "Authenticated users read visible or owned player profile details"
on public.player_profile_public_details for select
to authenticated
using (
  exists (
    select 1 from public.player_profiles pp
    where pp.id = player_profile_public_details.player_profile_id
      and (
        pp.profile_visibility = 'public'
        or pp.claimed_by = (select auth.uid())
        or has_role('super_admin'::app_role)
      )
  )
);

create policy "Claimed athletes create their own public profile details"
on public.player_profile_public_details for insert
to authenticated
with check (
  exists (
    select 1 from public.player_profiles pp
    where pp.id = player_profile_public_details.player_profile_id
      and pp.claimed_by = (select auth.uid())
      and pp.claimed_at is not null
  )
);

create policy "Claimed athletes update their own public profile details"
on public.player_profile_public_details for update
to authenticated
using (
  exists (
    select 1 from public.player_profiles pp
    where pp.id = player_profile_public_details.player_profile_id
      and pp.claimed_by = (select auth.uid())
      and pp.claimed_at is not null
  )
)
with check (
  exists (
    select 1 from public.player_profiles pp
    where pp.id = player_profile_public_details.player_profile_id
      and pp.claimed_by = (select auth.uid())
      and pp.claimed_at is not null
  )
);

create policy "Super admins update player profile public details"
on public.player_profile_public_details for update
to authenticated
using (has_role('super_admin'::app_role))
with check (has_role('super_admin'::app_role));
