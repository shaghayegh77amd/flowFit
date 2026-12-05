import Link from 'next/link';
import {AppShell} from '@/components/AppShell';
import {FitIcon} from '@/components/ui/FitIcon';
import {EmptyState,PageHeader} from '@/components/student/ui';
import {ProgramPeriodBadge} from '@/components/student/ProgramPeriodBadge';
import {requireStudent,getActiveProgram,getScheduleSettings,getStudentClock,getWorkoutPlan} from '@/lib/student/server';
import {EXERCISE_CATEGORIES,workoutDayTitle} from '@/lib/catalog';
import {WEEK_DAYS,faNumber,longDate} from '@/lib/student/dates';
import {clockLabel} from '@/lib/student/time';

export default async function WorkoutsPage(){
 const {supabase,profile}=await requireStudent();
 const [program,settings]=await Promise.all([getActiveProgram(supabase,profile.id),getScheduleSettings(supabase,profile.id)]);
 const {weekStart}=await getStudentClock(settings.preferences.timezone);
 const plan=program?await getWorkoutPlan(supabase,program.id):{exercises:[],days:[]};
 const [{data:week},{data:logs}]=program?await Promise.all([
  supabase.from('weekly_workout_selections').select('day_of_week,workout_day_index').eq('student_id',profile.id).eq('program_id',program.id).eq('week_start',weekStart),
  supabase.from('workout_logs').select('exercise_id,performed_on').eq('student_id',profile.id).eq('program_id',program.id).eq('completed',true).order('performed_on',{ascending:false}).limit(300),
 ]):[{data:[]},{data:[]}];
 const sessions=[...new Set(plan.exercises.map(x=>x.day_index))].sort((a,b)=>a-b);
 const times=[...new Set(settings.schedule.map(s=>s.start_time))];
 const scheduleSummary=settings.schedule.length?`${settings.schedule.map(s=>WEEK_DAYS[s.day_of_week]).join('، ')}${times.length===1?` · ساعت ${clockLabel(times[0])}`:''}`:'روزها و ساعت معمول تمرینت رو مشخص کن تا خانه به‌موقع یادت بیاره.';

 return <AppShell role="student" name={profile.full_name}><main className="page sa-page">
  <PageHeader eyebrow="برنامه تمرینی" title="جلسه‌های تمرینی من" subtitle={program?<>{program.title} <ProgramPeriodBadge startsOn={program.starts_on} endsOn={program.ends_on}/></>:undefined}/>
  {!sessions.length?<EmptyState icon="dumbbell" title="هنوز برنامه تمرینی منتشر نشده">وقتی مربی برنامه رو منتشر کنه، جلسه‌ها با ترتیب حرکات و آموزش‌ها اینجا نمایش داده می‌شن.</EmptyState>:<>
   {settings.available&&<Link href="/student/workouts/schedule" className="sa-planner-cta"><span className="sa-icon-tile peach"><FitIcon name="clock" size={20}/></span><span><b>زمان‌بندی تمرین</b><small>{scheduleSummary}</small></span><FitIcon name="chevron" size={16}/></Link>}
   <Link href="/student/workouts/week" className="sa-planner-cta"><span className="sa-icon-tile violet"><FitIcon name="calendar" size={20}/></span><span><b>برنامه تمرینی هفته <em className="sa-optional">اختیاری</em></b><small>{week?.length?`${faNumber(week.length)} جلسه برای این هفته زمان‌بندی کردی · مشاهده و ویرایش`:'روز اجرای هر جلسه رو برای خودت مشخص کن.'}</small></span><FitIcon name="chevron" size={16}/></Link>
   <section className="sa-session-list" aria-label="جلسه‌های برنامه">{sessions.map(d=>{
    const list=plan.exercises.filter(x=>x.day_index===d),info=plan.days.find(x=>x.day_index===d);
    const ids=new Set(list.map(x=>x.id)),lastDone=(logs??[]).find(l=>ids.has(l.exercise_id))?.performed_on;
    const scheduled=(week??[]).find(w=>w.workout_day_index===d);
    return <Link key={d} href={`/student/workouts/day/${d}`} className="sa-session-card">
     <span className="sa-session-num" aria-hidden="true">{faNumber(d+1)}</span>
     <span className="sa-session-body"><span className="sa-muted-small">جلسه {faNumber(d+1)}</span><b>{workoutDayTitle(plan.days,d)}</b>
      {info?.description&&<span className="sa-session-desc">{info.description}</span>}
      <span className="sa-session-meta">{EXERCISE_CATEGORIES.filter(c=>list.some(x=>x.category===c.key)).map(c=><span key={c.key} className="sa-tag">{c.title} {faNumber(list.filter(x=>x.category===c.key).length)}</span>)}</span>
      <span className="sa-session-foot"><span>{faNumber(list.length)} حرکت · {faNumber(list.reduce((n,x)=>n+(x.sets??0),0))} ست</span>
       {scheduled&&<span className="sa-tag violet"><FitIcon name="calendar" size={12}/> {WEEK_DAYS[scheduled.day_of_week]}</span>}
       {lastDone&&<span className="sa-tag mint"><FitIcon name="check" size={12}/> آخرین اجرا {longDate(lastDone)}</span>}</span></span>
     <FitIcon name="chevron" size={17} className="sa-session-chevron"/></Link>;})}</section>
   {program?.coach_notes?.trim()&&<section className="sa-card sa-coach-note"><h2><FitIcon name="book" size={18}/> نکات مربی برای این برنامه</h2><p className="sa-program-notes">{program.coach_notes}</p></section>}
   <p className="sa-footnote"><FitIcon name="shield" size={15}/> ترتیب حرکات، ست‌ها و تکرارها رو مربی تعیین کرده و فقط توسط مربی تغییر می‌کنه.</p>
  </>}
 </main></AppShell>;
}
