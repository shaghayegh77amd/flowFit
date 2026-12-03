-- FitFlow v1 pilot extensions. Apply after 0001 and 0002.
-- Private video feedback, permanent training log, reusable catalog, editable drafts,
-- check-in metrics and coach-enforced weekly option limits.

alter table public.meal_options
  add column max_per_week smallint check(max_per_week is null or max_per_week between 1 and 7);
revoke insert, delete on public.meal_options from authenticated;
grant insert, delete on public.meal_options to authenticated;
grant update (meal_type, name, portion, instructions, recipe_url, instagram_url, max_per_week)
  on public.meal_options to authenticated;
create policy meal_option_draft_update on public.meal_options for update to authenticated
using (exists(select 1 from public.programs p where p.id=meal_options.program_id and p.coach_id=(select auth.uid()) and p.status='draft'))
with check (exists(select 1 from public.programs p where p.id=meal_options.program_id and p.coach_id=(select auth.uid()) and p.status='draft'));

alter table public.workout_exercises
  add column category text not null default 'main' check (category in ('warmup','mobility','main','cooldown')),
  add column rest_seconds smallint check(rest_seconds is null or rest_seconds between 0 and 900);
grant update (day_index, sort_order, name_fa, name_en, sets, reps, instructions, video_url, category, rest_seconds)
  on public.workout_exercises to authenticated;
create policy workout_exercises_draft_update on public.workout_exercises for update to authenticated
using (exists(select 1 from public.programs p where p.id=workout_exercises.program_id and p.coach_id=(select auth.uid()) and p.status='draft'))
with check (exists(select 1 from public.programs p where p.id=workout_exercises.program_id and p.coach_id=(select auth.uid()) and p.status='draft'));

