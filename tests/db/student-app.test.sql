-- RLS / RPC behaviour of the student app, run as simulated Supabase users.
\set ON_ERROR_STOP 1
set client_min_messages = warning;

create schema tests;
grant usage on schema tests to anon, authenticated;
create function tests.login(p uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', coalesce(p::text, ''), false);
  perform set_config('role', case when p is null then 'anon' else 'authenticated' end, false);
end $$;
create function tests.ok(cond boolean, msg text) returns void language plpgsql as $$
begin if cond is not true then raise exception 'FAIL: %', msg; end if; end $$;
create function tests.expect_error(p_sql text, p_pattern text) returns void language plpgsql as $$
begin
  begin execute p_sql;
  exception when others then
    if sqlerrm !~* p_pattern then raise exception 'FAIL: expected error ~ "%", got "%" for: %', p_pattern, sqlerrm, p_sql; end if;
    return;
  end;
  raise exception 'FAIL: expected error ~ "%" but succeeded: %', p_pattern, p_sql;
end $$;
grant execute on all functions in schema tests to anon, authenticated;

-- Fixed identities: coach, student, other student, other coach.
insert into auth.users(id, email, raw_user_meta_data) values
 ('00000000-0000-0000-0000-00000000000c', 'coach@test', '{"full_name":"مربی تست"}'),
 ('00000000-0000-0000-0000-00000000000a', 'student@test', '{"full_name":"شاگرد"}'),
 ('00000000-0000-0000-0000-00000000000b', 'other@test', '{"full_name":"شاگرد دیگر"}'),
 ('00000000-0000-0000-0000-00000000000d', 'coach2@test', '{"full_name":"مربی دوم"}');
create table tests.ctx (k text primary key, v text);
grant all on tests.ctx to anon, authenticated;

-- 1. Invitation preview and acceptance -------------------------------------
select tests.login('00000000-0000-0000-0000-00000000000c');
insert into tests.ctx values ('invite_a', public.create_student_invite()::text), ('invite_b', public.create_student_invite()::text);
select tests.login(null);
select tests.ok((select invite_status from public.get_invite_summary((select v::uuid from tests.ctx where k='invite_a'))) = 'valid', 'anon sees valid invite');
select tests.ok((select coach_name from public.get_invite_summary((select v::uuid from tests.ctx where k='invite_a'))) = 'مربی تست', 'invite shows coach name');
select tests.ok(not exists(select 1 from public.get_invite_summary(gen_random_uuid())), 'unknown token returns nothing');
select tests.login('00000000-0000-0000-0000-00000000000a');
select public.accept_student_invite((select v::uuid from tests.ctx where k='invite_a'));
select tests.ok((select invite_status from public.get_invite_summary((select v::uuid from tests.ctx where k='invite_a'))) = 'accepted_by_you', 'student sees own accepted invite');
select tests.expect_error($$select public.accept_student_invite((select v::uuid from tests.ctx where k='invite_a'))$$, 'Invalid or expired');
select tests.login('00000000-0000-0000-0000-00000000000b');
select tests.ok((select invite_status from public.get_invite_summary((select v::uuid from tests.ctx where k='invite_a'))) = 'used', 'others see invite as used');
select public.accept_student_invite((select v::uuid from tests.ctx where k='invite_b'));
reset role;
select tests.ok((select role from public.profiles where id='00000000-0000-0000-0000-00000000000a') = 'student', 'invited account became student');

-- 2. Coach builds a draft: period, day titles, rich food details ------------
select tests.login('00000000-0000-0000-0000-00000000000c');
insert into public.programs(coach_id, student_id, title) values
 ('00000000-0000-0000-0000-00000000000c', '00000000-0000-0000-0000-00000000000a', 'ماه اول');
insert into tests.ctx select 'p1', id::text from public.programs where title='ماه اول';
update public.programs set starts_on='2026-12-01', ends_on='2026-12-30' where id=(select v::uuid from tests.ctx where k='p1');
select tests.expect_error($$update public.programs set ends_on='2026-11-01' where id=(select v::uuid from tests.ctx where k='p1')$$, 'programs_valid_period');
select tests.expect_error($$update public.programs set status='published' where id=(select v::uuid from tests.ctx where k='p1')$$, 'permission denied');
insert into public.meal_options(program_id, meal_type, name, portion, ingredients, recipe_steps, image_url, max_per_week) values
 ((select v::uuid from tests.ctx where k='p1'), 'breakfast', 'املت', '۲ تخم‌مرغ', 'تخم‌مرغ، گوجه', '۱. ...', 'https://example.com/a.jpg', 2),
 ((select v::uuid from tests.ctx where k='p1'), 'breakfast', 'جو دوسر', '۴۰ گرم', '', '', null, null),
 ((select v::uuid from tests.ctx where k='p1'), 'lunch', 'مرغ و برنج', '۱۵۰ گرم مرغ', '', '', null, null);
select tests.expect_error($$insert into public.meal_options(program_id, meal_type, name, image_url) values ((select v::uuid from tests.ctx where k='p1'), 'lunch', 'x', 'http://insecure')$$, 'check constraint');
insert into public.workout_exercises(program_id, day_index, sort_order, name_fa, name_en, sets, reps, category) values
 ((select v::uuid from tests.ctx where k='p1'), 0, 1, 'اسکوات', 'Squat', 3, '10', 'main'),
 ((select v::uuid from tests.ctx where k='p1'), 1, 1, 'پرس سینه', 'Bench Press', 3, '8', 'main');
select public.set_workout_day_details((select v::uuid from tests.ctx where k='p1'), 0::smallint, 'پایین‌تنه', 'تمرکز روی پا');
select public.set_workout_day_details((select v::uuid from tests.ctx where k='p1'), 0::smallint, 'پایین‌تنه سنگین', 'تمرکز روی پا');
select tests.ok((select title from public.workout_days where program_id=(select v::uuid from tests.ctx where k='p1') and day_index=0) = 'پایین‌تنه سنگین', 'day title upsert');

select tests.login('00000000-0000-0000-0000-00000000000a');
select tests.ok(not exists(select 1 from public.programs), 'draft program hidden from student');
select tests.ok(not exists(select 1 from public.workout_days), 'draft day titles hidden from student');
select tests.ok(not exists(select 1 from public.meal_options), 'draft foods hidden from student');
select tests.expect_error($$select public.set_workout_day_details((select v::uuid from tests.ctx where k='p1'), 0::smallint, 'hack')$$, 'Not a draft owned by you');

select tests.login('00000000-0000-0000-0000-00000000000c');
select public.publish_program((select v::uuid from tests.ctx where k='p1'));
update public.programs set ends_on='2027-01-30' where id=(select v::uuid from tests.ctx where k='p1');
select tests.ok((select ends_on from public.programs where id=(select v::uuid from tests.ctx where k='p1')) = '2026-12-30', 'published period is locked');
select tests.expect_error($$select public.set_workout_day_details((select v::uuid from tests.ctx where k='p1'), 1::smallint, 'late edit')$$, 'Not a draft owned by you');

select tests.login('00000000-0000-0000-0000-00000000000a');
select tests.ok((select count(*) from public.workout_days) = 1, 'published day titles visible');
select tests.ok((select count(*) from public.meal_options) = 3, 'published foods visible');
update public.meal_options set portion='بیشتر';
select tests.ok(not exists(select 1 from public.meal_options where portion='بیشتر'), 'student cannot change approved portions');
update public.workout_exercises set sets=10;
select tests.ok(not exists(select 1 from public.workout_exercises where sets=10), 'student cannot change prescribed sets');
select tests.login('00000000-0000-0000-0000-00000000000b');
select tests.ok(not exists(select 1 from public.programs), 'other student cannot see the program');

-- 3. Onboarding: resumable, validated completion ---------------------------
select tests.login('00000000-0000-0000-0000-00000000000a');
select tests.expect_error($$insert into public.student_profiles(student_id, onboarding_completed_at) values ('00000000-0000-0000-0000-00000000000a', now())$$, 'permission denied');
insert into public.student_profiles(student_id, age, height_cm, onboarding_step) values ('00000000-0000-0000-0000-00000000000a', 28, 170, 1);
select tests.expect_error($$select public.complete_student_onboarding()$$, 'incomplete');
select tests.expect_error($$update public.student_profiles set onboarding_completed_at=now()$$, 'permission denied');
update public.student_profiles set weight_kg=80, goal='کاهش چربی', training_location='gym', weekly_sessions=3,
  meals_per_day=4, activity_level='normal', injuries='زانو', onboarding_step=5;
select public.complete_student_onboarding();
select tests.ok((select onboarding_completed_at is not null from public.student_profiles), 'onboarding completed');
select tests.login('00000000-0000-0000-0000-00000000000b');
select tests.ok(not exists(select 1 from public.student_profiles where student_id='00000000-0000-0000-0000-00000000000a'), 'other student cannot read profile');
select tests.expect_error($$select public.submit_monthly_check_in('{"weight_kg":70}')$$, 'Complete onboarding first');

-- 4. Monthly check-in: snapshot + change summary -----------------------------
select tests.login('00000000-0000-0000-0000-00000000000a');
select tests.expect_error($$insert into public.check_ins(student_id, weight_kg) values ('00000000-0000-0000-0000-00000000000a', 70)$$, 'permission denied');
select tests.expect_error($$select public.submit_monthly_check_in('{"goal":"x"}')$$, 'Current weight is required');
select public.submit_monthly_check_in('{"weight_kg":"78.5","goal":"افزایش قدرت","injuries":"زانو بهتر شده","allergies":"","weekly_sessions":"4","notes":"خوب بود","adherence_score":"4"}');
select tests.ok((select changes ? 'goal' and changes ? 'injuries' and changes ? 'weight_kg' and changes ? 'weekly_sessions'
  and not changes ? 'allergies' from public.check_ins), 'change summary lists only changed fields');
select tests.ok((select (changes->'weight_kg'->>'from')::numeric = 80 and (changes->'weight_kg'->>'to')::numeric = 78.5 from public.check_ins), 'weight change from baseline');
select tests.ok((select goal_changed and limits_changed and program_id = (select v::uuid from tests.ctx where k='p1') from public.check_ins), 'legacy flags and program link');
select tests.ok((select weight_kg = 78.5 and goal = 'افزایش قدرت' and weekly_sessions = 4 from public.student_profiles), 'profile updated from check-in');
select public.submit_monthly_check_in('{"weight_kg":"78.5","goal":"افزایش قدرت"}');
select tests.ok((select count(*) from public.check_ins where changes = '{}'::jsonb) = 1, 'unchanged check-in has empty summary');
select tests.login('00000000-0000-0000-0000-00000000000c');
select tests.ok((select count(*) from public.check_ins) = 2, 'coach reads check-in history');
select tests.login('00000000-0000-0000-0000-00000000000d');
select tests.ok(not exists(select 1 from public.check_ins), 'unrelated coach cannot read check-ins');

-- 5. Per-set workout logs ---------------------------------------------------
select tests.login('00000000-0000-0000-0000-00000000000a');
insert into tests.ctx select 'squat', id::text from public.workout_exercises where name_en='Squat';
select public.save_exercise_log((select v::uuid from tests.ctx where k='squat'), current_date, true,
  '[{"reps":"10","weight_kg":"60","done":true},{"reps":"8","weight_kg":"65","done":true},{"reps":"","weight_kg":null}]', 'سنگین بود');
select tests.ok((select weight_kg = 65 and actual_reps = '10، 8' and jsonb_array_length(set_logs) = 3 and completed
  and (set_logs->2->>'done')::boolean = false from public.workout_logs), 'sets normalised with legacy summary');
select public.save_exercise_log((select v::uuid from tests.ctx where k='squat'), current_date, false, '[{"reps":"5","weight_kg":70,"done":true}]', '');
select tests.ok((select count(*) = 1 and bool_and(not completed) and max(weight_kg) = 70 from public.workout_logs), 'same-day log is replaced, not duplicated');
select tests.expect_error($$select public.save_exercise_log((select v::uuid from tests.ctx where k='squat'), current_date, true, '[{"weight_kg":5000}]')$$, 'Invalid weight');
select tests.expect_error($$select public.save_exercise_log((select v::uuid from tests.ctx where k='squat'), current_date + 2, true)$$, 'Invalid session date');
select tests.expect_error($$select public.save_exercise_log((select v::uuid from tests.ctx where k='squat'), current_date, true, '{"reps":1}')$$, 'Invalid sets');
select tests.login('00000000-0000-0000-0000-00000000000b');
select tests.expect_error($$select public.save_exercise_log((select v::uuid from tests.ctx where k='squat'), current_date, true)$$, 'not in your published program');
select tests.ok(not exists(select 1 from public.workout_logs), 'other student cannot read logs');

-- 6. Weekly planners stay atomic and never touch the coach plan --------------
select tests.login('00000000-0000-0000-0000-00000000000a');
insert into tests.ctx select 'omelet', id::text from public.meal_options where name='املت';
insert into tests.ctx select 'oats', id::text from public.meal_options where name='جو دوسر';
insert into tests.ctx values ('week', (current_date - ((extract(dow from current_date)::int + 1) % 7))::text);
select public.set_weekly_meal_plan((select v::uuid from tests.ctx where k='p1'), (select v::date from tests.ctx where k='week'),
  jsonb_build_array(jsonb_build_object('day_of_week',0,'meal_type','breakfast','meal_option_id',(select v from tests.ctx where k='omelet')),
                    jsonb_build_object('day_of_week',1,'meal_type','breakfast','meal_option_id',(select v from tests.ctx where k='oats'))));
select tests.expect_error(format($$select public.set_weekly_meal_plan(%L, %L, %L)$$, (select v from tests.ctx where k='p1'), (select v from tests.ctx where k='week'),
  jsonb_build_array(jsonb_build_object('day_of_week',0,'meal_type','breakfast','meal_option_id',(select v from tests.ctx where k='omelet')),
                    jsonb_build_object('day_of_week',1,'meal_type','breakfast','meal_option_id',(select v from tests.ctx where k='omelet')),
                    jsonb_build_object('day_of_week',2,'meal_type','breakfast','meal_option_id',(select v from tests.ctx where k='omelet')))), 'Weekly allowance exceeded');
select tests.ok((select count(*) from public.weekly_meal_selections) = 2, 'failed save keeps the previous week intact');
select tests.expect_error(format($$select public.set_weekly_meal_plan(%L, %L, %L)$$, (select v from tests.ctx where k='p1'), (select v from tests.ctx where k='week'),
  jsonb_build_array(jsonb_build_object('day_of_week',0,'meal_type','lunch','meal_option_id',(select v from tests.ctx where k='omelet')))), 'Not an approved meal option');
select public.set_weekly_workout_plan((select v::uuid from tests.ctx where k='p1'), (select v::date from tests.ctx where k='week'), '[{"day_of_week":0,"workout_day_index":0},{"day_of_week":2,"workout_day_index":1}]');
select tests.expect_error(format($$select public.set_weekly_workout_plan(%L, %L, '[{"day_of_week":0,"workout_day_index":0},{"day_of_week":3,"workout_day_index":0}]')$$,
  (select v from tests.ctx where k='p1'), (select v from tests.ctx where k='week')), 'Duplicate workout day');
select tests.expect_error(format($$select public.set_weekly_workout_plan(%L, %L, '[{"day_of_week":0,"workout_day_index":5}]')$$,
  (select v from tests.ctx where k='p1'), (select v from tests.ctx where k='week')), 'not approved by coach');
select tests.ok((select count(*) from public.weekly_workout_selections) = 2, 'workout week intact after failed saves');
select tests.ok((select count(*) from public.meal_options) = 3 and (select count(*) from public.workout_exercises) = 2, 'coach plan unchanged by planners');

-- 7. New program version: copied details, draft stays hidden -----------------
select tests.login('00000000-0000-0000-0000-00000000000c');
insert into tests.ctx values ('p2', public.duplicate_program((select v::uuid from tests.ctx where k='p1'), 'ماه دوم')::text);
select tests.ok((select count(*) from public.workout_days where program_id=(select v::uuid from tests.ctx where k='p2')) = 1, 'day titles copied');
select tests.ok((select ingredients from public.meal_options where program_id=(select v::uuid from tests.ctx where k='p2') and name='املت') = 'تخم‌مرغ، گوجه', 'food details copied');
select tests.ok((select starts_on is null from public.programs where id=(select v::uuid from tests.ctx where k='p2')), 'period not copied to the new version');
select tests.login('00000000-0000-0000-0000-00000000000a');
select tests.ok((select count(*) from public.programs) = 1, 'new draft invisible until published');
select tests.login('00000000-0000-0000-0000-00000000000c');
select public.publish_program((select v::uuid from tests.ctx where k='p2'));
select tests.login('00000000-0000-0000-0000-00000000000a');
select tests.ok((select count(*) from public.programs) = 2, 'student keeps program history');
select tests.ok((select count(*) from public.weekly_meal_selections) = 2, 'old weekly plan preserved for the old version');

-- 8. Private exercise videos -----------------------------------------------
reset role;
insert into storage.buckets(id, name) values ('exercise-videos', 'exercise-videos') on conflict do nothing;
select tests.login('00000000-0000-0000-0000-00000000000a');
insert into storage.objects(bucket_id, name) values ('exercise-videos', '00000000-0000-0000-0000-00000000000a/v1.mp4');
select tests.expect_error($$insert into storage.objects(bucket_id, name) values ('exercise-videos', '00000000-0000-0000-0000-00000000000b/v1.mp4')$$, 'row-level security');
select tests.login('00000000-0000-0000-0000-00000000000c');
select tests.ok(not exists(select 1 from storage.objects), 'coach cannot list videos without a submission');
select tests.login('00000000-0000-0000-0000-00000000000a');
insert into public.form_checks(student_id, coach_id, program_id, exercise_id, storage_path, student_note) values
 ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000c', (select v::uuid from tests.ctx where k='p1'),
  (select v::uuid from tests.ctx where k='squat'), '00000000-0000-0000-0000-00000000000a/v1.mp4', 'زانو');
