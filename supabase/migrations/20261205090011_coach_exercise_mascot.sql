-- FitFlow: the coach, not the student, chooses which mascot demonstrates exercises for a student.
-- Apply after 20261205090010. Additive: no table, column or row is removed.

-- 1. One value per student, stored on the coach–student link (one coach per student). NULL means the
--    coach has not chosen yet; the app then uses its documented default, the female mascot
--    (DEFAULT_CHARACTER in lib/exerciseDemo.ts). Never derived from any profile field.
alter table public.coach_students
  add column exercise_mascot text check (exercise_mascot is null or exercise_mascot in ('female','male'));
comment on column public.coach_students.exercise_mascot is
  'Exercise demonstration mascot chosen by the coach (female|male). NULL = not chosen; app default female.';

-- 2. Clients only ever had SELECT on coach_students (memberships_read lets the coach and the student
--    see the row) and no UPDATE grant, so students cannot write this column directly. The coach
--    changes it only through this function, which checks the caller is that student's coach.
create or replace function public.set_student_exercise_mascot(p_student_id uuid, p_mascot text) returns text
language plpgsql security definer set search_path = '' as $$
begin
  if p_mascot is null or p_mascot not in ('female','male') then raise exception 'Mascot must be female or male'; end if;
  update public.coach_students set exercise_mascot = p_mascot
    where student_id = p_student_id and coach_id = (select auth.uid());
  if not found then raise exception 'Only this student''s coach can choose the exercise mascot'; end if;
  return p_mascot;
end;
$$;
revoke all on function public.set_student_exercise_mascot(uuid, text) from public, anon;
grant execute on function public.set_student_exercise_mascot(uuid, text) to authenticated;

-- 3. The student-chosen preference from 0010 is retired: students can no longer write it. The column
--    stays (inert, values untouched) and can be dropped in a later, separately approved migration.
revoke update (demo_character) on public.student_profiles from authenticated;
comment on column public.student_profiles.demo_character is
  'Retired (replaced by coach_students.exercise_mascot); not read or written by the app.';
