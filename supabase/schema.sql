-- ============================================================================
-- SmartHR Studio — Complete Hardened Supabase PostgreSQL Schema, RLS & Storage
-- Applied to project: pllfkcrgzuqkyigwdxty
-- ============================================================================

create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. TABLES
-- ============================================================================

-- Companies
create table if not exists public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  industry text default '',
  website text default '',
  created_at timestamptz not null default now()
);

-- User Profiles (1-to-1 with auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default '',
  role text not null check (role in ('company', 'individual')),
  company_id uuid references public.companies(id) on delete set null,
  preferred_language text not null default 'en' check (preferred_language in ('en', 'tr', 'ar')),
  preferred_theme text not null default 'macos-indigo' check (preferred_theme in ('macos-indigo', 'emerald-navy')),
  created_at timestamptz not null default now()
);

-- Jobs
create table if not exists public.jobs (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  title text not null,
  department text not null default 'General',
  location text not null default 'Remote',
  employment_type text not null default 'Full-time',
  description text not null default '',
  requirements text not null default '',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Applications (Submitted via rate-limited Edge Function or company manual upload)
create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  job_id uuid references public.jobs(id) on delete set null,
  candidate_name text not null,
  candidate_email text not null,
  candidate_phone text default '',
  cv_url text default '',
  cv_filename text default '',
  cv_text text not null default '',
  cover_note text default '',
  status text not null default 'new' check (status in ('new', 'reviewed', 'shortlisted', 'hired', 'rejected')),
  ai_score integer check (ai_score is null or (ai_score >= 0 and ai_score <= 100)),
  ai_summary text,
  ai_strengths jsonb not null default '[]'::jsonb,
  ai_weaknesses jsonb not null default '[]'::jsonb,
  ai_analyzed_at timestamptz,
  created_at timestamptz not null default now()
);

-- Employees (Hired candidates or manually added staff; isolated by company_id)
create table if not exists public.employees (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  application_id uuid references public.applications(id) on delete set null,
  full_name text not null,
  email text not null,
  role_title text not null default 'Team Member',
  department text not null default 'General',
  hired_at timestamptz not null default now(),
  status text not null default 'active' check (status in ('active', 'inactive')),
  created_at timestamptz not null default now()
);

-- Performance Reviews (Isolated by company_id)
create table if not exists public.performance_reviews (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  employee_id uuid not null references public.employees(id) on delete cascade,
  period_label text not null default 'Q1 2026',
  kpi_score integer not null check (kpi_score between 1 and 5),
  commitment_score integer not null check (commitment_score between 1 and 5),
  teamwork_score integer not null check (teamwork_score between 1 and 5),
  initiative_score integer not null check (initiative_score between 1 and 5),
  overall_score numeric(3, 2) generated always as (
    round((kpi_score + commitment_score + teamwork_score + initiative_score)::numeric / 4.0, 2)
  ) stored,
  notes text default '',
  ai_recommendation text,
  created_at timestamptz not null default now()
);

-- Individual Self CV Evaluations (Strictly isolated by user_id)
create table if not exists public.individual_cv_evaluations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  target_role text not null,
  job_description text default '',
  cv_filename text default '',
  cv_text text not null,
  ats_score integer not null check (ats_score between 0 and 100),
  summary text not null default '',
  strengths jsonb not null default '[]'::jsonb,
  gaps jsonb not null default '[]'::jsonb,
  tips jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- Server-only Rate Limiting & AI Audit Tables (RLS enabled with NO client policies; Edge Functions via service_role only)
create table if not exists public.application_rate_limits (
  id uuid primary key default gen_random_uuid(),
  ip_hash text not null,
  candidate_email text not null,
  company_id uuid not null references public.companies(id) on delete cascade,
  job_id uuid,
  created_at timestamptz not null default now()
);

create table if not exists public.ai_usage_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  action text not null,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 2. INDEXES & INTEGRITY CONSTRAINTS
-- ============================================================================

