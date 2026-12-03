-- FitFlow foundation. Apply in a new Supabase project.
-- Accounts and secrets remain in Supabase Auth; only app profiles live here.
create extension if not exists pgcrypto;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  role text not null default 'coach' check (role in ('coach', 'student')),
  created_at timestamptz not null default now()
);

create table public.coach_students (
  coach_id uuid not null references public.profiles(id) on delete cascade,
  student_id uuid primary key references public.profiles(id) on delete cascade,
  assigned_at timestamptz not null default now(),
  check (coach_id <> student_id)
);
create index coach_students_coach_idx on public.coach_students(coach_id);

create table public.student_invitations (
  token uuid primary key default gen_random_uuid(),
  coach_id uuid not null references public.profiles(id) on delete cascade,
  expires_at timestamptz not null default (now() + interval '7 days'),
  accepted_by uuid references public.profiles(id),
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);
create index student_invitations_coach_idx on public.student_invitations(coach_id);

create table public.student_profiles (
  student_id uuid primary key references public.profiles(id) on delete cascade,
  age smallint check (age between 18 and 110),
  height_cm numeric(5,1) check (height_cm between 70 and 250),
  weight_kg numeric(5,1) check (weight_kg between 20 and 400),
  goal text not null default '',
  training_experience text not null default '',
  weekly_sessions smallint check (weekly_sessions between 0 and 14),
  training_location text not null default '',
  equipment text not null default '',
  injuries text not null default '',
  meals_per_day smallint check (meals_per_day between 1 and 12),
  allergies text not null default '',
  occupation text not null default '',
  activity_level text not null default '',
  sleep_hours numeric(3,1) check (sleep_hours between 0 and 24),
  medications text not null default '',
  notes text not null default '',
  updated_at timestamptz not null default now()
);

create table public.check_ins (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  weight_kg numeric(5,1) check (weight_kg between 20 and 400),
  goal_changed boolean not null default false,
  goal_note text not null default '',
  limits_changed boolean not null default false,
  limits_note text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now()
);
create index check_ins_student_created_idx on public.check_ins(student_id, created_at desc);

create table public.programs (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid not null references public.profiles(id),
  student_id uuid not null references public.profiles(id),
  title text not null,
  status text not null default 'draft' check (status in ('draft', 'published')),
  copied_from uuid references public.programs(id),
  created_at timestamptz not null default now(),
  published_at timestamptz
);
create index programs_student_idx on public.programs(student_id, created_at desc);

create table public.meal_options (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.programs(id) on delete cascade,
  meal_type text not null check (meal_type in ('breakfast','snack1','lunch','snack2','dinner','preworkout')),
  name text not null,
  portion text not null default '',
  instructions text not null default '',
  recipe_url text,
  instagram_url text,
  created_at timestamptz not null default now()
);
create index meal_options_program_idx on public.meal_options(program_id, meal_type);

create table public.weekly_meal_selections (
  student_id uuid not null references public.profiles(id) on delete cascade,
  program_id uuid not null references public.programs(id) on delete cascade,
  week_start date not null,
  day_of_week smallint not null check (day_of_week between 0 and 6),
  meal_type text not null,
  meal_option_id uuid not null references public.meal_options(id),
  updated_at timestamptz not null default now(),
  primary key (student_id, program_id, week_start, day_of_week, meal_type)
);

-- A coach-created account is the default. An invited account becomes a student
-- atomically through accept_student_invite(). Never trust user_metadata for role.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name, role)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''), 'coach');
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

-- Restrict direct column writes. Role / membership cannot be changed from client.
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (full_name) on public.profiles to authenticated;

revoke all on public.coach_students from anon, authenticated;
grant select on public.coach_students to authenticated;
revoke all on public.student_invitations from anon, authenticated;
grant select on public.student_invitations to authenticated;

revoke all on public.student_profiles from anon, authenticated;
grant select, insert on public.student_profiles to authenticated;
grant update (age, height_cm, weight_kg, goal, training_experience,
  weekly_sessions, training_location, equipment, injuries, meals_per_day,
  allergies, occupation, activity_level, sleep_hours, medications, notes, updated_at)
  on public.student_profiles to authenticated;

