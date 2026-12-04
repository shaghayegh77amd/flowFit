"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/browser";
import { FitIcon } from "@/components/ui/FitIcon";
export function ProgramCreator({ studentId, programs }: { studentId: string; programs: {id:string;title:string;status:string}[] }) {
  // Most new programs continue the latest one, so that is the preselected base.
  const [title, setTitle] = useState(""); const [copyId, setCopyId] = useState(programs[0]?.id ?? ""); const [busy, setBusy] = useState(false); const [error, setError] = useState("");
  const router = useRouter();
  async function create(e?: React.FormEvent) {
    e?.preventDefault();
    if (title.trim().length < 2) { setError("نام برنامه را وارد کن (حداقل ۲ حرف)."); document.getElementById("new-program-title")?.focus(); return; }
    setBusy(true); setError(""); const supabase = createClient();
    const result = copyId ? await supabase.rpc("duplicate_program",{p_program_id:copyId,p_new_title:title.trim()})
      : await supabase.from("programs").insert({coach_id:(await supabase.auth.getUser()).data.user?.id,student_id:studentId,title:title.trim()}).select("id").single();
    if(result.error) {setError("ساخت برنامه انجام نشد. دوباره تلاش کن."); setBusy(false); return;}
    const id = typeof result.data === "string"?result.data:result.data?.id; if(id) router.push(`/coach/students/${studentId}/programs/${id}`);
    else setBusy(false);
  }
  return <form className="cp-creator" onSubmit={create} noValidate><h3><FitIcon name="plus" size={16}/> برنامه جدید</h3>
    <div className="cp-creator-fields"><label className="sa-field">نام برنامه<input id="new-program-title" value={title} onChange={e=>setTitle(e.target.value)} placeholder="مثلاً برنامه ماه دوم" aria-invalid={Boolean(error)||undefined}/></label>
    <label className="sa-field">شروع از<select value={copyId} onChange={e=>setCopyId(e.target.value)}><option value="">برنامه خالی</option>{programs.map(p=><option key={p.id} value={p.id}>کپی از «{p.title}»</option>)}</select></label>
    <button type="submit" disabled={busy}>{busy?"در حال ساخت...":"ساخت و ویرایش"}</button></div>
    {copyId&&<span className="sa-field-hint">همه غذاها، حرکات و نکات نسخه انتخاب‌شده در پیش‌نویس جدید کپی می‌شن؛ نسخه قبلی دست نمی‌خوره.</span>}
    {error && <p className="error" role="alert">{error}</p>}</form>;
}
