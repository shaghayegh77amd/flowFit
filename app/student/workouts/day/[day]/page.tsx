import Link from 'next/link';
import {notFound} from 'next/navigation';
import {AppShell} from '@/components/AppShell';
import {WorkoutList} from '@/components/student/WorkoutList';
import {requireRole} from '@/lib/auth';
export default async function WorkoutDayPage({params}:{params:Promise<{day:string}>}){
 const {day}=await params;const index=Number(day);if(!Number.isInteger(index)||index<0||index>6)notFound();
 const {supabase,profile}=await requireRole('student');
 const {data:program}=await supabase.from('programs').select('id,title,coach_id').eq('student_id',profile.id).eq('status','published').order('published_at',{ascending:false}).limit(1).maybeSingle();
 const {data:exercises}=program?await supabase.from('workout_exercises').select('*').eq('program_id',program.id).eq('day_index',index).order('sort_order'):{data:[]};
 if(!program||!exercises?.length)notFound();
 return <AppShell role="student" name={profile.full_name}><main className="page"><div className="headline"><div><Link href="/student/workouts">← بازگشت به برنامه کلی</Link><h1>تمرین روز {index+1}</h1><p>حرکات، آموزش، یادداشت مربی و ثبت عملکرد در همین صفحه</p></div><Link href="/student/workouts/week" className="button secondary">تقویم هفته</Link></div>
 <WorkoutList exercises={exercises} programId={program.id} studentId={profile.id} coachId={program.coach_id} fixedDay={index}/></main></AppShell>;
}
