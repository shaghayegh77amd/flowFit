'use client';
import {useMemo,useState} from 'react';
import {createClient} from '@/lib/supabase/browser';
import type {WorkoutExercise} from '@/lib/catalog';
import {faNumber,longDate} from '@/lib/student/dates';
import {friendlyError} from '@/lib/student/errors';
import type {SetLog} from '@/lib/student/progress';
import {FitIcon} from '@/components/ui/FitIcon';
import {ExerciseDemo} from '@/components/student/ExerciseDemo';
import {ExerciseVideoUpload} from '@/components/student/ExerciseVideoUpload';
import {pickDemo,type DemoInfo,type MascotCharacter} from '@/lib/exerciseDemo';

export type ExerciseLog = {completed:boolean;sets:SetLog[];notes:string};
export type Submission = {id:string;exercise_id:string;status:string;coach_feedback:string;created_at:string;reviewed_at:string|null};
type Context = {date:string;programId:string;studentId:string;coachId:string};

const blankSets=(n:number):SetLog[]=>Array.from({length:n},()=>({reps:'',weight_kg:null,done:false}));
const formatRest=(s:number)=>s>=60?`${faNumber(Math.floor(s/60))} دقیقه${s%60?` و ${faNumber(s%60)} ثانیه`:''}`:`${faNumber(s)} ثانیه`;

