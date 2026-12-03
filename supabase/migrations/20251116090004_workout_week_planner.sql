-- FitFlow v1.1: separate student-managed optional weekly workout calendar.
-- Does not modify the coach-prescribed workout plan or published version.
create table public.weekly_workout_selections (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  program_id uuid not null references public.programs(id) on delete cascade,
  week_start date not null,
  day_of_week smallint not null check(day_of_week between 0 and 6),
  workout_day_index smallint not null check(workout_day_index between 0 and 6),
  created_at timestamptz not null default now(),
  unique(student_id,program_id,week_start,day_of_week),
  unique(student_id,program_id,week_start,workout_day_index)
);
create index weekly_workout_lookup on public.weekly_workout_selections(student_id,program_id,week_start);
alter table public.weekly_workout_selections enable row level security;
grant select on public.weekly_workout_selections to authenticated;
create policy weekly_workout_student_read on public.weekly_workout_selections for select to authenticated using(student_id=(select auth.uid()));
create policy weekly_workout_coach_read on public.weekly_workout_selections for select to authenticated using(
 exists(select 1 from public.programs p where p.id=weekly_workout_selections.program_id and p.coach_id=(select auth.uid()))
);
-- Writes only via verified RPC to prevent arbitrary workout-day assignments or cross-user writes.
create or replace function public.set_weekly_workout_day(
 p_program_id uuid, p_week_start date, p_day_of_week smallint, p_workout_day_index smallint default null
) returns void language plpgsql security definer set search_path = '' as $$
declare v_student uuid := auth.uid();
begin
 if v_student is null then raise exception 'Not authenticated'; end if;
 if p_week_start is null or extract(dow from p_week_start)<>6 then raise exception 'Week must start on Saturday'; end if;
 if p_day_of_week is null or p_day_of_week not between 0 and 6 then raise exception 'Day must be 0..6'; end if;
 if not exists (select 1 from public.programs p where p.id=p_program_id and p.student_id=v_student and p.status='published') then
   raise exception 'Published program not accessible';
 end if;
 perform pg_advisory_xact_lock(hashtext(v_student::text || ':' || p_program_id::text),hashtext(p_week_start::text));
 if p_workout_day_index is not null and (
    p_workout_day_index not between 0 and 6 or not exists(
       select 1 from public.workout_exercises we where we.program_id=p_program_id and we.day_index=p_workout_day_index
    )) then raise exception 'Workout day is not part of your coach plan'; end if;
 delete from public.weekly_workout_selections where student_id=v_student and program_id=p_program_id and week_start=p_week_start and day_of_week=p_day_of_week;
 if p_workout_day_index is not null then
   if exists(select 1 from public.weekly_workout_selections where student_id=v_student and program_id=p_program_id
     and week_start=p_week_start and workout_day_index=p_workout_day_index) then
     raise exception 'This workout is already scheduled in this week';
   end if;
   insert into public.weekly_workout_selections(student_id,program_id,week_start,day_of_week,workout_day_index)
   values(v_student,p_program_id,p_week_start,p_day_of_week,p_workout_day_index);
 end if;
end;
$$;
revoke all on function public.set_weekly_workout_day(uuid,date,smallint,smallint) from public, anon;
grant execute on function public.set_weekly_workout_day(uuid,date,smallint,smallint) to authenticated;
