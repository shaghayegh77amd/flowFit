-- FitFlow: editable coach libraries, and removal of the food review gate.
-- Apply after 20261203090008. Additive: no table, column or row is removed or rewritten.

-- 1. Richer coach-owned library entries. Program rows keep their own copied values, so
--    editing a library entry never changes a draft or published program.
alter table public.coach_food_library
  add column description text not null default '' check (length(description) <= 1000),
  add column ingredients text not null default '' check (length(ingredients) <= 2000),
  add column image_url text check (image_url is null or image_url ~ '^https://'),
  add column meal_type text check (meal_type is null or meal_type in ('fasting','breakfast','snack1','lunch','snack2','dinner','preworkout','bedtime')),
  add column updated_at timestamptz not null default now();
-- Length limits apply to new writes; NOT VALID leaves any longer legacy row untouched.
alter table public.coach_food_library
  add constraint coach_food_library_name_len check (length(name) <= 120) not valid,
  add constraint coach_food_library_portion_len check (length(portion) <= 300) not valid,
  add constraint coach_food_library_instructions_len check (length(instructions) <= 4000) not valid;

alter table public.coach_exercise_library
  add column description text not null default '' check (length(description) <= 1000),
  add column muscle text not null default '' check (length(muscle) <= 120),
  add column equipment text not null default '' check (length(equipment) <= 120),
  add column image_url text check (image_url is null or image_url ~ '^https://'),
  add column updated_at timestamptz not null default now();
alter table public.coach_exercise_library
  add constraint coach_exercise_library_name_len check (length(name_fa) <= 120 and length(name_en) <= 120) not valid,
  add constraint coach_exercise_library_instructions_len check (length(instructions) <= 4000) not valid;
-- Ownership is unchanged: the existing own_*_library policies limit every read and write
-- to rows where coach_id = auth.uid(). The FitFlow starter catalog ships with the app and
-- is never stored here, so coaches edit a copy of it, not a shared original.

-- 2. The food review workflow is retired. review_status / review_note stay as inert columns
--    (existing values preserved) but no longer block publishing.
create or replace function public.publish_program(p_program_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists(select 1 from public.programs where id=p_program_id and coach_id=(select auth.uid()) and status='draft')
    then raise exception 'Not a draft owned by you'; end if;
  if not exists(select 1 from public.meal_options where program_id=p_program_id)
    then raise exception 'At least one food option is required'; end if;
  if not exists(select 1 from public.workout_exercises where program_id=p_program_id)
    then raise exception 'At least one workout exercise is required'; end if;
  update public.programs set status='published', published_at=now() where id=p_program_id;
end;
$$;
