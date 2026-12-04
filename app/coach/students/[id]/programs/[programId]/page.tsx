import { notFound } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { ProgramEditor } from "@/components/coach/ProgramEditor";
import { PageHeader } from "@/components/ui/Page";
import { requireRole } from "@/lib/auth";
import { getExerciseMascot } from "@/lib/exerciseMascot";
export default async function EditProgram({ params }: { params: Promise<{ id: string; programId: string }> }) {
 const {id,programId}=await params; const {supabase,profile}=await requireRole("coach");
 const {data:program}=await supabase.from("programs").select("id,student_id,coach_id,title,status,published_at,starts_on,ends_on,coach_notes,source_document_date").eq("id",programId).eq("coach_id",profile.id).eq("student_id",id).maybeSingle();
 if(!program) notFound();
 const [{data:meals},{data:workouts},{data:days},{data:libraryFoods},{data:libraryExercises},{data:student},{mascot}]=await Promise.all([
   supabase.from("meal_options").select("*").eq("program_id",programId).order("created_at"),
   supabase.from("workout_exercises").select("*").eq("program_id",programId).order("day_index").order("sort_order"),
   supabase.from("workout_days").select("*").eq("program_id",programId),
   supabase.from("coach_food_library").select("*").eq("coach_id",profile.id).order("created_at",{ascending:false}),
   supabase.from("coach_exercise_library").select("*").eq("coach_id",profile.id).order("created_at",{ascending:false}),
   supabase.from("profiles").select("full_name").eq("id",id).maybeSingle(),
   getExerciseMascot(supabase,id),
 ]);
 const published=program.status==="published";
 return <AppShell role="coach" name={profile.full_name}><main className="page sa-page coach-page pe-page">
  <PageHeader back={{href:`/coach/students/${id}`,label:student?.full_name||'بازگشت به شاگرد'}} eyebrow={published?"نسخه منتشرشده":"پیش‌نویس برنامه"} title={program.title}
   subtitle={published?"این نسخه برای شاگرد نمایش داده می‌شود و قابل ویرایش نیست.":"وعده یا روز را انتخاب کن، از کتابخانه اضافه کن و مقدارها را همان‌جا ویرایش کن. تغییرات با «ذخیره» ثبت می‌شوند و تا انتشار، شاگرد آن‌ها را نمی‌بیند."}/>
  <ProgramEditor programId={programId} coachId={profile.id} status={program.status} initialMeals={meals||[]} initialWorkouts={workouts||[]} initialDays={days||[]} startsOn={program.starts_on} endsOn={program.ends_on} coachNotes={program.coach_notes??""} sourceDate={program.source_document_date} libraryFoods={libraryFoods||[]} libraryExercises={libraryExercises||[]} studentId={id} mascot={mascot}/>
 </main></AppShell>;
}
