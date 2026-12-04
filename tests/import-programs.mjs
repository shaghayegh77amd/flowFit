// End-to-end test of scripts/import-programs.mjs on a disposable LOCAL Postgres:
// dry-run writes nothing, apply creates two drafts for the demo student, a second apply
// is a no-op, RLS keeps other users out, and safety checks refuse unsafe targets.
// Usage: FITFLOW_TEST_PG=postgresql://postgres@127.0.0.1:5432/postgres npm run test:import
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const root=path.resolve(import.meta.dirname,'..');
const admin=process.env.FITFLOW_TEST_PG;
if(!admin){console.log('SKIP: set FITFLOW_TEST_PG to a local PostgreSQL admin URL to run the importer test');process.exit(0);}
if(!['127.0.0.1','localhost','[::1]'].includes(new URL(admin).hostname))throw new Error('Refusing to run against a non-local host');
if(!fs.existsSync(path.join(root,'fitflow-two-programs-handoff/fitflow-programs-seed.json'))){console.log('SKIP: handoff folder not present');process.exit(0);}

const db=`fitflow_import_${process.pid}`,target=new URL(admin);target.pathname=`/${db}`;
const psql=(url,args,input)=>execFileSync('psql',[url,'-X','-q','-At','-v','ON_ERROR_STOP=1',...args],{encoding:'utf8',input,stdio:['pipe','pipe','pipe']});
const q=sql=>psql(target.toString(),['-c',sql]).trim();
const importer=(...a)=>execFileSync('node',[path.join(root,'scripts/import-programs.mjs'),...a],{encoding:'utf8',env:{...process.env,FITFLOW_DB_URL:target.toString()},stdio:['ignore','pipe','pipe']});
const fails=(fn,re)=>{try{fn();}catch(e){assert.match(String(e.stderr??e.message),re);return;}assert.fail(`expected failure ${re}`);};
const C='00000000-0000-0000-0000-0000000000c1',S='00000000-0000-0000-0000-0000000000a1',O='00000000-0000-0000-0000-0000000000b1',R='00000000-0000-0000-0000-0000000000a2';

