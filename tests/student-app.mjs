// Guards the student-app product rules at the source level.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const root=path.resolve(import.meta.dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const walk=d=>fs.readdirSync(path.join(root,d),{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name)):[path.join(d,e.name)]);
const studentFiles=[...walk('app/student'),...walk('components/student'),...walk('lib/student')].filter(f=>/\.tsx?$/.test(f));
const all=Object.fromEntries(studentFiles.map(f=>[f,read(f)]));

const routes=['app/student/page.tsx','app/student/onboarding/page.tsx','app/student/meals/page.tsx','app/student/meals/food/[id]/page.tsx','app/student/meals/week/page.tsx',
 'app/student/workouts/page.tsx','app/student/workouts/day/[day]/page.tsx','app/student/workouts/week/page.tsx','app/student/workouts/schedule/page.tsx','app/student/progress/page.tsx',
 'app/student/check-in/page.tsx','app/student/profile/page.tsx','app/student/profile/edit/page.tsx','app/student/form-check/page.tsx','app/student/loading.tsx','app/student/error.tsx'];
for(const r of routes)assert.ok(fs.existsSync(path.join(root,r)),`Missing student route ${r}`);

// Persistence lives in Supabase, never in browser storage.
for(const [f,src] of Object.entries(all))assert.ok(!/localStorage|sessionStorage|indexedDB/.test(src),`${f} must not persist student data in the browser`);
// Private videos: signed URLs only.
for(const [f,src] of Object.entries(all))assert.ok(!src.includes('getPublicUrl'),`${f} must not create public video URLs`);
assert.match(read('components/student/ExerciseVideoUpload.tsx'),/createSignedUploadUrl/);
assert.match(read('components/student/ExerciseVideoUpload.tsx'),/storage\.from\('exercise-videos'\)\.remove/,'failed submissions must clean up uploaded objects');
// No invented metrics.
for(const [f,src] of Object.entries(all))assert.ok(!/کالری|calorie|adherence_percent|٪ پایبندی/i.test(src),`${f} must not show fabricated calorie/adherence metrics`);

// Weekly planners: required copy, explicit save/cancel, atomic RPC saves.
const meal=read('components/student/MealWeekPlanner.tsx'),workout=read('components/student/WorkoutWeekPlanner.tsx'),hook=read('components/student/useWeeklyPlan.ts');
for(const t of ['هنوز برای این هفته برنامه غذایی نچیدی','چیدن برنامه این هفته','ویرایش برنامه','set_weekly_meal_plan'])assert.ok(meal.includes(t),`Meal planner missing: ${t}`);
for(const t of ['هنوز برنامه تمرینی این هفته رو نچیدی','چیدن برنامه تمرینی هفته','ویرایش برنامه','set_weekly_workout_plan'])assert.ok(workout.includes(t),`Workout planner missing: ${t}`);
for(const t of ['beginEdit','cancelEdit','saveWeek','beforeunload'])assert.ok(hook.includes(t),`Weekly plan state missing: ${t}`);
for(const src of [meal,workout])assert.ok(!/type="checkbox"[^>]*enable|toggle-wrapper/.test(src),'Planners must not use an enable/disable toggle');
assert.ok(!/\.from\('weekly_(meal|workout)_selections'\)\.(insert|update|upsert|delete)/.test(meal+workout),'Weekly selections are written only via RPC');

