update public.teams t
set image_url = r.logo_url
from public.team_logo_registry r
where r.team_key = 'cut'
  and (lower(t.name) like 'cut %' or lower(t.name) = 'supernova (cut)');
