import Link from 'next/link';
import {AppShell} from '@/components/AppShell';
import {MealWeekPlanner} from '@/components/student/MealWeekPlanner';
import {EmptyState,PageHeader} from '@/components/student/ui';
import {requireStudent,getActiveProgram,getMealOptions} from '@/lib/student/server';

export default async function MealWeekPage(){
 const {supabase,profile}=await requireStudent();
 const program=await getActiveProgram(supabase,profile.id);
 const options=program?await getMealOptions(supabase,program.id):[];
 return <AppShell role="student" name={profile.full_name}><main className="page sa-page">
  <PageHeader back={{href:'/student/meals',label:'برنامه غذایی'}} eyebrow="اختیاری" title="برنامه غذایی هفته" subtitle="فقط از گزینه‌های مجاز مربی انتخاب می‌کنی؛ مقدارها و برنامه اصلی تغییری نمی‌کنن."/>
  {program&&options.length?<MealWeekPlanner key={program.id} studentId={profile.id} programId={program.id} options={options}/>
   :<EmptyState icon="food" tone="peach" title="هنوز برنامه غذایی منتشر نشده" action={<Link className="button secondary" href="/student">بازگشت به خانه</Link>}>بعد از انتشار برنامه توسط مربی می‌تونی غذاهای هفته رو بچینی.</EmptyState>}
 </main></AppShell>;
}
