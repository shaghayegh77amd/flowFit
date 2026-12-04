"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/browser";
import { FitIcon } from "@/components/ui/FitIcon";
export function InviteButton() {
  const [url, setUrl] = useState(""); const [busy, setBusy] = useState(false); const [error, setError] = useState(""); const [copied, setCopied] = useState(false);
  async function createInvite() {
    setBusy(true); setError(""); setCopied(false);
    const { data, error } = await createClient().rpc("create_student_invite");
    if (error || !data) setError("ساخت دعوت‌نامه انجام نشد. لطفاً دوباره تلاش کن.");
    else setUrl(`${window.location.origin}/invite/${data}`);
    setBusy(false);
  }
  async function copy() { try { await navigator.clipboard.writeText(url); setCopied(true); } catch { setError("کپی خودکار ممکن نبود؛ لینک رو دستی کپی کن."); } }
  return <div className="cp-invite">
    <button onClick={createInvite} disabled={busy}><FitIcon name="plus" size={17}/> {busy ? "در حال ساخت..." : url ? "ساخت لینک تازه" : "دعوت شاگرد"}</button>
    {url && <div className="cp-invite-panel" role="status"><label className="sa-field">لینک دعوت اختصاصی<input dir="ltr" readOnly value={url} onFocus={e=>e.target.select()} /></label>
      <span className="sa-field-hint">هر لینک فقط برای یک شاگرد و تا ۷ روز معتبره.</span>
      <div className="cp-invite-actions"><button type="button" className="secondary small" onClick={copy}><FitIcon name={copied?"check":"link"} size={15}/> {copied ? "کپی شد" : "کپی لینک"}</button><button type="button" className="quiet small" onClick={()=>{setUrl("");setCopied(false);}}>بستن</button></div></div>}
    {error && <p className="error small-text" role="alert">{error}</p>}
  </div>;
}
