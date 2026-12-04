-- FitFlow: one account can be both a coach and a student. Apply after 20261203090006.
-- Coach access stays tied to profiles.role = 'coach'. Student access now means
-- "linked to a coach in coach_students", so a coach who accepts an invitation
-- (including their own) keeps the coach panel and gains the student panel.

-- A coach may follow a program they write for themselves.
alter table public.coach_students drop constraint if exists coach_students_check;

-- Student capability = has a coach link. SECURITY DEFINER avoids RLS recursion.
create or replace function public.is_linked_student(p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.coach_students where student_id = p_user)
$$;
revoke all on function public.is_linked_student(uuid) from public, anon;
grant execute on function public.is_linked_student(uuid) to authenticated;

create or replace function public.accept_student_invite(p_token uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_invite public.student_invitations%rowtype; v_is_coach boolean;
begin
  if (select auth.uid()) is null then raise exception 'Sign in first'; end if;
  select * into v_invite from public.student_invitations where token = p_token for update;
  if not found or v_invite.accepted_at is not null or v_invite.expires_at <= now()
    then raise exception 'Invalid or expired invitation'; end if;
  if exists (select 1 from public.coach_students where student_id = (select auth.uid()))
    then raise exception 'Account is already linked to a coach'; end if;
  -- An account that has acted as a coach keeps coach access; a fresh sign-up becomes student-only.
  select exists(select 1 from public.student_invitations where coach_id = (select auth.uid()))
      or exists(select 1 from public.coach_students where coach_id = (select auth.uid()))
      or exists(select 1 from public.programs where coach_id = (select auth.uid()))
    into v_is_coach;
  if not v_is_coach then update public.profiles set role = 'student' where id = (select auth.uid()); end if;
  insert into public.coach_students (coach_id, student_id) values (v_invite.coach_id, (select auth.uid()));
  update public.student_invitations set accepted_by = (select auth.uid()), accepted_at = now() where token = p_token;
end;
$$;

-- Student-side writes check the coach link instead of the role column.
drop policy if exists student_profile_insert on public.student_profiles;
create policy student_profile_insert on public.student_profiles for insert to authenticated with check (
  student_id = (select auth.uid()) and public.is_linked_student((select auth.uid()))
);

create or replace function public.complete_student_onboarding() returns void
language plpgsql security definer set search_path = '' as $$
declare v public.student_profiles%rowtype;
begin
  if (select auth.uid()) is null then raise exception 'Not authenticated'; end if;
  if not public.is_linked_student((select auth.uid())) then raise exception 'Only students can complete onboarding'; end if;
  if not exists(select 1 from public.profiles where id=(select auth.uid()) and length(btrim(full_name)) >= 2)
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

-- submit_monthly_check_in: same body as 20261203090006 except the capability check.
do $$
declare v_def text;
begin
  select pg_get_functiondef('public.submit_monthly_check_in(jsonb)'::regprocedure) into v_def;
  v_def := replace(v_def,
    'if not exists(select 1 from public.profiles where id=v_student and role=''student'') then raise exception ''Only students can check in''; end if;',
    'if not public.is_linked_student(v_student) then raise exception ''Only students can check in''; end if;');
  if position('is_linked_student' in v_def) = 0 then raise exception 'submit_monthly_check_in body changed; update this migration'; end if;
  execute v_def;
end $$;
