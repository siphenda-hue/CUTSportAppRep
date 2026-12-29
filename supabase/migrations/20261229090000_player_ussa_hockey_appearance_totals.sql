-- Expose cumulative USSA Hockey match appearances for CUT player squad lists.
-- Counts are deduplicated by competition, match date and opponent so duplicate
-- source imports for the same fixture cannot inflate a player's total.
create or replace view public.player_ussa_hockey_appearance_totals
with (security_invoker = true)
as
select
  s.player_profile_id,
  p.full_name,
  count(distinct (s.competition_id, s.match_date, coalesce(s.opponent, '')))::integer as ussa_hockey_appearances,
  count(distinct extract(year from s.match_date))::integer as ussa_hockey_seasons,
  array_agg(distinct extract(year from s.match_date)::integer order by extract(year from s.match_date)::integer) as ussa_hockey_years
from public.player_match_statistics s
join public.player_profiles p on p.id = s.player_profile_id
where s.sport_id = 'cc6888d8-dd80-470d-9046-2bddf1a6b19a'::uuid
  and s.source_url ilike '%saha.altiusrt.com/matches/%'
  and s.team_name in ('CUT', 'Central University of Technology')
  and s.approval_status = 'approved'
  and s.match_date between date '2021-01-01' and date '2026-12-31'
  and s.player_profile_id is not null
group by s.player_profile_id, p.full_name;

grant select on public.player_ussa_hockey_appearance_totals to anon, authenticated;