select tests.expect_error(format($$insert into public.form_checks(student_id, coach_id, program_id, exercise_id, storage_path) values
 ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000c', %L, %L, '00000000-0000-0000-0000-00000000000b/v2.mp4')$$,
 (select v from tests.ctx where k='p1'), (select v from tests.ctx where k='squat')), 'row-level security');
update public.form_checks set status='reviewed', coach_feedback='self';
select tests.ok((select status = 'pending' from public.form_checks), 'student cannot mark own video reviewed');
select tests.login('00000000-0000-0000-0000-00000000000c');
select tests.ok((select count(*) from storage.objects) = 1, 'coach reads submitted video');
update public.form_checks set coach_feedback='زانو رو بیرون نگه دار', status='reviewed', reviewed_at=now();
select tests.login('00000000-0000-0000-0000-00000000000a');
select tests.ok((select status = 'reviewed' and coach_feedback <> '' from public.form_checks), 'student sees coach feedback');
select tests.login('00000000-0000-0000-0000-00000000000b');
select tests.ok(not exists(select 1 from public.form_checks) and not exists(select 1 from storage.objects), 'videos private to student and coach');

-- 9. One account as coach and student (migration 0007) -----------------------
select tests.login('00000000-0000-0000-0000-00000000000d');
insert into tests.ctx values ('self_invite', public.create_student_invite()::text);
select public.accept_student_invite((select v::uuid from tests.ctx where k='self_invite'));
reset role;
select tests.ok((select role from public.profiles where id='00000000-0000-0000-0000-00000000000d') = 'coach', 'coach keeps coach role after accepting an invite');
select tests.ok(exists(select 1 from public.coach_students where coach_id=student_id and student_id='00000000-0000-0000-0000-00000000000d'), 'coach can be their own student');
select tests.login('00000000-0000-0000-0000-00000000000d');
select tests.expect_error($$select public.accept_student_invite(public.create_student_invite())$$, 'already linked');
insert into public.student_profiles(student_id, age, height_cm, weight_kg, goal, training_location, weekly_sessions, meals_per_day, activity_level)
 values ('00000000-0000-0000-0000-00000000000d', 35, 180, 85, 'قدرت', 'gym', 3, 4, 'active');
