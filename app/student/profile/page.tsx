import { AppShell } from "@/components/AppShell";
import { StudentProfileForm } from "@/components/student/StudentProfileForm";
import { requireRole } from "@/lib/auth";
export default async function ProfilePage(){const {supabase,profile}=await requireRole("student");
 const {data}=await supabase.from("student_profiles").select("*").eq("student_id",profile.id).maybeSingle();
 return <AppShell role="student" name={profile.full_name}><main className="page narrow"><div className="headline"><div><h1>پرسشنامه و پروفایل من</h1><p>اطلاعات پایه ذخیره می‌شن؛ ماه بعد فقط تغییرات رو می‌پرسم.</p></div></div><StudentProfileForm studentId={profile.id} initial={data}/></main></AppShell>;
}