export function ExerciseCard({exercise,order,initial,submissions,ctx,demo,character,onSaved}:{exercise:WorkoutExercise;order:number;initial:ExerciseLog|null;submissions:Submission[];ctx:Context;demo:DemoInfo|null;character:MascotCharacter;onSaved:(id:string,log:ExerciseLog)=>void}){
 // Timed / distance rows (e.g. treadmill) have no set count; log them as one entry.
 const prescribed=exercise.sets??1;
 const start=():ExerciseLog=>initial?{...initial,sets:initial.sets.length?[...initial.sets,...blankSets(Math.max(0,prescribed-initial.sets.length))]:blankSets(prescribed)}:{completed:false,sets:blankSets(prescribed),notes:''};
 const [log,setLog]=useState<ExerciseLog>(start);
 const [open,setOpen]=useState(Boolean(initial)),[videoOpen,setVideoOpen]=useState(false);
 const [saving,setSaving]=useState(false),[error,setError]=useState(''),[savedAt,setSavedAt]=useState(initial?'saved':'');
 const latest=submissions[0];
 // stable object so logging sets never re-renders the animation
 const picked=useMemo(()=>pickDemo(demo,character),[demo,character]);
 const doneSets=log.sets.filter(s=>s.done).length;

 function updateSet(i:number,part:Partial<SetLog>){
  setSavedAt('');
  setLog(l=>{const sets=l.sets.map((s,j)=>j===i?{...s,...part}:s);const allDone=sets.length>0&&sets.every(s=>s.done);return {...l,sets,completed:part.done!==undefined?allDone||(l.completed&&part.done):l.completed};});
 }
 async function save(){
  setSaving(true);setError('');
  const filled=log.sets.filter(s=>s.done||s.reps.trim()||s.weight_kg!==null);
  const {error:err}=await createClient().rpc('save_exercise_log',{p_exercise_id:exercise.id,p_performed_on:ctx.date,p_completed:log.completed,p_sets:filled,p_notes:log.notes});
  if(err)setError(friendlyError(err,'ثبت انجام نشد. اطلاعاتت هنوز اینجاست؛ دوباره تلاش کن.'));
  else{setSavedAt(new Date().toLocaleTimeString('fa-IR',{hour:'2-digit',minute:'2-digit'}));onSaved(exercise.id,{...log,sets:filled});}
  setSaving(false);
 }

 return <article className={`sa-exercise ${log.completed?'done':''}`} aria-labelledby={`ex-${exercise.id}`}>
  <header className="sa-exercise-head"><span className="sa-exercise-order" aria-hidden="true">{log.completed?<FitIcon name="check" size={16}/>:faNumber(order)}</span>
   <div><h3 id={`ex-${exercise.id}`}>{exercise.name_fa}</h3>{exercise.name_en&&<p className="sa-exercise-en" dir="ltr" lang="en">{exercise.name_en}</p>}</div></header>
  <div className={`sa-exercise-main ${picked?'':'no-demo'}`}>
  <ExerciseDemo demo={picked} exerciseName={exercise.name_fa} preferred={character}/>
  <div className="sa-exercise-info">
  <div className="sa-prescription">{exercise.sets!==null&&<span><b>{faNumber(exercise.sets)}</b> ست</span>}<span><b>{exercise.reps}</b>{exercise.sets!==null&&!/[آ-ی]/.test(exercise.reps)?' تکرار':''}</span>{exercise.per_side&&!/هر (سمت|پا|دست)/.test(exercise.reps)&&<span className="sa-per-side">هر سمت / هر پا</span>}{exercise.rest_seconds!==null&&<span><FitIcon name="clock" size={13}/> استراحت <b>{formatRest(exercise.rest_seconds)}</b></span>}</div>
  {exercise.instructions.trim()?<div className="sa-coach-cues"><b><FitIcon name="book" size={14}/> نکات اجرا از مربی</b>{exercise.instructions.split(/\r?\n/).filter(Boolean).map((p,i)=><p key={i}>{p}</p>)}</div>:null}
  </div>
  </div>

  <div className="sa-exercise-actions">
   <button type="button" className={open?'secondary small sa-log-toggle':'small sa-log-toggle'} aria-expanded={open} onClick={()=>setOpen(o=>!o)}><FitIcon name="edit" size={15}/> {open?'بستن ثبت':'ثبت ست‌ها'}{doneSets?` (${faNumber(doneSets)}/${faNumber(log.sets.length)})`:''}</button>
   <button type="button" className="quiet small sa-video-toggle" aria-expanded={videoOpen} onClick={()=>setVideoOpen(o=>!o)}><FitIcon name="camera" size={15}/> {latest?'ویدیوی جدید':'ارسال ویدیو'}<span className="sr-only"> اجرای {exercise.name_fa} برای مربی</span></button>
  </div>

  {open&&<div className="sa-set-logger">
   <div className="sa-set-table" role="table" aria-label={`ثبت ست‌های ${exercise.name_fa}`}>
    <div className="sa-set-row head" role="row"><span role="columnheader">ست</span><span role="columnheader">تکرار</span><span role="columnheader">وزنه (kg)</span><span role="columnheader">انجام شد</span></div>
    {log.sets.map((s,i)=><div className={`sa-set-row ${s.done?'done':''}`} role="row" key={i}>
     <span role="cell" className="sa-set-num">{faNumber(i+1)}</span>
     <span role="cell"><input inputMode="numeric" aria-label={`تکرار ست ${i+1}`} maxLength={20} placeholder={exercise.reps} value={s.reps} onChange={e=>updateSet(i,{reps:e.target.value})}/></span>
     <span role="cell"><input type="number" inputMode="decimal" min={0} max={1000} step={0.5} aria-label={`وزنه ست ${i+1}`} placeholder="—" value={s.weight_kg??''} onChange={e=>updateSet(i,{weight_kg:e.target.value===''?null:Number(e.target.value)})}/></span>
     <span role="cell"><label className="sa-set-check"><input type="checkbox" checked={s.done} onChange={e=>updateSet(i,{done:e.target.checked})}/><span className="sr-only">ست {i+1} انجام شد</span></label></span>
    </div>)}
   </div>
   {log.sets.length<20&&<button type="button" className="sa-text-button" onClick={()=>{setSavedAt('');setLog(l=>({...l,sets:[...l.sets,...blankSets(1)]}));}}><FitIcon name="plus" size={14}/> ست اضافه (فقط برای ثبت؛ برنامه مربی تغییر نمی‌کنه)</button>}
   <label className="sa-field">یادداشت (اختیاری)<textarea rows={2} maxLength={2000} value={log.notes} placeholder="مثلاً ست آخر سنگین بود" onChange={e=>{setSavedAt('');setLog(l=>({...l,notes:e.target.value}));}}/></label>
   <label className="sa-complete-toggle"><input type="checkbox" checked={log.completed} onChange={e=>{setSavedAt('');setLog(l=>({...l,completed:e.target.checked}));}}/> این حرکت رو کامل انجام دادم</label>
   {error&&<p className="error" role="alert">{error}</p>}
   <div className="sa-form-actions"><span className="sa-muted-small" role="status">{savedAt==='saved'?`ثبت‌شده برای ${longDate(ctx.date)}`:savedAt?`ذخیره شد ${savedAt} ✓`:'تغییرات ذخیره نشده'}</span><button type="button" onClick={save} disabled={saving}>{saving?'در حال ذخیره...':'ذخیره عملکرد'}</button></div>
  </div>}

  {videoOpen&&<ExerciseVideoUpload studentId={ctx.studentId} coachId={ctx.coachId} programId={ctx.programId} exerciseId={exercise.id} exerciseName={exercise.name_fa} onClose={()=>setVideoOpen(false)}/>}
  {latest&&<div className={`sa-video-status ${latest.status}`}><FitIcon name="video" size={15}/><div>
   <b>{latest.status==='reviewed'?'مربی ویدیوی تو رو بررسی کرد':'ویدیوی تو منتظر بررسی مربی‌ست'}</b><small>ارسال {longDate(latest.created_at.slice(0,10))}{submissions.length>1?` · ${faNumber(submissions.length)} ویدیو برای این حرکت`:''}</small>
   {latest.status==='reviewed'&&latest.coach_feedback&&<p>{latest.coach_feedback}</p>}</div></div>}
 </article>;
}
