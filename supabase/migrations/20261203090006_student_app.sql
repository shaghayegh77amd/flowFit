-- FitFlow v2 Student App. Apply after 20251116090001..20251116090005.
-- Adds program periods, coach-named workout days, richer food details,
-- resumable onboarding, structured monthly check-ins with a change summary,
-- per-set workout logs and a token-scoped invitation preview.
-- Additive only: no table, column or row from earlier migrations is removed.

-- 1. Program period (coach-owned, editable only while the version is a draft).
alter table public.programs
  add column starts_on date,
  add column ends_on date,
  add constraint programs_valid_period check (starts_on is null or ends_on is null or ends_on >= starts_on);
grant update (starts_on, ends_on) on public.programs to authenticated;
create policy programs_coach_draft_update on public.programs for update to authenticated
  using (coach_id=(select auth.uid()) and status='draft')
  with check (coach_id=(select auth.uid()) and status='draft');

-- 2. Coach-defined workout day titles. Students only read published versions.
create table public.workout_days (
  program_id uuid not null references public.programs(id) on delete cascade,
  day_index smallint not null check (day_index between 0 and 6),
  title text not null default '' check (length(title) <= 80),
  description text not null default '' check (length(description) <= 600),
  primary key (program_id, day_index)
);
alter table public.workout_days enable row level security;
revoke all on public.workout_days from anon, authenticated;
grant select on public.workout_days to authenticated;
create policy workout_days_read on public.workout_days for select to authenticated using (
  exists(select 1 from public.programs p where p.id=workout_days.program_id
    and (p.coach_id=(select auth.uid()) or (p.student_id=(select auth.uid()) and p.status='published')))
);

create or replace function public.set_workout_day_details(
  p_program_id uuid, p_day_index smallint, p_title text, p_description text default ''
) returns void language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then raise exception 'Not authenticated'; end if;
  if not exists(select 1 from public.programs where id=p_program_id and coach_id=(select auth.uid()) and status='draft')
    then raise exception 'Not a draft owned by you'; end if;
  if p_day_index is null or p_day_index not between 0 and 6 then raise exception 'Day must be 0..6'; end if;
  if length(coalesce(p_title,'')) > 80 or length(coalesce(p_description,'')) > 600 then raise exception 'Text too long'; end if;
  insert into public.workout_days(program_id, day_index, title, description)
    values (p_program_id, p_day_index, btrim(coalesce(p_title,'')), btrim(coalesce(p_description,'')))
    on conflict (program_id, day_index) do update set title=excluded.title, description=excluded.description;
end;
$$;
revoke all on function public.set_workout_day_details(uuid,smallint,text,text) from public, anon;
grant execute on function public.set_workout_day_details(uuid,smallint,text,text) to authenticated;

-- 3. Food details shown to students. Coach writes them like other draft columns.
alter table public.meal_options
  add column image_url text check (image_url is null or image_url ~ '^https://'),
  add column ingredients text not null default '' check (length(ingredients) <= 2000),
  add column recipe_steps text not null default '' check (length(recipe_steps) <= 4000);
grant update (image_url, ingredients, recipe_steps) on public.meal_options to authenticated;

