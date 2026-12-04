-- FitFlow: support importing real programs with provenance and review status.
-- Apply after 20261203090007. Additive: no data is removed or rewritten.

-- 1. Programs: stable import key, source document date and program-level coach notes.
alter table public.programs
  add column external_key text check (external_key is null or external_key ~ '^[a-z0-9][a-z0-9-]{2,79}$'),
  add column source_document_date text check (source_document_date is null or length(source_document_date) <= 40),
  add column coach_notes text not null default '' check (length(coach_notes) <= 8000);
create unique index programs_external_key_uq on public.programs(coach_id, student_id, external_key) where external_key is not null;
grant update (coach_notes) on public.programs to authenticated;  -- draft-only via programs_coach_draft_update

-- 2. Library provenance + review status.
alter table public.coach_exercise_library
  add column external_key text check (external_key is null or length(external_key) <= 120);
create unique index coach_exercise_library_key_uq on public.coach_exercise_library(coach_id, external_key) where external_key is not null;
alter table public.coach_food_library
  add column external_key text check (external_key is null or length(external_key) <= 120),
  add column review_status text not null default 'approved' check (review_status in ('approved','needs_review')),
  add column source_text text not null default '' check (length(source_text) <= 4000);
create unique index coach_food_library_key_uq on public.coach_food_library(coach_id, external_key) where external_key is not null;

-- 3. Exercise rows: cardio category, time/distance rows without a set count, per-side marker,
--    review notes and an optional link to the coach library entry.
alter table public.workout_exercises drop constraint if exists workout_exercises_category_check;
alter table public.workout_exercises add constraint workout_exercises_category_check
  check (category in ('warmup','mobility','main','cardio','cooldown'));
alter table public.coach_exercise_library drop constraint if exists coach_exercise_library_category_check;
alter table public.coach_exercise_library add constraint coach_exercise_library_category_check
  check (category in ('warmup','mobility','main','cardio','cooldown'));
alter table public.workout_exercises alter column sets drop not null;
alter table public.workout_exercises
  add column per_side boolean not null default false,
  add column review_note text not null default '' check (length(review_note) <= 1000),
  add column library_exercise_id uuid references public.coach_exercise_library(id) on delete set null;
grant update (per_side, review_note) on public.workout_exercises to authenticated;

-- 4. Meal options: fasting / bedtime meals, review status, preserved source text, library link.
alter table public.meal_options drop constraint if exists meal_options_meal_type_check;
alter table public.meal_options add constraint meal_options_meal_type_check
  check (meal_type in ('fasting','breakfast','snack1','lunch','snack2','dinner','preworkout','bedtime'));
alter table public.meal_options
  add column review_status text not null default 'approved' check (review_status in ('approved','needs_review')),
  add column review_note text not null default '' check (length(review_note) <= 1000),
  add column source_text text not null default '' check (length(source_text) <= 4000),
  add column library_food_id uuid references public.coach_food_library(id) on delete set null;
grant update (review_status, review_note) on public.meal_options to authenticated;  -- draft-only via existing policy

-- 5. A program with unreviewed food rows cannot be published to a student.
create or replace function public.publish_program(p_program_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists(select 1 from public.programs where id=p_program_id and coach_id=(select auth.uid()) and status='draft')
    then raise exception 'Not a draft owned by you'; end if;
  if not exists(select 1 from public.meal_options where program_id=p_program_id)
    then raise exception 'At least one food option is required'; end if;
  if not exists(select 1 from public.workout_exercises where program_id=p_program_id)
    then raise exception 'At least one workout exercise is required'; end if;
  if exists(select 1 from public.meal_options where program_id=p_program_id and review_status='needs_review')
    then raise exception 'Review pending food options before publishing'; end if;
  update public.programs set status='published', published_at=now() where id=p_program_id;
end;
$$;

-- 6. New versions keep every coach-authored detail (not the import key or source date).
create or replace function public.duplicate_program(p_program_id uuid, p_new_title text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_old public.programs%rowtype; v_new_id uuid;
begin
  select * into v_old from public.programs where id=p_program_id and coach_id=(select auth.uid());
  if not found then raise exception 'Program not found'; end if;
  if length(btrim(p_new_title)) < 2 or length(p_new_title)>120 then raise exception 'Title must be 2..120 characters'; end if;
  insert into public.programs (coach_id,student_id,title,status,copied_from,coach_notes)
    values (v_old.coach_id,v_old.student_id,btrim(p_new_title),'draft',v_old.id,v_old.coach_notes) returning id into v_new_id;
  insert into public.meal_options (program_id,meal_type,name,portion,instructions,recipe_url,instagram_url,max_per_week,
      image_url,ingredients,recipe_steps,review_status,review_note,source_text,library_food_id)
    select v_new_id,meal_type,name,portion,instructions,recipe_url,instagram_url,max_per_week,
      image_url,ingredients,recipe_steps,review_status,review_note,source_text,library_food_id
    from public.meal_options where program_id=p_program_id;
  insert into public.workout_exercises (program_id,day_index,sort_order,name_fa,name_en,sets,reps,instructions,video_url,
      category,rest_seconds,per_side,review_note,library_exercise_id)
    select v_new_id,day_index,sort_order,name_fa,name_en,sets,reps,instructions,video_url,
      category,rest_seconds,per_side,review_note,library_exercise_id
    from public.workout_exercises where program_id=p_program_id;
  insert into public.workout_days (program_id,day_index,title,description)
    select v_new_id,day_index,title,description from public.workout_days where program_id=p_program_id;
  return v_new_id;
end;
$$;
