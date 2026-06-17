create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  role text not null default 'student',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.cities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  reason text,
  concerns text,
  representative_universities text,
  interest_score int not null default 3 check (interest_score between 1 and 5),
  tags text[] not null default '{}',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.majors (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  category text,
  description text,
  core_courses text,
  suitable_for text,
  unsuitable_for text,
  career_paths text,
  postgraduate_advice text,
  math_pressure text,
  interest_score int not null default 3 check (interest_score between 1 and 5),
  risk_notes text,
  tags text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.role_models (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  reason text,
  required_abilities text,
  related_majors text,
  education_requirement text,
  difficulty text,
  willingness_score int not null default 3 check (willingness_score between 1 and 5),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.volunteer_options (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  university text not null,
  major text not null,
  city text,
  university_level text,
  min_score_2023 int,
  min_rank_2023 int,
  min_score_2024 int,
  min_rank_2024 int,
  min_score_2025 int,
  min_rank_2025 int,
  plan_2026 int,
  tuition text,
  campus text,
  admission_rules_url text,
  preference_score int not null default 3 check (preference_score between 1 and 5),
  risk_label text not null default '未分类' check (risk_label in ('冲','稳','保','垫','未分类')),
  willing_to_accept text not null default '勉强接受' check (willing_to_accept in ('愿意','勉强接受','不愿意')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.links (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  entity_type text not null check (entity_type in ('city','major','role_model','volunteer_option')),
  entity_id uuid not null,
  title text not null,
  url text not null,
  source_type text not null default '其他' check (source_type in ('官方招生章程','重庆志愿填报辅助系统','阳光高考','学校官网','就业质量报告','B站','小红书','知乎','其他')),
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.attachments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  entity_type text not null check (entity_type in ('city','major','role_model','volunteer_option')),
  entity_id uuid not null,
  file_name text not null,
  file_path text not null,
  public_url text,
  mime_type text not null,
  size_bytes int not null,
  created_at timestamptz not null default now()
);

create table if not exists public.share_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  share_token text not null unique,
  title text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  expires_at timestamptz
);

do $$
begin
  if to_regclass('public.profiles') is not null then
    drop trigger if exists profiles_updated_at on public.profiles;
  end if;
  if to_regclass('public.cities') is not null then
    drop trigger if exists cities_updated_at on public.cities;
  end if;
  if to_regclass('public.majors') is not null then
    drop trigger if exists majors_updated_at on public.majors;
  end if;
  if to_regclass('public.role_models') is not null then
    drop trigger if exists role_models_updated_at on public.role_models;
  end if;
  if to_regclass('public.volunteer_options') is not null then
    drop trigger if exists volunteer_options_updated_at on public.volunteer_options;
  end if;
end
$$;

create trigger profiles_updated_at before update on public.profiles
for each row execute function public.set_updated_at();
create trigger cities_updated_at before update on public.cities
for each row execute function public.set_updated_at();
create trigger majors_updated_at before update on public.majors
for each row execute function public.set_updated_at();
create trigger role_models_updated_at before update on public.role_models
for each row execute function public.set_updated_at();
create trigger volunteer_options_updated_at before update on public.volunteer_options
for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;
alter table public.cities enable row level security;
alter table public.majors enable row level security;
alter table public.role_models enable row level security;
alter table public.volunteer_options enable row level security;
alter table public.links enable row level security;
alter table public.attachments enable row level security;
alter table public.share_reports enable row level security;

do $$
begin
  if to_regclass('public.profiles') is not null then
    drop policy if exists "profiles are owned by user" on public.profiles;
  end if;
  if to_regclass('public.cities') is not null then
    drop policy if exists "cities are owned by user" on public.cities;
  end if;
  if to_regclass('public.majors') is not null then
    drop policy if exists "majors are owned by user" on public.majors;
  end if;
  if to_regclass('public.role_models') is not null then
    drop policy if exists "role models are owned by user" on public.role_models;
  end if;
  if to_regclass('public.volunteer_options') is not null then
    drop policy if exists "volunteer options are owned by user" on public.volunteer_options;
  end if;
  if to_regclass('public.links') is not null then
    drop policy if exists "links are owned by user" on public.links;
  end if;
  if to_regclass('public.attachments') is not null then
    drop policy if exists "attachments are owned by user" on public.attachments;
  end if;
  if to_regclass('public.share_reports') is not null then
    drop policy if exists "share reports are owned by user" on public.share_reports;
  end if;
end
$$;

create policy "profiles are owned by user" on public.profiles
for all using (id = auth.uid()) with check (id = auth.uid());

create policy "cities are owned by user" on public.cities
for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "majors are owned by user" on public.majors
for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "role models are owned by user" on public.role_models
for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "volunteer options are owned by user" on public.volunteer_options
for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "links are owned by user" on public.links
for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "attachments are owned by user" on public.attachments
for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "share reports are owned by user" on public.share_reports
for all using (user_id = auth.uid()) with check (user_id = auth.uid());

insert into storage.buckets (id, name, public)
values ('user-uploads', 'user-uploads', false)
on conflict (id) do nothing;

drop policy if exists "users can upload own files" on storage.objects;
drop policy if exists "users can read own files" on storage.objects;
drop policy if exists "users can delete own files" on storage.objects;
drop policy if exists "public can read active shared attachments" on storage.objects;

create policy "users can upload own files" on storage.objects
for insert to authenticated
with check (
  bucket_id = 'user-uploads'
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy "users can read own files" on storage.objects
for select to authenticated
using (
  bucket_id = 'user-uploads'
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy "users can delete own files" on storage.objects
for delete to authenticated
using (
  bucket_id = 'user-uploads'
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy "public can read active shared attachments" on storage.objects
for select to anon
using (
  bucket_id = 'user-uploads'
  and exists (
    select 1
    from public.attachments a
    join public.share_reports sr on sr.user_id = a.user_id
    where a.file_path = storage.objects.name
      and sr.is_active = true
      and (sr.expires_at is null or sr.expires_at > now())
  )
);

create or replace function public.get_shared_report(token text)
returns jsonb
language sql
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'share', to_jsonb(sr),
    'cities', coalesce((select jsonb_agg(c order by c.interest_score desc) from public.cities c where c.user_id = sr.user_id), '[]'::jsonb),
    'majors', coalesce((select jsonb_agg(m order by m.interest_score desc) from public.majors m where m.user_id = sr.user_id), '[]'::jsonb),
    'role_models', coalesce((select jsonb_agg(r order by r.willingness_score desc) from public.role_models r where r.user_id = sr.user_id), '[]'::jsonb),
    'volunteer_options', coalesce((select jsonb_agg(v) from public.volunteer_options v where v.user_id = sr.user_id), '[]'::jsonb)
  )
  from public.share_reports sr
  where sr.share_token = token
    and sr.is_active = true
    and (sr.expires_at is null or sr.expires_at > now());
$$;
