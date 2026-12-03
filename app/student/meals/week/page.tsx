import Link from 'next/link';
import { AppShell } from "@/components/AppShell";
import { MealWeekPlanner } from "@/components/student/MealWeekPlanner";
import { requireRole } from "@/lib/auth";
export default async function MealsPage(){const {supabase,profile}=await requireRole("student");
 const {data:program}=await supabase.from("programs").select("id,title").eq("student_id",profile.id).eq("status","published").order("published_at",{ascending:false}).limit(1).maybeSingle();
 const {data:options}=program?await supabase.from("meal_options").select("*").eq("program_id",program.id).order("created_at"):{data:[]};
 return <AppShell role="student" name={profile.full_name}><main className="page"><div className="headline"><div><Link href="/student/meals">← برنامه غذایی کلی</Link><h1>تقویم اختیاری غذای هفته</h1><p>{program?.title||"هنوز برنامه‌ای ندارید"} · انتخاب غذاها اختیاریه.</p></div></div>
 {program&&options?.length?<MealWeekPlanner studentId={profile.id} programId={program.id} options={options}/>:<div className="card empty">مربی هنوز برای تو گزینه غذایی منتشر نکرده.</div>}
 </main></AppShell>;
}
