-- Ensure the international profile-link trigger runs before automatic confirmation.
drop trigger if exists sync_international_appearance_auto_confirm on public.player_international_appearances;
drop trigger if exists zz_auto_confirm_international_appearance on public.player_international_appearances;
create trigger zz_auto_confirm_international_appearance
before insert on public.player_international_appearances
for each row execute function private.auto_confirm_international_appearance();

-- Corrected match records are automatically confirmed after the original submitter
-- resubmits the correction; the existing review guard runs first and validates ownership.
create or replace function private.auto_confirm_resubmitted_player_match_statistics()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.approval_status = 'correction_requested'
     and new.approval_status = 'pending'
     and new.player_profile_id is not null
     and nullif(pg_catalog.btrim(coalesce(new.source_url, '')), '') is not null
     and new.match_date is not null
     and pg_catalog.jsonb_typeof(new.metrics) = 'object'
     and new.metrics <> '{}'::jsonb then
    new.approval_status := 'approved';
    new.approved_by := null;
    new.approved_at := pg_catalog.now();
    new.review_note := 'Automatically confirmed after correction from a linked player profile and source-backed match record.';
  end if;
  return new;
end;
$$;

drop trigger if exists zz_auto_confirm_player_match_statistics_update on public.player_match_statistics;
create trigger zz_auto_confirm_player_match_statistics_update
before update on public.player_match_statistics
for each row execute function private.auto_confirm_resubmitted_player_match_statistics();
