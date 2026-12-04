#!/usr/bin/env node
// Imports the two real monthly programs (fitflow-two-programs-handoff/) for ONE demo student
// of the EXISTING coach. Local/admin tool only: talks to Postgres through psql, never exposed
// by the app. Dry-run by default: the same transaction runs and is rolled back.
//
//   FITFLOW_DB_URL=postgresql://... node scripts/import-programs.mjs --student-email demo@example.com
//   ... --apply --confirm <first 8 chars of coach id from the dry-run>
//
// Options: --seed <json>  --transcription <json>|--nutrition-source json  --coach-id <uuid>
//          --emit-sql <file> (write the SQL instead of running it)
//          --editor (with --emit-sql: SQL for the Supabase SQL Editor; a dry-run aborts on purpose
//                    and shows the report in the error message, an apply ends with the report table)
// Without --student-email the demo student is found by name among this coach's students:
// «شاگرد آزمایشی — دو برنامه واقعی» (override with --student-name).
//          --allow-coach-as-student: import for the coach's own account (it must be self-linked).
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root=path.resolve(import.meta.dirname,'..');
const args=process.argv.slice(2);
const opt=(name,fallback=null)=>{const i=args.indexOf(`--${name}`);return i>=0?args[i+1]:fallback;};
const flag=name=>args.includes(`--${name}`);
const handoff=path.join(root,'fitflow-two-programs-handoff');
const seedPath=opt('seed',path.join(handoff,'fitflow-programs-seed.json'));
const transcriptionPath=opt('transcription',path.join(handoff,'screenshot-transcription.json'));
const useTranscription=opt('nutrition-source','transcription')==='transcription';
const apply=flag('apply');

const seed=JSON.parse(fs.readFileSync(seedPath,'utf8'));
const transcription=useTranscription?JSON.parse(fs.readFileSync(transcriptionPath,'utf8')):null;
const starter=JSON.parse(fs.readFileSync(path.join(root,'data/seed-catalog.json'),'utf8'));

// ---- normalisation helpers --------------------------------------------------
const MEAL_MAP={before_breakfast:'fasting',breakfast:'breakfast',snack_1:'snack1',lunch:'lunch',snack_2:'snack2',dinner:'dinner',before_sleep:'bedtime'};
const FA_DIGITS='۰۱۲۳۴۵۶۷۸۹';
const fa=n=>String(n).replace(/\d/g,d=>FA_DIGITS[d]);
const enKey=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const faKey=s=>s.normalize('NFC').replace(/[‌\s]+/g,' ').trim();
const starterByName=new Map(starter.exercises.map(e=>[enKey(e.name_en),e]));
/** Splits "[...]" reviewer remarks out of a coach note so students only see the coach's words. */
function splitNote(note){
 if(!note)return {note:'',review:''};
 const review=[...note.matchAll(/\[([^\]]+)\]/g)].map(m=>m[1].trim());
 return {note:note.replace(/\s*\[[^\]]+\]\s*/g,' ').trim(),review:review.join(' · ')};
}
function prescription(e){
 if(e.prescription_text_fa)return {sets:e.sets??null,reps:e.prescription_text_fa};
 if(e.reps==null&&e.duration_seconds)return {sets:e.sets??null,reps:`${fa(Math.round(e.duration_seconds/60))} دقیقه`};
 return {sets:e.sets,reps:`${fa(e.reps)}${e.per_side?' هر سمت':''}`};
}
const dayTitle=t=>t.split('—').slice(1).join('—').trim()||t.trim();

// ---- build the payload ------------------------------------------------------
const exerciseLib=new Map(),foodLib=new Map(),programs=[],warnings=[];
function libExercise(e){
 const key=`ex-${enKey(e.name_en)}`;
 if(!exerciseLib.has(key)){
  const s=starterByName.get(enKey(e.name_en));
  // Starter-catalog cues/videos are already shipped in the app; nothing new is invented.
  exerciseLib.set(key,{key,name_en:e.name_en.trim(),name_fa:e.name_fa.trim(),category:e.category==='cardio'?'cardio':'main',
   instructions:s?.instructions??'',video_url:s?.video_url??null});
 }
 return key;
}
function libFood(title,food,approved){
 const key=`food-${faKey(title)}`;
 if(!foodLib.has(key))foodLib.set(key,{key,name:title.trim(),source_text:food,approved});
 else if(!approved)foodLib.get(key).approved=false;
 return key;
}