create index if not exists idx_profiles_company_id on public.profiles(company_id);
create index if not exists idx_jobs_company_id on public.jobs(company_id);
create index if not exists idx_jobs_active on public.jobs(is_active);
create index if not exists idx_jobs_company_created on public.jobs(company_id, created_at desc);
create index if not exists idx_applications_company_id on public.applications(company_id);
create index if not exists idx_applications_job_id on public.applications(job_id);
create index if not exists idx_applications_company_created on public.applications(company_id, created_at desc);
create index if not exists idx_employees_company_id on public.employees(company_id);
create unique index if not exists idx_employees_unique_application
  on public.employees(application_id) where application_id is not null;
create index if not exists idx_reviews_company_id on public.performance_reviews(company_id);
create index if not exists idx_reviews_employee_id on public.performance_reviews(employee_id);
create index if not exists idx_reviews_company_created on public.performance_reviews(company_id, created_at desc);
create index if not exists idx_individual_evals_user_id on public.individual_cv_evaluations(user_id);
create index if not exists idx_rate_limits_ip_created on public.application_rate_limits(ip_hash, created_at desc);
create index if not exists idx_rate_limits_email_created on public.application_rate_limits(candidate_email, created_at desc);
create index if not exists idx_ai_usage_user_created on public.ai_usage_logs(user_id, created_at desc);

-- ============================================================================
-- 3. HELPER FUNCTIONS, TRIGGERS & ATOMIC RPCs
-- ============================================================================

-- Strict company resolver (only for role = 'company')
create or replace function public.get_my_company_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select company_id from public.profiles where id = auth.uid() and role = 'company' limit 1;
$$;

-- Prevent clients from mutating role or company_id on profiles (avoids recursive RLS 42P17)
create or replace function public.protect_profile_immutable_columns()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_setting('role', true) <> 'service_role'
     and current_user not in ('postgres', 'supabase_admin') then
    if new.role is distinct from old.role then
      raise exception 'Updating profile role is not permitted';
    end if;
    if new.company_id is distinct from old.company_id then
      raise exception 'Updating profile company_id is not permitted';
    end if;
    if new.email is distinct from old.email then
      raise exception 'Updating profile email directly is not permitted';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_profile_immutable_columns on public.profiles;
create trigger trg_protect_profile_immutable_columns
  before update on public.profiles
  for each row
  execute function public.protect_profile_immutable_columns();

-- Slug generator helper for companies
create or replace function public.generate_company_slug(p_name text)
returns text
language plpgsql
set search_path = public
as $$
declare
  base_slug text;
  suffix text;
begin
  base_slug := left(
    regexp_replace(
      regexp_replace(lower(trim(coalesce(p_name, ''))), '[^a-z0-9\s-]', '', 'g'),
      '\s+', '-', 'g'
    ),
    36
  );
  base_slug := trim(both '-' from regexp_replace(base_slug, '-+', '-', 'g'));
  if base_slug = '' then
    base_slug := 'company';
  end if;
  suffix := substr(replace(gen_random_uuid()::text, '-', ''), 1, 5);
  return base_slug || '-' || suffix;
end;
$$;

-- Automatically provision company & profile when a user signs up via Supabase Auth
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text;
  v_full_name text;
  v_company_name text;
  v_industry text;
  v_lang text;
  v_company_id uuid;
