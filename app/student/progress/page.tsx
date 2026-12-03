import Link from 'next/link';
import {AppShell} from '@/components/AppShell';
import {requireRole} from '@/lib/auth';
import {persianDate} from '@/lib/catalog';
export default async function ProgressPage(){const {supabase,profile}=await requireRole('student');
 const [{data:logs},{data:checks},{data:base}]=await Promise.all([
  supabase.from('workout_logs').select('exercise_id,performed_on,completed,weight_kg,actual_reps').eq('student_id',profile.id).order('performed_on',{ascending:false}).limit(150),
  supabase.from('check_ins').select('id,created_at,weight_kg,sleep_hours,weekly_sessions,adherence_score').eq('student_id',profile.id).order('created_at',{ascending:true}).limit(24),
  supabase.from('student_profiles').select('weight_kg,goal').eq('student_id',profile.id).maybeSingle(),
 ]);
 const weights=(checks??[]).filter(x=>x.weight_kg!==null);const last=weights.at(-1)?.weight_kg??base?.weight_kg??null;
 const done=(logs??[]).filter(l=>l.completed);const trainedDates=new Set(done.map(l=>l.performed_on));
 const min=weights.length?Math.min(...weights.map(x=>Number(x.weight_kg)))-1:0;
 const max=weights.length?Math.max(...weights.map(x=>Number(x.weight_kg)))+1:1;
 return <AppShell role="student" name={profile.full_name}><main className="page"><div className="headline"><div><span className="eyebrow">هر روز یک قدم جلوتر</span><h1>پیشرفت من</h1><p>ثبت‌های واقعی خودت، بدون امتیازدهی یا پیش‌بینی خودکار.</p></div><Link className="button secondary" href="/student/check-in">+ ثبت چک‌این جدید</Link></div>
 <div className="grid stats-grid"><div className="card stat-card"><span>وزن ثبت‌شده اخیر</span><strong>{last??'—'} <small>کیلوگرم</small></strong></div><div className="card stat-card"><span>روزهای تمرین ثبت‌شده</span><strong>{trainedDates.size}</strong></div><div className="card stat-card"><span>حرکت‌های انجام‌شده</span><strong>{done.length}</strong></div></div>
 <div className="grid two section"><section className="card"><h2>تغییر وزن در چک‌این‌ها</h2><p className="muted small-text">فقط بر اساس وزن‌هایی که خودت ثبت کردی.</p>{weights.length>0?<div className="weight-bars">{weights.map((x,i)=><div className="weight-bar" key={x.id}><strong>{x.weight_kg}</strong><div className="weight-bar-track"><div style={{height:`${Math.max(12,(Number(x.weight_kg)-min)/(max-min)*100)}%`}}/></div><small>{i+1}</small></div>)}</div>:<div className="empty">برای رسم نمودار، یک چک‌این ثبت کن.</div>}</section>
 <section className="card"><h2>چک‌این‌های ثبت‌شده</h2><div className="list">{(checks??[]).slice().reverse().map(x=><div className="item" key={x.id}><div><b>{persianDate(x.created_at)}</b><small>وزن: {x.weight_kg??'—'} کیلوگرم · جلسات: {x.weekly_sessions??'—'}</small></div><span className="pill">{x.adherence_score?`پایبندی ${x.adherence_score} از ۵`:'ثبت دوره‌ای'}</span></div>)}{!checks?.length&&<div className="empty">هنوز چک‌این ثبت نکرده‌ای.</div>}</div></section></div>
 <section className="section card"><h2>جلسه‌های اخیر</h2><div className="list">{Array.from(trainedDates).slice(0,12).map(d=><div key={d} className="item"><b>{persianDate(`${d}T12:00:00`)}</b><span className="pill green">{done.filter(x=>x.performed_on===d).length} حرکت انجام‌شده</span></div>)}{!trainedDates.size&&<div className="empty">از قسمت تمرین‌ها، عملکردت رو ثبت کن تا اینجا نمایش داده بشه.</div>}</div></section>
 </main></AppShell>;
}
