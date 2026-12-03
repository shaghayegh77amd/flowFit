'use client';
import {useEffect,useMemo,useState} from 'react';
import Link from 'next/link';
import {SubmitFormCheck} from '@/components/student/SubmitFormCheck';
import {ExerciseTutorial} from '@/components/student/ExerciseTutorial';
import {createClient} from '@/lib/supabase/browser';
import {type WorkoutExercise,exerciseCategoryName} from '@/lib/catalog';
type Log = {id?:string;completed:boolean;weight_kg:number|null;actual_reps:string;notes:string};
function localDate(){const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
const emptyLog:Log={completed:false,weight_kg:null,actual_reps:'',notes:''};
export function WorkoutList({exercises,programId,studentId,coachId,fixedDay}:{exercises:WorkoutExercise[];programId:string;studentId:string;coachId:string;fixedDay?:number}){
 const days=useMemo(()=>Array.from(new Set(exercises.map(x=>x.day_index))).sort((a,b)=>a-b),[exercises]);
 const [day,setDay]=useState(fixedDay??days[0]??0),[date,setDate]=useState(localDate),[logs,setLogs]=useState<Record<string,Log>>({});
 const [openVideoFor,setOpenVideoFor]=useState<string|null>(null);
 const [saving,setSaving]=useState(''),[loading,setLoading]=useState(true),[error,setError]=useState(''),[notice,setNotice]=useState('');
 useEffect(()=>{let alive=true;async function load(){setLoading(true);const {data,error:err}=await createClient().from('workout_logs').select('id,exercise_id,completed,weight_kg,actual_reps,notes').eq('student_id',studentId).eq('program_id',programId).eq('performed_on',date);if(!alive)return;
 if(err)setError('خطا در دریافت اطلاعات ثبت‌شده.');else setError('');setLogs(Object.fromEntries((data??[]).map(x=>[x.exercise_id,{id:x.id,completed:x.completed,weight_kg:x.weight_kg,actual_reps:x.actual_reps,notes:x.notes}])));setLoading(false);
 }void load();return()=>{alive=false};},[studentId,programId,date]);
 function patch(id:string,part:Partial<Log>){setLogs(old=>({...old,[id]:{...(old[id]??emptyLog),...part}}));}
 async function save(w:WorkoutExercise){setError('');setNotice('');setSaving(w.id);const log=logs[w.id]??emptyLog;
 const {error:err}=await createClient().rpc('save_workout_log',{p_exercise_id:w.id,p_performed_on:date,p_completed:log.completed,p_weight_kg:log.weight_kg,p_actual_reps:log.actual_reps,p_notes:log.notes});
 if(err)setError('ذخیره تمرین ناموفق بود: '+err.message);else setNotice(`«${w.name_fa}» ذخیره شد ✓`);setSaving('');}
 const list=exercises.filter(w=>w.day_index===day);const completed=list.filter(w=>logs[w.id]?.completed).length;
 return <div className="stack"><div className="card"><div className="row between"><div><span className="eyebrow">تمرین شخصی من</span><h2>برنامه امروزت رو اجرا کن</h2><p className="muted">آموزش هر حرکت رو ببین، وزنه و تکرار واقعی رو ثبت کن.</p></div><span className="pill green">{completed} از {list.length} انجام‌شده</span></div>{fixedDay===undefined&&<div className="chip-row days">{days.map(d=><button key={d} className={day===d?'chip active':'chip'} onClick={()=>setDay(d)}>روز {d+1}</button>)}</div>}<div className="row section-sm"><label>تاریخ تمرین<input type="date" value={date} onChange={e=>setDate(e.target.value)} dir="ltr" max={localDate()}/></label><span className="muted small-text">پیشرفت به صورت روزانه ذخیره می‌شود.</span></div></div>
 {error&&<p className="error" role="alert">{error}</p>}{notice&&<p className="success" role="status">{notice}</p>}{loading?<div className="card">در حال دریافت سابقه تمرین...</div>:<div className="grid two">{list.map(w=>{const log=logs[w.id]??emptyLog;return <article className={`card workout-card ${log.completed?'workout-done':''}`} key={w.id}><div className="row between"><span className="pill">{exerciseCategoryName(w.category)}</span><span className="pill">{w.sets} ست × {w.reps}</span></div><h3>{w.name_fa}</h3>{w.name_en&&<p className="muted" dir="ltr" style={{textAlign:'right'}}>{w.name_en}</p>}<ExerciseTutorial name={w.name_fa} instructions={w.instructions} videoUrl={w.video_url}/>
 {w.rest_seconds!==null&&<p className="muted small-text">استراحت: {w.rest_seconds} ثانیه</p>}

 <div className="form-grid section-sm"><label>وزنه استفاده‌شده (کیلوگرم)<input type="number" min={0} max={1000} step="0.5" value={log.weight_kg??''} onChange={e=>patch(w.id,{weight_kg:e.target.value?Number(e.target.value):null})} placeholder="اختیاری"/></label><label>تکرار واقعی<input value={log.actual_reps} onChange={e=>patch(w.id,{actual_reps:e.target.value})} placeholder="مثلاً ۱۲، ۱۲، ۱۰"/></label></div>
 <label className="check-row"><input type="checkbox" checked={log.completed} onChange={e=>patch(w.id,{completed:e.target.checked})}/>این حرکت رو انجام دادم</label>
 <div className="row between section-sm"><button disabled={Boolean(saving)} onClick={()=>save(w)}>{saving===w.id?'در حال ذخیره...':'ثبت عملکرد'}</button><button className="secondary small" type="button" onClick={()=>setOpenVideoFor(v=>v===w.id?null:w.id)}>{openVideoFor===w.id?'بستن فرم ویدیو':'📹 ارسال ویدیوی همین حرکت'}</button></div>{openVideoFor===w.id&&<div className="inline-video-form"><SubmitFormCheck key={w.id} studentId={studentId} coachId={coachId} programId={programId} exercises={[w]} preselected={w.id}/><p className="small-text muted">ویدیو فقط برای مربی قابل مشاهده است. <Link href="/student/form-check">بازخوردهای قبلی</Link></p></div>}</article>;})}</div>}
 </div>;
}