begin
  v_role := coalesce(nullif(new.raw_user_meta_data->>'role', ''), 'individual');
  if v_role not in ('company', 'individual') then
    v_role := 'individual';
  end if;

  v_full_name := coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), split_part(coalesce(new.email, 'user'), '@', 1));
  v_lang := coalesce(nullif(new.raw_user_meta_data->>'preferred_language', ''), 'en');
  if v_lang not in ('en', 'tr', 'ar') then
    v_lang := 'en';
  end if;

  if v_role = 'company' then
    v_company_name := coalesce(nullif(trim(new.raw_user_meta_data->>'company_name'), ''), v_full_name || '''s Company');
    v_industry := coalesce(trim(new.raw_user_meta_data->>'industry'), '');
    insert into public.companies (name, slug, industry)
    values (v_company_name, public.generate_company_slug(v_company_name), v_industry)
    returning id into v_company_id;
  end if;

  insert into public.profiles (id, email, full_name, role, company_id, preferred_language)
  values (new.id, coalesce(new.email, ''), v_full_name, v_role, v_company_id, v_lang)
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- Idempotent onboarding fallback RPC for authenticated users missing a profile row
create or replace function public.complete_onboarding(
  p_full_name text,
  p_role text,
  p_company_name text default '',
  p_industry text default ''
)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_email text;
  v_existing public.profiles;
  v_role text;
  v_full_name text;
  v_company_name text;
  v_company_id uuid;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select * into v_existing from public.profiles where id = v_uid;
  if found then
    return v_existing;
  end if;

  select email into v_email from auth.users where id = v_uid;
  v_role := case when p_role = 'company' then 'company' else 'individual' end;
  v_full_name := coalesce(nullif(trim(p_full_name), ''), split_part(coalesce(v_email, 'user'), '@', 1));

  if v_role = 'company' then
    v_company_name := coalesce(nullif(trim(p_company_name), ''), v_full_name || '''s Company');
    insert into public.companies (name, slug, industry)
    values (v_company_name, public.generate_company_slug(v_company_name), coalesce(trim(p_industry), ''))
    returning id into v_company_id;
  end if;

  insert into public.profiles (id, email, full_name, role, company_id)
  values (v_uid, coalesce(v_email, ''), v_full_name, v_role, v_company_id)
  returning * into v_existing;

  return v_existing;
end;
$$;

-- Atomic Hire RPC (updates application status -> 'hired' and creates employee row)
create or replace function public.hire_application(p_application_id uuid)
returns public.employees
language plpgsql
security definer
set search_path = public
as $$
declare
  v_company_id uuid := public.get_my_company_id();
  v_app public.applications;
  v_job public.jobs;
  v_emp public.employees;
begin
  if v_company_id is null then
    raise exception 'Company workspace access required';
  end if;

  select * into v_app
  from public.applications
  where id = p_application_id and company_id = v_company_id
  for update;

  if not found then
    raise exception 'Application not found in your company';
  end if;

  update public.applications
  set status = 'hired'
  where id = v_app.id;

  select * into v_emp
  from public.employees
  where application_id = v_app.id
     or (company_id = v_company_id and lower(email) = lower(v_app.candidate_email))
  limit 1;

  if found then
    update public.employees
    set application_id = coalesce(application_id, v_app.id),
        status = 'active'
    where id = v_emp.id
    returning * into v_emp;
    return v_emp;
  end if;

  if v_app.job_id is not null then
    select * into v_job from public.jobs where id = v_app.job_id;
  end if;

  insert into public.employees (
    company_id,
    application_id,
    full_name,
    email,
    role_title,
    department,
    hired_at,
    status
  )
  values (
    v_company_id,
    v_app.id,
    v_app.candidate_name,
    v_app.candidate_email,
    coalesce(v_job.title, 'Team Member'),
    coalesce(v_job.department, 'General'),
    now(),
    'active'
  )
  returning * into v_emp;

  return v_emp;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.protect_profile_immutable_columns() from public, anon, authenticated;
revoke all on function public.get_my_company_id() from public, anon;
grant execute on function public.get_my_company_id() to authenticated;

revoke execute on function public.complete_onboarding(text, text, text, text) from public, anon;
grant execute on function public.complete_onboarding(text, text, text, text) to authenticated;

revoke execute on function public.hire_application(uuid) from public, anon;
grant execute on function public.hire_application(uuid) to authenticated;

-- ============================================================================
-- 4. ROW LEVEL SECURITY (RLS)
-- ============================================================================

alter table public.companies enable row level security;
alter table public.profiles enable row level security;
alter table public.jobs enable row level security;
alter table public.applications enable row level security;
alter table public.employees enable row level security;
alter table public.performance_reviews enable row level security;
alter table public.individual_cv_evaluations enable row level security;
alter table public.application_rate_limits enable row level security;
alter table public.ai_usage_logs enable row level security;

-- Companies policies (no direct client insert; created via trigger/RPC)
drop policy if exists "Public can view companies" on public.companies;
create policy "Public can view companies"
  on public.companies for select
  using (true);

drop policy if exists "Authenticated users can create a company" on public.companies;

drop policy if exists "Company members can update own company" on public.companies;
create policy "Company members can update own company"
  on public.companies for update
  to authenticated
  using (id = public.get_my_company_id())
  with check (id = public.get_my_company_id());

-- Profiles policies (no direct client insert; immutable role/company_id enforced by trigger)
drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles for select
  to authenticated
  using (id = auth.uid());

drop policy if exists "Users can insert own profile" on public.profiles;

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- Jobs policies
drop policy if exists "Public can view active jobs" on public.jobs;
create policy "Public can view active jobs"
  on public.jobs for select
  using (is_active = true);

drop policy if exists "Company members can manage own jobs" on public.jobs;
create policy "Company members can manage own jobs"
  on public.jobs for all
  to authenticated
  using (company_id = public.get_my_company_id())
  with check (company_id = public.get_my_company_id());

-- Applications policies (public applicants insert strictly via rate-limited submit-application Edge Function)
drop policy if exists "Anyone can submit an application" on public.applications;
drop policy if exists "Company members can insert own applications" on public.applications;
create policy "Company members can insert own applications"
  on public.applications for insert
  to authenticated
  with check (
    company_id = public.get_my_company_id()
    and char_length(cv_text) <= 50000
    and char_length(coalesce(cover_note, '')) <= 5000
    and (
      job_id is null
      or exists (
        select 1 from public.jobs j
        where j.id = applications.job_id
          and j.company_id = applications.company_id
      )
    )
  );

drop policy if exists "Company members can view own applications" on public.applications;
create policy "Company members can view own applications"
  on public.applications for select
  to authenticated
  using (company_id = public.get_my_company_id());

drop policy if exists "Company members can update own applications" on public.applications;
create policy "Company members can update own applications"
  on public.applications for update
  to authenticated
  using (company_id = public.get_my_company_id())
  with check (
    company_id = public.get_my_company_id()
    and char_length(cv_text) <= 50000
    and char_length(coalesce(cover_note, '')) <= 5000
    and char_length(coalesce(recruiter_notes, '')) <= 10000
    and (
      job_id is null
      or exists (
        select 1 from public.jobs j
        where j.id = applications.job_id
          and j.company_id = applications.company_id
      )
    )
  );

drop policy if exists "Company members can delete own applications" on public.applications;
create policy "Company members can delete own applications"
  on public.applications for delete
  to authenticated
  using (company_id = public.get_my_company_id());

-- Employees policies
drop policy if exists "Company members can manage own employees" on public.employees;
create policy "Company members can manage own employees"
  on public.employees for all
  to authenticated
  using (company_id = public.get_my_company_id())
  with check (
    company_id = public.get_my_company_id()
    and (
      application_id is null
      or exists (
        select 1 from public.applications a
        where a.id = employees.application_id
          and a.company_id = employees.company_id
      )
    )
  );

-- Performance Reviews policies
drop policy if exists "Company members can manage own performance reviews" on public.performance_reviews;
create policy "Company members can manage own performance reviews"
  on public.performance_reviews for all
  to authenticated
  using (company_id = public.get_my_company_id())
  with check (
    company_id = public.get_my_company_id()
    and exists (
      select 1 from public.employees e
      where e.id = performance_reviews.employee_id
        and e.company_id = performance_reviews.company_id
    )
  );

-- Individual CV Evaluations policies
drop policy if exists "Individuals can manage own CV evaluations" on public.individual_cv_evaluations;
create policy "Individuals can manage own CV evaluations"
  on public.individual_cv_evaluations for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- ============================================================================
-- 5. STORAGE BUCKET: cvs (Private, 10MB max, PDF only)
-- ============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('cvs', 'cvs', false, 10485760, array['application/pdf'])
on conflict (id) do update
  set public = false,
      file_size_limit = 10485760,
      allowed_mime_types = array['application/pdf'];

drop policy if exists "Public can upload CVs" on storage.objects;
drop policy if exists "Company members can upload own CVs" on storage.objects;
create policy "Company members can upload own CVs"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'cvs'
    and lower(storage.extension(name)) = 'pdf'
    and (storage.foldername(name))[1] = public.get_my_company_id()::text
  );

