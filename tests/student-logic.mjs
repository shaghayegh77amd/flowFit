// Unit tests for the pure student-app modules in lib/student (dates, progress,
// profile validation, video rules, error mapping). Transpiled with the project's
// own TypeScript so no extra test dependency is needed.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const ts=require('typescript');
const root=path.resolve(import.meta.dirname,'..');
const out=fs.mkdtempSync(path.join(os.tmpdir(),'fitflow-student-'));
for(const name of ['dates','progress','profile','video','errors','time','schedule','meals']){
 const src=fs.readFileSync(path.join(root,'lib/student',`${name}.ts`),'utf8');
 const js=ts.transpileModule(src,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText
  .replace(/from '\.\/([a-z-]+)'/g,"from './$1.mjs'");
 fs.writeFileSync(path.join(out,`${name}.mjs`),js);
}
const load=n=>import(path.join(out,`${n}.mjs`));
const dates=await load('dates'),progress=await load('progress'),profile=await load('profile'),video=await load('video'),errors=await load('errors');
const time=await load('time'),schedule=await load('schedule'),meals=await load('meals');
{const src=fs.readFileSync(path.join(root,'lib/exerciseDemo.ts'),'utf8');
 fs.writeFileSync(path.join(out,'exerciseDemo.mjs'),ts.transpileModule(src,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText);}
const exerciseDemo=await load('exerciseDemo');
let checks=0;const ok=(fn,msg)=>{try{fn();checks++;}catch(e){e.message=`${msg}: ${e.message}`;throw e;}};

// Weeks start on Saturday (day 0), matching the weekly-plan RPCs.
ok(()=>{assert.equal(dates.weekStart(new Date(2026,11,3)),'2026-11-28');assert.equal(dates.weekDayIndex(new Date(2026,10,28)),0);assert.equal(dates.weekDayIndex(new Date(2026,11,4)),6);},'Saturday week start');
ok(()=>{assert.equal(dates.weekStart(new Date(2026,10,28)),'2026-11-28');assert.equal(dates.shiftWeek('2026-11-28',1),'2026-12-05');assert.equal(dates.addDays('2026-02-27',2),'2026-03-01');},'week arithmetic across month ends');
ok(()=>assert.equal(dates.daysBetween('2026-12-01','2026-12-31'),30),'daysBetween');

// Progress never invents values.
ok(()=>{const s=progress.weightSeries({weight:null,date:null},[{created_at:'2026-02-01T10:00:00Z',weight_kg:79},{created_at:'2026-01-01T10:00:00Z',weight_kg:null}]);assert.deepEqual(s.map(p=>p.weight),[79]);},'weight series skips missing weights');
ok(()=>{const s=progress.weightSeries({weight:82,date:'2026-01-01T00:00:00Z'},[{created_at:'2026-02-01T10:00:00Z',weight_kg:80}]);assert.deepEqual(s.map(p=>[p.source,p.weight]),[['profile',82],['check-in',80]]);},'baseline before check-ins');
const logs=[{exercise_id:'a',performed_on:'2026-12-01',completed:true,weight_kg:60,actual_reps:'10',set_logs:[{reps:'10',weight_kg:55,done:true},{reps:'8',weight_kg:62.5,done:true}]},
 {exercise_id:'a',performed_on:'2026-12-03',completed:false,weight_kg:null,actual_reps:'',set_logs:[]},
 {exercise_id:'b',performed_on:'2026-12-03',completed:true,weight_kg:20,actual_reps:'12',set_logs:null}];
ok(()=>{const h=progress.sessionHistory(logs);assert.deepEqual(h.map(x=>[x.date,x.completed,x.logged]),[['2026-12-03',1,2],['2026-12-01',1,1]]);},'session history counts only completed');
ok(()=>{const e=progress.exerciseHistory(logs);const a=e.find(x=>x.exercise_id==='a');assert.equal(a.best,62.5);assert.equal(a.last.date,'2026-12-03');assert.equal(a.last.top,null);assert.equal(e.find(x=>x.exercise_id==='b').best,20);},'per-exercise best uses set logs, legacy fallback');
ok(()=>{assert.equal(progress.checkInStatus(null,null,'2026-12-03').state,'due');const s=progress.checkInStatus('2026-11-20T08:00:00Z',null,'2026-12-03');assert.equal(s.state,'ok');assert.equal(s.dueOn,'2026-12-20');assert.equal(progress.checkInStatus('2026-11-01T08:00:00Z',null,'2026-12-03').state,'due');assert.equal(progress.checkInStatus('2026-11-05T08:00:00Z',null,'2026-12-03').state,'soon');},'monthly check-in status');
ok(()=>{assert.equal(progress.programPeriod(null,null,'2026-12-03'),null);const a=progress.programPeriod('2026-12-01','2026-12-30','2026-12-03');assert.equal(a.state,'active');assert.equal(a.total,30);assert.equal(a.elapsed,2);assert.equal(progress.programPeriod('2026-11-01','2026-11-30','2026-12-03').state,'ended');assert.equal(progress.programPeriod('2026-12-01','2026-12-08','2026-12-03').state,'ending');assert.equal(progress.programPeriod('2026-12-10','2026-12-30','2026-12-03').state,'upcoming');},'program period');

// Questionnaire validation mirrors the DB constraints and supports resuming.
const basics=profile.ONBOARDING_STEPS[0].fields;
ok(()=>{const e=profile.validateFields(basics,{full_name:'ع',age:'17',height_cm:'170',weight_kg:''});assert.ok(e.full_name&&e.age&&e.weight_kg);assert.ok(!e.height_cm);},'basics validation');
ok(()=>{assert.deepEqual(profile.validateFields(basics,{full_name:'سارا محمدی',age:'28',height_cm:'165.5',weight_kg:'61.2'}),{});},'valid basics');
ok(()=>{const loc=profile.ONBOARDING_STEPS.find(s=>s.key==='training').fields;assert.ok(profile.validateFields(loc,{training_location:'beach'}).training_location);},'choice validation');
ok(()=>{const row=profile.toProfileColumns(basics,{full_name:'x',age:'28',height_cm:'',weight_kg:'70.5'});assert.deepEqual(row,{age:28,height_cm:null,weight_kg:70.5});},'columns exclude full_name and null blanks');
ok(()=>{assert.equal(profile.resumeStep(null,''),0);assert.equal(profile.resumeStep({age:28,height_cm:170,weight_kg:70,onboarding_step:3},'سارا'),1);
 const full={age:28,height_cm:170,weight_kg:70,goal:'قدرت',weekly_sessions:3,training_location:'gym',meals_per_day:4,activity_level:'normal',onboarding_step:5};assert.equal(profile.resumeStep(full,'سارا'),5);},'resume at first incomplete or saved step');

// Video rules match the private bucket.
ok(()=>{assert.equal(video.validateVideo({type:'video/mp4',name:'a.mp4',size:1000}),null);assert.ok(video.validateVideo({type:'video/x-msvideo',name:'a.avi',size:1000}));assert.ok(video.validateVideo({type:'video/mp4',name:'a.mp4',size:31*1024*1024}));assert.ok(video.validateVideo({type:'video/mp4',name:'a.mp4',size:0}));},'video validation');
ok(()=>{assert.equal(video.videoMime({type:'',name:'clip.MOV'}),'video/quicktime');assert.equal(video.videoExtension('video/quicktime'),'mov');},'MIME fallback by extension');

// Errors are localized and never echo raw database text.
ok(()=>{assert.match(errors.friendlyError({message:'JWT expired'}),/نشست/);assert.match(errors.friendlyError({message:'TypeError: Failed to fetch'}),/اینترنت/);assert.match(errors.friendlyError({message:'Weekly allowance exceeded for this meal'}),/سقف/);assert.equal(errors.friendlyError({message:'relation "x" does not exist'},'fallback'),'fallback');},'friendly errors');
// Exercise demos always use the coach-selected mascot; a missing variant is a placeholder, never the other mascot.
ok(()=>{const info={id:'barbell-squat',name_fa:'اسکوات',verified:true,variants:{female:true,male:true}};
 for(const c of ['female','male']){const d=exerciseDemo.pickDemo(info,c);assert.equal(d.character,c);assert.equal(d.sources.webp,`/exercise-animations/barbell-squat/${c}.webp`);assert.equal(d.sources.poster,`/exercise-animations/barbell-squat/poster-${c}.webp`);}
 assert.equal(exerciseDemo.pickDemo({...info,variants:{female:true,male:false}},'male'),null);
 assert.equal(exerciseDemo.pickDemo(null,'female'),null);
 assert.equal(exerciseDemo.DEFAULT_CHARACTER,'female');},'coach-selected mascot demo');

// ---- Time-aware Home: fake clocks, time zones, day boundaries, DST -------------------
const T='Asia/Tehran',NY='America/New_York';
const at=(iso)=>Date.parse(iso); // fake clock: an explicit instant
ok(()=>{
 // 2026-12-05 20:45 UTC is already Sunday 00:15 in Tehran (UTC+3:30) but still Saturday in New York.
 const ms=at('2026-12-05T20:45:00Z');
 assert.deepEqual(time.zonedNow(ms,T),{date:'2026-12-06',minutes:15,weekday:1});
 assert.equal(time.zonedNow(ms,NY).date,'2026-12-05');assert.equal(time.zonedNow(ms,NY).weekday,0);
},'local date follows the student zone, not the server');
ok(()=>{
 assert.equal(time.zonedTimeToEpoch('2026-12-05','09:00',T),at('2026-12-05T05:30:00Z'));
 // US spring-forward 2026-03-08: 09:00 is EDT (UTC-4); the day before it is EST (UTC-5).
 assert.equal(time.zonedTimeToEpoch('2026-03-08','09:00',NY),at('2026-03-08T13:00:00Z'));
 assert.equal(time.zonedTimeToEpoch('2026-03-07','09:00',NY),at('2026-03-07T14:00:00Z'));
 // Fall-back 2026-11-01: 09:00 is EST again.
 assert.equal(time.zonedTimeToEpoch('2026-11-01','09:00',NY),at('2026-11-01T14:00:00Z'));
 // A wall time skipped by the gap resolves to a real instant after it.
 assert.ok(time.zonedTimeToEpoch('2026-03-08','02:30',NY)>=at('2026-03-08T07:00:00Z'));
},'wall time → instant across DST changes');
ok(()=>{assert.equal(time.normalizeTime('09:00:00'),'09:00');assert.equal(time.normalizeTime('24:00'),null);assert.equal(time.clockLabel('09:05'),'۹:۰۵');assert.equal(time.durationLabel(135),'۲ ساعت و ۱۵ دقیقه');assert.equal(time.durationLabel(45),'۴۵ دقیقه');assert.ok(time.isValidTimeZone(T)&&!time.isValidTimeZone('Mars/Base'));assert.equal(time.greetingFor(8*60),'صبح بخیر');assert.equal(time.greetingFor(23*60),'شب بخیر');},'clock formatting');

// Program: three coach sessions (0,1,2), two exercises each.
const ex=[0,1,2].flatMap(s=>[{id:`e${s}a`,day_index:s},{id:`e${s}b`,day_index:s}]);
const sessions=[0,1,2];
// "I work out Saturdays, Mondays and Wednesdays at 9:00" (week of Saturday 2026-12-05).
const tpl=[{day_of_week:0,start_time:'09:00',workout_day_index:null},{day_of_week:2,start_time:'09:00',workout_day_index:null},{day_of_week:4,start_time:'09:00',workout_day_index:null}];
const W='2026-12-05',W2='2026-12-12';
const occ=[...schedule.resolveWeek({weekStart:W,sessions,template:tpl,weekPlan:[]}),...schedule.resolveWeek({weekStart:W2,sessions,template:tpl,weekPlan:[]})];
ok(()=>{const w=occ.filter(o=>o.date<W2);assert.deepEqual(w.map(o=>[o.date,o.session,o.time,o.source]),[['2026-12-05',0,'09:00','recurring'],['2026-12-07',1,'09:00','recurring'],['2026-12-09',2,'09:00','recurring']]);},'recurring weekdays get coach sessions in order');
ok(()=>{const r=schedule.resolveWeek({weekStart:W,sessions,template:[{day_of_week:0,start_time:'07:00',workout_day_index:2},{day_of_week:3,start_time:'18:00',workout_day_index:null}],weekPlan:[]});assert.deepEqual(r.map(o=>[o.dayOfWeek,o.session]),[[0,2],[3,0]]);},'explicit preferred session kept, rest filled');
ok(()=>{const r=schedule.resolveWeek({weekStart:W,sessions,template:tpl,weekPlan:[{day_of_week:1,workout_day_index:2},{day_of_week:2,workout_day_index:0}]});
 assert.deepEqual(r.map(o=>[o.date,o.session,o.time,o.source]),[['2026-12-06',2,null,'week-plan'],['2026-12-07',0,'09:00','week-plan']]);},'weekly plan takes precedence over the recurring default; time comes from the template');
ok(()=>{assert.deepEqual(schedule.resolveWeek({weekStart:W,sessions:[],template:tpl,weekPlan:[]}),[]);assert.deepEqual(schedule.computeHero({nowMs:at('2026-12-05T05:00:00Z'),tz:T,occurrences:[],sessions:[],exercises:[],logs:[],weekStart:W}),{kind:'no-sessions'});},'no published program → no invented sessions');
ok(()=>{const e=schedule.validateSchedule([{day_of_week:0,start_time:'09:00',workout_day_index:1},{day_of_week:2,start_time:'',workout_day_index:1},{day_of_week:3,start_time:'10:00',workout_day_index:9}],sessions);assert.ok(e['2']&&e['3']&&!e['0']);},'schedule validation: time required, sessions unique and approved');

const hero=(iso,logs=[],o=occ)=>schedule.computeHero({nowMs:at(iso),tz:T,occurrences:o,sessions,exercises:ex,logs,weekStart:W});
// Tehran 09:00 on Saturday 2026-12-05 = 05:30 UTC.
ok(()=>{const h=hero('2026-12-05T00:30:00Z');assert.equal(h.kind,'today');assert.equal(h.phase,'later');assert.equal(h.minutesUntil,300);},'04:00 local → workout later today');
ok(()=>{const h=hero('2026-12-05T04:30:00Z');assert.equal(h.phase,'soon');assert.equal(h.minutesUntil,60);},'08:00 local → approaching');
ok(()=>{assert.equal(hero('2026-12-05T05:15:00Z').phase,'due');assert.equal(hero('2026-12-05T06:30:00Z').phase,'due');},'08:45–10:00 local → شروع تمرین');
ok(()=>{const h=hero('2026-12-05T08:00:00Z');assert.equal(h.kind,'today');assert.equal(h.phase,'passed');},'time passed → still today, never auto-missed or completed');
const logsFor=(s,date,n=2)=>[`e${s}a`,`e${s}b`].slice(0,n).map(id=>({exercise_id:id,performed_on:date,completed:true}));
ok(()=>{const h=hero('2026-12-05T06:00:00Z',logsFor(0,'2026-12-05',1));assert.equal(h.kind,'in-progress');assert.deepEqual(h.progress,{done:1,total:2});},'partly logged → continue');
ok(()=>{const h=hero('2026-12-05T07:00:00Z',logsFor(0,'2026-12-05'));assert.equal(h.kind,'done');assert.equal(h.next.date,'2026-12-07');assert.equal(h.next.session,1);},'completed → completion state with next session');
ok(()=>{const h=hero('2026-12-07T05:30:00Z',logsFor(1,'2026-12-06'));assert.equal(h.kind,'done');assert.equal(h.completedOn,'2026-12-06');},'session done earlier this week is not prompted again');
ok(()=>{const h=hero('2026-12-06T08:00:00Z');assert.equal(h.kind,'rest');assert.equal(h.next.date,'2026-12-07');},'rest day → next workout, no urgent CTA');
ok(()=>{const h=hero('2026-12-05T20:45:00Z');assert.equal(h.kind,'rest');assert.equal(h.next.date,'2026-12-07');},'after local midnight the hero moves to the new local day');
ok(()=>{const h=hero('2026-12-10T10:00:00Z');assert.equal(h.kind,'rest');assert.equal(h.next.date,'2026-12-12');},'reopened days later → next week occurrence');
ok(()=>{const h=hero('2026-12-06T08:00:00Z',[],[]);assert.deepEqual(h,{kind:'unscheduled',session:0,allDoneThisWeek:false});const h2=hero('2026-12-06T08:00:00Z',logsFor(0,'2026-12-05'),[]);assert.equal(h2.session,1);},'no schedule → next open session suggested');
ok(()=>{const ny=schedule.computeHero({nowMs:at('2026-12-05T13:50:00Z'),tz:NY,occurrences:occ,sessions,exercises:ex,logs:[],weekStart:W});assert.equal(ny.phase,'due');assert.equal(ny.minutesUntil,10);},'same schedule evaluated in another zone');
ok(()=>{assert.equal(schedule.phaseFor(121),'later');assert.equal(schedule.phaseFor(21),'soon');assert.equal(schedule.phaseFor(20),'due');assert.equal(schedule.phaseFor(-90),'due');assert.equal(schedule.phaseFor(-91),'passed');assert.equal(schedule.phaseFor(30,{soonMinutes:60,dueEarlyMinutes:40,dueLateMinutes:10}),'due');},'configurable windows');
ok(()=>{const c=schedule.weeklyCompletion({occurrences:occ,sessions,exercises:ex,logs:[...logsFor(0,'2026-12-05'),...logsFor(1,'2026-12-07',1),...logsFor(2,'2026-11-30')],weekStart:W,today:'2026-12-07'});assert.deepEqual(c,{done:1,target:3,scheduled:true});
 assert.deepEqual(schedule.weeklyCompletion({occurrences:[],sessions,exercises:ex,logs:[],weekStart:W,today:'2026-12-07'}),{done:0,target:3,scheduled:false});},'weekly completion counts only fully completed sessions this week');

// Meals: actual sections only, local time, soft defaults.
ok(()=>{const types=['breakfast','lunch','snack2','dinner'];
 assert.deepEqual(meals.pickMeal({nowMinutes:8*60+10,types}),{key:'breakfast',minutes:480,when:'now'});
 assert.equal(meals.pickMeal({nowMinutes:11*60,types}).key,'lunch');assert.equal(meals.pickMeal({nowMinutes:11*60,types}).when,'next');
 assert.equal(meals.pickMeal({nowMinutes:20*60+40,types}).key,'dinner');
 assert.deepEqual(meals.pickMeal({nowMinutes:23*60,types}),{key:'breakfast',minutes:480,when:'tomorrow'});},'meal follows local time');
ok(()=>{assert.equal(meals.pickMeal({nowMinutes:11*60,types:['breakfast','dinner']}).key,'dinner');assert.equal(meals.pickMeal({nowMinutes:12*60,types:[]}),null);},'nonexistent sections are never shown');
ok(()=>{assert.equal(meals.pickMeal({nowMinutes:16*60+10,types:['lunch','preworkout','dinner'],workoutTime:'17:00'}).key,'preworkout');assert.equal(meals.pickMeal({nowMinutes:16*60+10,types:['lunch','preworkout','dinner']}).key,'dinner');},'pre-workout tied to today\'s workout time');
ok(()=>{assert.equal(meals.pickMeal({nowMinutes:9*60+40,types:['breakfast','lunch'],prefs:{breakfast:'10:00'}}).key,'breakfast');assert.deepEqual(meals.cleanMealTimes({breakfast:'07:30',lunch:'bad',dinner:'20:00'},['breakfast','lunch']),{breakfast:'07:30'});},'meal-time preferences');

// Weight tracking: real points only, gentle reminder, goal-aware wording.
ok(()=>{const s=progress.weightSeries({weight:80,date:'2026-11-01T08:00:00Z'},[{created_at:'2026-11-20T08:00:00Z',weight_kg:79}],[{measured_on:'2026-11-20',weight_kg:78.8},{measured_on:'2026-11-27',weight_kg:78.4}]);
 assert.deepEqual(s.map(p=>[p.date,p.weight,p.source]),[['2026-11-01',80,'profile'],['2026-11-20',78.8,'weekly'],['2026-11-27',78.4,'weekly']]);},'weekly weights merge with one value per date');
ok(()=>{assert.equal(progress.baselineWeight([],72),72);assert.equal(progress.baselineWeight([{changes:{weight_kg:{from:75,to:74}}}],74),75);assert.equal(progress.baselineWeight([{changes:{}}],74),null);},'baseline weight');
ok(()=>{const r=progress.weightReminder;
 assert.equal(r({latest:'2026-11-27',today:'2026-12-03',snoozedUntil:null,checkInDue:false}).due,false);
 assert.equal(r({latest:'2026-11-26',today:'2026-12-03',snoozedUntil:null,checkInDue:false}).due,true);
 assert.equal(r({latest:'2026-11-20',today:'2026-12-03',snoozedUntil:'2026-12-05',checkInDue:false}).due,false);
 assert.equal(r({latest:'2026-11-20',today:'2026-12-05',snoozedUntil:'2026-12-05',checkInDue:false}).due,true);
 assert.equal(r({latest:'2026-11-20',today:'2026-12-03',snoozedUntil:null,checkInDue:true}).due,false);
 assert.equal(r({latest:'2026-12-03',today:'2026-12-03',snoozedUntil:null,checkInDue:false}).due,false);},'weekly weigh-in reminder: due, snoozed, recorded, never with a due check-in');
ok(()=>{assert.equal(progress.goalDirection('کاهش چربی'),'lose');assert.equal(progress.goalDirection('افزایش حجم عضلانی'),'gain');assert.equal(progress.goalDirection('افزایش قدرت'),null);assert.equal(progress.goalDirection(''),null);},'goal direction only when stated');
ok(()=>{const j=progress.programJourney('2026-12-01','2026-12-28','2026-12-16');assert.deepEqual([j.state,j.week,j.totalWeeks,j.daysLeft],['active',3,4,12]);
 assert.equal(progress.programJourney('2026-12-10','2027-01-06','2026-12-03').state,'upcoming');assert.equal(progress.programJourney('2026-11-01','2026-11-28','2026-12-03').state,'ended');assert.equal(progress.programJourney(null,'2026-12-28','2026-12-03').state,'undated');},'program journey from real dates');

fs.rmSync(out,{recursive:true,force:true});
console.log(`PASS: ${checks} student logic checks (dates, progress, onboarding validation, video rules, errors, time zones, schedule, meals, weight)`);
