import {AppShell} from '@/components/AppShell';
import {Notice,PageHeader} from '@/components/student/ui';
import {WorkoutScheduleEditor} from '@/components/student/WorkoutScheduleEditor';
import {MealTimesEditor} from '@/components/student/MealTimesEditor';
import {requireStudent,getActiveProgram,getMealOptions,getScheduleSettings,getWorkoutPlan} from '@/lib/student/server';
import {MEALS,workoutDayTitle} from '@/lib/catalog';

/** One place for recurring workout times (and the optional usual meal times). */
export default async function WorkoutSchedulePage(){
 const {supabase,profile}=await requireStudent();
 const [program,settings]=await Promise.all([getActiveProgram(supabase,profile.id),getScheduleSettings(supabase,profile.id)]);
 const [plan,meals]=program?await Promise.all([getWorkoutPlan(supabase,program.id),getMealOptions(supabase,program.id)]):[{exercises:[],days:[]},[]];
 const sessions=[...new Set(plan.exercises.map(e=>e.day_index))].sort((a,b)=>a-b);
 const titles=Object.fromEntries(sessions.map(s=>[s,workoutDayTitle(plan.days,s)]));
 const mealTypes=MEALS.map(m=>m.key).filter(k=>meals.some(f=>f.meal_type===k));

 return <AppShell role="student" name={profile.full_name}><main className="page sa-page sa-narrow">
  <PageHeader back={{href:'/student/workouts',label:'برنامه تمرینی'}} eyebrow="تنظیمات" title="زمان‌بندی تمرین"
   subtitle="مشخص کن معمولاً چه روزها و چه ساعتی تمرین می‌کنی. حرکات، ست‌ها و تکرارها رو فقط مربی تعیین می‌کنه."/>
  {!settings.available&&<Notice tone="warn" icon="alert" title="این بخش هنوز روی سرور فعال نشده">بعد از به‌روزرسانی پایگاه داده، زمان‌بندی قابل ذخیره می‌شه. جلسه‌ها همچنان از برنامه تمرینی در دسترس‌اند.</Notice>}
  <WorkoutScheduleEditor initial={settings.schedule} sessions={sessions} titles={titles} disabled={!settings.available}/>
  {mealTypes.length>0&&<MealTimesEditor types={mealTypes} initial={settings.preferences.meal_times} disabled={!settings.available}/>}
 </main></AppShell>;
}