select public.complete_student_onboarding();
select public.submit_monthly_check_in('{"weight_kg":"84"}');
insert into public.programs(coach_id, student_id, title) values ('00000000-0000-0000-0000-00000000000d', '00000000-0000-0000-0000-00000000000d', 'برنامه خودم');
select tests.ok((select count(*) from public.check_ins where student_id='00000000-0000-0000-0000-00000000000d') = 1, 'dual-role account checks in as student');
select tests.ok((select count(*) from public.programs where student_id='00000000-0000-0000-0000-00000000000d') = 1, 'dual-role account still writes programs as coach');
select tests.login('00000000-0000-0000-0000-00000000000c');
select tests.ok(not exists(select 1 from public.check_ins where student_id='00000000-0000-0000-0000-00000000000d'), 'other coaches cannot see a self-coached student');
-- A fresh sign-up with no coach activity still becomes student-only.
reset role;
insert into auth.users(id, email) values ('00000000-0000-0000-0000-0000000000ee', 'fresh@test');
select tests.login('00000000-0000-0000-0000-00000000000c');
insert into tests.ctx values ('fresh_invite', public.create_student_invite()::text);
select tests.login('00000000-0000-0000-0000-0000000000ee');
select public.accept_student_invite((select v::uuid from tests.ctx where k='fresh_invite'));
reset role;
select tests.ok((select role from public.profiles where id='00000000-0000-0000-0000-0000000000ee') = 'student', 'fresh invited account is student-only');

