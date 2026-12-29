drop policy if exists "Claimed athletes create their own public profile details" on public.player_profile_public_details;
create policy "Claimed athletes and super admins create player profile details"
on public.player_profile_public_details
for insert
to authenticated
with check (
  has_role('super_admin'::app_role)
  or exists (
    select 1
    from public.player_profiles pp
    where pp.id = player_profile_public_details.player_profile_id
      and pp.claimed_by = (select auth.uid())
      and pp.claimed_at is not null
  )
);