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
for(const name of ['dates','progress','profile','video','errors']){
 const src=fs.readFileSync(path.join(root,'lib/student',`${name}.ts`),'utf8');
 const js=ts.transpileModule(src,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText
  .replace(/from '\.\/([a-z-]+)'/g,"from './$1.mjs'");
 fs.writeFileSync(path.join(out,`${name}.mjs`),js);
}
const load=n=>import(path.join(out,`${n}.mjs`));
const dates=await load('dates'),progress=await load('progress'),profile=await load('profile'),video=await load('video'),errors=await load('errors');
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

fs.rmSync(out,{recursive:true,force:true});
console.log(`PASS: ${checks} student logic checks (dates, progress, onboarding validation, video rules, errors)`);