-- 9. Library editing: owners edit their own entries; programs keep their copied values ----
select tests.login('00000000-0000-0000-0000-00000000000c');
insert into public.coach_food_library(coach_id, name, portion) values ('00000000-0000-0000-0000-00000000000c', 'مرغ گریل', '۱۰۰ گرم');
insert into public.coach_exercise_library(coach_id, name_fa, name_en) values ('00000000-0000-0000-0000-00000000000c', 'پرس پا', 'Leg Press');
insert into public.programs(coach_id, student_id, title) values ('00000000-0000-0000-0000-00000000000c', '00000000-0000-0000-0000-00000000000a', 'نسخه کتابخانه');
insert into tests.ctx select 'plib', id::text from public.programs where title='نسخه کتابخانه';
insert into public.meal_options(program_id, meal_type, name, portion, library_food_id)
 select (select v::uuid from tests.ctx where k='plib'), 'lunch', name, '۱۵۰ گرم', id from public.coach_food_library where name='مرغ گریل';
insert into public.workout_exercises(program_id, day_index, sort_order, name_fa, name_en, sets, reps, library_exercise_id)
 select (select v::uuid from tests.ctx where k='plib'), 0, 1, name_fa, name_en, 4, '۱۰', id from public.coach_exercise_library where name_en='Leg Press';
