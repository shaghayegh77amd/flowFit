import {notFound} from 'next/navigation';
import Link from 'next/link';
import {AppShell} from '@/components/AppShell';
import {ProgramCreator} from '@/components/coach/ProgramCreator';
import {requireRole} from '@/lib/auth';
import {persianDate} from '@/lib/catalog';
function Row({label,value}:{label:string;value:React.ReactNode}){return <div className="row between profile-row"><span className="muted">{label}</span><b>{value||'—'}</b></div>;}
export default async function CoachStudentDetail({params}:{params:Promise<{id:string}>}){
 const {id}=await params;const {supabase,profile}=await requireRole('coach');
 const {data:membership}=await supabase.from('coach_students').select('student_id').eq('coach_id',profile.id).eq('student_id',id).maybeSingle();
 if(!membership)notFound();
 const [{data:student},{data:base},{data:checks},{data:programs},{data:logs}]=await Promise.all([
  supabase.from('profiles').select('full_name').eq('id',id).single(),
  supabase.from('student_profiles').select('*').eq('student_id',id).maybeSingle(),
  supabase.from('check_ins').select('*').eq('student_id',id).order('created_at',{ascending:false}).limit(12),
  supabase.from('programs').select('id,title,status,copied_from,created_at').eq('student_id',id).eq('coach_id',profile.id).order('created_at',{ascending:false}),
  supabase.from('workout_logs').select('completed,performed_on').eq('student_id',id).order('performed_on',{ascending:false}).limit(100)
 ]);
 const current=checks?.[0],previous=checks?.[1];const priorWeight=previous?.weight_kg??base?.weight_kg;
 const difference=current?.weight_kg!=null&&priorWeight!=null?Number(current.weight_kg)-Number(priorWeight):null;
 const done=(logs??[]).filter(x=>x.completed).length;
 return <AppShell role="coach" name={profile.full_name}><main className="page"><div className="headline"><div><Link className="small-text" href="/coach">→ همه شاگردها</Link><h1>{student?.full_name||'پروفایل شاگرد'}</h1><p>مشخصات دائمی، تغییرات دوره‌ای و برنامه‌های منتشرشده.</p></div><span className="pill green">شاگرد متصل</span></div>
 <div className="grid stats-grid"><div className="card stat-card"><span>وزن ثبت‌شده اخیر</span><strong>{current?.weight_kg??base?.weight_kg??'—'} <small>کیلوگرم</small></strong></div><div className="card stat-card"><span>تغییر نسبت به قبل</span><strong>{difference!==null?(difference>0?'+':'')+difference.toFixed(1):'—'} <small>kg</small></strong></div><div className="card stat-card"><span>برنامه‌های این شاگرد</span><strong>{programs?.length??0}</strong></div><div className="card stat-card"><span>حرکات ثبت‌شده</span><strong>{done}</strong></div></div>
 <div className="grid two section"><section className="card"><h2>پروفایل و پرسشنامه</h2>{base?<div className="list tight"><Row label="سن" value={base.age?`${base.age} سال`:null}/><Row label="قد" value={base.height_cm?`${base.height_cm} سانتی‌متر`:null}/><Row label="هدف" value={base.goal}/><Row label="تعداد جلسات در هفته" value={base.weekly_sessions}/><Row label="محل تمرین" value={base.training_location==='gym'?'باشگاه':base.training_location==='home'?'خانه':base.training_location==='both'?'هر دو':'—'}/><Row label="سابقه تمرین" value={base.training_experience}/><Row label="فعالیت روزانه" value={base.activity_level}/><Row label="خواب معمول" value={base.sleep_hours?`${base.sleep_hours} ساعت`:null}/><Row label="تعداد وعده" value={base.meals_per_day}/><Row label="شغل" value={base.occupation}/><div className="note"><b>آسیب و محدودیت‌ها:</b> {base.injuries||'ثبت نشده'}<br/><b>ترجیحات و حساسیت غذایی:</b> {base.allergies||'ثبت نشده'}<br/><b>داروهای ثبت‌شده:</b> {base.medications||'ثبت نشده'}<br/><b>توضیحات:</b> {base.notes||'ثبت نشده'}</div></div>:<div className="empty">شاگرد هنوز پرسشنامه اولیه رو تکمیل نکرده.</div>}</section>
 <section className="card"><h2>مقایسه چک‌این‌ها</h2>{current?<><div className="comparison-grid"><div><span className="muted small-text">وضعیت قبل</span><strong>{priorWeight??'—'} <small>کیلوگرم</small></strong></div><div><span className="muted small-text">چک‌این جدید</span><strong>{current.weight_kg??'—'} <small>کیلوگرم</small></strong></div></div><div className="list section-sm"><Row label="هدف" value={current.goal_changed?`تغییر: ${current.goal_note}`:'بدون تغییر'}/><Row label="محدودیت یا دارو" value={current.limits_changed?`تغییر: ${current.limits_note}`:'بدون تغییر'}/><Row label="جلسات هفتگی انجام‌شده" value={current.weekly_sessions??'—'}/><Row label="خواب" value={current.sleep_hours?`${current.sleep_hours} ساعت`:'—'}/><Row label="پایبندی به برنامه" value={current.adherence_score?`${current.adherence_score} از ۵`:'—'}/><Row label="سطح انرژی" value={current.energy_score?`${current.energy_score} از ۵`:'—'}/></div>{current.notes&&<div className="note">بازخورد شاگرد: {current.notes}</div>}</>:<div className="empty">هنوز چک‌این ثبت نشده. در ماه دوم، تغییرات همین‌جا مشخص می‌شن.</div>}
 <h3 className="section">تاریخچه چک‌این‌ها</h3><div className="list">{(checks??[]).map(c=><div className="item" key={c.id}><div><b>{persianDate(c.created_at)}</b><small>وزن: {c.weight_kg??'—'} کیلوگرم</small></div>{c.goal_changed&&<span className="pill orange">تغییر هدف</span>}{c.limits_changed&&<span className="pill orange">تغییر محدودیت</span>}</div>)}</div>
 </section></div>
 <section className="card section"><div className="row between"><div><h2>برنامه‌های شاگرد</h2><p className="muted small-text">برای ماه جدید از نسخه قبلی کپی بگیر؛ سپس فقط تفاوت‌ها رو تغییر بده.</p></div><span className="pill">{programs?.length??0} نسخه</span></div><ProgramCreator studentId={id} programs={programs??[]}/>
 <div className="list section">{(programs??[]).map(p=><Link key={p.id} href={`/coach/students/${id}/programs/${p.id}`} className="item link-inherit"><div><b>{p.title}</b><small>{persianDate(p.created_at)} {p.copied_from?'· کپی از برنامه قبل':''}</small></div><span className={`pill ${p.status==='published'?'green':'orange'}`}>{p.status==='published'?'منتشرشده':'پیش‌نویس'}</span></Link>)}{!programs?.length&&<div className="empty">هنوز برنامه‌ای ساخته نشده. از فرم بالا شروع کن.</div>}</div></section>
 </main></AppShell>;
}