psql(admin,['-c',`create database ${db}`]);
try{
 psql(target.toString(),['-f',path.join(root,'tests/db/supabase-stubs.sql')]);
 for(const f of fs.readdirSync(path.join(root,'supabase/migrations')).filter(f=>f.endsWith('.sql')).sort())psql(target.toString(),['-f',path.join(root,'supabase/migrations',f)]);
 // Coach with one real student and one demo student, plus an unrelated fresh account.
 q(`insert into auth.users(id,email) values ('${C}','coach@example.com'),('${S}','demo@example.com'),('${O}','other@example.com'),('${R}','real@example.com');
  update public.profiles set role='student' where id in ('${S}','${R}');
  insert into public.coach_students(coach_id,student_id) values ('${C}','${S}'),('${C}','${R}');
  insert into public.programs(coach_id,student_id,title) values ('${C}','${R}','برنامه شاگرد واقعی');
  insert into public.coach_exercise_library(coach_id,name_fa,name_en) values ('${C}','پرس پا','Leg Press');`);

 // Dry-run: full report, nothing persisted.
 const dry=importer('--student-email','demo@example.com');
 assert.match(dry,/DRY-RUN/);assert.match(dry,/co\*\*\*@example\.com/);assert.doesNotMatch(dry,/coach@example\.com/);
 assert.match(dry,/fitflow-example-month-1 → .* \(draft\) · 3 days · 24 exercise rows · 27 food options \(27 need review\)/);
 assert.match(dry,/fitflow-example-month-2 → .* \(draft\) · 3 days · 21 exercise rows · 28 food options \(28 need review\)/);
 assert.match(dry,/exercise library\s*\|\s*reuse\s*\|\s*Leg Press/);
 assert.equal(q(`select count(*) from public.programs where external_key is not null`),'0','dry-run must not write');

 // Safety: wrong confirmation, coach as student, real student with other programs.
 fails(()=>importer('--student-email','demo@example.com','--apply','--confirm','deadbeef'),/does not match/);
 fails(()=>importer('--student-email','demo@example.com','--apply'),/--confirm/);
 fails(()=>importer('--student-email','coach@example.com'),/must not be the coach/);
 fails(()=>importer('--student-email','real@example.com'),/already has other programs/);
 fails(()=>importer('--student-email','other@example.com'),/not linked to this coach/);
 assert.equal(q(`select count(*) from public.programs`),'1');

 const confirm=C.slice(0,8);
 importer('--student-email','demo@example.com','--apply','--confirm',confirm);
 const snapshot=()=>q(`select (select count(*) from public.programs)||'/'||(select count(*) from public.workout_exercises)||'/'||(select count(*) from public.meal_options)||'/'||(select count(*) from public.coach_exercise_library)||'/'||(select count(*) from public.coach_food_library)||'/'||(select count(*) from public.workout_days)`);
 const first=snapshot();
 const again=importer('--student-email','demo@example.com','--apply','--confirm',confirm);
 assert.match(again,/program\s*\|\s*reuse\s*\|\s*fitflow-example-month-1/);
 assert.equal(snapshot(),first,'second import must not create anything');

 // Structure.
 assert.equal(q(`select string_agg(n::text,',' order by k) from (select p.external_key k,count(e.*) n from public.programs p join public.workout_exercises e on e.program_id=p.id group by 1) x`),'24,21');
 assert.equal(q(`select count(*) from public.workout_days d join public.programs p on p.id=d.program_id where p.external_key is not null`),'6');
 assert.equal(q(`select sets||'|'||reps from public.workout_exercises e join public.programs p on p.id=e.program_id where p.external_key='fitflow-example-month-1' and name_en='Back Extension'`),'2|۱۲');
 assert.equal(q(`select coalesce(sets::text,'-')||'|'||category from public.workout_exercises where name_en='Treadmill' order by day_index limit 1`),'-|cardio');
 assert.equal(q(`select count(*) from public.workout_exercises where per_side`),'10');
 assert.equal(q(`select count(*) from public.workout_exercises where library_exercise_id is null`),'0','every row links to its library entry');
 assert.equal(q(`select count(*) from public.meal_options where library_food_id is null or review_status<>'needs_review'`),'0');
 assert.equal(q(`select count(distinct meal_type) from public.meal_options m join public.programs p on p.id=m.program_id where p.external_key='fitflow-example-month-2'`),'7');
 assert.equal(q(`select count(*) from public.coach_exercise_library where name_en ilike 'leg press'`),'1','existing library entry reused, not duplicated');
 assert.equal(q(`select count(*) from public.coach_exercise_library where lower(name_en) in ('step-up','step up')`),'1','Step-Up / Step-up deduplicated');
 assert.equal(q(`select status from public.programs where title='برنامه شاگرد واقعی'`),'draft','unrelated program untouched');
 assert.ok(!q(`select string_agg(coach_notes,' ') from public.programs`).includes('شقایق'),'no personal names copied');

 // RLS + publishing rules, as the app's users.
 const as=(uid,sql)=>psql(target.toString(),[],`select set_config('request.jwt.claim.sub','${uid}',false); set role authenticated; ${sql}`).trim().split('\n').at(-1);
 assert.equal(as(C,`select count(*) from public.programs where external_key is not null;`),'2','coach sees both programs');
 assert.equal(as(O,`select count(*) from public.programs;`),'0','unrelated account sees nothing');
 assert.equal(as(S,`select count(*) from public.programs;`),'0','drafts hidden from the student');
 fails(()=>as(C,`select public.publish_program((select id from public.programs where external_key='fitflow-example-month-1'));`),/Review pending food options/);
 as(C,`update public.meal_options set review_status='approved' where program_id=(select id from public.programs where external_key='fitflow-example-month-1');`);
 as(C,`select public.publish_program((select id from public.programs where external_key='fitflow-example-month-1'));`);
 assert.equal(as(S,`select count(*) from public.programs;`),'1','student sees only the published month');
 assert.equal(as(S,`select count(*) from public.meal_options;`),'27');
 assert.equal(as(R,`select count(*) from public.programs;`),'0','another student of the same coach sees nothing');
 console.log('PASS: importer dry-run/apply/idempotence, structure (3+3 days, 24+21 rows, 27+28 foods), library dedupe, RLS and publish guard');
}finally{psql(admin,['-c',`drop database if exists ${db} with (force)`]);}
