import Link from 'next/link';
import {AppShell} from '@/components/AppShell';
import {requireRole} from '@/lib/auth';
import {FeatureCard} from '@/components/ui/FeatureCard';
import {FitIcon} from '@/components/ui/FitIcon';
import {FoodArt} from '@/components/ui/FoodArt';

export default async function StudentHome(){
 const {supabase,profile}=await requireRole('student');
 const [{data:base},{data:program},{data:membership},{data:checks}]=await Promise.all([
  supabase.from('student_profiles').select('student_id,weight_kg,goal').eq('student_id',profile.id).maybeSingle(),
  supabase.from('programs').select('id,title,created_at').eq('student_id',profile.id).eq('status','published').order('published_at',{ascending:false}).limit(1).maybeSingle(),
  supabase.from('coach_students').select('coach_id').eq('student_id',profile.id).maybeSingle(),
  supabase.from('check_ins').select('weight_kg,created_at').eq('student_id',profile.id).order('created_at',{ascending:false}).limit(1),
 ]);
 const [{data:meals},{data:workouts},{data:coach}]=await Promise.all([
  program?supabase.from('meal_options').select('id,meal_type,name,portion').eq('program_id',program.id):Promise.resolve({data:[]}),
  program?supabase.from('workout_exercises').select('id,day_index,name_fa,sets,reps').eq('program_id',program.id):Promise.resolve({data:[]}),
  membership?supabase.from('profiles').select('full_name').eq('id',membership.coach_id).maybeSingle():Promise.resolve({data:null}),
 ]);
 const weight=checks?.[0]?.weight_kg??base?.weight_kg;
 const sessionCount=new Set((workouts??[]).map(w=>w.day_index)).size;
 return <AppShell role="student" name={profile.full_name}>
 <main className="page v2-student-page">
  <header className="v2-page-head"><div><span className="eyebrow">YOUR SPACE / FITFLOW</span><h1>سلام {profile.full_name?.split(' ')[0]||'دوست خوبم'} <span aria-hidden="true">✳</span></h1><p>{coach?.full_name?`با همراهی ${coach.full_name} · `:''}برنامه‌ات، به سبک خودت.</p></div><span className="v2-head-tag"><FitIcon name="shield" size={16}/> فضای شخصی و خصوصی</span></header>
  {!base&&<section className="card alert-card"><div><h2>اول یک‌بار با هم آشنا بشیم</h2><p>پرسشنامه اولیه رو تکمیل کن؛ برای ماه‌های بعد فقط تغییرات رو ثبت می‌کنی.</p></div><Link href="/student/profile" className="button">تکمیل اطلاعات</Link></section>}
  {program?<section className="v2-hero"><div className="v2-hero-content"><span className="v2-hero-kicker"><FitIcon name="sparkles" size={16}/> برنامه فعالِ تو</span><h2>هر روز یک قدم،<br/>با برنامه خودت.</h2><p>{program.title} آماده‌ست. انتخاب غذا و زمان‌بندی تمرین‌های هفته اختیاریه؛ مسیر رو خودت می‌چینی.</p><div className="v2-hero-actions"><Link className="button light" href="/student/workouts">تمرین‌ها <FitIcon name="arrow-left" size={17}/></Link><Link className="button outline-white" href="/student/meals">غذاهای مجاز <FitIcon name="arrow-left" size={17}/></Link></div></div><div className="v2-hero-art" aria-hidden="true"><div className="v2-orbit-food"><FoodArt size={166}/></div><span className="v2-orbit-weight"><FitIcon name="dumbbell" size={43}/></span></div></section>:<section className="v2-hero"><div className="v2-hero-content"><span className="v2-hero-kicker">شروع مسیر</span><h2>برنامه‌ات در راهه.</h2><p>بعد از انتشار برنامه توسط مربی، تمام غذاها، تمرین‌ها و آموزش‌ها همین‌جا نمایش داده می‌شن.</p><div className="v2-hero-actions"><Link className="button light" href="/student/profile">مشاهده پروفایل</Link></div></div><div className="v2-hero-art" aria-hidden="true"><span className="v2-orbit-weight"><FitIcon name="heart" size={46}/></span></div></section>}
  <section aria-label="خلاصه برنامه" className="v2-stat-grid">
   <div className="v2-stat"><span className="v2-stat-symbol"><FitIcon name="target" size={22}/></span><div><span className="v2-stat-caption">وزن ثبت‌شده</span><strong className="v2-stat-value">{weight??'—'} <small>kg</small></strong></div></div>
   <div className="v2-stat"><span className="v2-stat-symbol"><FitIcon name="food" size={22}/></span><div><span className="v2-stat-caption">گزینه غذایی</span><strong className="v2-stat-value">{meals?.length??0}</strong></div></div>
   <div className="v2-stat"><span className="v2-stat-symbol"><FitIcon name="dumbbell" size={22}/></span><div><span className="v2-stat-caption">جلسه تمرینی</span><strong className="v2-stat-value">{sessionCount}</strong></div></div>
  </section>
  <div className="v2-section-label"><h2>برنامه‌های من</h2><span className="muted small-text">همه چیز در یک جا</span></div>
  <section className="v2-feature-grid" aria-label="برنامه‌ها">
   <FeatureCard kind="food" title="برنامه غذایی" description="غذاهای مجاز مربی، دستور پخت و تقویم دلخواه هفته" href="/student/meals" detail="دیدن گزینه‌های غذایی"/>
   <FeatureCard kind="workout" title="برنامه تمرینی" description="حرکات هر روز، آموزش و ثبت اجرای تمرین" href="/student/workouts" detail="ورود به تمرین‌ها"/>
  </section>
  <div className="v2-section-label"><h2>کارهای بعدی</h2></div>
  <section className="v2-quick-grid" aria-label="دسترسی سریع">
   <Link className="v2-quick-link" href="/student/check-in"><span className="v2-quick-icon"><FitIcon name="calendar" size={23}/></span><span><strong>چک‌این ماهانه</strong><small>فقط تغییرات رو ثبت کن؛ بدون پرسشنامه تکراری</small></span><FitIcon name="chevron" size={16}/></Link>
   <Link className="v2-quick-link" href="/student/form-check"><span className="v2-quick-icon"><FitIcon name="video" size={23}/></span><span><strong>بازبینی اجرای حرکت</strong><small>ویدیو رو خصوصی برای مربی ارسال کن</small></span><FitIcon name="chevron" size={16}/></Link>
  </section>
 </main></AppShell>;
}