// Students never write coach-owned tables.
for(const [f,src] of Object.entries(all))assert.ok(!/from\('(programs|meal_options|workout_exercises|workout_days)'\)\.(insert|update|upsert|delete)/.test(src),`${f} must not modify coach program data`);
// Logging and check-ins go through validating RPCs.
assert.match(read('components/student/ExerciseCard.tsx'),/rpc\('save_exercise_log'/);
assert.match(read('components/student/CheckInForm.tsx'),/rpc\('submit_monthly_check_in'/);
assert.match(read('components/student/OnboardingWizard.tsx'),/rpc\('complete_student_onboarding'\)/);
// Onboarding gate on every student page except onboarding itself.
for(const r of routes.filter(r=>r.endsWith('page.tsx')&&!r.includes('onboarding')))assert.match(read(r),/requireStudent\(\)/,`${r} must use the onboarding-aware student guard`);
assert.match(read('lib/student/server.ts'),/redirect\('\/student\/onboarding'\)/);
// Mascot demonstrations replace instructional video links; student video submissions stay.
const demo=read('components/student/ExerciseDemo.tsx'),card=read('components/student/ExerciseCard.tsx');
assert.ok(!fs.existsSync(path.join(root,'components/student/ExerciseTutorial.tsx')),'the instructional video player is removed');
for(const t of ['prefers-reduced-motion','IntersectionObserver','loading="lazy"','showModal','انیمیشن این حرکت هنوز آماده نیست'])assert.ok(demo.includes(t),`ExerciseDemo missing: ${t}`);
assert.ok(!/iframe|youtube|video_url/i.test(demo+card),'no external instructional video in the exercise card');
assert.match(card,/<ExerciseDemo /);assert.match(card,/<ExerciseVideoUpload /,'students can still upload their own exercise videos');
assert.match(card,/useMemo\(\(\)=>pickDemo/,'the demo gets a stable object so set logging does not re-render it');
// The coach assigns the mascot; students can neither choose nor write it.
assert.ok(!fs.existsSync(path.join(root,'components/student/CharacterPicker.tsx')),'no character selector in the student app');
for(const [f,src] of Object.entries(all)){
 assert.ok(!/demo_character|set_student_exercise_mascot|radiogroup[^\n]*کاراکتر|کاراکتر حرکت‌ها را نشانت/.test(src),`${f} must not let the student pick or save the mascot`);
 assert.ok(!/from\('coach_students'\)\.(insert|update|upsert|delete)/.test(src),`${f} must not write coach_students`);
}
assert.match(read('app/student/workouts/day/[day]/page.tsx'),/getExerciseMascot\(supabase,profile\.id\)/,'the session uses the coach-assigned mascot');
assert.ok(!/gender|sex|جنسیت/i.test(read('lib/exerciseMascot.ts')+read('app/student/workouts/day/[day]/page.tsx')),'the mascot is never inferred from the student');

// PATCH is relayed through the app server for networks that drop it in the browser.
const browserClient=read('lib/supabase/browser.ts'),relay=read('app/api/rest-patch/route.ts');
assert.match(browserClient,/\/api\/rest-patch/);assert.match(browserClient,/global: \{ fetch: patchSafeFetch \}/);
assert.match(relay,/startsWith\("\/rest\/v1\/"\)/,'relay must be limited to the REST API');assert.match(relay,/method: "PATCH"/);
assert.ok(!/service_role|SERVICE_ROLE/i.test(relay),'relay must forward the user JWT, never a service key');
const sql=read('supabase/migrations/20261203090006_student_app.sql');
for(const t of ['create table public.workout_days','enable row level security','public.submit_monthly_check_in','public.save_exercise_log','public.complete_student_onboarding','public.get_invite_summary','revoke insert on public.check_ins'])assert.ok(sql.includes(t),`Student migration missing ${t}`);
assert.ok(!/drop table|drop column|truncate|delete from/i.test(sql),'Student migration must be additive');

// Time-aware Home: student zone, one scheduling model, RPC-only writes, no invented data.
const home=read('app/student/page.tsx'),hero=read('components/student/home/WorkoutHero.tsx'),clockSrc=read('components/student/home/LiveClock.tsx');
assert.match(home,/getStudentClock\(/,'Home computes today in the student zone');
assert.ok(!/isoDate\(new Date\(\)\)|weekStart\(\)/.test(home),'Home must not use the server clock for today/week');
assert.match(home,/resolveWeek\(/);assert.match(read('components/student/WorkoutScheduleEditor.tsx'),/resolveWeek\(/,'editor preview uses the same resolver');
assert.match(read('components/student/WorkoutWeekPlanner.tsx'),/resolveWeek\(/,'weekly planner shares the scheduling model');
assert.ok(hero.includes('شروع تمرین'),'hero offers شروع تمرین');
for(const t of ['visibilitychange','pageshow','router.refresh'])assert.ok(clockSrc.includes(t),`LiveClock must refresh stale state: ${t}`);
for(const [f,rpc] of [['components/student/WorkoutScheduleEditor.tsx','set_workout_schedule'],['components/student/MealTimesEditor.tsx','set_meal_times'],['components/student/home/WeightEntry.tsx','record_weight'],['components/student/home/WeightEntry.tsx','snooze_weight_reminder'],['components/student/home/NextMealCard.tsx','set_weekly_meal_choice']])assert.ok(read(f).includes(`rpc('${rpc}'`),`${f} must write through ${rpc}`);
for(const [f,src] of Object.entries(all))assert.ok(!/from\('(student_workout_schedule|student_preferences|weight_entries)'\)\.(insert|update|upsert|delete)/.test(src),`${f} writes Home settings only via RPC`);
const reminder=read('components/student/home/WeightEntry.tsx');
for(const t of ['وقت ثبت وزن این هفته‌ست','ثبت وزن','بعداً','این هفته یادآوری نکن'])assert.ok(reminder.includes(t),`weight reminder missing: ${t}`);
const homeSql=read('supabase/migrations/20261206090012_student_home_schedule.sql');
for(const t of ['create table public.student_workout_schedule','create table public.weight_entries','create table public.student_preferences','enable row level security','public.set_workout_schedule','public.record_weight','public.snooze_weight_reminder','public.set_meal_times'])assert.ok(homeSql.includes(t),`Home migration missing ${t}`);
assert.ok(!/drop table|drop column|truncate/i.test(homeSql),'Home migration must be additive');
assert.ok(!/(insert into|update|delete from) public\.(programs|workout_exercises|meal_options|workout_days)\b/i.test(homeSql),'Home migration never writes coach-owned tables');
console.log(`PASS: ${routes.length} student routes, persistence/privacy rules, planner states, coach-owned data protection`);