for(const p of seed.programs){
 const t=transcription?.programs?.[p.seed_key];
 if(useTranscription&&!t)throw new Error(`No screenshot transcription for ${p.seed_key}`);
 const corrections=t?.exercise_corrections??[];
 const days=p.workouts.map((d,i)=>({day_index:i,title:dayTitle(d.title_fa),description:`گرم‌کردن: ${d.warmup_fa}`,
  exercises:d.exercises.map(e=>{
   const fix=corrections.find(c=>c.day===i+1&&c.name_en===e.name_en);
   const {note,review}=splitNote(e.coach_note_fa);
   const pr=prescription(e);
   return {lib:libExercise(e),name_fa:e.name_fa,name_en:e.name_en,category:e.category==='cardio'?'cardio':'main',sort_order:e.order,
    sets:fix?.sets??pr.sets,reps:fix?.reps??pr.reps,per_side:Boolean(e.per_side),instructions:note,rest_seconds:e.rest_seconds??null,
    review_note:[review,fix?.review_note].filter(Boolean).join(' · ')};
  })}));
 for(const s of p.supplementary_training??[])for(const e of s.exercises)libExercise(e);
 for(const e of t?.supplementary?.extra_library_exercises??[])libExercise(e);

 let meals;
 if(t){
  meals=t.meals.flatMap(m=>m.options.map((o,i)=>({meal_type:MEAL_MAP[m.meal_key],name:o.title,portion:o.food,instructions:o.note??'',
   ingredients:o.food.replace(/\s*\+\s*/g,'\n'),lib:libFood(o.title,o.food,false),sort:i,
   review_note:['از تصویر منبع بازنویسی شد؛ با منبع مقایسه و تأیید شود.',o.uncertain].filter(Boolean).join(' '),source_text:o.food})));
 }else{
  meals=p.nutrition.flatMap(m=>m.alternatives.map((a,i)=>({meal_type:MEAL_MAP[m.meal_key],name:a.title_fa,
   portion:a.review_required?'':a.ingredients_or_description_fa,instructions:a.review_required?'':(a.coach_note_fa??''),
   ingredients:a.ingredients_or_description_fa.replace(/\s*\+\s*/g,'\n'),lib:libFood(a.title_fa,a.ingredients_or_description_fa,!a.review_required),sort:i,
   review_note:a.review_required?(a.coach_note_fa??'مقدار نیازمند بازبینی است.'):'',source_text:a.ingredients_or_description_fa,approved:!a.review_required})));
 }
 for(const m of meals)if(!m.meal_type)throw new Error(`Unknown meal key in ${p.seed_key}`);
 const notes=t?[...t.coach_notes.map((n,i)=>`${fa(i+1)}. ${n}`),'',`${t.supplementary.title}:`,...t.supplementary.rows.map(r=>`• ${r}`),'','مکمل‌ها و نکات تغذیه:',...t.nutrition_notes.map(n=>`• ${n}`)]
  :[...p.coach_general_notes_fa.map((n,i)=>`${fa(i+1)}. ${n}`),...(p.supplementary_training??[]).map(s=>`${s.title_fa}: ${s.exercises.map(e=>`${e.name_en} ${fa(e.sets)}×${fa(e.reps)}`).join('، ')}`)];
 const exCount=days.reduce((n,d)=>n+d.exercises.length,0);
 programs.push({external_key:p.seed_key,title:p.title_fa,source_document_date:p.date_jalali,coach_notes:notes.join('\n'),days,meals,exercise_rows:exCount});
}
const expected={'fitflow-example-month-1':24,'fitflow-example-month-2':21};
for(const p of programs){
 if(p.days.length!==3)warnings.push(`${p.external_key}: expected 3 workout days, found ${p.days.length}`);
 if(expected[p.external_key]&&p.exercise_rows!==expected[p.external_key])warnings.push(`${p.external_key}: expected ${expected[p.external_key]} exercise rows, found ${p.exercise_rows}`);
}
if(warnings.length){console.error(warnings.join('\n'));process.exit(1);}