drop policy if exists "Public can read CVs" on storage.objects;
drop policy if exists "Company members can read own CVs" on storage.objects;
create policy "Company members can read own CVs"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'cvs'
    and (storage.foldername(name))[1] = public.get_my_company_id()::text
  );

drop policy if exists "Company members can delete own CVs" on storage.objects;
create policy "Company members can delete own CVs"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'cvs'
    and (storage.foldername(name))[1] = public.get_my_company_id()::text
  );


-- ============================================================================
-- Synced Extensions: Rubric, Recruiter Notes, Interview Questions, Departments
-- ============================================================================

ALTER TABLE public.applications
  ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS ai_rubric jsonb,
  ADD COLUMN IF NOT EXISTS recruiter_notes text DEFAULT '',
  ADD COLUMN IF NOT EXISTS interview_questions jsonb;

ALTER TABLE public.individual_cv_evaluations
  ADD COLUMN IF NOT EXISTS rubric jsonb;

CREATE INDEX IF NOT EXISTS idx_applications_user_id ON public.applications (user_id);
CREATE INDEX IF NOT EXISTS idx_jobs_company_active_created ON public.jobs (company_id, is_active, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS idx_employees_company_email_unique ON public.employees (company_id, lower(email));

CREATE TABLE IF NOT EXISTS public.company_departments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (company_id, name)
);

