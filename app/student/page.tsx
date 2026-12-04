import Link from 'next/link';
import {AppShell} from '@/components/AppShell';
import {FitIcon} from '@/components/ui/FitIcon';
import {EmptyState,Notice,SectionTitle,StatTile} from '@/components/student/ui';
import {ProgramPeriodBadge} from '@/components/student/ProgramPeriodBadge';
import {requireStudent,getActiveProgram,getCoachName,getMealOptions,getWorkoutPlan} from '@/lib/student/server';
import {MEALS,workoutDayTitle} from '@/lib/catalog';
import {WEEK_DAYS,addDays,daysBetween,faNumber,isoDate,longDate,shiftWeek,weekDayIndex,weekStart} from '@/lib/student/dates';
import {checkInStatus,programPeriod} from '@/lib/student/progress';

export default async function StudentHome({searchParams}:{searchParams:Promise<{welcome?:string}>}){
 const {welcome}=await searchParams;
 const {supabase,profile,studentProfile}=await requireStudent();
 const today=isoDate(new Date()),todayIndex=weekDayIndex(),thisWeek=weekStart(),nextWeek=shiftWeek(thisWeek,1);
 const [program,{data:membership},{data:lastCheck}]=await Promise.all([
  getActiveProgram(supabase,profile.id),
  supabase.from('coach_students').select('coach_id').eq('student_id',profile.id).maybeSingle(),
  supabase.from('check_ins').select('created_at,weight_kg').eq('student_id',profile.id).order('created_at',{ascending:false}).limit(1).maybeSingle(),
 ]);
 const coachName=await getCoachName(supabase,program?.coach_id??membership?.coach_id);
 const [meals,plan,{data:mealWeek},{data:workoutWeeks},{data:logs},{data:feedback}]=program?await Promise.all([
  getMealOptions(supabase,program.id),
  getWorkoutPlan(supabase,program.id),
  supabase.from('weekly_meal_selections').select('day_of_week,meal_type,meal_option_id').eq('student_id',profile.id).eq('program_id',program.id).eq('week_start',thisWeek),
  supabase.from('weekly_workout_selections').select('week_start,day_of_week,workout_day_index').eq('student_id',profile.id).eq('program_id',program.id).in('week_start',[thisWeek,nextWeek]),
  supabase.from('workout_logs').select('performed_on,completed').eq('student_id',profile.id).gte('performed_on',addDays(today,-27)),
  supabase.from('form_checks').select('id,coach_feedback,reviewed_at,exercise_id').eq('student_id',profile.id).eq('status','reviewed').order('reviewed_at',{ascending:false}).limit(1),
 ]):[[],{exercises:[],days:[]},{data:[]},{data:[]},{data:[]},{data:[]}];

 const firstName=profile.full_name?.trim().split(/\s+/)[0]||'دوست من';
 const period=program?programPeriod(program.starts_on,program.ends_on,today):null;
 const checkIn=checkInStatus(lastCheck?.created_at??null,studentProfile?.onboarding_completed_at??null,today);
 const sessionDays=[...new Set(plan.exercises.map(e=>e.day_index))].sort((a,b)=>a-b);
 const sessionSummary=(d:number)=>{const list=plan.exercises.filter(e=>e.day_index===d);return `${faNumber(list.length)} حرکت · ${faNumber(list.reduce((n,e)=>n+(e.sets??0),0))} ست`;};

 // Today's meals come from the optional weekly plan; without one, the overview stays the source.
 const todaysMeals=MEALS.map(m=>({meal:m,food:meals.find(f=>f.id===(mealWeek??[]).find(s=>s.day_of_week===todayIndex&&s.meal_type===m.key)?.meal_option_id)})).filter(x=>x.food);
 const mealTypes=MEALS.filter(m=>meals.some(f=>f.meal_type===m.key));
 const scheduled=(workoutWeeks??[]).map(w=>({...w,date:addDays(w.week_start,w.day_of_week)})).sort((a,b)=>a.date.localeCompare(b.date));
 const hasWeekPlan=scheduled.some(s=>s.week_start===thisWeek);
 const todaysWorkout=scheduled.find(s=>s.date===today);
 const nextWorkout=scheduled.find(s=>s.date>today);

 const doneLogs=(logs??[]).filter(l=>l.completed);
 const trainedThisWeek=new Set(doneLogs.filter(l=>l.performed_on>=thisWeek).map(l=>l.performed_on)).size;
 const trainedMonth=new Set(doneLogs.map(l=>l.performed_on)).size;
 const latestWeight=lastCheck?.weight_kg??studentProfile?.weight_kg??null;
 const recentlyPublished=program?.published_at&&daysBetween(program.published_at.slice(0,10),today)<=7&&program.published_at.slice(0,10)!==studentProfile?.onboarding_completed_at?.slice(0,10);

 return <AppShell role="student" name={profile.full_name}><main className="page sa-page">
  <header className="sa-home-head"><div><span className="sa-eyebrow">{WEEK_DAYS[todayIndex]} · {longDate(today)}</span><h1>سلام {firstName}</h1><p>{coachName?`برنامه‌ات با همراهی ${coachName}`:'فضای شخصی تمرین و تغذیه تو'}</p></div></header>

  {welcome&&<Notice tone="success" icon="check" title="پرسشنامه اولیه ثبت شد">از این به بعد فقط ماهی یک بار تغییرات رو در چک‌این ثبت می‌کنی.</Notice>}
  {program&&checkIn.state!=='ok'&&<Notice tone={checkIn.state==='due'?'peach':'info'} icon="calendar" title={checkIn.state==='due'?'وقت چک‌این ماهانه‌ست':`چک‌این ماهانه ${faNumber(checkIn.daysLeft)} روز دیگه`}
   action={<Link className="button small" href="/student/check-in">ثبت چک‌این</Link>}>فقط وزن فعلی و تغییرات رو ثبت کن؛ لازم نیست پرسشنامه رو تکرار کنی.</Notice>}
  {period?.state==='ended'&&<Notice tone="warn" icon="alert" title="دوره این برنامه تموم شده">برای تمدید و دریافت نسخه جدید با {coachName??'مربی'} هماهنگ کن. تا اون موقع برنامه فعلی در دسترسه.</Notice>}
  {period?.state==='ending'&&<Notice tone="info" icon="clock" title={`${faNumber(period.days!)} روز تا پایان دوره برنامه`}>اگر برای ماه بعد برنامه می‌خوای، چک‌این رو ثبت کن تا مربی تغییراتت رو ببینه.</Notice>}
  {recentlyPublished&&<Notice tone="success" icon="sparkles" title="نسخه جدید برنامه منتشر شد">{program!.title} حالا برنامه فعال توست. نسخه‌های قبلی در بخش پیشرفت محفوظ‌اند.</Notice>}

  {program?<section className="sa-program-hero">
   <div className="sa-program-hero-copy"><span className="sa-hero-kicker"><FitIcon name="sparkles" size={15}/> برنامه فعال</span><h2>{program.title}</h2>
    <ProgramPeriodBadge startsOn={program.starts_on} endsOn={program.ends_on} inverse/>
    <div className="sa-hero-actions"><Link className="button light" href="/student/workouts">برنامه تمرینی <FitIcon name="arrow-left" size={16}/></Link><Link className="button outline-white" href="/student/meals">برنامه غذایی <FitIcon name="arrow-left" size={16}/></Link></div></div>
   {period?.total&&period.elapsed!==null&&period.elapsed!==undefined&&<div className="sa-period-ring" aria-label={`روز ${period.elapsed+1} از ${period.total}`}><strong>{faNumber(Math.min(period.total,period.elapsed+1))}</strong><small>از {faNumber(period.total)} روز</small></div>}
  </section>:<EmptyState icon="heart" title="برنامه‌ات در راهه" action={<Link className="button secondary" href="/student/profile">مشاهده پروفایل</Link>}>{coachName??'مربی'} هنوز برنامه‌ای برات منتشر نکرده. به محض انتشار، غذاها، تمرین‌ها و آموزش‌ها همین‌جا نمایش داده می‌شن.</EmptyState>}

  {program&&<>
   <SectionTitle title="امروز"/>
   <div className="sa-today-grid">
    <section className="sa-card sa-today-card sa-today-food"><div className="sa-today-head"><span className="sa-icon-tile peach"><FitIcon name="food" size={20}/></span><div><h3>وعده‌های امروز</h3><small>{todaysMeals.length?'از برنامه هفتگی خودت':'از گزینه‌های مجاز مربی'}</small></div></div>
     {todaysMeals.length?<ul className="sa-today-list">{todaysMeals.map(({meal,food})=><li key={meal.key}><Link href={`/student/meals/food/${food!.id}`}><span>{meal.icon} {meal.title}</span><b>{food!.name}</b><small>{food!.portion}</small></Link></li>)}</ul>
      :<ul className="sa-today-list compact">{mealTypes.map(m=><li key={m.key}><Link href={`/student/meals#meal-${m.key}`}><span>{m.icon} {m.title}</span><b>{faNumber(meals.filter(f=>f.meal_type===m.key).length)} گزینه مجاز</b></Link></li>)}{!mealTypes.length&&<li className="sa-muted-small">هنوز گزینه غذایی ثبت نشده.</li>}</ul>}
     <Link className="sa-card-link" href={todaysMeals.length?'/student/meals/week':'/student/meals'}>{todaysMeals.length?'برنامه غذایی هفته':'دیدن همه گزینه‌ها'} <FitIcon name="arrow-left" size={15}/></Link></section>

    <section className="sa-card sa-today-card sa-today-workout"><div className="sa-today-head"><span className="sa-icon-tile violet"><FitIcon name="dumbbell" size={20}/></span><div><h3>تمرین امروز</h3><small>{hasWeekPlan?'طبق برنامه هفتگی تو':'برنامه هفتگی اختیاری نچیدی'}</small></div></div>
     {todaysWorkout?<Link className="sa-session-pill" href={`/student/workouts/day/${todaysWorkout.workout_day_index}`}><b>{workoutDayTitle(plan.days,todaysWorkout.workout_day_index)}</b><small>{sessionSummary(todaysWorkout.workout_day_index)}</small><span className="sa-session-go">شروع <FitIcon name="arrow-left" size={15}/></span></Link>
      :hasWeekPlan?<p className="sa-rest-day"><FitIcon name="moon" size={18}/> امروز در برنامه هفتگی‌ات تمرینی نداری.</p>
      :<ul className="sa-today-list compact">{sessionDays.map(d=><li key={d}><Link href={`/student/workouts/day/${d}`}><span>جلسه {faNumber(d+1)}</span><b>{workoutDayTitle(plan.days,d)}</b><small>{sessionSummary(d)}</small></Link></li>)}{!sessionDays.length&&<li className="sa-muted-small">هنوز جلسه تمرینی ثبت نشده.</li>}</ul>}
     {nextWorkout&&<p className="sa-next-session"><FitIcon name="clock" size={15}/> جلسه بعدی: <b>{workoutDayTitle(plan.days,nextWorkout.workout_day_index)}</b> · {WEEK_DAYS[nextWorkout.day_of_week]} {daysBetween(today,nextWorkout.date)===1?'(فردا)':''}</p>}
     <Link className="sa-card-link" href={hasWeekPlan?'/student/workouts/week':'/student/workouts'}>{hasWeekPlan?'برنامه تمرینی هفته':'همه جلسه‌های تمرینی'} <FitIcon name="arrow-left" size={15}/></Link></section>
   </div>
  </>}

  <SectionTitle title="خلاصه پیشرفت" action={<Link href="/student/progress" className="sa-text-link">جزئیات <FitIcon name="arrow-left" size={14}/></Link>}/>
  <section className="sa-stat-grid" aria-label="خلاصه پیشرفت">
   <StatTile icon="scale" label="آخرین وزن ثبت‌شده" value={latestWeight!==null?faNumber(Number(latestWeight)):'—'} unit={latestWeight!==null?'کیلوگرم':undefined} hint={lastCheck?.created_at?`چک‌این ${longDate(lastCheck.created_at.slice(0,10))}`:'از پرسشنامه اولیه'}/>
   <StatTile icon="calendar" label="روز تمرین این هفته" value={faNumber(trainedThisWeek)} hint="روزهایی که حرکت انجام‌شده ثبت کردی"/>
   <StatTile icon="check" label="روز تمرین در ۴ هفته اخیر" value={faNumber(trainedMonth)}/>
   <StatTile icon="target" label="چک‌این بعدی" value={checkIn.state==='due'?'الان':faNumber(Math.max(0,checkIn.daysLeft))} unit={checkIn.state==='due'?undefined:'روز دیگه'}/>
  </section>

  {feedback?.[0]&&<Link href="/student/form-check" className="sa-feedback-teaser"><span className="sa-icon-tile mint"><FitIcon name="video" size={19}/></span><span><b>بازخورد جدید مربی روی ویدیوی تو</b><small>{feedback[0].coach_feedback.slice(0,110)}{feedback[0].coach_feedback.length>110?'…':''}</small></span><FitIcon name="chevron" size={16}/></Link>}

  <SectionTitle title="دسترسی سریع"/>
  <section className="sa-quick-grid" aria-label="دسترسی سریع">
   <Link className="sa-quick" href="/student/meals/week"><FitIcon name="calendar" size={20}/><span><b>برنامه غذایی هفته</b><small>اختیاری · چیدن از گزینه‌های مجاز</small></span></Link>
   <Link className="sa-quick" href="/student/workouts/week"><FitIcon name="layers" size={20}/><span><b>برنامه تمرینی هفته</b><small>اختیاری · تعیین روز هر جلسه</small></span></Link>
   <Link className="sa-quick" href="/student/check-in"><FitIcon name="check" size={20}/><span><b>چک‌این ماهانه</b><small>فقط تغییرات</small></span></Link>
   <Link className="sa-quick" href="/student/form-check"><FitIcon name="video" size={20}/><span><b>ویدیوهای من</b><small>وضعیت و بازخورد مربی</small></span></Link>
  </section>
 </main></AppShell>;
}