-- New versions keep every coach-authored detail, but not the previous period.
create or replace function public.duplicate_program(p_program_id uuid, p_new_title text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_old public.programs%rowtype; v_new_id uuid;
begin
  select * into v_old from public.programs where id=p_program_id and coach_id=(select auth.uid());
  if not found then raise exception 'Program not found'; end if;
  if length(btrim(p_new_title)) < 2 or length(p_new_title)>120 then raise exception 'Title must be 2..120 characters'; end if;
  insert into public.programs (coach_id,student_id,title,status,copied_from)
    values (v_old.coach_id,v_old.student_id,btrim(p_new_title),'draft',v_old.id) returning id into v_new_id;
  insert into public.meal_options (program_id,meal_type,name,portion,instructions,recipe_url,instagram_url,max_per_week,image_url,ingredients,recipe_steps)
    select v_new_id,meal_type,name,portion,instructions,recipe_url,instagram_url,max_per_week,image_url,ingredients,recipe_steps
    from public.meal_options where program_id=p_program_id;
  insert into public.workout_exercises (program_id,day_index,sort_order,name_fa,name_en,sets,reps,instructions,video_url,category,rest_seconds)
    select v_new_id,day_index,sort_order,name_fa,name_en,sets,reps,instructions,video_url,category,rest_seconds
    from public.workout_exercises where program_id=p_program_id;
  insert into public.workout_days (program_id,day_index,title,description)
    select v_new_id,day_index,title,description from public.workout_days where program_id=p_program_id;
  return v_new_id;
end;
$$;

-- 4. Resumable onboarding. Completion is only granted by the validating RPC.
alter table public.student_profiles
  add column food_restrictions text not null default '' check (length(food_restrictions) <= 2000),
  add column sleep_notes text not null default '' check (length(sleep_notes) <= 1000),
  add column dietary_habits text not null default '' check (length(dietary_habits) <= 2000),
  add column onboarding_step smallint not null default 0 check (onboarding_step between 0 and 10),
  add column onboarding_completed_at timestamptz;
revoke insert on public.student_profiles from authenticated;
grant insert (student_id, age, height_cm, weight_kg, goal, training_experience, weekly_sessions,
  training_location, equipment, injuries, meals_per_day, allergies, occupation, activity_level,
  sleep_hours, medications, notes, food_restrictions, sleep_notes, dietary_habits, onboarding_step, updated_at)
  on public.student_profiles to authenticated;
grant update (food_restrictions, sleep_notes, dietary_habits, onboarding_step) on public.student_profiles to authenticated;

-- Profiles saved through the previous single-page questionnaire count as complete.
update public.student_profiles set onboarding_completed_at = updated_at
  where onboarding_completed_at is null and age is not null and height_cm is not null
    and weight_kg is not null and btrim(goal) <> '';

create or replace function public.complete_student_onboarding() returns void
language plpgsql security definer set search_path = '' as $$
declare v public.student_profiles%rowtype;
begin
  if (select auth.uid()) is null then raise exception 'Not authenticated'; end if;
  if not exists(select 1 from public.profiles where id=(select auth.uid()) and role='student' and length(btrim(full_name)) >= 2)
    then raise exception 'Full name required'; end if;
  select * into v from public.student_profiles where student_id=(select auth.uid()) for update;
  if not found then raise exception 'Onboarding answers not found'; end if;
  if v.age is null or v.height_cm is null or v.weight_kg is null or btrim(v.goal)='' or btrim(v.training_location)=''
    or v.weekly_sessions is null or v.meals_per_day is null or btrim(v.activity_level)=''
    then raise exception 'Onboarding is incomplete'; end if;
  update public.student_profiles set onboarding_completed_at=coalesce(onboarding_completed_at, now()), updated_at=now()
    where student_id=(select auth.uid());
end;
$$;
revoke all on function public.complete_student_onboarding() from public, anon;
grant execute on function public.complete_student_onboarding() to authenticated;

-- 5. Monthly check-ins: a historical snapshot plus a server-computed change summary.
alter table public.check_ins
  add column program_id uuid references public.programs(id) on delete set null,
  add column goal text,
  add column training_location text,
  add column injuries text,
  add column allergies text,
  add column food_restrictions text,
  add column medications text,
  add column dietary_habits text,
  add column sleep_notes text,
  add column changes jsonb not null default '{}'::jsonb check (jsonb_typeof(changes)='object');
-- Writes go through submit_monthly_check_in so the snapshot and profile never diverge.
revoke insert on public.check_ins from authenticated;

create or replace function public.submit_monthly_check_in(p_answers jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_student uuid := (select auth.uid());
  v_old public.student_profiles%rowtype;
  v_new public.student_profiles%rowtype;
  v_changes jsonb := '{}'::jsonb;
  v_field text;
  v_limits text[] := array[]::text[];
  v_program uuid;
  v_id uuid;
  v_weight numeric;
  v_last_weight numeric;
begin
  if v_student is null then raise exception 'Not authenticated'; end if;
  if p_answers is null or jsonb_typeof(p_answers) <> 'object' then raise exception 'Invalid check-in'; end if;
  if not exists(select 1 from public.profiles where id=v_student and role='student') then raise exception 'Only students can check in'; end if;
  select * into v_old from public.student_profiles where student_id=v_student for update;
  if not found or v_old.onboarding_completed_at is null then raise exception 'Complete onboarding first'; end if;

  v_weight := nullif(btrim(p_answers->>'weight_kg'),'')::numeric;
  if v_weight is null or v_weight not between 20 and 400 then raise exception 'Current weight is required'; end if;

  v_new := v_old;
  v_new.weight_kg := v_weight;
  if p_answers ? 'goal' then v_new.goal := btrim(p_answers->>'goal'); end if;
  if p_answers ? 'training_location' then v_new.training_location := btrim(p_answers->>'training_location'); end if;
  if p_answers ? 'weekly_sessions' then v_new.weekly_sessions := nullif(btrim(p_answers->>'weekly_sessions'),'')::smallint; end if;
  if p_answers ? 'injuries' then v_new.injuries := btrim(p_answers->>'injuries'); end if;
  if p_answers ? 'allergies' then v_new.allergies := btrim(p_answers->>'allergies'); end if;
  if p_answers ? 'food_restrictions' then v_new.food_restrictions := btrim(p_answers->>'food_restrictions'); end if;
  if p_answers ? 'medications' then v_new.medications := btrim(p_answers->>'medications'); end if;
  if p_answers ? 'sleep_hours' then v_new.sleep_hours := nullif(btrim(p_answers->>'sleep_hours'),'')::numeric; end if;
  if p_answers ? 'sleep_notes' then v_new.sleep_notes := btrim(p_answers->>'sleep_notes'); end if;
  if p_answers ? 'activity_level' then v_new.activity_level := btrim(p_answers->>'activity_level'); end if;
  if p_answers ? 'dietary_habits' then v_new.dietary_habits := btrim(p_answers->>'dietary_habits'); end if;
  if length(coalesce(p_answers->>'notes','')) > 2000 then raise exception 'Text too long'; end if;
  if length(v_new.goal) > 300 or length(v_new.injuries) > 2000 or length(v_new.allergies) > 2000
    or length(v_new.medications) > 2000 then raise exception 'Text too long'; end if;

  -- Compare with the persistent profile, which always holds the latest answers.
  foreach v_field in array array['goal','training_location','weekly_sessions','injuries','allergies',
    'food_restrictions','medications','sleep_hours','sleep_notes','activity_level','dietary_habits'] loop
    if (to_jsonb(v_old)->v_field) is distinct from (to_jsonb(v_new)->v_field) then
      v_changes := v_changes || jsonb_build_object(v_field, jsonb_build_object('from', to_jsonb(v_old)->v_field, 'to', to_jsonb(v_new)->v_field));
      if v_field in ('injuries','allergies','food_restrictions','medications') then v_limits := array_append(v_limits, v_field); end if;
    end if;
  end loop;
  select c.weight_kg into v_last_weight from public.check_ins c
    where c.student_id=v_student and c.weight_kg is not null order by c.created_at desc limit 1;
  v_last_weight := coalesce(v_last_weight, v_old.weight_kg);
  if v_last_weight is distinct from v_weight then
    v_changes := v_changes || jsonb_build_object('weight_kg', jsonb_build_object('from', v_last_weight, 'to', v_weight));
  end if;

  select p.id into v_program from public.programs p
    where p.student_id=v_student and p.status='published' order by p.published_at desc nulls last limit 1;

  insert into public.check_ins(student_id, program_id, weight_kg, goal_changed, goal_note, limits_changed, limits_note, notes,
    sleep_hours, weekly_sessions, adherence_score, activity_level, energy_score,
    goal, training_location, injuries, allergies, food_restrictions, medications, dietary_habits, sleep_notes, changes)
  values (v_student, v_program, v_weight, v_changes ? 'goal', case when v_changes ? 'goal' then v_new.goal else '' end,
    cardinality(v_limits) > 0,
    case when cardinality(v_limits) > 0 then concat_ws(' | ',
      case when 'injuries' = any(v_limits) then 'آسیب/محدودیت: ' || coalesce(nullif(v_new.injuries,''),'ندارد') end,
      case when 'allergies' = any(v_limits) then 'حساسیت: ' || coalesce(nullif(v_new.allergies,''),'ندارد') end,
      case when 'food_restrictions' = any(v_limits) then 'محدودیت غذایی: ' || coalesce(nullif(v_new.food_restrictions,''),'ندارد') end,
      case when 'medications' = any(v_limits) then 'دارو: ' || coalesce(nullif(v_new.medications,''),'ندارد') end) else '' end,
    btrim(coalesce(p_answers->>'notes','')),
    v_new.sleep_hours, v_new.weekly_sessions,
    nullif(btrim(p_answers->>'adherence_score'),'')::smallint, v_new.activity_level,
    nullif(btrim(p_answers->>'energy_score'),'')::smallint,
    v_new.goal, v_new.training_location, v_new.injuries, v_new.allergies, v_new.food_restrictions, v_new.medications,
    v_new.dietary_habits, v_new.sleep_notes, v_changes)
  returning id into v_id;

  update public.student_profiles set weight_kg=v_new.weight_kg, goal=v_new.goal, training_location=v_new.training_location,
    weekly_sessions=v_new.weekly_sessions, injuries=v_new.injuries, allergies=v_new.allergies,
    food_restrictions=v_new.food_restrictions, medications=v_new.medications, sleep_hours=v_new.sleep_hours,
    sleep_notes=v_new.sleep_notes, activity_level=v_new.activity_level, dietary_habits=v_new.dietary_habits, updated_at=now()
    where student_id=v_student;
  return v_id;
end;
$$;
revoke all on function public.submit_monthly_check_in(jsonb) from public, anon;
grant execute on function public.submit_monthly_check_in(jsonb) to authenticated;

-- 6. Per-set workout logs. Legacy weight_kg / actual_reps stay filled for coach views.
alter table public.workout_logs
  add column set_logs jsonb not null default '[]'::jsonb
  check (jsonb_typeof(set_logs)='array' and jsonb_array_length(set_logs) <= 20);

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
  if p_performed_on is null or p_performed_on > current_date or p_performed_on < current_date-365 then raise exception 'Invalid session date'; end if;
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

-- 7. Invitation preview. Possession of the unguessable token is the authorization.
create or replace function public.get_invite_summary(p_token uuid)
returns table(coach_name text, invite_status text)
language plpgsql stable security definer set search_path = '' as $$
begin
  return query
    select coalesce(nullif(btrim(p.full_name),''), 'مربی FitFlow'),
      case when i.accepted_by is not null and i.accepted_by = (select auth.uid()) then 'accepted_by_you'
           when i.accepted_at is not null then 'used'
           when i.expires_at <= now() then 'expired'
           else 'valid' end
    from public.student_invitations i join public.profiles p on p.id=i.coach_id
    where i.token=p_token;
end;
$$;
revoke all on function public.get_invite_summary(uuid) from public;
grant execute on function public.get_invite_summary(uuid) to anon, authenticated;
