-- FitFlow: student-owned workout times, weekly weigh-ins and Home preferences.
-- Apply after 20261205090011. Additive: no existing data is removed or rewritten.
-- Coach-owned tables (programs, workout_exercises, meal_options, ...) are not touched;
-- students only decide WHEN coach sessions happen. All writes go through validating RPCs.

-- 1. Recurring workout times (weekday patterns only; even/odd calendar dates are not modelled).
create table public.student_workout_schedule (
  student_id uuid not null references public.profiles(id) on delete cascade,
  day_of_week smallint not null check (day_of_week between 0 and 6),   -- 0 = Saturday
  start_time time not null,
  workout_day_index smallint check (workout_day_index is null or workout_day_index between 0 and 6),
  updated_at timestamptz not null default now(),
  primary key (student_id, day_of_week)
);
create unique index student_workout_schedule_session_uq
  on public.student_workout_schedule(student_id, workout_day_index) where workout_day_index is not null;
alter table public.student_workout_schedule enable row level security;
revoke all on public.student_workout_schedule from anon, authenticated;
grant select on public.student_workout_schedule to authenticated;
create policy workout_schedule_read on public.student_workout_schedule for select to authenticated using (
  student_id = (select auth.uid())
  or exists (select 1 from public.coach_students cs where cs.student_id = student_workout_schedule.student_id and cs.coach_id = (select auth.uid()))
);

-- 2. Per-student preferences used by the Home screen.
create table public.student_preferences (
  student_id uuid primary key references public.profiles(id) on delete cascade,
  timezone text not null default 'Asia/Tehran' check (length(timezone) between 1 and 64),
  meal_times jsonb not null default '{}'::jsonb check (jsonb_typeof(meal_times) = 'object'),
  weight_reminder_snoozed_until date,
  updated_at timestamptz not null default now()
);
alter table public.student_preferences enable row level security;
revoke all on public.student_preferences from anon, authenticated;
grant select on public.student_preferences to authenticated;
create policy student_preferences_read on public.student_preferences for select to authenticated using (
  student_id = (select auth.uid())
  or exists (select 1 from public.coach_students cs where cs.student_id = student_preferences.student_id and cs.coach_id = (select auth.uid()))
);

-- 3. Weekly weigh-ins: one value per local date. Kept apart from monthly check-ins so a
--    quick weigh-in never resets the check-in cycle or the onboarding baseline.
create table public.weight_entries (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  measured_on date not null,
  weight_kg numeric(5,1) not null check (weight_kg between 20 and 400),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, measured_on)
);
create index weight_entries_student_idx on public.weight_entries(student_id, measured_on desc);
alter table public.weight_entries enable row level security;
revoke all on public.weight_entries from anon, authenticated;
grant select on public.weight_entries to authenticated;
create policy weight_entries_read on public.weight_entries for select to authenticated using (
  student_id = (select auth.uid())
  or exists (select 1 from public.coach_students cs where cs.student_id = weight_entries.student_id and cs.coach_id = (select auth.uid()))
);

create or replace function public.require_linked_student() returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare v uuid := (select auth.uid());
begin
  if v is null then raise exception 'Not authenticated'; end if;
  if not exists (select 1 from public.profiles where id = v and role = 'student')
     and not exists (select 1 from public.coach_students where student_id = v) then
    raise exception 'Only students can do this';
  end if;
  return v;
end;
$$;
revoke all on function public.require_linked_student() from public, anon;
grant execute on function public.require_linked_student() to authenticated;

create or replace function public.valid_timezone(p text) returns boolean
language sql stable set search_path = '' as $$
  select p is not null and length(p) between 1 and 64 and exists (select 1 from pg_catalog.pg_timezone_names where name = p);
$$;