-- Legacy review flags no longer block publishing.
update public.meal_options set review_status='needs_review' where program_id=(select v::uuid from tests.ctx where k='plib');
select public.publish_program((select v::uuid from tests.ctx where k='plib'));
update public.coach_food_library set name='مرغ گریل لیمویی', portion='۲۰۰ گرم', description='پروتئین کم‌چرب', ingredients='سینه مرغ\nلیمو',
  image_url='https://example.com/c.jpg', meal_type='lunch', updated_at=now() where name='مرغ گریل';
update public.coach_exercise_library set name_fa='پرس پا ۴۵ درجه', muscle='چهارسر ران', equipment='دستگاه', description='حرکت پایه', image_url='https://example.com/l.jpg' where name_en='Leg Press';
select tests.expect_error($$update public.coach_food_library set image_url='http://insecure.example/a.jpg' where name='مرغ گریل لیمویی'$$, 'coach_food_library_image_url_check');
select tests.expect_error($$update public.coach_food_library set meal_type='brunch' where name='مرغ گریل لیمویی'$$, 'coach_food_library_meal_type_check');
select tests.ok((select portion||'|'||name from public.meal_options where program_id=(select v::uuid from tests.ctx where k='plib')) = '۱۵۰ گرم|مرغ گریل', 'published food keeps its approved name and portion');
select tests.ok((select sets||'|'||reps||'|'||name_fa from public.workout_exercises where program_id=(select v::uuid from tests.ctx where k='plib')) = '4|۱۰|پرس پا', 'published exercise keeps its sets, reps and name');
-- Another coach can neither see nor change these entries.
select tests.login('00000000-0000-0000-0000-00000000000d');
select tests.ok(not exists(select 1 from public.coach_food_library where name like 'مرغ گریل%'), 'other coach cannot read the library');
update public.coach_food_library set name='hijack' where name='مرغ گریل لیمویی';
update public.coach_exercise_library set muscle='hijack' where name_en='Leg Press';
select tests.login('00000000-0000-0000-0000-00000000000a');
update public.coach_food_library set name='hijack' where name='مرغ گریل لیمویی';
reset role;
select tests.ok((select count(*) from public.coach_food_library where name='مرغ گریل لیمویی' and portion='۲۰۰ گرم' and meal_type='lunch') = 1, 'owner edit persisted; others changed nothing');
select tests.ok((select muscle from public.coach_exercise_library where name_en='Leg Press') = 'چهارسر ران', 'exercise edit persisted; others changed nothing');

