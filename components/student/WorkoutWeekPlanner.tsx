'use client';
import {useEffect,useMemo,useState} from 'react';
import Link from 'next/link';
import {createClient} from '@/lib/supabase/browser';
import {DAYS,currentSaturday,type WorkoutExercise} from '@/lib/catalog';

type WorkoutChoices = Record<number,number>;
function shiftSaturday(s:string,delta:number){const d=new Date(`${s}T12:00:00Z`);d.setUTCDate(d.getUTCDate()+delta*7);return d.toISOString().slice(0,10);}
function weekLabel(start:string){const end=new Date(`${start}T12:00:00Z`);end.setUTCDate(end.getUTCDate()+6);return `${new Date(`${start}T12:00:00Z`).toLocaleDateString('fa-IR',{month:'short',day:'numeric',timeZone:'UTC'})} تا ${end.toLocaleDateString('fa-IR',{month:'short',day:'numeric',timeZone:'UTC'})}`;}

export function WorkoutWeekPlanner({programId,studentId,exercises}:{programId:string;studentId:string;exercises:WorkoutExercise[]}){
 const workoutDays=useMemo(()=>[...new Set(exercises.map(w=>w.day_index))].sort((a,b)=>a-b),[exercises]);
 const [week,setWeek]=useState(currentSaturday),[saved,setSaved]=useState<WorkoutChoices>({}),[draft,setDraft]=useState<WorkoutChoices>({});
 const [editing,setEditing]=useState(false),[loading,setLoading]=useState(true),[saving,setSaving]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 useEffect(()=>{
  let alive=true;setLoading(true);setEditing(false);setError('');setNotice('');
  void (async()=>{
   const {data,error:err}=await createClient().from('weekly_workout_selections').select('day_of_week,workout_day_index')
    .eq('student_id',studentId).eq('program_id',programId).eq('week_start',week);
   if(!alive)return;
   if(err){setError('دریافت برنامه هفته ناموفق بود.');setSaved({});setDraft({});}
   else {const choices=Object.fromEntries((data??[]).map(x=>[x.day_of_week,x.workout_day_index]));setSaved(choices);setDraft(choices);}
   setLoading(false);
  })();return()=>{alive=false};
 },[studentId,programId,week]);
 function beginEdit(){setDraft({...saved});setEditing(true);setError('');setNotice('');}
 function cancelEdit(){setDraft({...saved});setEditing(false);setError('');}
 function choose(day:number,value:string){
  const n=value===''?null:Number(value);
  if(n!==null&&!workoutDays.includes(n)){setError('فقط جلسات تمرینی مربی قابل انتخاب‌اند.');return;}
  if(n!==null&&Object.entries(draft).some(([k,v])=>Number(k)!==day&&v===n)){setError('این جلسه قبلاً در همین هفته زمان‌بندی شده.');return;}
  setError('');setDraft(old=>{const next={...old};if(n===null)delete next[day];else next[day]=n;return next;});
 }
 async function saveWeek(){
  if(saving)return;setSaving(true);setError('');setNotice('');
  const choices=Object.entries(draft).map(([day,session])=>({day_of_week:Number(day),workout_day_index:session}));
  const {error:err}=await createClient().rpc('set_weekly_workout_plan',{p_program_id:programId,p_week_start:week,p_choices:choices});
  if(err)setError('ذخیره برنامه تمرین ناموفق بود: '+err.message);
  else {setSaved({...draft});setEditing(false);setNotice(choices.length?'برنامه تمرینی هفته ذخیره شد.':'انتخاب‌های هفته پاک شد.');}
  setSaving(false);
 }
 return <div className="stack"><section className="card"><div className="row between"><div><span className="eyebrow">برنامه‌ریزی اختیاری</span><h2>تمرین‌های این هفته من</h2><p className="muted">فقط زمان اجرای جلسه‌های مربی رو مشخص می‌کنی، نه حرکات و ست‌ها رو.</p></div><span className="pill">{workoutDays.length} جلسه مجاز</span></div>
  <div className="row between week-header"><button className="secondary small" disabled={saving} onClick={()=>setWeek(w=>shiftSaturday(w,-1))}>هفته قبل →</button><strong>{weekLabel(week)}</strong><button className="secondary small" disabled={saving} onClick={()=>setWeek(w=>shiftSaturday(w,1))}>← هفته بعد</button></div></section>
  {error&&<p className="error" role="alert">{error}</p>}{notice&&<p className="success" role="status">{notice}</p>}
  {loading?<section className="card">در حال دریافت برنامه هفته...</section>:editing?<section className="card stack"><div className="row between"><div><h2>چیدن تمرین‌های هفته</h2><p className="muted">هر جلسه فقط یک بار در هفته قابل انتخابه.</p></div><span className="pill">{Object.keys(draft).length} روز</span></div>
   <div className="weekly-workout-grid">{DAYS.map((day,i)=><div className="meal-choice" key={day}><label>{day}<select aria-label={`جلسه تمرینی ${day}`} value={draft[i]??''} disabled={saving} onChange={e=>choose(i,e.target.value)}><option value="">استراحت / بدون تعیین</option>{workoutDays.map(d=><option key={d} value={d}>تمرین روز {d+1} ({exercises.filter(w=>w.day_index===d).length} حرکت)</option>)}</select></label></div>)}</div>
   <div className="row weekly-actions"><button disabled={saving} onClick={saveWeek}>{saving?'در حال ذخیره...':'ذخیره برنامه هفته'}</button><button className="secondary" disabled={saving} onClick={cancelEdit}>انصراف</button></div></section>:Object.keys(saved).length===0?<section className="card weekly-empty"><span className="weekly-empty-icon">🏋️</span><h2>هنوز تمرین‌های این هفته رو نچیدی</h2><p className="muted">اگه دوست داری روز اجرای هر جلسه رو تعیین کن. برنامه کلی تمرینی بدون این مرحله در دسترسه.</p><button onClick={beginEdit}>چیدن تمرین‌های این هفته</button></section>:
  <section className="card stack"><div className="row between"><div><span className="eyebrow">برنامه ذخیره‌شده</span><h2>تقویم تمرینی این هفته</h2><p className="muted">{Object.keys(saved).length} جلسه زمان‌بندی شده</p></div><button className="secondary" onClick={beginEdit}>✎ ویرایش برنامه</button></div><div className="weekly-summary-grid">{DAYS.map((day,i)=><div className="weekly-summary-day" key={day}><h3>{day}</h3>{saved[i]!==undefined?<div className="weekly-summary-meal"><b>جلسه {saved[i]+1}</b><small>{exercises.filter(w=>w.day_index===saved[i]).length} حرکت</small><Link href={`/student/workouts/day/${saved[i]}`}>دیدن جزئیات تمرین ↗</Link></div>:<p className="muted">استراحت / تعیین نشده</p>}</div>)}</div></section>}
  <p className="info">بدون چیدن هفته هم می‌تونی <Link href="/student/workouts">کل برنامه تمرینی مربی</Link> رو ببینی.</p>
 </div>;
}
