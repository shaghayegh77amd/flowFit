import Link from 'next/link';
import {AppShell} from '@/components/AppShell';
import {WorkoutWeekPlanner} from '@/components/student/WorkoutWeekPlanner';
import {requireRole} from '@/lib/auth';
export default async function WorkoutWeekPage(){
 const {supabase,profile}=await requireRole('student');
 const {data:program}=await supabase.from('programs').select('id,title').eq('student_id',profile.id).eq('status','published').order('published_at',{ascending:false}).limit(1).maybeSingle();
 const {data:exercises}=program?await supabase.from('workout_exercises').select('*').eq('program_id',program.id).order('day_index').order('sort_order'):{data:[]};
 return <AppShell role="student" name={profile.full_name}><main className="page"><div className="headline"><div><Link href="/student/workouts">← برنامه تمرینی کلی</Link><h1>تقویم اختیاری تمرین هفته</h1><p>جلسه‌ها رو با روزهایی که وقت داری تنظیم کن؛ برنامه اصلی مربی ثابت می‌مونه.</p></div></div>{program&&exercises?.length?<WorkoutWeekPlanner programId={program.id} studentId={profile.id} exercises={exercises}/>:<section className="card empty">هنوز برنامه تمرینی منتشرشده‌ای نداری.</section>}</main></AppShell>;
}
