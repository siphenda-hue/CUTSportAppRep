insert into public.team_logo_registry
  (team_key, team_name, aliases, logo_url, storage_path, source_bucket, updated_at)
values
  ('cput', 'Cape Peninsula University of Technology', array['CPUT','Cape Peninsula University of Technology'], 'https://catyedxfusffvbjfushb.supabase.co/storage/v1/object/public/institution-logos/CPUT.JPEG', 'CPUT.JPEG', 'institution-logos', now()),
  ('uwc', 'University of the Western Cape', array['UWC','University of the Western Cape'], 'https://catyedxfusffvbjfushb.supabase.co/storage/v1/object/public/institution-logos/UWC.JPEG', 'UWC.JPEG', 'institution-logos', now())
on conflict (team_key) do update set
  team_name=excluded.team_name,
  aliases=excluded.aliases,
  logo_url=excluded.logo_url,
  storage_path=excluded.storage_path,
  source_bucket=excluded.source_bucket,
  updated_at=now();
