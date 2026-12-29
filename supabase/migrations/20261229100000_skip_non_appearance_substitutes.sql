-- Keep named substitutes on official team sheets without counting a DNP as a match appearance.
-- The role text "no appearance" is an explicit non-participation marker; the player
-- remains visible in the match sheet and player history as a squad selection.

do $migration$
declare
  v_definition text;
  v_original text;
begin
  select pg_get_functiondef('private.sync_appearances()'::regprocedure)
    into v_definition;

  if position('where coalesce(sm.role' in v_definition) = 0 then
    v_original := v_definition;
    v_definition := replace(
      v_definition,
      $old$    join m on m.id=s.competition_match_id
      or (
        s.competition_match_id is null
        and m.competition_id=s.competition_id
        and m.source_url=s.source_url
        and s.squad_label ~* 'match ?(day|sheet)'
      )
    union all$old$,
      $new$    join m on m.id=s.competition_match_id
      or (
        s.competition_match_id is null
        and m.competition_id=s.competition_id
        and m.source_url=s.source_url
        and s.squad_label ~* 'match ?(day|sheet)'
      )
    where coalesce(sm.role,'') !~* '(no appearance|did not play|not played|dnp)'
    union all$new$
    );

    if v_definition = v_original then
      raise exception 'Could not locate the team-sheet selection clause in private.sync_appearances().';
    end if;

    execute v_definition;
  end if;
end
$migration$;
