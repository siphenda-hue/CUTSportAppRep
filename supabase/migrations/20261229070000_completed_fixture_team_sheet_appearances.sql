-- Team-sheet appearances are automatically synced when a linked fixture is
-- marked completed, even if the team sheet was already present.
drop trigger if exists auto_appearances on public.fixtures;
create trigger auto_appearances
after insert or update on public.fixtures
for each statement execute function private.trg_sync_appearances();

-- Keep the appearance synchroniser limited to matches known to have taken place:
-- competition match status completed/official or a linked completed fixture.
create or replace function private.sync_appearances()
returns integer
language plpgsql
security definer
set search_path = ''
as $function$
declare added integer;
begin
  with m as (
    select cm.*, c.sport_id,
      coalesce((cm.starts_at at time zone 'Africa/Johannesburg')::date, (cm.statistics->>'match_date')::date) d,
      case when home_team ~* '\ycut\y|central university' then home_team else away_team end us,
      case when home_team ~* '\ycut\y|central university' then away_team else home_team end them
    from public.competition_matches cm
    join public.competitions c on c.id=cm.competition_id
    where (home_team ~* '\ycut\y|central university' or away_team ~* '\ycut\y|central university')
      and c.sport_id is not null
      and (
        cm.match_status in ('completed','official')
        or exists (
          select 1 from public.fixtures f
          where f.competition_match_id=cm.id and f.status::text='completed'
        )
      )
  ),
  cutp as (
    select player_profile_id id from public.competition_squad_members
    union
    select player_profile_id from public.competition_player_statistics
    where team_name ~* '\ycut\y|central university'
  ),
  cps as (
    select * from public.competition_player_statistics
    where team_name ~* '\ycut\y|central university'
  ),
  refs as (
    select p.player_name n,p.source_url src,p.competition_id cid,k.key ref,null::date rd
    from cps p cross join lateral jsonb_each(coalesce(p.statistics->'match_breakdown','{}'::jsonb)) k
    union all
    select p.player_name,p.source_url,p.competition_id,p.statistics->>'scoring_match',null
    from cps p where p.statistics ? 'scoring_match'
    union all
    select p.player_name,p.source_url,p.competition_id,e,null
    from cps p cross join lateral jsonb_array_elements_text(coalesce(p.statistics->'scoring_matches','[]'::jsonb)) e
    union all
    select p.player_name,p.source_url,p.competition_id,'date',(p.statistics->>'match_date')::date
    from cps p where p.statistics ? 'match_date'
  ),
  resolved as (
    select r.n,r.src,r.ref,r.rd,r.cid,array_agg(m.id) mids
    from refs r join m on m.competition_id=r.cid and (
      (r.rd is not null and m.d between r.rd-1 and r.rd+1)
      or (r.ref ~* ' vs ' and m.them ilike substring(r.ref from 'vs ([A-Za-z-]+)')||'%')
      or (r.ref ~* '^round \d+$' and regexp_replace(m.match_round,'\D','','g')=regexp_replace(r.ref,'\D','','g'))
      or (r.ref ~* 'releg' and m.match_round ~* 'releg')
    )
    group by 1,2,3,4,5
  ),
  ev as (
    select m.id mid,sm.player_name n,s.source_url src,'team_sheet' ev
    from public.competition_squads s
    join public.competition_squad_members sm on sm.squad_id=s.id
    join m on m.id=s.competition_match_id
      or (s.competition_match_id is null and m.competition_id=s.competition_id
          and m.source_url=s.source_url and s.squad_label ~* 'match ?(day|sheet)')
    union all
    select m.id,
      regexp_replace(case when jsonb_typeof(x)='object' then x->>'player' else x#>>'{}' end,'\s*\(\d+\)$',''),
      m.source_url,'named_scorer'
    from m cross join lateral jsonb_array_elements(
      case when jsonb_typeof(m.statistics->'scorers')='array' then m.statistics->'scorers'
        when jsonb_typeof(m.statistics->'scorers'->m.us)='array' then m.statistics->'scorers'->m.us
        else '[]'::jsonb end
    ) x
    union all
    select m.id,v.n,m.source_url,'named_in_match_report'
    from m cross join lateral (values
      (m.statistics->>'player_of_match'),(m.statistics->>'fnb_player_of_the_match'),
      (m.statistics->>'player_that_rocks'),(m.statistics->>'save_of_the_match'),
      (m.statistics->>'moment_of_brilliance')
    ) v(n)
    union all
    select m.id,coalesce(x->>'player',x->>'name'),m.source_url,'named_in_match_report'
    from m cross join lateral jsonb_array_elements(
      coalesce(m.statistics->'cut_performances','[]'::jsonb)||coalesce(m.statistics->'cut_bowlers','[]'::jsonb)
    ) x
    union all
    select mids[1],n,src,'player_statistics_record' from resolved where cardinality(mids)=1
  ),
  cand as (
    select distinct on (pp.id,m.id)
      pp.id pid,pp.full_name,m.id mid,m.sport_id,m.competition_id,m.us,m.them,m.d,
      coalesce(e.src,m.source_url) src,e.ev
    from ev e join m on m.id=e.mid
    join public.player_profiles pp on private.name_key(pp.full_name)=private.name_key(e.n)
    join cutp on cutp.id=pp.id
    where m.d is not null and m.d<=current_date
      and coalesce(e.src,m.source_url) ~* '^https?://'
    order by pp.id,m.id,(e.ev<>'team_sheet')
  )
  insert into public.player_match_statistics(
    player_name,sport_id,competition_id,competition_match_id,team_name,opponent,
    match_date,metrics,source_url,approval_status,approved_at
  )
  select c.full_name,c.sport_id,c.competition_id,c.mid,c.us,c.them,c.d,
    jsonb_build_object('appearance',true,'evidence',c.ev,'statistics_not_quantified',true,'batch','auto_appearance'),
    c.src,'approved',now()
  from cand c
  where not exists (
    select 1 from public.player_match_statistics x
    where x.player_profile_id=c.pid
      and (x.competition_match_id=c.mid
        or (x.match_date between c.d-1 and c.d+1 and lower(x.opponent)=lower(c.them)))
  )
  on conflict do nothing;
  get diagnostics added = row_count;
  return added;
end
$function$;

select private.sync_appearances() as newly_confirmed_appearances;