-- 9. Exercise demonstration mascot: chosen by the coach only (migration 0011) ---
reset role;
select tests.ok((select exercise_mascot from public.coach_students where student_id='00000000-0000-0000-0000-00000000000a') is null, 'no mascot until the coach chooses (app default applies)');
insert into tests.ctx select 'p1_exercises', string_agg(id::text||name_fa||sets||reps||coalesce(animation_key,''), ',' order by id) from public.workout_exercises where program_id=(select v::uuid from tests.ctx where k='p1');
select tests.login('00000000-0000-0000-0000-00000000000c');
select tests.ok(public.set_student_exercise_mascot('00000000-0000-0000-0000-00000000000a', 'male') = 'male', 'coach chooses the male mascot');
select tests.ok((select exercise_mascot from public.coach_students where student_id='00000000-0000-0000-0000-00000000000a') = 'male', 'coach reads the saved mascot');
select public.set_student_exercise_mascot('00000000-0000-0000-0000-00000000000a', 'female');
select tests.expect_error($$select public.set_student_exercise_mascot('00000000-0000-0000-0000-00000000000a', 'robot')$$, 'female or male');
select tests.expect_error($$select public.set_student_exercise_mascot('00000000-0000-0000-0000-00000000000a', null)$$, 'female or male');
select tests.expect_error($$update public.coach_students set exercise_mascot='male' where student_id='00000000-0000-0000-0000-00000000000a'$$, 'permission denied');
-- The student sees the choice but cannot change it: not via the RPC, the table, or the retired profile column.
select tests.login('00000000-0000-0000-0000-00000000000a');
select tests.ok((select exercise_mascot from public.coach_students where student_id='00000000-0000-0000-0000-00000000000a') = 'female', 'student reads the coach-chosen mascot');
select tests.expect_error($$select public.set_student_exercise_mascot('00000000-0000-0000-0000-00000000000a', 'male')$$, 'Only this student''s coach');
select tests.expect_error($$update public.coach_students set exercise_mascot='male' where student_id='00000000-0000-0000-0000-00000000000a'$$, 'permission denied');
select tests.expect_error($$insert into public.coach_students(coach_id, student_id, exercise_mascot) values ('00000000-0000-0000-0000-00000000000c', '00000000-0000-0000-0000-00000000000a', 'male')$$, 'permission denied');
select tests.expect_error($$update public.student_profiles set demo_character='male' where student_id='00000000-0000-0000-0000-00000000000a'$$, 'permission denied');
-- Another coach and another student of the same coach cannot change it either.
select tests.login('00000000-0000-0000-0000-00000000000d');
select tests.expect_error($$select public.set_student_exercise_mascot('00000000-0000-0000-0000-00000000000a', 'male')$$, 'Only this student''s coach');
select tests.login('00000000-0000-0000-0000-00000000000b');
select tests.expect_error($$select public.set_student_exercise_mascot('00000000-0000-0000-0000-00000000000a', 'male')$$, 'Only this student''s coach');
select tests.login(null);
select tests.expect_error($$select public.set_student_exercise_mascot('00000000-0000-0000-0000-00000000000a', 'male')$$, 'permission denied');
reset role;
select tests.ok((select exercise_mascot from public.coach_students where student_id='00000000-0000-0000-0000-00000000000a') = 'female', 'only the coach''s choice persisted');
select tests.ok((select status from public.programs where id=(select v::uuid from tests.ctx where k='p1')) = 'published', 'published program stays published after a mascot change');
select tests.ok((select string_agg(id::text||name_fa||sets||reps||coalesce(animation_key,''), ',' order by id) from public.workout_exercises where program_id=(select v::uuid from tests.ctx where k='p1'))
  = (select v from tests.ctx where k='p1_exercises'), 'published exercises are untouched by a mascot change');

