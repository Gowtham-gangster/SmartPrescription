-- SmartPrescription (MedReminder Pro) - Supabase Postgres Migration
-- Replaces server/database/schema.sql (MySQL) with Postgres + RLS + Storage

-- Ensure pgcrypto is available for gen_random_uuid() and gen_random_bytes()
create extension if not exists pgcrypto;

-- ============================================
-- ENUM TYPES (replaces MySQL ENUM columns)
-- ============================================
do $$ begin
  create type public.user_role as enum ('PATIENT', 'CAREGIVER');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.medicine_form as enum ('tablet', 'capsule', 'liquid', 'injection', 'inhaler', 'other');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.pill_color as enum ('red', 'blue', 'green', 'yellow', 'purple', 'orange', 'pink', 'teal');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.frequency_type as enum (
    'DAILY',
    'WEEKDAYS',
    'CUSTOM_DAYS',
    'EVERY_X_DAYS',
    'EVERY_X_HOURS',
    'AS_NEEDED'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.dose_status as enum ('PENDING', 'TAKEN', 'MISSED', 'SKIPPED');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.prescription_status as enum ('pending', 'processed', 'error');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.notification_type as enum (
    'DOSE_DUE',
    'MISSED_DOSE',
    'REFILL_WARNING',
    'CAREGIVER_ALERT'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.appointment_status as enum (
    'scheduled',
    'confirmed',
    'in-progress',
    'completed',
    'cancelled'
  );
exception when duplicate_object then null; end $$;

-- ============================================
-- UTILITY FUNCTIONS & TRIGGERS
-- ============================================
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.generate_invite_code()
returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_bytes bytea;
  v_code text;
  v_i int;
  v_exists boolean;
begin
  loop
    v_bytes := gen_random_bytes(8);
    v_code := '';
    for v_i in 0..7 loop
      v_code := v_code || substr(v_alphabet, (get_byte(v_bytes, v_i) % length(v_alphabet)) + 1, 1);
    end loop;

    select exists(
      select 1 from public.profiles where caregiver_invite_code = v_code
    ) into v_exists;

    exit when not v_exists;
  end loop;

  return v_code;
end;
$$;

-- ============================================
-- PROFILES TABLE
-- ============================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  email text not null unique,
  role public.user_role not null default 'PATIENT',
  elderly_mode boolean not null default false,
  timezone text not null default 'UTC',
  caregiver_invite_code text unique,
  voice_reminders_enabled boolean not null default true,
  notifications_enabled boolean not null default true,
  notification_settings jsonb not null default jsonb_build_object(
    'doseReminders', true,
    'missedDoseAlerts', true,
    'refillWarnings', true,
    'orderNotifications', true,
    'emailEnabled', false
  ),
  age integer check (age is null or (age >= 0 and age <= 150)),
  phone text,
  address text,
  emergency_contact jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_email on public.profiles(email);
create index if not exists idx_profiles_caregiver_invite_code on public.profiles(caregiver_invite_code);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Prevent authenticated/anon callers from escalating or changing their own role
create or replace function public.prevent_role_change()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if new.role is distinct from old.role and current_user in ('anon', 'authenticated') then
    raise exception 'Users cannot change their own role' using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_profiles_prevent_role_change on public.profiles;
create trigger trg_profiles_prevent_role_change
  before update on public.profiles
  for each row execute function public.prevent_role_change();

-- Auto-create profile when a user signs up in auth.users
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_raw_role text;
  v_role public.user_role;
  v_name text;
  v_invite_code text;
begin
  v_raw_role := upper(coalesce(new.raw_user_meta_data->>'role', 'PATIENT'));
  if v_raw_role not in ('PATIENT', 'CAREGIVER') then
    v_role := 'PATIENT';
  else
    v_role := v_raw_role::public.user_role;
  end if;

  v_name := nullif(trim(coalesce(new.raw_user_meta_data->>'name', '')), '');
  if v_name is null then
    v_name := split_part(coalesce(new.email, 'User'), '@', 1);
  end if;

  -- Patients receive an invite code to share with caregivers
  if v_role = 'PATIENT' then
    v_invite_code := public.generate_invite_code();
  else
    v_invite_code := null;
  end if;

  insert into public.profiles (id, name, email, role, caregiver_invite_code)
  values (new.id, v_name, coalesce(new.email, ''), v_role, v_invite_code)
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================
-- MEDICINES TABLE
-- ============================================
create table if not exists public.medicines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  nickname text,
  strength text not null,
  form public.medicine_form not null default 'tablet',
  color_tag public.pill_color,
  icon_key text,
  stock_count integer not null default 0 check (stock_count >= 0),
  refill_threshold integer not null default 10 check (refill_threshold >= 0),
  instructions text,
  frequency jsonb,
  start_date date,
  end_date date,
  prescribed_by text,
  refills_remaining integer check (refills_remaining is null or refills_remaining >= 0),
  quantity integer check (quantity is null or quantity >= 0),
  side_effects jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_medicines_user_id on public.medicines(user_id);
create index if not exists idx_medicines_name on public.medicines(name);

drop trigger if exists trg_medicines_updated_at on public.medicines;
create trigger trg_medicines_updated_at
  before update on public.medicines
  for each row execute function public.set_updated_at();

-- ============================================
-- SCHEDULES TABLE
-- ============================================
create table if not exists public.schedules (
  id uuid primary key default gen_random_uuid(),
  medicine_id uuid not null references public.medicines(id) on delete cascade,
  frequency_type public.frequency_type not null default 'DAILY',
  times_of_day jsonb not null default '[]'::jsonb,
  days_of_week jsonb,
  interval_days integer check (interval_days is null or interval_days > 0),
  interval_hours integer check (interval_hours is null or interval_hours > 0),
  start_date date not null default current_date,
  end_date date,
  dosage_amount numeric(10, 2) not null default 1 check (dosage_amount > 0),
  dosage_unit text not null default 'tablet',
  max_dose_per_day numeric(10, 2) check (max_dose_per_day is null or max_dose_per_day > 0),
  max_dose_per_intake numeric(10, 2) check (max_dose_per_intake is null or max_dose_per_intake > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_schedules_medicine_id on public.schedules(medicine_id);
create index if not exists idx_schedules_start_date on public.schedules(start_date);

drop trigger if exists trg_schedules_updated_at on public.schedules;
create trigger trg_schedules_updated_at
  before update on public.schedules
  for each row execute function public.set_updated_at();

-- ============================================
-- DOSE LOGS TABLE
-- ============================================
create table if not exists public.dose_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  medicine_id uuid not null references public.medicines(id) on delete cascade,
  scheduled_time timestamptz not null,
  taken_time timestamptz,
  status public.dose_status not null default 'PENDING',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_dose_logs_user_id on public.dose_logs(user_id);
create index if not exists idx_dose_logs_medicine_id on public.dose_logs(medicine_id);
create index if not exists idx_dose_logs_scheduled_time on public.dose_logs(scheduled_time);
create index if not exists idx_dose_logs_status on public.dose_logs(status);

drop trigger if exists trg_dose_logs_updated_at on public.dose_logs;
create trigger trg_dose_logs_updated_at
  before update on public.dose_logs
  for each row execute function public.set_updated_at();

-- ============================================
-- DISEASE PROFILES TABLE
-- ============================================
create table if not exists public.disease_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  disease_id text not null,
  disease_name text not null,
  personal_info jsonb not null default '{}'::jsonb,
  symptoms jsonb not null default '[]'::jsonb,
  lifestyle jsonb not null default '{}'::jsonb,
  medication_history text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_disease_profiles_user_id on public.disease_profiles(user_id);
create index if not exists idx_disease_profiles_disease_id on public.disease_profiles(disease_id);

drop trigger if exists trg_disease_profiles_updated_at on public.disease_profiles;
create trigger trg_disease_profiles_updated_at
  before update on public.disease_profiles
  for each row execute function public.set_updated_at();

-- ============================================
-- PRESCRIPTIONS TABLE
-- ============================================
create table if not exists public.prescriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  file_name text not null,
  storage_path text,
  file_mime_type text,
  file_size_bytes bigint check (file_size_bytes is null or file_size_bytes >= 0),
  uploaded_at timestamptz not null default now(),
  parsed_medicines jsonb not null default '[]'::jsonb,
  status public.prescription_status not null default 'pending',
  analysis_result jsonb,
  linked_disease_profiles jsonb not null default '[]'::jsonb,
  is_analyzed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_prescriptions_user_id on public.prescriptions(user_id);
create index if not exists idx_prescriptions_status on public.prescriptions(status);

drop trigger if exists trg_prescriptions_updated_at on public.prescriptions;
create trigger trg_prescriptions_updated_at
  before update on public.prescriptions
  for each row execute function public.set_updated_at();

-- ============================================
-- NOTIFICATIONS TABLE
-- ============================================
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type public.notification_type not null,
  message text not null,
  medicine_id uuid references public.medicines(id) on delete set null,
  is_read boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_notifications_user_id on public.notifications(user_id);
create index if not exists idx_notifications_is_read on public.notifications(is_read);
create index if not exists idx_notifications_created_at on public.notifications(created_at);

drop trigger if exists trg_notifications_updated_at on public.notifications;
create trigger trg_notifications_updated_at
  before update on public.notifications
  for each row execute function public.set_updated_at();

-- ============================================
-- CAREGIVER LINKS TABLE & RATE LIMIT TABLE
-- ============================================
create table if not exists public.caregiver_links (
  id uuid primary key default gen_random_uuid(),
  caregiver_id uuid not null references public.profiles(id) on delete cascade,
  patient_id uuid not null references public.profiles(id) on delete cascade,
  patient_name text not null,
  caregiver_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint unique_caregiver_patient_link unique (caregiver_id, patient_id),
  constraint no_self_caregiver_link check (caregiver_id <> patient_id)
);

create index if not exists idx_caregiver_links_caregiver_id on public.caregiver_links(caregiver_id);
create index if not exists idx_caregiver_links_patient_id on public.caregiver_links(patient_id);

drop trigger if exists trg_caregiver_links_updated_at on public.caregiver_links;
create trigger trg_caregiver_links_updated_at
  before update on public.caregiver_links
  for each row execute function public.set_updated_at();

-- Tracks invite-code linking attempts for rate limiting (no client policies)
create table if not exists public.caregiver_link_attempts (
  id uuid primary key default gen_random_uuid(),
  caller_id uuid not null references public.profiles(id) on delete cascade,
  attempted_at timestamptz not null default now(),
  succeeded boolean not null default false
);

create index if not exists idx_caregiver_link_attempts_caller_time
  on public.caregiver_link_attempts(caller_id, attempted_at desc);

-- ============================================
-- ORDERS TABLE
-- ============================================
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  vendor jsonb not null default '{}'::jsonb,
  items jsonb not null default '[]'::jsonb,
  notes text,
  delivery jsonb not null default jsonb_build_object('status', 'pending'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_orders_user_id on public.orders(user_id);
create index if not exists idx_orders_created_at on public.orders(created_at);

drop trigger if exists trg_orders_updated_at on public.orders;
create trigger trg_orders_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

-- ============================================
-- APPOINTMENTS TABLE (replaces localStorage)
-- ============================================
create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.profiles(id) on delete cascade,
  doctor_id text not null,
  doctor jsonb not null,
  scheduled_date date not null,
  scheduled_time text not null,
  duration integer not null default 30 check (duration > 0),
  reason text not null,
  symptoms text,
  status public.appointment_status not null default 'scheduled',
  meeting_url text,
  notes text,
  is_instant boolean not null default false,
  link_sent_to_doctor boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_appointments_patient_id on public.appointments(patient_id);
create index if not exists idx_appointments_scheduled_date on public.appointments(scheduled_date);
create index if not exists idx_appointments_status on public.appointments(status);

drop trigger if exists trg_appointments_updated_at on public.appointments;
create trigger trg_appointments_updated_at
  before update on public.appointments
  for each row execute function public.set_updated_at();

-- ============================================
-- CAREGIVER HELPER & SECURITY DEFINER RPC
-- ============================================
create or replace function public.is_caregiver_of(p_patient_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.caregiver_links cl
    where cl.caregiver_id = auth.uid()
      and cl.patient_id = p_patient_id
  );
$$;

revoke execute on function public.is_caregiver_of(uuid) from public, anon;
grant execute on function public.is_caregiver_of(uuid) to authenticated;

create or replace function public.link_caregiver_by_invite_code(p_invite_code text)
returns public.caregiver_links
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_caller_id uuid := auth.uid();
  v_caller public.profiles%rowtype;
  v_patient public.profiles%rowtype;
  v_code text;
  v_recent_attempts integer;
  v_link public.caregiver_links%rowtype;
begin
  if v_caller_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select * into v_caller from public.profiles where id = v_caller_id;
  if not found then
    raise exception 'Caller profile not found' using errcode = 'P0002';
  end if;

  -- Rate limit: max 5 attempts per 15 minutes per caller
  select count(*) into v_recent_attempts
  from public.caregiver_link_attempts
  where caller_id = v_caller_id
    and attempted_at >= now() - interval '15 minutes';

  if v_recent_attempts >= 5 then
    raise exception 'Too many invite code attempts. Please wait 15 minutes and try again.'
      using errcode = '42900';
  end if;

  v_code := upper(trim(coalesce(p_invite_code, '')));
  if v_code !~ '^[A-Z0-9]{8}$' then
    insert into public.caregiver_link_attempts (caller_id, succeeded)
    values (v_caller_id, false);
    raise exception 'Invalid invite code format. Expected 8 letters or digits.'
      using errcode = '22023';
  end if;

  select * into v_patient
  from public.profiles
  where caregiver_invite_code = v_code
    and role = 'PATIENT';

  if not found then
    insert into public.caregiver_link_attempts (caller_id, succeeded)
    values (v_caller_id, false);
    raise exception 'No patient found for that invite code.'
      using errcode = 'P0002';
  end if;

  if v_patient.id = v_caller_id then
    insert into public.caregiver_link_attempts (caller_id, succeeded)
    values (v_caller_id, false);
    raise exception 'You cannot link yourself as a caregiver.'
      using errcode = '22023';
  end if;

  if exists (
    select 1
    from public.caregiver_links
    where caregiver_id = v_caller_id
      and patient_id = v_patient.id
  ) then
    raise exception 'You are already linked to this patient.'
      using errcode = '23505';
  end if;

  insert into public.caregiver_links (caregiver_id, patient_id, patient_name, caregiver_name)
  values (v_caller_id, v_patient.id, v_patient.name, v_caller.name)
  returning * into v_link;

  insert into public.caregiver_link_attempts (caller_id, succeeded)
  values (v_caller_id, true);

  return v_link;
end;
$$;

revoke execute on function public.link_caregiver_by_invite_code(text) from public, anon;
grant execute on function public.link_caregiver_by_invite_code(text) to authenticated;

-- ============================================
-- ROW LEVEL SECURITY (ALL TABLES)
-- ============================================
alter table public.profiles enable row level security;
alter table public.medicines enable row level security;
alter table public.schedules enable row level security;
alter table public.dose_logs enable row level security;
alter table public.disease_profiles enable row level security;
alter table public.prescriptions enable row level security;
alter table public.notifications enable row level security;
alter table public.caregiver_links enable row level security;
alter table public.caregiver_link_attempts enable row level security;
alter table public.orders enable row level security;
alter table public.appointments enable row level security;

-- Lock down direct mutations where restricted
revoke all on public.caregiver_link_attempts from public, anon, authenticated;
revoke insert, update on public.caregiver_links from public, anon, authenticated;

-- PROFILES: owner read/update only (role immutable via trigger)
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- MEDICINES: owner full CRUD, linked caregiver SELECT only
drop policy if exists "medicines_select_own_or_caregiver" on public.medicines;
create policy "medicines_select_own_or_caregiver"
  on public.medicines for select
  to authenticated
  using (auth.uid() = user_id or public.is_caregiver_of(user_id));

drop policy if exists "medicines_insert_own" on public.medicines;
create policy "medicines_insert_own"
  on public.medicines for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "medicines_update_own" on public.medicines;
create policy "medicines_update_own"
  on public.medicines for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "medicines_delete_own" on public.medicines;
create policy "medicines_delete_own"
  on public.medicines for delete
  to authenticated
  using (auth.uid() = user_id);

-- SCHEDULES: checked via parent medicine's owner; caregiver SELECT only
drop policy if exists "schedules_select_own_or_caregiver" on public.schedules;
create policy "schedules_select_own_or_caregiver"
  on public.schedules for select
  to authenticated
  using (
    exists (
      select 1 from public.medicines m
      where m.id = schedules.medicine_id
        and (m.user_id = auth.uid() or public.is_caregiver_of(m.user_id))
    )
  );

drop policy if exists "schedules_insert_own" on public.schedules;
create policy "schedules_insert_own"
  on public.schedules for insert
  to authenticated
  with check (
    exists (
      select 1 from public.medicines m
      where m.id = schedules.medicine_id
        and m.user_id = auth.uid()
    )
  );

drop policy if exists "schedules_update_own" on public.schedules;
create policy "schedules_update_own"
  on public.schedules for update
  to authenticated
  using (
    exists (
      select 1 from public.medicines m
      where m.id = schedules.medicine_id
        and m.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.medicines m
      where m.id = schedules.medicine_id
        and m.user_id = auth.uid()
    )
  );

drop policy if exists "schedules_delete_own" on public.schedules;
create policy "schedules_delete_own"
  on public.schedules for delete
  to authenticated
  using (
    exists (
      select 1 from public.medicines m
      where m.id = schedules.medicine_id
        and m.user_id = auth.uid()
    )
  );

-- DOSE LOGS: owner full CRUD (must reference own medicine), caregiver SELECT only
drop policy if exists "dose_logs_select_own_or_caregiver" on public.dose_logs;
create policy "dose_logs_select_own_or_caregiver"
  on public.dose_logs for select
  to authenticated
  using (auth.uid() = user_id or public.is_caregiver_of(user_id));

drop policy if exists "dose_logs_insert_own" on public.dose_logs;
create policy "dose_logs_insert_own"
  on public.dose_logs for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.medicines m
      where m.id = dose_logs.medicine_id
        and m.user_id = auth.uid()
    )
  );

drop policy if exists "dose_logs_update_own" on public.dose_logs;
create policy "dose_logs_update_own"
  on public.dose_logs for update
  to authenticated
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.medicines m
      where m.id = dose_logs.medicine_id
        and m.user_id = auth.uid()
    )
  );

drop policy if exists "dose_logs_delete_own" on public.dose_logs;
create policy "dose_logs_delete_own"
  on public.dose_logs for delete
  to authenticated
  using (auth.uid() = user_id);

-- DISEASE PROFILES: owner only
drop policy if exists "disease_profiles_all_own" on public.disease_profiles;
create policy "disease_profiles_all_own"
  on public.disease_profiles for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- PRESCRIPTIONS: owner only
drop policy if exists "prescriptions_all_own" on public.prescriptions;
create policy "prescriptions_all_own"
  on public.prescriptions for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- NOTIFICATIONS: owner only (medicine_id if provided must belong to owner)
drop policy if exists "notifications_select_own" on public.notifications;
create policy "notifications_select_own"
  on public.notifications for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "notifications_insert_own" on public.notifications;
create policy "notifications_insert_own"
  on public.notifications for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and (
      medicine_id is null
      or exists (
        select 1 from public.medicines m
        where m.id = notifications.medicine_id
          and m.user_id = auth.uid()
      )
    )
  );

