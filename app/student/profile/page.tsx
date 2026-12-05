import Link from 'next/link';
import {AppShell} from '@/components/AppShell';
import {FitIcon} from '@/components/ui/FitIcon';
import {Notice,PageHeader} from '@/components/student/ui';
import {requireStudent,getActiveProgram,getCoachName} from '@/lib/student/server';
import {ONBOARDING_STEPS,activityLabel,answersFromProfile,locationLabel} from '@/lib/student/profile';
import {faNumber,timestampDate} from '@/lib/student/dates';
import {signOut} from '@/lib/actions/auth';

export default async function ProfilePage({searchParams}:{searchParams:Promise<{saved?:string}>}){
 const {saved}=await searchParams;
 const {supabase,user,profile,studentProfile}=await requireStudent();
 const [program,{data:membership},{count:videos}]=await Promise.all([
  getActiveProgram(supabase,profile.id),
  supabase.from('coach_students').select('coach_id,assigned_at').eq('student_id',profile.id).maybeSingle(),
  supabase.from('form_checks').select('id',{count:'exact',head:true}).eq('student_id',profile.id),
 ]);
 const coachName=await getCoachName(supabase,membership?.coach_id);
 const answers=answersFromProfile(studentProfile,profile.full_name);
 const show=(name:string,v:string)=>!v?<span className="sa-muted-small">ثبت نشده</span>:name==='training_location'?locationLabel(v):name==='activity_level'?activityLabel(v):/^(age|height_cm|weight_kg|weekly_sessions|meals_per_day|sleep_hours)$/.test(name)?faNumber(Number(v)):v;

 return <AppShell role="student" name={profile.full_name}><main className="page sa-page sa-narrow">
  <PageHeader eyebrow="پروفایل" title={profile.full_name||'پروفایل من'} subtitle={<span dir="ltr">{user.email}</span>}/>
  {saved&&<Notice tone="success" icon="check" title="تغییرات پروفایل ذخیره شد"/>}
  <section className="sa-profile-card"><div><span className="sa-muted-small">مربی</span><b>{coachName??'—'}</b>{membership?.assigned_at&&<small>از {timestampDate(membership.assigned_at)}</small>}</div><div><span className="sa-muted-small">برنامه فعال</span><b>{program?.title??'هنوز منتشر نشده'}</b></div></section>
  <nav className="sa-quick-grid" aria-label="بخش‌های حساب">
   <Link className="sa-quick" href="/student/check-in"><FitIcon name="calendar" size={20}/><span><b>چک‌این ماهانه</b><small>ثبت وزن و تغییرات</small></span></Link>
   <Link className="sa-quick" href="/student/form-check"><FitIcon name="video" size={20}/><span><b>ویدیوهای من</b><small>{faNumber(videos??0)} ویدیو · بازخورد مربی</small></span></Link>
   <Link className="sa-quick" href="/student/workouts/schedule"><FitIcon name="clock" size={20}/><span><b>تنظیمات زمان تمرین</b><small>روزها، ساعت‌ها و زمان وعده‌ها</small></span></Link>
   <Link className="sa-quick" href="/student/progress#programs"><FitIcon name="layers" size={20}/><span><b>سابقه برنامه‌ها</b><small>نسخه‌های منتشرشده</small></span></Link>
  </nav>
  <div className="sa-profile-sections">{ONBOARDING_STEPS.map(step=><section key={step.key} className="sa-card"><div className="sa-row-between"><h2>{step.title}</h2><Link className="sa-text-link" href={`/student/profile/edit?section=${step.key}`}><FitIcon name="edit" size={14}/> ویرایش</Link></div>
   <dl className="sa-profile-list">{step.fields.map(f=><div key={f.name}><dt>{f.label}</dt><dd>{show(f.name,answers[f.name]??'')}</dd></div>)}</dl></section>)}</div>
  <p className="sa-privacy"><FitIcon name="shield" size={15}/> اطلاعات سلامت، چک‌این‌ها و ویدیوهات فقط برای خودت و مربی متصل به حسابت قابل مشاهده‌ست. برای تغییرات ماهانه از چک‌این استفاده کن تا مربی سابقه تغییرات رو ببینه.</p>
  <form action={signOut}><button type="submit" className="secondary sa-full"><FitIcon name="logout" size={16}/> خروج از حساب</button></form>
 </main></AppShell>;
}
