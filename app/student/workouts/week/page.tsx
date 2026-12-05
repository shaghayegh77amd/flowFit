import Link from 'next/link';
import {AppShell} from '@/components/AppShell';
import {WorkoutWeekPlanner} from '@/components/student/WorkoutWeekPlanner';
import {EmptyState,PageHeader} from '@/components/student/ui';
import {requireStudent,getActiveProgram,getScheduleSettings,getWorkoutPlan} from '@/lib/student/server';

export default async function WorkoutWeekPage(){
 const {supabase,profile}=await requireStudent();
 const [program,settings]=await Promise.all([getActiveProgram(supabase,profile.id),getScheduleSettings(supabase,profile.id)]);
 const plan=program?await getWorkoutPlan(supabase,program.id):{exercises:[],days:[]};
 return <AppShell role="student" name={profile.full_name}><main className="page sa-page">
  <PageHeader back={{href:'/student/workouts',label:'برنامه تمرینی'}} eyebrow="اختیاری" title="برنامه تمرینی هفته" subtitle="فقط روز اجرای جلسه‌های مربی رو تعیین می‌کنی؛ حرکات، ست‌ها و تکرارها ثابت می‌مونن."/>
  {program&&plan.exercises.length?<WorkoutWeekPlanner key={program.id} programId={program.id} studentId={profile.id} exercises={plan.exercises} days={plan.days} template={settings.schedule}/>
   :<EmptyState icon="dumbbell" title="هنوز برنامه تمرینی منتشر نشده" action={<Link className="button secondary" href="/student">بازگشت به خانه</Link>}>بعد از انتشار برنامه توسط مربی می‌تونی جلسه‌ها رو در هفته بچینی.</EmptyState>}
 </main></AppShell>;
}
