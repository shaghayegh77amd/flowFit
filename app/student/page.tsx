import Link from 'next/link';
import {AppShell} from '@/components/AppShell';
import {FitIcon} from '@/components/ui/FitIcon';
import {Notice,SectionTitle} from '@/components/student/ui';
import {LiveClock} from '@/components/student/home/LiveClock';
import {HomeGreeting} from '@/components/student/home/HomeGreeting';
import {HomePrimary} from '@/components/student/home/HomePrimary';
import type {MealSelection} from '@/components/student/home/NextMealCard';
import {WeightReminder} from '@/components/student/home/WeightEntry';
import {WeightTrendCard} from '@/components/student/home/WeightTrendCard';
import {JourneyCard,ProgressHeader,WeeklyRing} from '@/components/student/home/HomeProgress';
import {requireStudent,getActiveProgram,getCoachName,getMealOptions,getScheduleSettings,getStudentClock,getWorkoutPlan} from '@/lib/student/server';
import {workoutDayTitle} from '@/lib/catalog';
import {getExerciseMascot} from '@/lib/exerciseMascot';
import {WEEK_DAYS,daysBetween,faNumber,longDate,shiftWeek} from '@/lib/student/dates';
import {isMissingRelation} from '@/lib/student/errors';
import {baselineWeight,checkInStatus,goalDirection,programJourney,programPeriod,weightReminder,weightSeries} from '@/lib/student/progress';
import {resolveWeek,weeklyCompletion,type WeekAssignment} from '@/lib/student/schedule';
import {weekdayOf} from '@/lib/student/time';

/**
 * Student Home. Priority: greeting → workout card (when relevant) → the meal relevant now →
 * compact progress → gentle reminders. Without a relevant workout the meal card leads. Everything time-dependent is computed in the
 * student's zone (getStudentClock) and kept fresh on the client by <LiveClock>.
 */
