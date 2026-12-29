-- Automatically confirm source-backed player match and international appearances.
-- Match records must be linked to a canonical player profile and carry a date,
-- numeric performance data, and a source URL. International appearances must
-- be linked to a player profile, sport, date, and source URL.
-- approved_by remains NULL to distinguish automatic confirmation from a human review.

create or replace function private.auto_confirm_player_match_statistics()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.player_profile_id is not null
     and nullif(pg_catalog.btrim(coalesce(new.source_url, '')), '') is not null
     and new.match_date is not null
     and pg_catalog.jsonb_typeof(new.metrics) = 'object'
     and new.metrics <> '{}'::jsonb then
    new.approval_status := 'approved';
    new.approved_by := null;
    new.approved_at := coalesce(new.approved_at, pg_catalog.now());
    new.review_note := 'Automatically confirmed from a linked player profile and source-backed match record.';
  else
    new.approval_status := 'pending';
    new.approved_by := null;
    new.approved_at := null;
  end if;
  return new;
end;
$$;

drop trigger if exists sync_player_match_profile_link_auto_confirm on public.player_match_statistics;
create trigger sync_player_match_profile_link_auto_confirm
before insert on public.player_match_statistics
for each row execute function private.auto_confirm_player_match_statistics();

drop policy if exists "Assigned staff insert pending player match records" on public.player_match_statistics;
create policy "Assigned staff insert source-backed confirmed player match records"
on public.player_match_statistics
for insert
to authenticated
with check (
  private.can_manage_athlete(sport_id, team_id)
  and approval_status = 'approved'
  and recorded_by = (select auth.uid())
  and approved_by is null
  and approved_at is not null
  and player_profile_id is not null
  and nullif(btrim(source_url), '') is not null
  and match_date is not null
  and jsonb_typeof(metrics) = 'object'
  and metrics <> '{}'::jsonb
);

create or replace function private.auto_confirm_international_appearance()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.player_profile_id is not null
     and new.sport_id is not null
     and new.appearance_date is not null
     and nullif(pg_catalog.btrim(coalesce(new.source_url, '')), '') is not null then
    new.approval_status := 'approved';
    new.approved_by := null;
    new.approved_at := coalesce(new.approved_at, pg_catalog.now());
    new.review_note := 'Automatically confirmed from a linked player profile and source-backed international appearance record.';
  else
    new.approval_status := 'pending';
    new.approved_by := null;
    new.approved_at := null;
  end if;
  return new;
end;
$$;

drop trigger if exists sync_international_appearance_auto_confirm on public.player_international_appearances;
create trigger sync_international_appearance_auto_confirm
before insert on public.player_international_appearances
for each row execute function private.auto_confirm_international_appearance();

drop policy if exists "Sport admins submit pending international appearances" on public.player_international_appearances;
create policy "Sport admins submit source-backed confirmed international appearances"
on public.player_international_appearances
for insert
to authenticated
with check (
  (has_role('sport_admin'::app_role) or has_role('super_admin'::app_role))
  and recorded_by = (select auth.uid())
  and approval_status = 'approved'
  and approved_by is null
  and approved_at is not null
  and player_profile_id is not null
  and sport_id is not null
  and appearance_date is not null
  and nullif(btrim(source_url), '') is not null
);
