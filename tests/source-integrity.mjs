import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const base=path.resolve(import.meta.dirname,'..');
let checked=0;
function walk(dir){for(const name of fs.readdirSync(dir)){const p=path.join(dir,name),s=fs.statSync(p);if(s.isDirectory()){if(!['node_modules','.next','.git'].includes(name))walk(p);continue;}if(!/\.tsx?$/.test(p))continue;
 const content=fs.readFileSync(p,'utf8');for(const m of content.matchAll(/from\s+['"](@\/[^'"]+)['"]/g)){
  const relative=m[1].slice(2),file=path.join(base,relative);
  assert.ok(fs.existsSync(file)||['.ts','.tsx','.js','.jsx','.json','/index.ts','/index.tsx'].some(s=>fs.existsSync(file+s)),`Missing import ${m[1]} in ${path.relative(base,p)}`);checked++;
 }
}}
walk(base);
// Migrations carry timestamp prefixes; match on the stable name suffix.
const migrationFile=suffix=>{const dir=path.join(base,'supabase/migrations'),f=fs.readdirSync(dir).find(n=>n.endsWith(suffix));assert.ok(f,`Missing migration *${suffix}`);return fs.readFileSync(path.join(dir,f),'utf8');};
const migration=migrationFile('_pilot_features.sql');
const weeklyMigration=migrationFile('_workout_week_planner.sql');
const weeklySaveMigration=migrationFile('_weekly_meal_plan_save.sql');
for(const token of ['public.set_weekly_meal_plan','public.set_weekly_workout_plan','pg_advisory_xact_lock','Not an approved meal option','Weekly allowance exceeded'])assert.ok(weeklySaveMigration.includes(token),'Missing secure atomic weekly save: '+token);
for(const text of ['create table public.weekly_workout_selections','public.set_weekly_workout_day','enable row level security'])assert.ok(weeklyMigration.includes(text),'Missing workout week feature: '+text);
const catalog=JSON.parse(fs.readFileSync(path.join(base,'data/seed-catalog.json'),'utf8'));
assert.ok(catalog.foods.length>=45&&catalog.exercises.length>=65,'Starter catalog is too small');
assert.ok(catalog.foods.every(x=>x.name&&x.portion&&x.instructions),'Food example lacks recipe/portion info');
assert.ok(catalog.exercises.every(x=>x.name_fa&&x.name_en&&x.instructions),'Exercise lacks Persian/English names or form cues');
assert.ok(catalog.exercises.filter(x=>x.video_url).length>=8,'Expected explicitly verified workout tutorial links');
for(const e of catalog.exercises.filter(x=>x.video_url))assert.match(e.video_url,/^https:\/\/www\.youtube\.com\/watch\?v=[a-zA-Z0-9_-]{11}$/);
for(const s of ['create table public.form_checks','create table public.workout_logs','create table public.coach_food_library','create table public.coach_exercise_library','public.set_weekly_meal_choice','public.save_workout_log','fitflow_videos_read','alter table public.form_checks enable row level security'])assert.ok(migration.includes(s),`Missing migration feature: ${s}`);
for(const f of ['app/login/page.tsx','app/register/page.tsx','app/student/meals/page.tsx','app/student/workouts/page.tsx','app/student/meals/week/page.tsx','app/student/workouts/week/page.tsx','app/student/workouts/day/[day]/page.tsx','components/student/ExerciseTutorial.tsx','components/student/WorkoutWeekPlanner.tsx','components/coach/builder/LibraryPanel.tsx','app/coach/page.tsx','app/coach/reviews/page.tsx','demo/index.html'])assert.ok(fs.existsSync(path.join(base,f)),`Missing route ${f}`);
const workoutEditor=['components/coach/ProgramEditor.tsx','components/coach/builder/WorkoutBuilder.tsx'].map(f=>fs.readFileSync(path.join(base,f),'utf8')).join('\n');
for(const token of ['openWorkoutDay','finishDay(next:boolean)','بستن و شروع روز','ابتدا یکی از روزها را انتخاب کن','emptyExercise(day,nextOrder(day))'])assert.ok(workoutEditor.includes(token),'Missing day-by-day coach workflow: '+token);
assert.ok(!workoutEditor.includes('<label>روز تمرین<select'),'Day must be chosen before adding an exercise, not inside each movement');
const offlineDemo=fs.readFileSync(path.join(base,'FITFLOW_DEMO_ONE_CLICK.html'),'utf8');
const mealPlanner=fs.readFileSync(path.join(base,'components/student/MealWeekPlanner.tsx'),'utf8');
const workoutPlanner=fs.readFileSync(path.join(base,'components/student/WorkoutWeekPlanner.tsx'),'utf8');
for(const [name,component,rpc] of [['meal',mealPlanner,'set_weekly_meal_plan'],['workout',workoutPlanner,'set_weekly_workout_plan']]){for(const token of [rpc,'beginEdit','cancelEdit','saveWeek','برنامه ذخیره‌شده','هنوز'])assert.ok(component.includes(token),`Missing ${name} weekly planner behavior: ${token}`);}
assert.ok(!mealPlanner.includes('toggle-wrapper'),'Meal week must not use the old toggle');
for(const token of ['select-workout-day','close-workout-day','next-workout-day','این دمو ورود امن واقعی ندارد'])assert.ok(offlineDemo.includes(token),'Missing standalone demo day flow: '+token);
console.log(`PASS: ${checked} local imports, core routes, day-by-day workout builder and privacy/migration checks`);