export default async function StudentHome({searchParams}:{searchParams:Promise<{welcome?:string;scheduled?:string}>}){
 const {welcome,scheduled}=await searchParams;
 const {supabase,profile,studentProfile}=await requireStudent();
 const [settings,program,{data:membership},{data:checks},weightRes,{mascot}]=await Promise.all([
  getScheduleSettings(supabase,profile.id),
  getActiveProgram(supabase,profile.id),
  supabase.from('coach_students').select('coach_id').eq('student_id',profile.id).maybeSingle(),
  supabase.from('check_ins').select('created_at,weight_kg,changes').eq('student_id',profile.id).order('created_at',{ascending:true}).limit(60),
  supabase.from('weight_entries').select('measured_on,weight_kg').eq('student_id',profile.id).order('measured_on',{ascending:true}).limit(400),
  getExerciseMascot(supabase,profile.id),
 ]);
 const clock=await getStudentClock(settings.preferences.timezone);
 const {today,weekStart}=clock,nextWeek=shiftWeek(weekStart,1);
 const coachName=await getCoachName(supabase,program?.coach_id??membership?.coach_id);
 const [meals,plan,{data:mealWeeks},{data:workoutWeeks},{data:logs},{data:feedback}]=program?await Promise.all([
  getMealOptions(supabase,program.id),
  getWorkoutPlan(supabase,program.id),
  supabase.from('weekly_meal_selections').select('week_start,day_of_week,meal_type,meal_option_id').eq('student_id',profile.id).eq('program_id',program.id).in('week_start',[weekStart,nextWeek]),
  supabase.from('weekly_workout_selections').select('week_start,day_of_week,workout_day_index').eq('student_id',profile.id).eq('program_id',program.id).in('week_start',[weekStart,nextWeek]),
  supabase.from('workout_logs').select('exercise_id,performed_on,completed').eq('student_id',profile.id).eq('program_id',program.id).gte('performed_on',weekStart),
  supabase.from('form_checks').select('id,coach_feedback,reviewed_at').eq('student_id',profile.id).eq('status','reviewed').order('reviewed_at',{ascending:false}).limit(1),
 ]):[[],{exercises:[],days:[]},{data:[]},{data:[]},{data:[]},{data:[]}];

 // Workout schedule: weekly plan (if saved for that week) wins over the recurring template.
 const sessions=[...new Set(plan.exercises.map(e=>e.day_index))].sort((a,b)=>a-b);
 const weekPlan=(w:string)=>(workoutWeeks??[]).filter(x=>x.week_start===w).map(x=>({day_of_week:Number(x.day_of_week),workout_day_index:Number(x.workout_day_index)}) as WeekAssignment);
 const occurrences=[weekStart,nextWeek].flatMap(w=>resolveWeek({weekStart:w,sessions,template:settings.schedule,weekPlan:weekPlan(w)}));
 const exercises=plan.exercises.map(e=>({id:e.id,day_index:e.day_index}));
 const completionLogs=(logs??[]).map(l=>({exercise_id:l.exercise_id as string,performed_on:l.performed_on as string,completed:Boolean(l.completed)}));
 const titles=Object.fromEntries(sessions.map(s=>[s,workoutDayTitle(plan.days,s)]));
 const summaries=Object.fromEntries(sessions.map(s=>{const list=plan.exercises.filter(e=>e.day_index===s);return [s,`${faNumber(list.length)} حرکت · ${faNumber(list.reduce((n,e)=>n+(e.sets??0),0))} ست`];}));
 const completion=weeklyCompletion({occurrences,sessions,exercises,logs:completionLogs,weekStart,today});
 const workoutTimes=Object.fromEntries(occurrences.map(o=>[o.date,o.time]));

 // Progress, from saved rows only.
 const weightAvailable=!(weightRes.error&&isMissingRelation(weightRes.error));
 const checkRows=checks??[];
 const points=weightSeries({weight:baselineWeight(checkRows,studentProfile?.weight_kg),date:studentProfile?.onboarding_completed_at??null},checkRows,weightRes.data??[]);
 const latest=points.at(-1)??null;
 const lastCheck=checkRows.at(-1);
 const checkIn=checkInStatus(lastCheck?.created_at??null,studentProfile?.onboarding_completed_at??null,today);
 const weightDue=weightAvailable&&weightReminder({latest:latest?.date??null,today,snoozedUntil:settings.preferences.weight_reminder_snoozed_until,checkInDue:Boolean(program)&&checkIn.state==='due'});
 const journey=program?programJourney(program.starts_on,program.ends_on,today):null;
 const period=program?programPeriod(program.starts_on,program.ends_on,today):null;
 const recentlyPublished=Boolean(program?.published_at&&daysBetween(program.published_at.slice(0,10),today)<=7&&program.published_at.slice(0,10)!==studentProfile?.onboarding_completed_at?.slice(0,10));
 const firstName=profile.full_name?.trim().split(/\s+/)[0]||'دوست من';

 const reminders=[
  weightDue&&weightDue.due&&<WeightReminder key="weight" lastWeight={latest?.weight??null} weekStart={weekStart} daysSince={weightDue.daysSince}/>,
  program&&checkIn.state!=='ok'&&<Notice key="checkin" tone={checkIn.state==='due'?'peach':'info'} icon="calendar" title={checkIn.state==='due'?'وقت چک‌این ماهانه‌ست':`چک‌این ماهانه ${faNumber(checkIn.daysLeft)} روز دیگه`}
   action={<Link className="button small secondary" href="/student/check-in">ثبت چک‌این</Link>}>وزن فعلی و تغییرات رو ثبت کن؛ لازم نیست پرسشنامه رو تکرار کنی.</Notice>,
  period?.state==='ended'&&<Notice key="ended" tone="warn" icon="alert" title="دوره این برنامه تموم شده">برای تمدید با {coachName??'مربی'} هماهنگ کن. تا اون موقع برنامه فعلی در دسترسه.</Notice>,
  period?.state==='ending'&&<Notice key="ending" tone="info" icon="clock" title={`${faNumber(period.days!)} روز تا پایان دوره برنامه`}>اگر برای دوره بعد برنامه می‌خوای، چک‌این رو ثبت کن تا مربی تغییراتت رو ببینه.</Notice>,
  recentlyPublished&&<Notice key="new" tone="success" icon="sparkles" title="نسخه جدید برنامه منتشر شد">{program!.title} حالا برنامه فعال توست. نسخه‌های قبلی در بخش پیشرفت محفوظ‌اند.</Notice>,
  feedback?.[0]&&<Link key="feedback" href="/student/form-check" className="sa-feedback-teaser"><span className="sa-icon-tile mint"><FitIcon name="video" size={19}/></span><span><b>بازخورد جدید مربی روی ویدیوی تو</b><small>{feedback[0].coach_feedback.slice(0,110)}{feedback[0].coach_feedback.length>110?'…':''}</small></span><FitIcon name="chevron" size={16}/></Link>,
 ].filter(Boolean);

 return <AppShell role="student" name={profile.full_name}><LiveClock initialNow={clock.nowMs} tz={clock.tz} today={today}><main className="page sa-page hm-page">
  <header className="hm-head">
   <span className="sa-eyebrow">{WEEK_DAYS[weekdayOf(today)]} · {longDate(today)}</span>
   <HomeGreeting firstName={firstName}/>
   <p>{program?<><FitIcon name="layers" size={14}/> {program.title}{coachName?<> · با همراهی {coachName}</>:null}</>:'فضای شخصی تمرین و تغذیه تو'}</p>
  </header>

  {welcome&&<Notice tone="success" icon="check" title="پرسشنامه اولیه ثبت شد">از این به بعد فقط ماهی یک بار تغییرات رو در چک‌این ثبت می‌کنی.</Notice>}
  {scheduled&&<Notice tone="success" icon="check" title="زمان‌بندی تمرین ذخیره شد">کارت تمرین خانه از این به بعد طبق همین زمان‌ها به‌روز می‌شه.</Notice>}

  <div className="hm-layout">
   <div className="hm-area-primary">
    {program?<HomePrimary
      hero={{sessions,exercises,logs:completionLogs,occurrences,weekStart,titles,summaries,hasSchedule:settings.schedule.length>0,scheduleAvailable:settings.available,mascotSrc:`/exercise-animations/mascot-${mascot}.webp`}}
      meal={meals.length>0?{programId:program.id,options:meals,selections:(mealWeeks??[]) as MealSelection[],mealTimes:settings.preferences.meal_times,workoutTimes}:null}/>
     :<section className="hm-hero hm-hero--calm" aria-labelledby="hm-hero-title"><div className="hm-hero-body">
      <span className="hm-hero-kicker"><FitIcon name="heart" size={15}/> به FitFlow خوش اومدی</span>
      <h2 id="hm-hero-title">برنامه‌ات در راهه</h2>
      <p className="hm-hero-meta">{coachName??'مربی'} هنوز برنامه‌ای برات منتشر نکرده. به محض انتشار، تمرین بعدی و وعده‌های غذایی‌ات همین‌جا نمایش داده می‌شن.</p>
      <div className="hm-hero-actions"><Link className="button secondary hm-hero-cta" href="/student/profile">مشاهده پروفایل <FitIcon name="arrow-left" size={16}/></Link></div>
     </div></section>}
   </div>

   <div className="hm-area-progress">
    <ProgressHeader/>
    <div className="hm-progress-grid">
     {program&&sessions.length>0&&<WeeklyRing done={completion.done} target={completion.target} scheduled={completion.scheduled}/>}
     {program&&journey&&<JourneyCard journey={journey} title={program.title}/>}
     <WeightTrendCard points={points} today={today} goal={studentProfile?.goal?.trim()??''} goalDirection={goalDirection(studentProfile?.goal)} canRecord={weightAvailable}/>
    </div>
   </div>

   {reminders.length>0&&<div className="hm-area-reminders">
    <SectionTitle title="یادآوری‌ها"/>
    <div className="hm-reminders">{reminders}</div>
   </div>}
  </div>
 </main></LiveClock></AppShell>;
}
