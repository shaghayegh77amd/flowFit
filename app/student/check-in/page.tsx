import { AppShell } from "@/components/AppShell";
import { CheckInForm } from "@/components/student/CheckInForm";
import { requireRole } from "@/lib/auth";
export default async function CheckInPage(){const {supabase,profile}=await requireRole("student");
 const [{data:studentProfile},{data:history}]=await Promise.all([supabase.from("student_profiles").select("weight_kg,goal,injuries").eq("student_id",profile.id).maybeSingle(),supabase.from("check_ins").select("id,created_at,weight_kg,goal_changed,goal_note,limits_changed,limits_note").eq("student_id",profile.id).order("created_at",{ascending:false}).limit(8)]);
 const latestGoal = history?.find(c=>c.goal_changed&&c.goal_note)?.goal_note || studentProfile?.goal || "";
 const latestLimits = history?.find(c=>c.limits_changed&&c.limits_note)?.limits_note || studentProfile?.injuries || "";
 return <AppShell role="student" name={profile.full_name}><main className="page narrow"><div className="headline"><div><h1>چک‌این ماهانه</h1><p>فقط تغییرات رو ثبت کن؛ لازم نیست پرسشنامه رو دوباره پر کنی.</p></div></div><CheckInForm studentId={profile.id} baselineWeight={history?.[0]?.weight_kg??studentProfile?.weight_kg??null} goal={latestGoal} limits={latestLimits}/>
 <section className="section card"><h2>تاریخچه چک‌این‌ها</h2><div className="list">{(history||[]).map(c=><div className="item" key={c.id}><div><b>{new Date(c.created_at).toLocaleDateString("fa-IR")}</b><small>وزن: {c.weight_kg ?? "ثبت نشده"} کیلوگرم</small><small>{c.goal_changed?`هدف: ${c.goal_note}`:"هدف بدون تغییر"} · {c.limits_changed?`محدودیت: ${c.limits_note}`:"محدودیت بدون تغییر"}</small></div></div>)}{!history?.length&&<div className="empty">هنوز چک‌این ثبت نکرده‌ای.</div>}</div></section></main></AppShell>;
}
