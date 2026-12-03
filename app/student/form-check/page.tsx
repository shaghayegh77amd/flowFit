import {AppShell} from '@/components/AppShell';
import {SubmitFormCheck} from '@/components/student/SubmitFormCheck';
import {VideoFeedbackList} from '@/components/VideoFeedbackList';
import {requireRole} from '@/lib/auth';
export default async function FormCheckPage({searchParams}:{searchParams:Promise<{exercise?:string}>}){
 const {exercise}=await searchParams;const {supabase,profile}=await requireRole('student');
 const {data:program}=await supabase.from('programs').select('id,coach_id').eq('student_id',profile.id).eq('status','published').order('published_at',{ascending:false}).limit(1).maybeSingle();
 const [{data:exercises},{data:checks}]=await Promise.all([
  program?supabase.from('workout_exercises').select('*').eq('program_id',program.id).order('day_index'):{data:[]},
  supabase.from('form_checks').select('*').eq('student_id',profile.id).order('created_at',{ascending:false}).limit(30)
 ]);
 const oldIds=Array.from(new Set((checks??[]).map(c=>c.exercise_id)));
 const {data:oldExercises}=oldIds.length?await supabase.from("workout_exercises").select("id,name_fa").in("id",oldIds):{data:[]};
 const names=Object.fromEntries([...(exercises??[]),...(oldExercises??[])].map(x=>[x.id,x.name_fa]));
 return <AppShell role="student" name={profile.full_name}><main className="page narrow"><div className="headline"><div><span className="eyebrow">اصلاح فرم تمرین</span><h1>بررسی حرکت با مربی</h1><p>از اجرای حرکت ویدیو بگیر و خصوصی بازخورد بگیر.</p></div></div>
 {program&&exercises?.length?<SubmitFormCheck studentId={profile.id} programId={program.id} coachId={program.coach_id} exercises={exercises} preselected={exercise??''}/>:<div className="card empty">برای ارسال ویدیو ابتدا باید برنامه تمرینی منتشرشده داشته باشی.</div>}
 <section className="section"><h2 className="section-title">ویدیوهای قبلی و بازخوردها</h2><VideoFeedbackList role="student" rows={checks??[]} names={names}/></section>
 </main></AppShell>;
}
