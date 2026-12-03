import Link from 'next/link';
import {AppShell} from '@/components/AppShell';
import {requireRole} from '@/lib/auth';
import {exerciseCategoryName} from '@/lib/catalog';
import {FitIcon} from '@/components/ui/FitIcon';
export default async function WorkoutsPage(){
 const {supabase,profile}=await requireRole('student');
 const {data:program}=await supabase.from('programs').select('id,title').eq('student_id',profile.id).eq('status','published').order('published_at',{ascending:false}).limit(1).maybeSingle();
 const {data:exercises}=program?await supabase.from('workout_exercises').select('*').eq('program_id',program.id).order('day_index').order('sort_order'):{data:[]};
 const days=[...new Set((exercises??[]).map(x=>x.day_index))].sort((a,b)=>a-b);
 return <AppShell role="student" name={profile.full_name}><main className="page v2-program-page">
  <header className="v2-page-head"><div><span className="eyebrow">TRAINING / YOUR PLAN</span><h1>برنامه تمرینی من</h1><p>{program?.title||'هنوز برنامه منتشر نشده'}</p></div><Link href="/student/workouts/week" className="button secondary"><FitIcon name="calendar" size={18}/> چیدن اختیاری هفته</Link></header>
  <section className="v2-program-intro v2-program-intro-workout"><div><span className="v2-card-label">برنامه تمرینی مربی</span><h2>تمرین رو باز کن.<br/>روی حرکت تمرکز کن.</h2><p>هر جلسه رو جدا ببین، آموزش حرکات رو دنبال کن و ویدیوی اجرای خودت رو همون‌جا برای مربی بفرست.</p><span className="pill">{days.length} جلسه تمرینی</span></div><div className="v2-training-visual" aria-hidden="true"><FitIcon name="dumbbell" size={100}/></div></section>
  {days.length?<section className="v2-session-grid" aria-label="جلسه‌های تمرینی">{days.map(day=>{const list=(exercises??[]).filter(x=>x.day_index===day);return <Link href={`/student/workouts/day/${day}`} key={day} className="v2-session-card"><div className="row between"><span className="v2-session-num">{String(day+1).padStart(2,'0')}</span><span className="pill">{list.length} حرکت</span></div><div><span className="eyebrow">SESSION / {day+1}</span><h3>روز تمرینی {day+1}</h3><p>{list.filter(x=>x.category==='main').length} حرکت اصلی · همراه آموزش و نکات اجرا</p></div><div className="row"><span className="v2-session-action">مشاهده جلسه <FitIcon name="arrow-left" size={16}/></span>{[...new Set(list.map(x=>exerciseCategoryName(x.category)))].slice(0,2).map((x:string)=><span key={x} className="pill">{x}</span>)}</div></Link>})}</section>:<section className="card empty">هنوز حرکتی برای این برنامه ثبت نشده.</section>}
  <p className="info v2-program-footer"><FitIcon name="shield" size={18}/> تقویم هفتگی فقط زمان اجرای جلسه‌ها رو تعیین می‌کنه؛ حرکات و تعداد ست‌ها طبق برنامه مربی ثابت می‌مونن.</p>
 </main></AppShell>;
}
