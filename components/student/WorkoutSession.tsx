'use client';
import {useEffect,useMemo,useState} from 'react';
import {createClient} from '@/lib/supabase/browser';
import {EXERCISE_CATEGORIES,type WorkoutExercise} from '@/lib/catalog';
import {addDays,faNumber,isoDate,longDate} from '@/lib/student/dates';
import {friendlyError} from '@/lib/student/errors';
import type {SetLog} from '@/lib/student/progress';
import {Skeleton} from '@/components/student/ui';
import {ExerciseCard,type ExerciseLog,type Submission} from '@/components/student/ExerciseCard';
import type {DemoInfo,MascotCharacter} from '@/lib/exerciseDemo';

/** `character`: the mascot the coach assigned to this student (not changeable here). */
export function WorkoutSession({exercises,submissions,programId,studentId,coachId,demos,character}:{exercises:WorkoutExercise[];submissions:Submission[];programId:string;studentId:string;coachId:string;demos:Record<string,DemoInfo|null>;character:MascotCharacter}){
 const today=isoDate(new Date());
 const [date,setDate]=useState(today),[logs,setLogs]=useState<Record<string,ExerciseLog>>({});
 const [loading,setLoading]=useState(true),[error,setError]=useState(''),[reload,setReload]=useState(0);
 useEffect(()=>{
  let alive=true;setLoading(true);setError('');
  createClient().from('workout_logs').select('exercise_id,completed,set_logs,notes,weight_kg,actual_reps').eq('student_id',studentId).eq('program_id',programId).eq('performed_on',date)
   .then(({data,error:err})=>{
    if(!alive)return;
    if(err){setError(friendlyError(err,'دریافت ثبت‌های این تاریخ انجام نشد.'));setLogs({});}
    else setLogs(Object.fromEntries((data??[]).map(r=>{
     const sets=(r.set_logs as SetLog[]|null)??[];
     // Rows saved before per-set logging only carry a summary weight / reps string.
     const legacy=!sets.length&&(r.weight_kg!==null||r.actual_reps)?[{reps:r.actual_reps??'',weight_kg:r.weight_kg,done:r.completed}]:[];
     return [r.exercise_id,{completed:r.completed,sets:sets.length?sets:legacy,notes:r.notes??''}];
    })));
    setLoading(false);
   });
  return()=>{alive=false;};
 },[date,studentId,programId,reload]);

 const groups=useMemo(()=>EXERCISE_CATEGORIES.map(c=>({...c,items:exercises.filter(e=>e.category===c.key)})).filter(g=>g.items.length),[exercises]);
 const order=new Map(groups.flatMap(g=>g.items).map((e,i)=>[e.id,i+1]));
 const completed=exercises.filter(e=>logs[e.id]?.completed).length;
 const pct=exercises.length?Math.round(completed/exercises.length*100):0;

 return <div className="sa-session">
  <div className="sa-session-bar">
   <label className="sa-date-field"><span>تاریخ اجرا<small>{date===today?'امروز · ':''}{longDate(date)}</small></span><input type="date" value={date} max={today} min={addDays(today,-365)} dir="ltr" aria-describedby="session-date-hint" onChange={e=>e.target.value&&setDate(e.target.value)}/></label>
   <span id="session-date-hint" className="sr-only">برای ثبت تمرین یک روز گذشته، تاریخ را تغییر بده.</span>
   <div className="sa-session-progress" aria-live="polite"><span>{faNumber(completed)} از {faNumber(exercises.length)} حرکت انجام شده</span><div className="sa-progress-track"><span style={{width:`${pct}%`}}/></div></div>
  </div>
  {error&&<div className="error" role="alert">{error} <button className="small secondary" onClick={()=>setReload(r=>r+1)}>تلاش دوباره</button></div>}
  {loading?<div className="sa-stack"><Skeleton lines={4} tall/><Skeleton lines={4} tall/></div>
  :groups.map(g=><section key={g.key} className="sa-exercise-group" aria-label={g.title}><h2 className="sa-group-title">{g.title}<small>{faNumber(g.items.length)} حرکت</small></h2>
   {g.items.map(e=><ExerciseCard key={`${date}-${e.id}`} exercise={e} order={order.get(e.id)!} initial={logs[e.id]??null} ctx={{date,programId,studentId,coachId}}
    submissions={submissions.filter(s=>s.exercise_id===e.id)} demo={demos[e.id]??null} character={character} onSaved={(id,log)=>setLogs(l=>({...l,[id]:log}))}/>)}</section>)}
 </div>;
}