-- Existing copied programs now preserve optional columns as well.
create or replace function public.duplicate_program(p_program_id uuid, p_new_title text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_old public.programs%rowtype; v_new_id uuid;
begin
  select * into v_old from public.programs where id=p_program_id and coach_id=(select auth.uid());
  if not found then raise exception 'Program not found'; end if;
  if length(btrim(p_new_title)) < 2 or length(p_new_title)>120 then raise exception 'Title must be 2..120 characters'; end if;
  insert into public.programs (coach_id,student_id,title,status,copied_from)
    values (v_old.coach_id,v_old.student_id,btrim(p_new_title),'draft',v_old.id) returning id into v_new_id;
  insert into public.meal_options (program_id,meal_type,name,portion,instructions,recipe_url,instagram_url,max_per_week)
    select v_new_id,meal_type,name,portion,instructions,recipe_url,instagram_url,max_per_week
    from public.meal_options where program_id=p_program_id;
  insert into public.workout_exercises (program_id,day_index,sort_order,name_fa,name_en,sets,reps,instructions,video_url,category,rest_seconds)
    select v_new_id,day_index,sort_order,name_fa,name_en,sets,reps,instructions,video_url,category,rest_seconds
    from public.workout_exercises where program_id=p_program_id;
  return v_new_id;
end;
$$;

-- A published program can never be edited. To make weekly limits effective even
-- under concurrent requests, force all weekly writes through this one RPC.
revoke insert, update, delete on public.weekly_meal_selections from authenticated;
create or replace function public.set_weekly_meal_choice(
  p_program_id uuid, p_week_start date, p_day_of_week smallint,
  p_meal_type text, p_meal_option_id uuid default null
) returns void language plpgsql security definer set search_path = '' as $$
declare v_student uuid := auth.uid(); v_max smallint; v_count integer;
begin
 if v_student is null then raise exception 'Not authenticated'; end if;
 if p_week_start is null or extract(dow from p_week_start) <> 6 then raise exception 'Week must start Saturday'; end if;
 if p_day_of_week < 0 or p_day_of_week > 6 then raise exception 'Invalid day'; end if;
 if not exists (select 1 from public.programs p where p.id=p_program_id and p.student_id=v_student and p.status='published') then
   raise exception 'Program not available'; end if;
 -- Serialize updates to a student's current week across open browser tabs.
 perform pg_advisory_xact_lock(hashtext(v_student::text || ':' || p_program_id::text), hashtext(p_week_start::text));
 if p_meal_option_id is not null then
   select mo.max_per_week into v_max from public.meal_options mo
   where mo.id=p_meal_option_id and mo.program_id=p_program_id and mo.meal_type=p_meal_type;
   if not found then raise exception 'Not an approved meal option for this meal'; end if;
 end if;
 delete from public.weekly_meal_selections where student_id=v_student and program_id=p_program_id
   and week_start=p_week_start and day_of_week=p_day_of_week and meal_type=p_meal_type;
 if p_meal_option_id is not null then
   if v_max is not null then
     select count(*) into v_count from public.weekly_meal_selections where student_id=v_student
       and program_id=p_program_id and week_start=p_week_start and meal_option_id=p_meal_option_id;
     if v_count >= v_max then raise exception 'Weekly allowance exceeded for this meal'; end if;
   end if;
   insert into public.weekly_meal_selections(student_id,program_id,week_start,day_of_week,meal_type,meal_option_id)
     values(v_student,p_program_id,p_week_start,p_day_of_week,p_meal_type,p_meal_option_id);
 end if;
end;
$$;
revoke all on function public.set_weekly_meal_choice(uuid,date,smallint,text,uuid) from public,anon;
grant execute on function public.set_weekly_meal_choice(uuid,date,smallint,text,uuid) to authenticated;

create table public.coach_food_library (
 id uuid primary key default gen_random_uuid(), coach_id uuid not null references public.profiles(id) on delete cascade,
 name text not null check(length(btrim(name))>1), portion text not null default '', instructions text not null default '',
 recipe_url text check(recipe_url is null or recipe_url ~ '^https://'),
 instagram_url text check(instagram_url is null or instagram_url ~ '^https://'), created_at timestamptz not null default now()
);
create table public.coach_exercise_library (
 id uuid primary key default gen_random_uuid(), coach_id uuid not null references public.profiles(id) on delete cascade,
 name_fa text not null check(length(btrim(name_fa))>1), name_en text not null default '',
 instructions text not null default '', video_url text check(video_url is null or video_url ~ '^https://'),
 category text not null default 'main' check (category in ('warmup','mobility','main','cooldown')),
 created_at timestamptz not null default now()
);
create index coach_food_library_owner on public.coach_food_library(coach_id);
create index coach_exercise_library_owner on public.coach_exercise_library(coach_id);
alter table public.coach_food_library enable row level security;
alter table public.coach_exercise_library enable row level security;
grant select,insert,update,delete on public.coach_food_library, public.coach_exercise_library to authenticated;
create policy own_food_library on public.coach_food_library for all to authenticated
  using(coach_id=(select auth.uid())) with check(coach_id=(select auth.uid()));
create policy own_exercise_library on public.coach_exercise_library for all to authenticated
  using(coach_id=(select auth.uid())) with check(coach_id=(select auth.uid()));

alter table public.check_ins
 add column sleep_hours numeric(3,1) check(sleep_hours is null or sleep_hours between 0 and 24),
 add column weekly_sessions smallint check(weekly_sessions is null or weekly_sessions between 0 and 14),
 add column adherence_score smallint check(adherence_score is null or adherence_score between 1 and 5),
 add column activity_level text not null default '',
 add column energy_score smallint check(energy_score is null or energy_score between 1 and 5);

create table public.workout_logs (
 id uuid primary key default gen_random_uuid(),
 student_id uuid not null references public.profiles(id) on delete cascade,
 program_id uuid not null references public.programs(id) on delete cascade,
 exercise_id uuid not null references public.workout_exercises(id) on delete cascade,
 performed_on date not null default current_date,
 completed boolean not null default false, weight_kg numeric(6,1) check(weight_kg is null or weight_kg between 0 and 1000),
 actual_reps text not null default '', notes text not null default '', updated_at timestamptz not null default now(),
 unique(student_id,exercise_id,performed_on)
);
create index workout_logs_student_idx on public.workout_logs(student_id,performed_on desc);
alter table public.workout_logs enable row level security;
grant select,insert on public.workout_logs to authenticated;
grant update(completed,weight_kg,actual_reps,notes,updated_at) on public.workout_logs to authenticated;
create policy logs_read on public.workout_logs for select to authenticated using (
 student_id=(select auth.uid()) or exists(select 1 from public.coach_students cs where cs.student_id=workout_logs.student_id and cs.coach_id=(select auth.uid()))
);
create policy logs_insert on public.workout_logs for insert to authenticated with check(
 student_id=(select auth.uid()) and exists(select 1 from public.programs p
 join public.workout_exercises e on e.program_id=p.id
 where p.id=workout_logs.program_id and p.student_id=(select auth.uid()) and p.status='published' and e.id=workout_logs.exercise_id)
);
create policy logs_update on public.workout_logs for update to authenticated
 using(student_id=(select auth.uid())) with check(student_id=(select auth.uid()));

create table public.form_checks (
 id uuid primary key default gen_random_uuid(),
 student_id uuid not null references public.profiles(id) on delete cascade,
 coach_id uuid not null references public.profiles(id),
 program_id uuid not null references public.programs(id) on delete cascade,
 exercise_id uuid not null references public.workout_exercises(id),
 storage_path text not null unique,
 student_note text not null default '', coach_feedback text not null default '',
 status text not null default 'pending' check(status in ('pending','reviewed')),
 created_at timestamptz not null default now(), reviewed_at timestamptz
);
create index form_checks_coach_idx on public.form_checks(coach_id,status,created_at desc);
create index form_checks_student_idx on public.form_checks(student_id,created_at desc);
alter table public.form_checks enable row level security;
grant select,insert on public.form_checks to authenticated;
grant update(coach_feedback,status,reviewed_at) on public.form_checks to authenticated;
create policy form_checks_read on public.form_checks for select to authenticated
 using(student_id=(select auth.uid()) or coach_id=(select auth.uid()));
create policy form_checks_insert on public.form_checks for insert to authenticated with check(
 student_id=(select auth.uid()) and status='pending' and coach_feedback='' and reviewed_at is null
 and storage_path like (select auth.uid())::text || '/%'
 and exists(select 1 from public.programs p join public.workout_exercises e on e.program_id=p.id
   where p.id=form_checks.program_id and p.student_id=(select auth.uid()) and p.coach_id=form_checks.coach_id
     and p.status='published' and e.id=form_checks.exercise_id)
);
create policy form_checks_review on public.form_checks for update to authenticated
 using(coach_id=(select auth.uid())) with check(coach_id=(select auth.uid()));

-- Supabase Storage: private bucket. Students upload to their own UID prefix only.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values('exercise-videos','exercise-videos',false,31457280,array['video/mp4','video/webm','video/quicktime'])
 on conflict(id) do nothing;
create policy fitflow_videos_upload on storage.objects for insert to authenticated
 with check (bucket_id='exercise-videos' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy fitflow_videos_read on storage.objects for select to authenticated using (
 bucket_id='exercise-videos' and (
 (storage.foldername(name))[1]=(select auth.uid())::text
 or exists(select 1 from public.form_checks fc where fc.storage_path=storage.objects.name and fc.coach_id=(select auth.uid()))
 ));
create policy fitflow_videos_remove on storage.objects for delete to authenticated using (
 bucket_id='exercise-videos' and (storage.foldername(name))[1]=(select auth.uid())::text
);

-- Controlled upsert without granting users the ability to rewrite identities.
revoke insert,update on public.workout_logs from authenticated;
create or replace function public.save_workout_log(
 p_exercise_id uuid,p_performed_on date,p_completed boolean,
 p_weight_kg numeric default null,p_actual_reps text default '',p_notes text default ''
) returns void language plpgsql security definer set search_path = '' as $$
declare v_student uuid := auth.uid(); v_program uuid;
begin
 if v_student is null then raise exception 'Not authenticated'; end if;
 if p_performed_on is null or p_performed_on > current_date or p_performed_on < current_date-365 then raise exception 'Invalid session date'; end if;
 select p.id into v_program from public.programs p join public.workout_exercises w on w.program_id=p.id
 where w.id=p_exercise_id and p.student_id=v_student and p.status='published';
 if v_program is null then raise exception 'Exercise is not in your published program'; end if;
 if p_weight_kg < 0 or p_weight_kg > 1000 then raise exception 'Invalid weight'; end if;
 if length(p_actual_reps)>200 or length(p_notes)>2000 then raise exception 'Text too long'; end if;
 insert into public.workout_logs(student_id,program_id,exercise_id,performed_on,completed,weight_kg,actual_reps,notes,updated_at)
 values(v_student,v_program,p_exercise_id,p_performed_on,p_completed,p_weight_kg,p_actual_reps,p_notes,now())
 on conflict(student_id,exercise_id,performed_on) do update set
 completed=excluded.completed,weight_kg=excluded.weight_kg,actual_reps=excluded.actual_reps,notes=excluded.notes,updated_at=now();
end;
$$;
revoke all on function public.save_workout_log(uuid,date,boolean,numeric,text,text) from public,anon;
grant execute on function public.save_workout_log(uuid,date,boolean,numeric,text,text) to authenticated;
