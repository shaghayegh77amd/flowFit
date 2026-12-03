import Link from "next/link";
import { notFound } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { ProgramEditor } from "@/components/coach/ProgramEditor";
import { requireRole } from "@/lib/auth";
export default async function EditProgram({ params }: { params: Promise<{ id: string; programId: string }> }) {
 const {id,programId}=await params; const {supabase,profile}=await requireRole("coach");
 const {data:program}=await supabase.from("programs").select("id,student_id,coach_id,title,status,published_at").eq("id",programId).eq("coach_id",profile.id).eq("student_id",id).maybeSingle();
 if(!program) notFound();
 const [{data:meals},{data:workouts},{data:libraryFoods},{data:libraryExercises}]=await Promise.all([
   supabase.from("meal_options").select("*").eq("program_id",programId).order("created_at"),
   supabase.from("workout_exercises").select("*").eq("program_id",programId).order("day_index").order("sort_order"),
   supabase.from("coach_food_library").select("*").eq("coach_id",profile.id).order("created_at",{ascending:false}),
   supabase.from("coach_exercise_library").select("*").eq("coach_id",profile.id).order("created_at",{ascending:false}),
 ]);
 return <AppShell role="coach" name={profile.full_name}><main className="page"><div className="headline"><div><Link href={`/coach/students/${id}`}>← بازگشت به شاگرد</Link><h1>{program.title}</h1><p>غذاهای مجاز و تمرین‌های اختصاصی را مشخص کن؛ شاگرد می‌تواند غذاهای هفته را از بین گزینه‌ها بچیند.</p></div><span className={`pill ${program.status==="published"?"green":"orange"}`}>{program.status === "published"?"منتشرشده":"پیش‌نویس"}</span></div>
 <ProgramEditor programId={programId} status={program.status} initialMeals={meals||[]} initialWorkouts={workouts||[]} libraryFoods={libraryFoods||[]} libraryExercises={libraryExercises||[]} studentId={id}/></main></AppShell>;
}