ALTER TABLE public.company_departments ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.company_departments TO authenticated;

DROP POLICY IF EXISTS "Company members can manage own departments" ON public.company_departments;
CREATE POLICY "Company members can manage own departments"
  ON public.company_departments FOR ALL
  TO authenticated
  USING (company_id = public.get_my_company_id())
  WITH CHECK (company_id = public.get_my_company_id() AND char_length(name) <= 120);

CREATE OR REPLACE FUNCTION public.get_my_applications()
RETURNS TABLE (
  id uuid,
  job_id uuid,
  company_id uuid,
  candidate_name text,
  candidate_email text,
  status text,
  ai_score integer,
  created_at timestamptz,
  job_title text,
  job_department text,
  company_name text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    a.id,
    a.job_id,
    a.company_id,
    a.candidate_name,
    a.candidate_email,
    a.status,
    a.ai_score,
    a.created_at,
    j.title AS job_title,
    j.department AS job_department,
    c.name AS company_name
  FROM public.applications a
  LEFT JOIN public.jobs j ON j.id = a.job_id
  LEFT JOIN public.companies c ON c.id = a.company_id
  WHERE a.user_id = auth.uid()
     OR EXISTS (
       SELECT 1
       FROM auth.users u
       WHERE u.id = auth.uid()
         AND u.email_confirmed_at IS NOT NULL
         AND lower(u.email) = lower(a.candidate_email)
     )
  ORDER BY a.created_at DESC
  LIMIT 100;
$$;

REVOKE EXECUTE ON FUNCTION public.get_my_applications() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_applications() TO authenticated;

CREATE OR REPLACE FUNCTION public.rename_company_department(p_old_name text, p_new_name text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_company_id uuid;
  v_old text := trim(coalesce(p_old_name, ''));
  v_new text := trim(coalesce(p_new_name, ''));
BEGIN
  IF v_old = '' OR v_new = '' OR v_old = v_new THEN
    RETURN;
  END IF;

  SELECT company_id INTO v_company_id
  FROM public.profiles
  WHERE id = auth.uid() AND role = 'company';

  IF v_company_id IS NULL THEN
    RAISE EXCEPTION 'Unauthorized: company role required';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.company_departments
    WHERE company_id = v_company_id AND name = v_new
  ) THEN
    UPDATE public.employees SET department = v_new WHERE company_id = v_company_id AND department = v_old;
    UPDATE public.jobs SET department = v_new WHERE company_id = v_company_id AND department = v_old;
  ELSE
    UPDATE public.company_departments SET name = v_new WHERE company_id = v_company_id AND name = v_old;
    INSERT INTO public.company_departments (company_id, name) VALUES (v_company_id, v_new) ON CONFLICT (company_id, name) DO NOTHING;
    UPDATE public.employees SET department = v_new WHERE company_id = v_company_id AND department = v_old;
    UPDATE public.jobs SET department = v_new WHERE company_id = v_company_id AND department = v_old;
  END IF;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.rename_company_department(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rename_company_department(text, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.delete_company_department(p_name text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_company_id uuid;
  v_target text := trim(coalesce(p_name, ''));
BEGIN
  IF v_target = '' THEN
    RETURN;
  END IF;

  SELECT company_id INTO v_company_id
  FROM public.profiles
  WHERE id = auth.uid() AND role = 'company';

  IF v_company_id IS NULL THEN
    RAISE EXCEPTION 'Unauthorized: company role required';
  END IF;

  DELETE FROM public.company_departments
  WHERE company_id = v_company_id AND name = v_target;

  UPDATE public.employees
  SET department = 'General'
  WHERE company_id = v_company_id AND department = v_target;

  UPDATE public.jobs
  SET department = 'General'
  WHERE company_id = v_company_id AND department = v_target;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.delete_company_department(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_company_department(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.consume_ai_rate_limit(p_user_id uuid, p_action text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count integer;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('ai:' || p_user_id::text));

  DELETE FROM public.ai_usage_logs
  WHERE created_at < now() - interval '7 days';

  SELECT count(*) INTO v_count
  FROM public.ai_usage_logs
  WHERE user_id = p_user_id
    AND created_at >= now() - interval '10 minutes';

  IF v_count >= 40 THEN
    RETURN false;
  END IF;

  INSERT INTO public.ai_usage_logs (user_id, action)
  VALUES (p_user_id, p_action);

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.consume_ai_rate_limit(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_ai_rate_limit(uuid, text) TO service_role;

CREATE OR REPLACE FUNCTION public.consume_application_rate_limit(
  p_ip_hash text,
  p_email text,
  p_company_id uuid,
  p_job_id uuid DEFAULT NULL
)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_ip_count integer;
  v_email_count integer;
  v_company_count integer;
  v_dup_count integer;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('app:' || p_company_id::text));

  DELETE FROM public.application_rate_limits
  WHERE created_at < now() - interval '7 days';

  SELECT count(*) INTO v_ip_count
  FROM public.application_rate_limits
  WHERE ip_hash = p_ip_hash
    AND created_at >= now() - interval '15 minutes';

  SELECT count(*) INTO v_email_count
  FROM public.application_rate_limits
  WHERE candidate_email = p_email
    AND created_at >= now() - interval '1 hour';

  SELECT count(*) INTO v_company_count
  FROM public.application_rate_limits
  WHERE company_id = p_company_id
    AND created_at >= now() - interval '1 hour';

  IF v_ip_count >= 5 OR v_email_count >= 3 OR v_company_count >= 40 THEN
    RETURN 'rate_limit';
  END IF;

  SELECT count(*) INTO v_dup_count
  FROM public.application_rate_limits
  WHERE candidate_email = p_email
    AND company_id = p_company_id
    AND ((p_job_id IS NULL AND job_id IS NULL) OR job_id = p_job_id)
    AND created_at >= now() - interval '24 hours';

  IF v_dup_count >= 1 THEN
    RETURN 'duplicate';
  END IF;

  INSERT INTO public.application_rate_limits (ip_hash, candidate_email, company_id, job_id)
  VALUES (p_ip_hash, p_email, p_company_id, p_job_id);

  RETURN 'ok';
END;
$$;

REVOKE ALL ON FUNCTION public.consume_application_rate_limit(text, text, uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_application_rate_limit(text, text, uuid, uuid) TO service_role;