-- Replaces the whole recurring schedule atomically.
-- p_slots: [{day_of_week, start_time 'HH:MM', workout_day_index|null}]
create or replace function public.set_workout_schedule(p_slots jsonb, p_timezone text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_student uuid := public.require_linked_student();
  v_row jsonb; v_day smallint; v_time time; v_session smallint;
  v_days smallint[] := array[]::smallint[]; v_sessions smallint[] := array[]::smallint[];
  v_program uuid;
begin
  if p_slots is null or jsonb_typeof(p_slots) <> 'array' or jsonb_array_length(p_slots) > 7 then
    raise exception 'Invalid workout schedule';
  end if;
  if p_timezone is not null and not public.valid_timezone(p_timezone) then raise exception 'Invalid timezone'; end if;
  select p.id into v_program from public.programs p
    where p.student_id = v_student and p.status = 'published' order by p.published_at desc nulls last limit 1;
  perform pg_advisory_xact_lock(hashtext(v_student::text || ':schedule'));
  delete from public.student_workout_schedule where student_id = v_student;
  for v_row in select value from jsonb_array_elements(p_slots) loop
    if jsonb_typeof(v_row) <> 'object' then raise exception 'Invalid workout schedule'; end if;
    v_day := (v_row->>'day_of_week')::smallint;
    if v_day is null or v_day not between 0 and 6 then raise exception 'Invalid workout schedule'; end if;
    if coalesce(v_row->>'start_time', '') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then raise exception 'Invalid workout time'; end if;
    v_time := (v_row->>'start_time')::time;
    v_session := nullif(v_row->>'workout_day_index', '')::smallint;
    if v_day = any(v_days) then raise exception 'Duplicate schedule day'; end if;
    v_days := array_append(v_days, v_day);
    if v_session is not null then
      if v_session = any(v_sessions) then raise exception 'Duplicate workout day'; end if;
      v_sessions := array_append(v_sessions, v_session);
      if v_program is null or not exists (select 1 from public.workout_exercises we where we.program_id = v_program and we.day_index = v_session) then
        raise exception 'Workout day is not approved by coach';
      end if;
    end if;
    insert into public.student_workout_schedule(student_id, day_of_week, start_time, workout_day_index)
      values (v_student, v_day, v_time, v_session);
  end loop;
  if p_timezone is not null then
    insert into public.student_preferences(student_id, timezone) values (v_student, p_timezone)
      on conflict (student_id) do update set timezone = excluded.timezone, updated_at = now();
  end if;
end;
$$;
revoke all on function public.set_workout_schedule(jsonb, text) from public, anon;
grant execute on function public.set_workout_schedule(jsonb, text) to authenticated;

-- Meal-time preferences: {meal_type: 'HH:MM'} for the sections the student wants to adjust.
create or replace function public.set_meal_times(p_times jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare v_student uuid := public.require_linked_student(); v_key text; v_val jsonb;
begin
  if p_times is null or jsonb_typeof(p_times) <> 'object' then raise exception 'Invalid meal times'; end if;
  for v_key, v_val in select key, value from jsonb_each(p_times) loop
    if v_key not in ('fasting','breakfast','snack1','lunch','snack2','dinner','preworkout','bedtime')
       or jsonb_typeof(v_val) <> 'string' or (v_val #>> '{}') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then
      raise exception 'Invalid meal times';
    end if;
  end loop;
  insert into public.student_preferences(student_id, meal_times) values (v_student, p_times)
    on conflict (student_id) do update set meal_times = excluded.meal_times, updated_at = now();
end;
$$;
revoke all on function public.set_meal_times(jsonb) from public, anon;
grant execute on function public.set_meal_times(jsonb) to authenticated;

-- Records (or corrects) the weight of one local date. The client sends its local date;
-- the window allows for time zones ahead of the database clock.
create or replace function public.record_weight(p_weight numeric, p_measured_on date) returns void
language plpgsql security definer set search_path = '' as $$
declare v_student uuid := public.require_linked_student();
begin
  if p_weight is null or p_weight not between 20 and 400 then raise exception 'Invalid body weight'; end if;
  if p_measured_on is null or p_measured_on > current_date + 1 or p_measured_on < current_date - 60 then
    raise exception 'Invalid measurement date';
  end if;
  insert into public.weight_entries(student_id, measured_on, weight_kg) values (v_student, p_measured_on, round(p_weight, 1))
    on conflict (student_id, measured_on) do update set weight_kg = excluded.weight_kg, updated_at = now();
  update public.student_preferences set weight_reminder_snoozed_until = null, updated_at = now()
    where student_id = v_student and weight_reminder_snoozed_until is not null;
end;
$$;
revoke all on function public.record_weight(numeric, date) from public, anon;
grant execute on function public.record_weight(numeric, date) to authenticated;

-- Postpones the weekly weigh-in reminder until a date (at most 14 days ahead).
create or replace function public.snooze_weight_reminder(p_until date) returns void
language plpgsql security definer set search_path = '' as $$
declare v_student uuid := public.require_linked_student();
begin
  if p_until is null or p_until < current_date - 1 or p_until > current_date + 15 then raise exception 'Invalid reminder date'; end if;
  insert into public.student_preferences(student_id, weight_reminder_snoozed_until) values (v_student, p_until)
    on conflict (student_id) do update set weight_reminder_snoozed_until = excluded.weight_reminder_snoozed_until, updated_at = now();
end;
$$;
revoke all on function public.snooze_weight_reminder(date) from public, anon;
grant execute on function public.snooze_weight_reminder(date) to authenticated;

-- 4. Exercise logs are dated with the student's local date. A student ahead of the database
--    clock (e.g. Tehran shortly after midnight while UTC is still on the previous day) must
--    still be able to log "today". Same function as 0006 with a one-day allowance.
create or replace function public.save_exercise_log(
  p_exercise_id uuid, p_performed_on date, p_completed boolean,
  p_sets jsonb default '[]'::jsonb, p_notes text default ''
) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_student uuid := (select auth.uid());
  v_program uuid;
  v_set jsonb;
  v_reps text;
  v_weight numeric;
  v_clean jsonb := '[]'::jsonb;
  v_max numeric;
  v_reps_list text[] := array[]::text[];
begin
  if v_student is null then raise exception 'Not authenticated'; end if;
  if p_performed_on is null or p_performed_on > current_date + 1 or p_performed_on < current_date-365 then raise exception 'Invalid session date'; end if;
  select p.id into v_program from public.programs p join public.workout_exercises w on w.program_id=p.id
    where w.id=p_exercise_id and p.student_id=v_student and p.status='published';
  if v_program is null then raise exception 'Exercise is not in your published program'; end if;
  if p_sets is null or jsonb_typeof(p_sets) <> 'array' or jsonb_array_length(p_sets) > 20 then raise exception 'Invalid sets'; end if;
  if length(coalesce(p_notes,'')) > 2000 then raise exception 'Text too long'; end if;
  for v_set in select value from jsonb_array_elements(p_sets) loop
    if jsonb_typeof(v_set) <> 'object' then raise exception 'Invalid sets'; end if;
    v_reps := btrim(coalesce(v_set->>'reps',''));
    v_weight := nullif(btrim(coalesce(v_set->>'weight_kg','')),'')::numeric;
    if length(v_reps) > 20 then raise exception 'Invalid sets'; end if;
    if v_weight is not null and (v_weight < 0 or v_weight > 1000) then raise exception 'Invalid weight'; end if;
    v_clean := v_clean || jsonb_build_array(jsonb_build_object('reps', v_reps, 'weight_kg', v_weight,
      'done', coalesce((v_set->>'done')::boolean, false)));
    if v_weight is not null then v_max := greatest(coalesce(v_max, v_weight), v_weight); end if;
    if v_reps <> '' then v_reps_list := array_append(v_reps_list, v_reps); end if;
  end loop;
  insert into public.workout_logs(student_id,program_id,exercise_id,performed_on,completed,weight_kg,actual_reps,notes,set_logs,updated_at)
    values (v_student,v_program,p_exercise_id,p_performed_on,coalesce(p_completed,false),v_max,
      array_to_string(v_reps_list,'، '),btrim(coalesce(p_notes,'')),v_clean,now())
    on conflict (student_id,exercise_id,performed_on) do update set
      completed=excluded.completed, weight_kg=excluded.weight_kg, actual_reps=excluded.actual_reps,
      notes=excluded.notes, set_logs=excluded.set_logs, updated_at=now();
end;
$$;
revoke all on function public.save_exercise_log(uuid,date,boolean,jsonb,text) from public, anon;
grant execute on function public.save_exercise_log(uuid,date,boolean,jsonb,text) to authenticated;