-- 10. Student Home: recurring workout times, weekly weigh-ins, preferences (migration 0012) ---
select tests.login('00000000-0000-0000-0000-00000000000a');
select public.set_workout_schedule('[{"day_of_week":0,"start_time":"09:00","workout_day_index":0},{"day_of_week":2,"start_time":"09:00","workout_day_index":null}]', 'Asia/Tehran');
select tests.ok((select count(*) from public.student_workout_schedule where student_id='00000000-0000-0000-0000-00000000000a') = 2, 'schedule saved');
select tests.ok((select start_time = '09:00' and workout_day_index = 0 from public.student_workout_schedule where day_of_week=0), 'time and preferred session stored');
select tests.ok((select timezone from public.student_preferences) = 'Asia/Tehran', 'timezone saved with the schedule');
select public.set_workout_schedule('[{"day_of_week":4,"start_time":"18:30"}]');
select tests.ok((select count(*) from public.student_workout_schedule) = 1 and (select day_of_week from public.student_workout_schedule) = 4, 'saving replaces the whole schedule');
select tests.expect_error($$select public.set_workout_schedule('[{"day_of_week":0,"start_time":"09:00","workout_day_index":0},{"day_of_week":1,"start_time":"10:00","workout_day_index":0}]')$$, 'Duplicate workout day');
select tests.expect_error($$select public.set_workout_schedule('[{"day_of_week":0,"start_time":"09:00"},{"day_of_week":0,"start_time":"10:00"}]')$$, 'Duplicate schedule day');
select tests.expect_error($$select public.set_workout_schedule('[{"day_of_week":0,"start_time":"9am"}]')$$, 'Invalid workout time');
-- Session 1 exists only in an older program version, not in the active one.
select tests.expect_error($$select public.set_workout_schedule('[{"day_of_week":0,"start_time":"09:00","workout_day_index":1}]')$$, 'not approved by coach');
select tests.expect_error($$select public.set_workout_schedule('[]', 'Mars/Base')$$, 'Invalid timezone');
select tests.ok((select count(*) from public.student_workout_schedule) = 1, 'failed saves leave the schedule unchanged');
select tests.expect_error($$insert into public.student_workout_schedule(student_id, day_of_week, start_time) values ('00000000-0000-0000-0000-00000000000a', 1, '08:00')$$, 'permission denied');

