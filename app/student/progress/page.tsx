import Link from 'next/link';
import {AppShell} from '@/components/AppShell';
import {FitIcon} from '@/components/ui/FitIcon';
import {EmptyState,PageHeader,SectionTitle,StatTile} from '@/components/student/ui';
import {BarChart,Sparkline,WeightChart} from '@/components/student/Charts';
import {requireStudent,getProgramHistory} from '@/lib/student/server';
import {workoutDayTitle,type WorkoutDay} from '@/lib/catalog';
import {addDays,faNumber,isoDate,longDate,shiftWeek,shortDate,timestampDate,weekStart} from '@/lib/student/dates';
import {exerciseHistory,sessionHistory,weightSeries,type LogRow} from '@/lib/student/progress';

export default async function ProgressPage(){
 const {supabase,profile,studentProfile}=await requireStudent();
 const today=isoDate(new Date());
 const [{data:logRows},{data:checks},programs]=await Promise.all([
  supabase.from('workout_logs').select('exercise_id,program_id,performed_on,completed,weight_kg,actual_reps,set_logs').eq('student_id',profile.id).order('performed_on',{ascending:false}).limit(1000),
  supabase.from('check_ins').select('id,created_at,weight_kg,changes').eq('student_id',profile.id).order('created_at',{ascending:true}).limit(60),
  getProgramHistory(supabase,profile.id),
 ]);
 const logs=(logRows??[]) as (LogRow&{program_id:string})[];
 const exerciseIds=[...new Set(logs.map(l=>l.exercise_id))];
 const [{data:exerciseRows},{data:dayRows}]=await Promise.all([
  exerciseIds.length?supabase.from('workout_exercises').select('id,name_fa,day_index,program_id').in('id',exerciseIds):Promise.resolve({data:[]}),
  programs.length?supabase.from('workout_days').select('program_id,day_index,title').in('program_id',programs.map(p=>p.id)):Promise.resolve({data:[]}),
 ]);
 const exerciseInfo=new Map((exerciseRows??[]).map(e=>[e.id,e]));

 // The profile weight is overwritten by each check-in, so the onboarding baseline is the
 // `from` value recorded in the first check-in's change summary (when it differed).
 const firstCheck=checks?.[0] as {changes?:{weight_kg?:{from?:number|null}}}|undefined;
 const baselineWeight=checks?.length?firstCheck?.changes?.weight_kg?.from??null:studentProfile?.weight_kg??null;
 const weights=weightSeries({weight:baselineWeight===null?null:Number(baselineWeight),date:studentProfile?.onboarding_completed_at??null},checks??[]);
 const current=weights.at(-1),first=weights[0];
 const sessions=sessionHistory(logs).filter(s=>s.completed>0);
 const thisWeek=weekStart();
 const bars=Array.from({length:8},(_,i)=>{const start=shiftWeek(thisWeek,i-7),end=addDays(start,6);
  return {label:shortDate(start),value:sessions.filter(s=>s.date>=start&&s.date<=end).length,current:i===7};});
 const perExercise=exerciseHistory(logs).filter(e=>exerciseInfo.has(e.exercise_id));
 const days=(dayRows??[]) as WorkoutDay[];

 return <AppShell role="student" name={profile.full_name}><main className="page sa-page">
  <PageHeader eyebrow="پیشرفت" title="پیشرفت من" subtitle="فقط بر اساس چیزهایی که خودت ثبت کردی؛ بدون تخمین یا امتیاز خودکار." action={<Link className="button secondary" href="/student/check-in"><FitIcon name="plus" size={16}/> ثبت چک‌این</Link>}/>
  <section className="sa-stat-grid" aria-label="خلاصه">
   <StatTile icon="scale" label="وزن فعلی ثبت‌شده" value={current?faNumber(current.weight):'—'} unit={current?'کیلوگرم':undefined} hint={current?longDate(current.date):'هنوز ثبت نشده'}/>
   <StatTile icon="chart" label="تغییر از اولین ثبت" value={current&&first&&weights.length>1?`${current.weight-first.weight>0?'+':''}${faNumber(current.weight-first.weight)}`:'—'} unit={weights.length>1?'کیلوگرم':undefined} hint={weights.length>1?`از ${longDate(first.date)}`:'با دومین ثبت وزن محاسبه می‌شه'}/>
   <StatTile icon="calendar" label="روزهای تمرین ثبت‌شده" value={faNumber(sessions.length)}/>
   <StatTile icon="check" label="حرکت‌های کامل‌شده" value={faNumber(logs.filter(l=>l.completed).length)}/>
  </section>

  <div className="sa-two-col">
   <section className="sa-card"><SectionTitle title="روند وزن"/>{weights.length>=2?<WeightChart points={weights}/>:<EmptyState icon="scale" title={weights.length?'برای نمودار، یک ثبت دیگه لازمه':'هنوز وزنی ثبت نشده'} action={<Link className="button secondary small" href="/student/check-in">ثبت چک‌این</Link>}>وزن پرسشنامه اولیه و وزن هر چک‌این ماهانه اینجا کنار هم نمایش داده می‌شن.</EmptyState>}
    {weights.length>0&&<ul className="sa-history-list">{[...weights].reverse().slice(0,6).map((w,i)=><li key={`${w.date}-${i}`}><span>{longDate(w.date)}</span><small>{w.source==='profile'?'پرسشنامه اولیه':'چک‌این'}</small><b>{faNumber(w.weight)} kg</b></li>)}</ul>}</section>
   <section className="sa-card"><SectionTitle title="روزهای تمرین در ۸ هفته اخیر"/>{sessions.length?<BarChart bars={bars} unit="روز تمرین"/>:<EmptyState icon="dumbbell" title="هنوز تمرینی ثبت نکردی" action={<Link className="button secondary small" href="/student/workouts">رفتن به تمرین‌ها</Link>}>بعد از ثبت ست‌ها و علامت «انجام دادم» در هر حرکت، سابقه‌ات اینجا ساخته می‌شه.</EmptyState>}
    {sessions.length>0&&<ul className="sa-history-list">{sessions.slice(0,6).map(s=><li key={s.date}><span>{longDate(s.date)}{s.date===today&&' · امروز'}</span><b>{faNumber(s.completed)} حرکت انجام‌شده</b></li>)}</ul>}</section>
  </div>

  <SectionTitle title="سابقه هر حرکت"/>
  {perExercise.length?<div className="sa-exercise-history">{perExercise.slice(0,24).map(e=>{const info=exerciseInfo.get(e.exercise_id)!,tops=e.sessions.map(s=>s.top).filter((v):v is number=>v!==null);
   return <article key={e.exercise_id} className="sa-card sa-ex-history"><div className="sa-row-between"><div><b>{info.name_fa}</b><small>{workoutDayTitle(days.filter(d=>d.program_id===info.program_id),info.day_index)}</small></div><Sparkline values={tops}/></div>
    <dl><div><dt>بیشترین وزنه</dt><dd>{e.best!==null?`${faNumber(e.best)} kg`:'—'}</dd></div><div><dt>آخرین اجرا</dt><dd>{shortDate(e.last.date)}</dd></div><div><dt>تکرارهای آخر</dt><dd>{e.last.reps||'—'}</dd></div><div><dt>دفعات ثبت</dt><dd>{faNumber(e.sessions.length)}</dd></div></dl></article>;})}</div>
  :<EmptyState icon="list" title="سابقه حرکتی هنوز خالیه">وزنه و تکرار هر ست رو در صفحه جلسه تمرینی ثبت کن تا روند هر حرکت اینجا نمایش داده بشه.</EmptyState>}

  <SectionTitle title="نسخه‌های برنامه" id="programs"/>
  {programs.length?<ol className="sa-timeline">{programs.map((p,i)=><li key={p.id} className={i===0?'current':''}><b>{p.title}</b><small>{p.starts_on||p.ends_on?`${p.starts_on?longDate(p.starts_on):'—'} تا ${p.ends_on?longDate(p.ends_on):'—'}`:p.published_at?`منتشرشده ${timestampDate(p.published_at)}`:''}</small>{i===0&&<span className="sa-tag violet">فعال</span>}</li>)}</ol>
  :<EmptyState icon="layers" title="هنوز برنامه‌ای منتشر نشده">هر نسخه‌ای که مربی منتشر کنه اینجا ثبت می‌مونه.</EmptyState>}
 </main></AppShell>;
}
