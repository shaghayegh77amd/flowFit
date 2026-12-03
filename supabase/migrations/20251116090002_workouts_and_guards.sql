-- Additional v0.1 plan feature: workout library per published program.
create table public.workout_exercises (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.programs(id) on delete cascade,
  day_index smallint not null check(day_index between 0 and 6),
  sort_order integer not null default 0 check(sort_order between 0 and 1000),
  name_fa text not null check(length(btrim(name_fa))>0),
  name_en text not null default '',
  sets smallint not null check(sets between 1 and 20),
  reps text not null check(length(btrim(reps))>0),
  instructions text not null default '',
  video_url text check(video_url is null or video_url ~ '^https://'),
  created_at timestamptz not null default now()
);
create index workout_exercises_program_day_idx on public.workout_exercises(program_id,day_index,sort_order);
alter table public.workout_exercises enable row level security;
revoke all on public.workout_exercises from anon,authenticated;
grant select,insert,delete on public.workout_exercises to authenticated;
create policy workout_exercises_read on public.workout_exercises for select to authenticated using (
  exists(select 1 from public.programs p where p.id=workout_exercises.program_id
    and (p.coach_id=(select auth.uid()) or (p.student_id=(select auth.uid()) and p.status='published')))
);
create policy workout_exercises_insert on public.workout_exercises for insert to authenticated with check (
  exists(select 1 from public.programs p where p.id=workout_exercises.program_id and p.coach_id=(select auth.uid()) and p.status='draft')
);
create policy workout_exercises_delete on public.workout_exercises for delete to authenticated using (
  exists(select 1 from public.programs p where p.id=workout_exercises.program_id and p.coach_id=(select auth.uid()) and p.status='draft')
);

-- Only HTTPS recipe and Instagram links can be persisted.
alter table public.meal_options add constraint meal_options_valid_recipe_url check(recipe_url is null or recipe_url ~ '^https://');
alter table public.meal_options add constraint meal_options_valid_instagram_url check(instagram_url is null or instagram_url ~ '^https://');

-- Supabase functions introduced in migration 0001: now also handle workouts.
create or replace function public.duplicate_program(p_program_id uuid, p_new_title text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_old public.programs%rowtype; v_new_id uuid;
begin
  select * into v_old from public.programs where id=p_program_id and coach_id=(select auth.uid());
  if not found then raise exception 'Program not found'; end if;
  if length(btrim(p_new_title)) < 2 then raise exception 'Title required'; end if;
  insert into public.programs (coach_id,student_id,title,status,copied_from)
    values(v_old.coach_id,v_old.student_id,p_new_title,'draft',v_old.id) returning id into v_new_id;
  insert into public.meal_options(program_id,meal_type,name,portion,instructions,recipe_url,instagram_url)
    select v_new_id,meal_type,name,portion,instructions,recipe_url,instagram_url
    from public.meal_options where program_id=p_program_id;
  insert into public.workout_exercises(program_id,day_index,sort_order,name_fa,name_en,sets,reps,instructions,video_url)
    select v_new_id,day_index,sort_order,name_fa,name_en,sets,reps,instructions,video_url
    from public.workout_exercises where program_id=p_program_id;
  return v_new_id;
end;
$$;

create or replace function public.publish_program(p_program_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists(select 1 from public.programs where id=p_program_id and coach_id=(select auth.uid()) and status='draft')
    then raise exception 'Not a draft owned by you'; end if;
  if not exists(select 1 from public.meal_options where program_id=p_program_id)
    then raise exception 'At least one food option is required'; end if;
  if not exists(select 1 from public.workout_exercises where program_id=p_program_id)
    then raise exception 'At least one workout exercise is required'; end if;
  update public.programs set status='published',published_at=now() where id=p_program_id;
end;
$$;

-- Tighten roles for check-in-only self-reported medical data.
-- Note: coach access is read-only, student is data owner; no public access.
