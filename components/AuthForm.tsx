"use client";
import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/browser";
import { Brand } from "@/components/ui/Brand";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setPending(true); setError(""); setNotice("");
    const fields = new FormData(event.currentTarget);
    const email = String(fields.get("email") || "").trim();
    const password = String(fields.get("password") || "");
    const supabase = createClient();
    if (mode === "register") {
      const fullName = String(fields.get("full_name") || "").trim();
      if (fullName.length < 2) { setError("نام معتبر وارد کنید."); setPending(false); return; }
      const { data, error } = await supabase.auth.signUp({
        email, password,
        options: {
          data: { full_name: fullName },
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/coach`,
        },
      });
      if (error) setError(error.message);
      else if (!data.session) setNotice("ایمیل تأیید حساب ارسال شد. پس از تأیید وارد شوید.");
      else { router.replace("/coach"); router.refresh(); }
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setError("ورود ناموفق بود. ایمیل و رمز عبور را بررسی کنید.");
      else { router.replace("/"); router.refresh(); }
    }
    setPending(false);
  }
  return <div className="auth-wrap"><section className="auth-card">
    <div className="logo"><Brand /></div>
    <h1>{mode === "login" ? "ورود به حساب" : "ساخت حساب مربی"}</h1>
    <p className="muted">{mode === "login" ? "برنامه‌ها و شاگردهای شما در یک جا" : "فعلاً ثبت‌نام مستقل برای مربی فعال است. شاگرد از لینک دعوت ثبت‌نام می‌کند."}</p>
    <form onSubmit={submit} className="stack">
      {mode === "register" && <label>نام و نام خانوادگی<input name="full_name" required minLength={2} autoComplete="name" placeholder="نام مربی" /></label>}
      <label>ایمیل<input name="email" type="email" required autoComplete="email" dir="ltr" placeholder="name@example.com" /></label>
      <label>رمز عبور<input name="password" type="password" minLength={8} required autoComplete={mode === "login" ? "current-password" : "new-password"} dir="ltr" aria-describedby={mode === "register" ? "password-hint" : undefined} />{mode === "register" && <span id="password-hint" className="sa-field-hint">حداقل ۸ کاراکتر</span>}</label>
      {error && <p className="error" role="alert">{error}</p>}
      {notice && <p className="success" role="status">{notice}</p>}
      {mode === "login" && <div className="auth-aside"><Link href="/forgot-password" className="small-text">رمز عبور رو فراموش کردی؟</Link></div>}
      <button disabled={pending} type="submit">{pending ? "در حال پردازش..." : mode === "login" ? "ورود" : "ثبت‌نام مربی"}</button>
    </form>
    <p className="muted center">{mode === "login" ? <>مربی جدید هستید؟ <Link href="/register">ایجاد حساب</Link></> : <>حساب دارید؟ <Link href="/login">ورود</Link></>}</p>
  </section></div>;
}
