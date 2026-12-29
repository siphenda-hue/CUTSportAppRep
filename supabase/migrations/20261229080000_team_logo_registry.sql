create table if not exists public.team_logo_registry (
 id uuid primary key default gen_random_uuid(),
 team_key text not null unique,
 team_name text not null check (char_length(btrim(team_name)) between 1 and 120),
 aliases text[] not null default '{}',
 logo_url text not null check (logo_url ~* '^https?://'),
 storage_path text,
 source_bucket text not null default 'institution-logos',
 updated_by uuid references auth.users(id),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
alter table public.team_logo_registry enable row level security;
grant select on public.team_logo_registry to anon, authenticated;
grant insert, update, delete on public.team_logo_registry to authenticated;
drop policy if exists "Public read team logo registry" on public.team_logo_registry;
create policy "Public read team logo registry" on public.team_logo_registry for select to anon, authenticated using (true);
drop policy if exists "Super admins manage team logo registry" on public.team_logo_registry;
create policy "Super admins manage team logo registry" on public.team_logo_registry for all to authenticated
using (exists (select 1 from public.user_roles ur where ur.user_id = (select auth.uid()) and ur.role = 'super_admin'))
with check (exists (select 1 from public.user_roles ur where ur.user_id = (select auth.uid()) and ur.role = 'super_admin'));
insert into public.team_logo_registry(team_key,team_name,aliases,logo_url,storage_path)
values
 ('cut','CUT Sport',array['CUT','CUT Cricket','CUT Football','CUT Netball','CUT Ixias','SuperNova (CUT)','Central University of Technology','Central University of Technology Free State'],'https://catyedxfusffvbjfushb.supabase.co/storage/v1/object/public/institution-logos/cut-header-logo.PNG','cut-header-logo.PNG'),
 ('ufs','University of the Free State',array['UFS','UFS Kovsies','UFS Shimlas','Kovsies','Shimlas'],'https://catyedxfusffvbjfushb.supabase.co/storage/v1/object/public/institution-logos/UFS.png','UFS.png'),
 ('maties','Maties',array['Maties','SU Maties','SU Maties Sport','Maties Sport','Stellenbosch University','SU'],'https://catyedxfusffvbjfushb.supabase.co/storage/v1/object/public/institution-logos/SU%20Maties%20Sport.png','SU Maties Sport.png'),
 ('nwu-eagles','NWU Eagles',array['NWU Eagles','North-West University Eagles'],'https://catyedxfusffvbjfushb.supabase.co/storage/v1/object/public/institution-logos/NWU%20Eagles.png','NWU Eagles.png'),
 ('nwu','North-West University',array['NWU','North West University','North-West University (NWU)'],'https://catyedxfusffvbjfushb.supabase.co/storage/v1/object/public/institution-logos/NWU.png','NWU.png'),
 ('nmu','Nelson Mandela University',array['NMU','NMU Madibaz','Madibaz'],'https://catyedxfusffvbjfushb.supabase.co/storage/v1/object/public/institution-logos/NMU.png','NMU.png'),
 ('uj','University of Johannesburg',array['UJ','UJ Orange Army'],'https://catyedxfusffvbjfushb.supabase.co/storage/v1/object/public/institution-logos/UJ.png','UJ.png'),
 ('up-tuks','UP-Tuks',array['UP-Tuks','UP Tuks','Tuks','University of Pretoria'],'https://catyedxfusffvbjfushb.supabase.co/storage/v1/object/public/institution-logos/UP-Tuks.png','UP-Tuks.png'),
 ('wits','Wits',array['Wits','Wits University','University of the Witwatersrand'],'https://catyedxfusffvbjfushb.supabase.co/storage/v1/object/public/institution-logos/Wits.png','Wits.png')
on conflict (team_key) do update set team_name=excluded.team_name,aliases=excluded.aliases,logo_url=excluded.logo_url,storage_path=excluded.storage_path,updated_at=now();

-- Keep the existing team image field in sync for screens that read team records directly.
update public.teams t
set image_url = l.logo_url
from public.team_logo_registry l
where lower(btrim(t.name)) = any (
 array(select lower(btrim(x)) from unnest(array_prepend(l.team_name,l.aliases)) x)
);
