-- Consolidate the owner and super-admin UPDATE checks into one policy.
drop policy if exists "Claimed athletes update their own public profile details" on public.player_profile_public_details;
drop policy if exists "Super admins update player profile public details" on public.player_profile_public_details;

create policy "Owners and super admins update player profile public details"
on public.player_profile_public_details for update
to authenticated
using (
  has_role('super_admin'::app_role)
  or exists (
    select 1 from public.player_profiles pp
    where pp.id = player_profile_public_details.player_profile_id
      and pp.claimed_by = (select auth.uid())
      and pp.claimed_at is not null
  )
)
with check (
  has_role('super_admin'::app_role)
  or exists (
    select 1 from public.player_profiles pp
    where pp.id = player_profile_public_details.player_profile_id
      and pp.claimed_by = (select auth.uid())
      and pp.claimed_at is not null
  )
);
