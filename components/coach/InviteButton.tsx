"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/browser";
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
  return <div className="stack tight"><button onClick={createInvite} disabled={busy}>{busy ? "در حال ساخت..." : "+ دعوت شاگرد"}</button>
    {url && <div className="card" style={{maxWidth:340}}><label>لینک اختصاصی (اعتبار ۷ روز)<input dir="ltr" readOnly value={url} onFocus={e=>e.target.select()} /></label><button className="secondary small" onClick={copy}>{copied ? "کپی شد ✓" : "کپی لینک"}</button></div>}
    {error && <p className="error small-text">{error}</p>}
  </div>;
}
