-- FitFlow v1.3: save an entire optional meal week atomically.
-- Replaces all choices for one student/program/week. Only the authenticated
-- student may call this, and only options from their published coach plan qualify.
create or replace function public.set_weekly_meal_plan(
  p_program_id uuid,
  p_week_start date,
  p_choices jsonb
) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_student uuid := auth.uid();
  v_row jsonb;
  v_day smallint;
  v_meal text;
  v_option_id uuid;
  v_max smallint;
  v_count integer;
  v_seen text[] := array[]::text[];
begin
  if v_student is null then raise exception 'Not authenticated'; end if;
  if p_week_start is null or extract(dow from p_week_start) <> 6 then raise exception 'Week must start Saturday'; end if;
  if p_choices is null or jsonb_typeof(p_choices) <> 'array' or jsonb_array_length(p_choices) > 84 then
    raise exception 'Invalid weekly choices';
  end if;
  if not exists (select 1 from public.programs p where p.id=p_program_id and p.student_id=v_student and p.status='published') then
    raise exception 'Published program not accessible';
  end if;
  -- Same lock key as the existing per-meal RPC: avoid concurrent limit bypasses.
  perform pg_advisory_xact_lock(hashtext(v_student::text || ':' || p_program_id::text), hashtext(p_week_start::text));
  -- Deleting and inserting are one transaction: any validation failure rolls back.
  delete from public.weekly_meal_selections
    where student_id=v_student and program_id=p_program_id and week_start=p_week_start;
  for v_row in select value from jsonb_array_elements(p_choices) loop
    if jsonb_typeof(v_row) <> 'object' then raise exception 'Invalid meal entry'; end if;
    v_day := (v_row->>'day_of_week')::smallint;
    v_meal := v_row->>'meal_type';
    v_option_id := (v_row->>'meal_option_id')::uuid;
    if v_day is null or v_day not between 0 and 6 or v_meal is null or v_option_id is null then
      raise exception 'Invalid meal entry';
    end if;
    if (v_day::text || '|' || v_meal) = any(v_seen) then raise exception 'Duplicate meal slot'; end if;
    v_seen := array_append(v_seen, v_day::text || '|' || v_meal);
    select mo.max_per_week into v_max from public.meal_options mo
      where mo.id=v_option_id and mo.program_id=p_program_id and mo.meal_type=v_meal;
    if not found then raise exception 'Not an approved meal option for this meal'; end if;
    if v_max is not null then
      select count(*) into v_count from public.weekly_meal_selections
      where student_id=v_student and program_id=p_program_id
        and week_start=p_week_start and meal_option_id=v_option_id;
      if v_count >= v_max then raise exception 'Weekly allowance exceeded for this meal'; end if;
    end if;
    insert into public.weekly_meal_selections(student_id,program_id,week_start,day_of_week,meal_type,meal_option_id)
      values(v_student,p_program_id,p_week_start,v_day,v_meal,v_option_id);
  end loop;
end;
$$;
revoke all on function public.set_weekly_meal_plan(uuid,date,jsonb) from public, anon;
grant execute on function public.set_weekly_meal_plan(uuid,date,jsonb) to authenticated;

-- Same explicit save/edit UX for the optional workout calendar.
create or replace function public.set_weekly_workout_plan(
  p_program_id uuid,
  p_week_start date,
  p_choices jsonb
) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_student uuid := auth.uid();
  v_row jsonb;
  v_day smallint;
  v_session smallint;
  v_seen_days smallint[] := array[]::smallint[];
  v_seen_sessions smallint[] := array[]::smallint[];
begin
  if v_student is null then raise exception 'Not authenticated'; end if;
  if p_week_start is null or extract(dow from p_week_start) <> 6 then raise exception 'Week must start Saturday'; end if;
  if p_choices is null or jsonb_typeof(p_choices)<>'array' or jsonb_array_length(p_choices)>7 then
    raise exception 'Invalid weekly workout choices';
  end if;
  if not exists (select 1 from public.programs p where p.id=p_program_id and p.student_id=v_student and p.status='published') then
    raise exception 'Published program not accessible';
  end if;
  perform pg_advisory_xact_lock(hashtext(v_student::text || ':' || p_program_id::text),hashtext(p_week_start::text));
  delete from public.weekly_workout_selections where student_id=v_student and program_id=p_program_id and week_start=p_week_start;
  for v_row in select value from jsonb_array_elements(p_choices) loop
    if jsonb_typeof(v_row)<>'object' then raise exception 'Invalid workout entry'; end if;
    v_day := (v_row->>'day_of_week')::smallint;
    v_session := (v_row->>'workout_day_index')::smallint;
    if v_day is null or v_day not between 0 and 6 or v_session is null or v_session not between 0 and 6 then
      raise exception 'Invalid workout entry';
    end if;
    if v_day=any(v_seen_days) or v_session=any(v_seen_sessions) then raise exception 'Duplicate workout day'; end if;
    v_seen_days := array_append(v_seen_days,v_day);
    v_seen_sessions := array_append(v_seen_sessions,v_session);
    if not exists(select 1 from public.workout_exercises where program_id=p_program_id and day_index=v_session) then
      raise exception 'Workout day is not approved by coach';
    end if;
    insert into public.weekly_workout_selections(student_id,program_id,week_start,day_of_week,workout_day_index)
      values(v_student,p_program_id,p_week_start,v_day,v_session);
  end loop;
end;
$$;
revoke all on function public.set_weekly_workout_plan(uuid,date,jsonb) from public,anon;
grant execute on function public.set_weekly_workout_plan(uuid,date,jsonb) to authenticated;