revoke all on public.check_ins from anon, authenticated;
grant select, insert on public.check_ins to authenticated;

revoke all on public.programs from anon, authenticated;
grant select, insert on public.programs to authenticated;

revoke all on public.meal_options from anon, authenticated;
grant select, insert, delete on public.meal_options to authenticated;

revoke all on public.weekly_meal_selections from anon, authenticated;
grant select, insert, delete on public.weekly_meal_selections to authenticated;
grant update (meal_option_id, updated_at) on public.weekly_meal_selections to authenticated;

alter table public.profiles enable row level security;
alter table public.coach_students enable row level security;
alter table public.student_invitations enable row level security;
alter table public.student_profiles enable row level security;
alter table public.check_ins enable row level security;
alter table public.programs enable row level security;
alter table public.meal_options enable row level security;
alter table public.weekly_meal_selections enable row level security;

create policy profiles_read on public.profiles for select to authenticated using (
  id = (select auth.uid()) or exists (
    select 1 from public.coach_students cs
    where cs.student_id = profiles.id and cs.coach_id = (select auth.uid())
  ) or exists (
    select 1 from public.coach_students cs
    where cs.coach_id = profiles.id and cs.student_id = (select auth.uid())
  )
);
create policy profiles_own_name on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy memberships_read on public.coach_students for select to authenticated using (
  coach_id = (select auth.uid()) or student_id = (select auth.uid())
);
create policy invitations_coach_read on public.student_invitations for select to authenticated using (
  coach_id = (select auth.uid())
);

create policy student_profile_read on public.student_profiles for select to authenticated using (
  student_id = (select auth.uid()) or exists (
    select 1 from public.coach_students cs
    where cs.student_id = student_profiles.student_id and cs.coach_id = (select auth.uid())
  )
);
create policy student_profile_insert on public.student_profiles for insert to authenticated with check (
  student_id = (select auth.uid()) and exists (
    select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'student'
  )
);
create policy student_profile_update on public.student_profiles for update to authenticated
  using (student_id = (select auth.uid())) with check (student_id = (select auth.uid()));

create policy check_ins_read on public.check_ins for select to authenticated using (
  student_id = (select auth.uid()) or exists (
    select 1 from public.coach_students cs
    where cs.student_id = check_ins.student_id and cs.coach_id = (select auth.uid())
  )
);
create policy check_ins_student_insert on public.check_ins for insert to authenticated with check (
  student_id = (select auth.uid()) and exists (
    select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'student'
  )
);

create policy programs_read on public.programs for select to authenticated using (
  coach_id = (select auth.uid()) or (student_id = (select auth.uid()) and status = 'published')
);
create policy programs_coach_insert on public.programs for insert to authenticated with check (
  coach_id = (select auth.uid()) and status = 'draft' and copied_from is null
  and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'coach')
  and exists (select 1 from public.coach_students cs where cs.coach_id = (select auth.uid()) and cs.student_id = programs.student_id)
);

create policy meal_options_read on public.meal_options for select to authenticated using (
  exists (select 1 from public.programs p where p.id = meal_options.program_id
    and (p.coach_id = (select auth.uid()) or (p.student_id = (select auth.uid()) and p.status = 'published')))
);
create policy meal_options_coach_insert on public.meal_options for insert to authenticated with check (
  exists (select 1 from public.programs p where p.id = meal_options.program_id
    and p.coach_id = (select auth.uid()) and p.status = 'draft')
);
create policy meal_options_coach_delete on public.meal_options for delete to authenticated using (
  exists (select 1 from public.programs p where p.id = meal_options.program_id
    and p.coach_id = (select auth.uid()) and p.status = 'draft')
);