drop policy if exists "notifications_update_own" on public.notifications;
create policy "notifications_update_own"
  on public.notifications for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "notifications_delete_own" on public.notifications;
create policy "notifications_delete_own"
  on public.notifications for delete
  to authenticated
  using (auth.uid() = user_id);

-- CAREGIVER LINKS: either side can SELECT or DELETE; INSERT only via RPC
drop policy if exists "caregiver_links_select_participant" on public.caregiver_links;
create policy "caregiver_links_select_participant"
  on public.caregiver_links for select
  to authenticated
  using (auth.uid() = caregiver_id or auth.uid() = patient_id);

drop policy if exists "caregiver_links_delete_participant" on public.caregiver_links;
create policy "caregiver_links_delete_participant"
  on public.caregiver_links for delete
  to authenticated
  using (auth.uid() = caregiver_id or auth.uid() = patient_id);

-- ORDERS: owner only
drop policy if exists "orders_all_own" on public.orders;
create policy "orders_all_own"
  on public.orders for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- APPOINTMENTS: patient owner only
drop policy if exists "appointments_all_own" on public.appointments;
create policy "appointments_all_own"
  on public.appointments for all
  to authenticated
  using (auth.uid() = patient_id)
  with check (auth.uid() = patient_id);

-- ============================================
-- PRIVATE STORAGE BUCKET FOR PRESCRIPTIONS
-- ============================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'prescriptions',
  'prescriptions',
  false,
  10485760, -- 10 MB
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
on conflict (id) do update set
  public = false,
  file_size_limit = 10485760,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

drop policy if exists "prescriptions_storage_select_own" on storage.objects;
create policy "prescriptions_storage_select_own"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'prescriptions'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "prescriptions_storage_insert_own" on storage.objects;
create policy "prescriptions_storage_insert_own"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'prescriptions'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "prescriptions_storage_update_own" on storage.objects;
create policy "prescriptions_storage_update_own"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'prescriptions'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'prescriptions'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "prescriptions_storage_delete_own" on storage.objects;
create policy "prescriptions_storage_delete_own"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'prescriptions'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
