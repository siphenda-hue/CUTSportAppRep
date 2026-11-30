-- Align public competition child-record access with the approved season/heritage
-- visibility rule on public.competitions. This closes direct-table reads that
-- previously bypassed the parent competition filter.
CREATE OR REPLACE FUNCTION private.is_public_competition(p_competition_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
  SELECT EXISTS (
    SELECT 1
    FROM public.competitions c
    WHERE c.id = p_competition_id
      AND (
        (
          c.season ~ '^[0-9]{4}'
          AND substring(c.season FROM '^[0-9]{4}')::integer
              BETWEEN EXTRACT(YEAR FROM CURRENT_DATE)::integer - 1
                  AND EXTRACT(YEAR FROM CURRENT_DATE)::integer
        )
        OR c.name ILIKE '%Varsity Netball%'
        OR c.name ILIKE '%Varsity Football%'
        OR c.name ILIKE '%Varsity Cup%'
        OR EXISTS (
          SELECT 1
          FROM public.competition_standings cs
          WHERE cs.competition_id = c.id
            AND COALESCE(cs.won, 0) > 0
        )
      )
  );
$function$;

REVOKE ALL ON FUNCTION private.is_public_competition(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.is_public_competition(uuid) TO anon, authenticated;

DROP POLICY IF EXISTS "Competition matches public read"
ON public.competition_matches;
CREATE POLICY "Competition matches public read"
ON public.competition_matches
FOR SELECT
TO anon, authenticated
USING (private.is_public_competition(competition_id));

DROP POLICY IF EXISTS "Competition player statistics public read"
ON public.competition_player_statistics;
CREATE POLICY "Competition player statistics public read"
ON public.competition_player_statistics
FOR SELECT
TO anon, authenticated
USING (private.is_public_competition(competition_id));

DROP POLICY IF EXISTS "Competition standings public read"
ON public.competition_standings;
CREATE POLICY "Competition standings public read"
ON public.competition_standings
FOR SELECT
TO anon, authenticated
USING (private.is_public_competition(competition_id));

DROP POLICY IF EXISTS "Competition team statistics public read"
ON public.competition_team_statistics;
CREATE POLICY "Competition team statistics public read"
ON public.competition_team_statistics
FOR SELECT
TO anon, authenticated
USING (private.is_public_competition(competition_id));

DROP POLICY IF EXISTS "Competition squads public read"
ON public.competition_squads;
CREATE POLICY "Competition squads public read"
ON public.competition_squads
FOR SELECT
TO anon, authenticated
USING (private.is_public_competition(competition_id));

DROP POLICY IF EXISTS "Competition squad members public read"
ON public.competition_squad_members;
CREATE POLICY "Competition squad members public read"
ON public.competition_squad_members
FOR SELECT
TO anon, authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.competition_squads s
    WHERE s.id = competition_squad_members.squad_id
      AND private.is_public_competition(s.competition_id)
  )
);