create policy weekly_student_read on public.weekly_meal_selections for select to authenticated using (
  student_id = (select auth.uid())
);
create policy weekly_student_insert on public.weekly_meal_selections for insert to authenticated with check (
  student_id = (select auth.uid()) and exists (
    select 1 from public.programs p join public.meal_options mo on mo.program_id = p.id
    where p.id = weekly_meal_selections.program_id
      and p.student_id = (select auth.uid()) and p.status = 'published'
      and mo.id = weekly_meal_selections.meal_option_id
      and mo.meal_type = weekly_meal_selections.meal_type
  )
);
create policy weekly_student_update on public.weekly_meal_selections for update to authenticated
  using (student_id = (select auth.uid()))
  with check (student_id = (select auth.uid()) and exists (
    select 1 from public.programs p join public.meal_options mo on mo.program_id = p.id
    where p.id = weekly_meal_selections.program_id
      and p.student_id = (select auth.uid()) and p.status = 'published'
      and mo.id = weekly_meal_selections.meal_option_id
      and mo.meal_type = weekly_meal_selections.meal_type
  ));
create policy weekly_student_delete on public.weekly_meal_selections for delete to authenticated
  using (student_id = (select auth.uid()));

-- SECURITY DEFINER only for narrow, audited operations. Search path pinned.
create function public.create_student_invite() returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_token uuid;
begin
  if (select auth.uid()) is null or not exists (
    select 1 from public.profiles where id = (select auth.uid()) and role = 'coach'
  ) then raise exception 'Only coaches can invite students'; end if;
  insert into public.student_invitations (coach_id) values ((select auth.uid())) returning token into v_token;
  return v_token;
end;
$$;

create function public.accept_student_invite(p_token uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_invite public.student_invitations%rowtype;
begin
  if (select auth.uid()) is null then raise exception 'Sign in first'; end if;
  select * into v_invite from public.student_invitations where token = p_token for update;
  if not found or v_invite.accepted_at is not null or v_invite.expires_at <= now()
    then raise exception 'Invalid or expired invitation'; end if;
  if exists (select 1 from public.coach_students where student_id = (select auth.uid()) or coach_id = (select auth.uid()))
    or exists (select 1 from public.programs where coach_id = (select auth.uid()))
    then raise exception 'Account is already linked or operating as a coach'; end if;
  update public.profiles set role = 'student' where id = (select auth.uid());
  insert into public.coach_students (coach_id, student_id) values (v_invite.coach_id, (select auth.uid()));
  update public.student_invitations set accepted_by = (select auth.uid()), accepted_at = now() where token = p_token;
end;
$$;

create function public.publish_program(p_program_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.programs where id = p_program_id and coach_id = (select auth.uid()) and status = 'draft')
    then raise exception 'Not a draft owned by you'; end if;
  if not exists (select 1 from public.meal_options where program_id = p_program_id)
    then raise exception 'At least one food option is required'; end if;
  update public.programs set status = 'published', published_at = now() where id = p_program_id;
end;
$$;

create function public.duplicate_program(p_program_id uuid, p_new_title text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_old public.programs%rowtype; v_new_id uuid;
begin
  select * into v_old from public.programs where id = p_program_id and coach_id = (select auth.uid());
  if not found then raise exception 'Program not found'; end if;
  if length(btrim(p_new_title)) < 2 then raise exception 'Title required'; end if;
  insert into public.programs (coach_id, student_id, title, status, copied_from)
    values (v_old.coach_id, v_old.student_id, p_new_title, 'draft', v_old.id) returning id into v_new_id;
  insert into public.meal_options (program_id, meal_type, name, portion, instructions, recipe_url, instagram_url)
    select v_new_id, meal_type, name, portion, instructions, recipe_url, instagram_url
    from public.meal_options where program_id = p_program_id;
  return v_new_id;
end;
$$;

revoke all on function public.create_student_invite() from public, anon;
revoke all on function public.accept_student_invite(uuid) from public, anon;
revoke all on function public.publish_program(uuid) from public, anon;
revoke all on function public.duplicate_program(uuid, text) from public, anon;
grant execute on function public.create_student_invite() to authenticated;
grant execute on function public.accept_student_invite(uuid) to authenticated;
grant execute on function public.publish_program(uuid) to authenticated;
grant execute on function public.duplicate_program(uuid, text) to authenticated;
