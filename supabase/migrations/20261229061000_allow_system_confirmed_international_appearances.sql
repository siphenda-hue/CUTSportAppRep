-- Permit source-backed automatic confirmation without inventing a human reviewer.
-- Manual approvals still require approved_by and approved_at; system confirmations
-- require approved_at and the explicit automatic-confirmation audit note.
alter table public.player_international_appearances
  drop constraint if exists international_approval_metadata;

alter table public.player_international_appearances
  add constraint international_approval_metadata
  check (
    (
      approval_status = 'approved'
      and approved_at is not null
      and (
        approved_by is not null
        or (approved_by is null and review_note like 'Automatically confirmed%')
      )
    )
    or (
      approval_status <> 'approved'
      and approved_by is null
      and approved_at is null
    )
  );