const confirm=opt('confirm');
if(apply&&!flag('editor')&&(!confirm||!/^[0-9a-f]{8}$/.test(confirm))){console.error('Refusing to write: pass --confirm <first 8 chars of the coach id shown in the dry-run>.');process.exit(1);}
const editor=flag('editor');
const payload={coach_id:opt('coach-id'),student_email:opt('student-email'),student_name:opt('student-name','شاگرد آزمایشی'),allow_coach_as_student:flag('allow-coach-as-student'),mode:editor&&!apply?'editor-dry':null,confirm:apply?confirm:null,
 exercises:[...exerciseLib.values()],foods:[...foodLib.values()],programs};

// ---- SQL: one transaction, rolled back unless --apply ------------------------
const json=JSON.stringify(payload);
if(json.includes('$fitflow$'))throw new Error('Payload contains the SQL quote tag');
const body=`create temp table import_report(seq serial, section text, action text, detail text) on commit drop;
do $fitflow$
declare
 p jsonb := $json$${json}$json$::jsonb;
 v_coach uuid; v_student uuid; v_email text; v_cnt int; v_id uuid; v_prog uuid; r jsonb; d jsonb; e jsonb;
 v_ex_ins int:=0; v_ex_reuse int:=0; v_food_ins int:=0; v_food_reuse int:=0;
 mask text;
begin
 -- 1. The existing coach: an explicit id, or the single account that has actually coached.
 if p->>'coach_id' is not null then
  select id into v_coach from public.profiles where id=(p->>'coach_id')::uuid and role='coach';
  if v_coach is null then raise exception 'Coach % not found or not a coach', p->>'coach_id'; end if;
 else
  select count(*), min(pr.id::text)::uuid into v_cnt, v_coach from public.profiles pr where pr.role='coach' and (
   exists(select 1 from public.student_invitations i where i.coach_id=pr.id) or exists(select 1 from public.coach_students cs where cs.coach_id=pr.id)
   or exists(select 1 from public.programs g where g.coach_id=pr.id));
  if v_cnt<>1 then
   raise exception 'Found % active coach accounts; rerun with --coach-id. Candidates: %', v_cnt,
    (select string_agg(pr.id::text||' '||left(u.email,1)||'***@'||split_part(u.email,'@',2), ', ') from public.profiles pr join auth.users u on u.id=pr.id where pr.role='coach');
  end if;
 end if;
 select left(u.email,2)||'***@'||split_part(u.email,'@',2) into mask from auth.users u where u.id=v_coach;
 insert into import_report(section,action,detail) values ('coach','resolved',mask||'  (id '||left(v_coach::text,8)||'…)');
 -- Writes only happen for the coach the operator confirmed after reading the dry-run.
 if p->>'confirm' is not null and left(v_coach::text,8)<>p->>'confirm' then
  raise exception 'Confirmation % does not match the resolved coach %; nothing was written', p->>'confirm', left(v_coach::text,8); end if;

 -- 2. The demo student: an existing account linked to this coach, never the coach itself.
 if coalesce(p->>'student_email','')<>'' then
  select u.id into v_student from auth.users u where lower(u.email)=lower(p->>'student_email');
  if v_student is null then raise exception 'No account with that student email. Create it through the coach invite link first.'; end if;
 else
  -- No email given: the coach's one student whose name contains the demo label.
  select count(*), min(cs.student_id::text)::uuid into v_cnt, v_student from public.coach_students cs join public.profiles pr on pr.id=cs.student_id
   where cs.coach_id=v_coach and cs.student_id<>v_coach
     and replace(pr.full_name, chr(8204), ' ') like '%'||replace(p->>'student_name', chr(8204), ' ')||'%';
  if v_cnt>1 then raise exception 'More than one student named like "%"; pass --student-email', p->>'student_name'; end if;
  if v_cnt=0 then v_student:=null; end if;
 end if;
 if v_student is null then
  insert into import_report(section,action,detail) values ('student','missing','demo student not found (create «شاگرد آزمایشی — دو برنامه واقعی» via the coach invite link); programs are not written');
 else
  -- A coach may follow their own program (dual-role account), but only when explicitly requested.
  if v_student=v_coach and not coalesce((p->>'allow_coach_as_student')::boolean,false) then
   raise exception 'The demo student must not be the coach account (pass --allow-coach-as-student to import for your own account)'; end if;
  if not exists(select 1 from public.coach_students where coach_id=v_coach and student_id=v_student) then
   raise exception 'That account is not linked to this coach. Accept the coach invite with it first.'; end if;
  if exists(select 1 from public.programs g where g.student_id=v_student and coalesce(g.external_key,'') not in (select x->>'external_key' from jsonb_array_elements(p->'programs') x)) then
   raise exception 'That student already has other programs; refusing to mix the demo import into a real student.'; end if;
  select left(u.email,2)||'***@'||split_part(u.email,'@',2) into mask from auth.users u where u.id=v_student;
  insert into import_report(section,action,detail) values ('student','resolved',mask||'  (id '||left(v_student::text,8)||'…)');
 end if;

 -- 3. Coach exercise library: reuse by import key or English name, insert the rest.
 create temp table lib_map(key text primary key, id uuid) on commit drop;
 for r in select value from jsonb_array_elements(p->'exercises') loop
  select id into v_id from public.coach_exercise_library where coach_id=v_coach
   and (external_key=r->>'key' or lower(btrim(name_en))=lower(r->>'name_en')) order by (external_key=r->>'key') desc nulls last limit 1;
  if v_id is null then
   insert into public.coach_exercise_library(coach_id,external_key,name_fa,name_en,category,instructions,video_url)
    values (v_coach,r->>'key',r->>'name_fa',r->>'name_en',r->>'category',coalesce(r->>'instructions',''),nullif(r->>'video_url',''))
    returning id into v_id; v_ex_ins:=v_ex_ins+1;
   insert into import_report(section,action,detail) values ('exercise library','insert',(r->>'name_en')||' / '||(r->>'name_fa'));
  else v_ex_reuse:=v_ex_reuse+1;
   insert into import_report(section,action,detail) values ('exercise library','reuse',(r->>'name_en'));
  end if;
  insert into lib_map values (r->>'key', v_id);
 end loop;

 -- 4. Coach food library: generic entries only; quantities stay on each program row.
 for r in select value from jsonb_array_elements(p->'foods') loop
  select id into v_id from public.coach_food_library where coach_id=v_coach
   and (external_key=r->>'key' or btrim(name)=r->>'name') limit 1;
  if v_id is null then
   insert into public.coach_food_library(coach_id,external_key,name,portion,instructions,review_status,source_text)
    values (v_coach,r->>'key',r->>'name','','',case when (r->>'approved')::boolean then 'approved' else 'needs_review' end,r->>'source_text')
    returning id into v_id; v_food_ins:=v_food_ins+1;
   insert into import_report(section,action,detail) values ('food library','insert',r->>'name');
  else v_food_reuse:=v_food_reuse+1;
   insert into import_report(section,action,detail) values ('food library','reuse',r->>'name');
  end if;
  insert into lib_map values (r->>'key', v_id);
 end loop;

 -- 5. Programs: created once per external key as DRAFTS; never modified on re-runs.
 if v_student is not null then
  for r in select value from jsonb_array_elements(p->'programs') loop
   select id into v_prog from public.programs where coach_id=v_coach and student_id=v_student and external_key=r->>'external_key';
   if v_prog is not null then
    insert into import_report(section,action,detail) values ('program','reuse',(r->>'external_key')||' → '||v_prog||' ('||(select status from public.programs where id=v_prog)||', unchanged)');
    continue;
   end if;
   insert into public.programs(coach_id,student_id,title,status,external_key,source_document_date,coach_notes)
    values (v_coach,v_student,r->>'title','draft',r->>'external_key',r->>'source_document_date',r->>'coach_notes') returning id into v_prog;
   for d in select value from jsonb_array_elements(r->'days') loop
    insert into public.workout_days(program_id,day_index,title,description) values (v_prog,(d->>'day_index')::smallint,d->>'title',d->>'description');
    for e in select value from jsonb_array_elements(d->'exercises') loop
     insert into public.workout_exercises(program_id,day_index,sort_order,name_fa,name_en,sets,reps,instructions,category,rest_seconds,per_side,review_note,library_exercise_id)
      values (v_prog,(d->>'day_index')::smallint,(e->>'sort_order')::int,e->>'name_fa',e->>'name_en',nullif(e->>'sets','')::smallint,e->>'reps',
       e->>'instructions',e->>'category',nullif(e->>'rest_seconds','')::smallint,(e->>'per_side')::boolean,e->>'review_note',(select id from lib_map where key=e->>'lib'));
    end loop;
   end loop;
   for e in select value from jsonb_array_elements(r->'meals') loop
    insert into public.meal_options(program_id,meal_type,name,portion,instructions,ingredients,review_status,review_note,source_text,library_food_id,created_at)
     values (v_prog,e->>'meal_type',e->>'name',e->>'portion',e->>'instructions',e->>'ingredients',
      case when coalesce((e->>'approved')::boolean,false) then 'approved' else 'needs_review' end,e->>'review_note',e->>'source_text',
      (select id from lib_map where key=e->>'lib'),now()+make_interval(secs=>(e->>'sort')::int));
   end loop;
   insert into import_report(section,action,detail) values ('program','insert',(r->>'external_key')||' → '||v_prog||' (draft) · '
    ||(select count(*) from public.workout_days where program_id=v_prog)||' days · '
    ||(select count(*) from public.workout_exercises where program_id=v_prog)||' exercise rows · '
    ||(select count(*) from public.meal_options where program_id=v_prog)||' food options ('
    ||(select count(*) from public.meal_options where program_id=v_prog and review_status='needs_review')||' need review)');
  end loop;
 end if;
 insert into import_report(section,action,detail) values ('summary','libraries',
  format('exercises: %s new, %s reused · foods: %s new, %s reused', v_ex_ins, v_ex_reuse, v_food_ins, v_food_reuse));
 if p->>'mode'='editor-dry' then
  -- SQL Editor dry-run: abort so every change is rolled back, and show the report as the message.
  raise exception E'DRY RUN OK — nothing was written.\n%', (select string_agg(section||' | '||action||' | '||detail, E'\n' order by seq) from import_report);
 end if;
end
$fitflow$;
select section, action, detail from import_report order by seq;
`;
// psql: explicit transaction. SQL Editor: the editor wraps the script in one transaction itself.
const sql=editor?`-- FitFlow program import (${apply?'APPLY — writes data':'DRY RUN — aborts on purpose, nothing is written'}). Paste into the Supabase SQL Editor and Run.\ndrop table if exists pg_temp.import_report, pg_temp.lib_map;\n${body.replaceAll(' on commit drop','')}`
 :`\\set ON_ERROR_STOP 1\n\\pset footer off\nbegin;\n${body}${apply?'commit;':'rollback;'}\n`;

const emit=opt('emit-sql');
if(emit){fs.writeFileSync(emit,sql);console.log(`Wrote ${apply?'APPLY':'DRY-RUN'} SQL to ${emit}`);process.exit(0);}
// Read the connection string from the environment or the git-ignored .env.local, so it never
// has to be typed on the command line (shell history) or pasted anywhere.
const fromEnvFile=()=>{try{return fs.readFileSync(path.join(root,'.env.local'),'utf8').match(/^FITFLOW_DB_URL=(.+)$/m)?.[1]?.trim();}catch{return undefined;}};
const db=process.env.FITFLOW_DB_URL||fromEnvFile();
if(!db){console.error('Add FITFLOW_DB_URL=<Postgres connection string> to .env.local (or the environment), or use --emit-sql <file>.');process.exit(1);}
const host=new URL(db).hostname;
console.log(`${apply?'APPLY':'DRY-RUN (rolled back)'} against ${host} · nutrition source: ${useTranscription?'screenshot transcription':'seed JSON'}\n`);
const out=execFileSync('psql',[db,'-X','-q','-v','ON_ERROR_STOP=1','-P','pager=off','-f','-'],{input:sql,encoding:'utf8'});
console.log(out);
