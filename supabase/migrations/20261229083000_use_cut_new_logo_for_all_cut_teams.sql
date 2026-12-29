update public.team_logo_registry
set logo_url = 'https://catyedxfusffvbjfushb.supabase.co/storage/v1/object/public/institution-logos/CUT%20New%20Logo.png',
    storage_path = 'CUT New Logo.png',
    updated_at = now()
where team_key = 'cut';

update public.teams
set image_url = 'https://catyedxfusffvbjfushb.supabase.co/storage/v1/object/public/institution-logos/CUT%20New%20Logo.png'
where lower(name) like 'cut %'
   or lower(name) = 'cut'
   or lower(name) = 'supernova (cut)';
