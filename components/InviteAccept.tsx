"use client";
import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/browser";

export function InviteAccept({ token }: { token: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("register");
  const [status, setStatus] = useState("در حال بررسی دعوت‌نامه...");
  const [authenticated, setAuthenticated] = useState(false);
  const [busy, setBusy] = useState(false);
  const supabase = createClient();

  async function accept() {
    setBusy(true);
    const { error } = await supabase.rpc("accept_student_invite", { p_token: token });
    if (error) { setStatus("این دعوت‌نامه معتبر نیست، منقضی شده یا قبلاً استفاده شده است."); setBusy(false); return; }
    router.replace("/student"); router.refresh();
  }

  useEffect(() => {
    let active = true;
    supabase.auth.getUser().then(({ data }) => {
      if (!active) return;
      setAuthenticated(Boolean(data.user));
      setStatus(data.user ? "برای اتصال به مربی، دعوت‌نامه را تأیید کنید." : "برای پذیرش دعوت وارد شوید یا حساب بسازید.");
    });
    return () => { active = false; };
  // Only run after token changes.
  }, [token]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true);
    const fields = new FormData(event.currentTarget);
    const email = String(fields.get("email") || "");
    const password = String(fields.get("password") || "");
    if (mode === "register") {
      const fullName = String(fields.get("full_name") || "").trim();
      if (fullName.length < 2) { setStatus("نام معتبر وارد کنید."); setBusy(false); return; }
      const { data, error } = await supabase.auth.signUp({ email, password, options: {
        data: { full_name: fullName },
        emailRedirectTo: `${window.location.origin}/auth/callback?next=/invite/${encodeURIComponent(token)}`,
      } });
      if (error) setStatus(error.message);
      else if (!data.session) setStatus("ایمیل تأیید ارسال شد. پس از تأیید به همین لینک برگردید.");
      else { setAuthenticated(true); setStatus("حساب ساخته شد. دعوت‌نامه را تأیید کنید."); }
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setStatus("ورود ناموفق بود. اطلاعات حساب را بررسی کنید.");
      else { setAuthenticated(true); setStatus("وارد شدید. دعوت‌نامه را تأیید کنید."); }
    }
    setBusy(false);
  }

  return <div className="auth-wrap"><section className="auth-card">
    <div className="logo">✦ FitFlow</div><h1>دعوت به برنامه مربی</h1>
    <p className="muted" role="status">{status}</p>
    {authenticated ? <button disabled={busy} onClick={accept}>پذیرش دعوت و ورود به پنل شاگرد</button> : <>
      <div className="tabs"><button type="button" className={mode === "register" ? "selected" : "quiet"} onClick={() => setMode("register")}>حساب جدید</button><button type="button" className={mode === "login" ? "selected" : "quiet"} onClick={() => setMode("login")}>ورود</button></div>
      <form onSubmit={submit} className="stack">
        {mode === "register" && <label>نام و نام خانوادگی<input name="full_name" required autoComplete="name" /></label>}
        <label>ایمیل<input name="email" type="email" required autoComplete="email" /></label>
        <label>رمز عبور<input name="password" type="password" minLength={8} required autoComplete={mode === "register" ? "new-password" : "current-password"} /></label>
        <button disabled={busy}>{busy ? "در حال پردازش..." : mode === "register" ? "ساخت حساب شاگرد" : "ورود"}</button>
      </form>
    </>}
  </section></div>;
}