select public.record_weight(77.94, current_date);
select tests.ok((select weight_kg from public.weight_entries where measured_on=current_date) = 77.9, 'weight recorded, rounded to 0.1');
select public.record_weight(77.6, current_date);
select tests.ok((select count(*) from public.weight_entries) = 1 and (select weight_kg from public.weight_entries) = 77.6, 'same day corrects instead of duplicating');
select public.record_weight(78.1, current_date + 1);
select tests.expect_error($$select public.record_weight(10, current_date)$$, 'Invalid body weight');
select tests.expect_error($$select public.record_weight(70, current_date + 3)$$, 'Invalid measurement date');
select tests.ok((select count(*) from public.check_ins) = 2, 'weekly weigh-ins do not create monthly check-ins');
select tests.expect_error($$insert into public.weight_entries(student_id, measured_on, weight_kg) values ('00000000-0000-0000-0000-00000000000a', current_date - 2, 70)$$, 'permission denied');

select public.snooze_weight_reminder(current_date + 2);
select tests.ok((select weight_reminder_snoozed_until from public.student_preferences) = current_date + 2, 'reminder postponed');
select tests.expect_error($$select public.snooze_weight_reminder(current_date + 40)$$, 'Invalid reminder date');
select public.record_weight(77.5, current_date);
select tests.ok((select weight_reminder_snoozed_until from public.student_preferences) is null, 'recording a weight clears the snooze');

select public.set_meal_times('{"breakfast":"07:30","dinner":"21:00"}');
select tests.ok((select meal_times->>'breakfast' from public.student_preferences) = '07:30', 'meal times saved');
select tests.expect_error($$select public.set_meal_times('{"brunch":"10:00"}')$$, 'Invalid meal times');
select tests.expect_error($$select public.set_meal_times('{"lunch":"25:00"}')$$, 'Invalid meal times');
-- Logging "today" works for a zone one day ahead of the database clock.
select public.save_exercise_log((select v::uuid from tests.ctx where k='squat'), current_date + 1, true, '[]', '');
select tests.expect_error(format($$select public.save_exercise_log(%L, current_date + 2, true, '[]', '')$$, (select v from tests.ctx where k='squat')), 'Invalid session date');

-- Coach reads; others cannot read or write.
select tests.login('00000000-0000-0000-0000-00000000000c');
select tests.ok((select count(*) from public.weight_entries) = 2 and (select count(*) from public.student_workout_schedule) = 1, 'linked coach reads weigh-ins and schedule');
select tests.expect_error($$select public.record_weight(70, current_date)$$, 'Only students');
select tests.login('00000000-0000-0000-0000-00000000000d');
select tests.ok(not exists(select 1 from public.weight_entries) and not exists(select 1 from public.student_workout_schedule) and not exists(select 1 from public.student_preferences), 'unrelated coach sees nothing');
select tests.login('00000000-0000-0000-0000-00000000000b');
select tests.ok(not exists(select 1 from public.weight_entries), 'other student sees nothing');
select tests.login(null);
select tests.expect_error($$select public.record_weight(70, current_date)$$, 'permission denied');
reset role;
select tests.ok((select status from public.programs where id=(select v::uuid from tests.ctx where k='p1')) = 'published', 'coach program untouched by student scheduling');

reset role;
select 'PASS: student app RLS/RPC suite' as result;
