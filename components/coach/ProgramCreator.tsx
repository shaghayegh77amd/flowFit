"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/browser";
export function ProgramCreator({ studentId, programs }: { studentId: string; programs: {id:string;title:string;status:string}[] }) {
  const [title, setTitle] = useState(""); const [copyId, setCopyId] = useState(""); const [busy, setBusy] = useState(false); const [error, setError] = useState("");
  const router = useRouter();
  async function create() {
    if (title.trim().length < 2) { setError("نام برنامه را وارد کن."); return; }
    setBusy(true); setError(""); const supabase = createClient();
    const result = copyId ? await supabase.rpc("duplicate_program",{p_program_id:copyId,p_new_title:title.trim()})
      : await supabase.from("programs").insert({coach_id:(await supabase.auth.getUser()).data.user?.id,student_id:studentId,title:title.trim()}).select("id").single();
    if(result.error) setError("ساخت برنامه انجام نشد: " + result.error.message);
    else {const id = typeof result.data === "string"?result.data:result.data?.id; if(id) router.push(`/coach/students/${studentId}/programs/${id}`);}
    setBusy(false);
  }
  return <div className="stack"><div className="inline-form"><label>نام برنامه جدید<input value={title} onChange={e=>setTitle(e.target.value)} placeholder="مثلاً برنامه ماه دوم" /></label>
    <label>مبنای ساخت<select value={copyId} onChange={e=>setCopyId(e.target.value)}><option value="">برنامه خالی</option>{programs.map(p=><option key={p.id} value={p.id}>کپی از {p.title}</option>)}</select></label>
    <button onClick={create} disabled={busy}>{busy?"در حال ساخت...":"ساخت برنامه"}</button></div>{error && <p className="error">{error}</p>}</div>;
}
