"use client";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/browser";
import { Brand } from "@/components/ui/Brand";

type InviteState = "checking" | "valid" | "used" | "expired" | "invalid" | "accepted_by_you";
const STATE_TEXT: Record<Exclude<InviteState, "valid" | "checking">, string> = {
  used: "این لینک دعوت قبلاً استفاده شده. اگر خودت قبلاً ثبت‌نام کردی، وارد حسابت شو؛ وگرنه از مربی لینک تازه بگیر.",
  expired: "اعتبار این لینک دعوت (۷ روز) تمام شده. از مربی بخواه یک لینک جدید برات بسازه.",
  invalid: "این لینک دعوت معتبر نیست. لینک کامل رو از مربی دوباره بگیر.",
  accepted_by_you: "این دعوت رو قبلاً پذیرفتی و به مربی متصل هستی.",
};

export function InviteAccept({ token }: { token: string }) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [mode, setMode] = useState<"login" | "register">("register");
  const [invite, setInvite] = useState<InviteState>("checking");
  const [coachName, setCoachName] = useState("");
  const [status, setStatus] = useState("");
  const [authenticated, setAuthenticated] = useState(false);
  const [signedInEmail, setSignedInEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function accept() {
    setBusy(true); setStatus(""); setFailed(false);
    try {
      const { error } = await supabase.rpc("accept_student_invite", { p_token: token });
      if (error) {
        console.error("accept_student_invite failed:", error);
        setFailed(true);
        setStatus(/already linked/i.test(error.message)
          ? "این حساب قبلاً به‌عنوان شاگرد به یک مربی وصل شده و هر حساب فقط یک مربی می‌تونه داشته باشه. برای ورود به پنل شاگرد از دکمه «پنل شاگرد» استفاده کن، یا با حساب دیگری وارد شو."
          : /Sign in first|JWT|not authenticated/i.test(error.message) || error.code === "42501"
          ? "نشست ورود معتبر نیست. صفحه رو تازه کن و دوباره از تب «ورود» وارد شو."
          : /Invalid or expired/i.test(error.message)
          ? "این دعوت منقضی یا قبلاً استفاده شده. از مربی لینک تازه بگیر."
          : `پذیرش دعوت انجام نشد (${error.message}).`);
        setBusy(false); return;
      }
      window.location.assign("/student");
    } catch (e) {
      console.error("accept_student_invite threw:", e);
      setFailed(true); setStatus("اتصال به سرور برقرار نشد. اینترنت رو بررسی کن و دوباره تلاش کن."); setBusy(false);
    }
  }

  useEffect(() => {
    let active = true;
    (async () => {
      const valid = /^[0-9a-f-]{36}$/i.test(token);
      const [{ data: userData }, summary] = await Promise.all([
        supabase.auth.getUser(),
        valid ? supabase.rpc("get_invite_summary", { p_token: token }) : Promise.resolve({ data: [], error: null }),
      ]);
      if (!active) return;
      const row = (summary.data as { coach_name: string; invite_status: InviteState }[] | null)?.[0];
      setAuthenticated(Boolean(userData.user));
      setSignedInEmail(userData.user?.email ?? "");
      setCoachName(row?.coach_name ?? "");
      setInvite(summary.error ? "valid" : row?.invite_status ?? "invalid");
    })();
    return () => { active = false; };
  }, [token, supabase]);

  async function switchAccount() {
    setBusy(true);
    await supabase.auth.signOut();
    setAuthenticated(false); setSignedInEmail(""); setStatus(""); setMode("login"); setBusy(false);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setStatus(""); setFailed(false);
    const fields = new FormData(event.currentTarget);
    const email = String(fields.get("email") || "").trim();
    const password = String(fields.get("password") || "");
    if (mode === "register") {
      const fullName = String(fields.get("full_name") || "").trim();
      if (fullName.length < 2) { setStatus("نام معتبر وارد کن."); setBusy(false); return; }
      const { data, error } = await supabase.auth.signUp({ email, password, options: {
        data: { full_name: fullName },
        emailRedirectTo: `${window.location.origin}/auth/callback?next=/invite/${encodeURIComponent(token)}`,
      } });
      if (error) { setStatus(/registered|already/i.test(error.message) ? "با این ایمیل قبلاً حساب ساخته شده. از تب «ورود» وارد شو." : "ساخت حساب انجام نشد. اطلاعات رو بررسی کن."); setBusy(false); return; }
      if (!data.session) { setMode("login"); setStatus("ایمیل تأیید ارسال شد. بعد از تأیید ایمیل، دوباره همین لینک دعوت رو باز کن و از تب «ورود» وارد شو تا اتصال به مربی کامل بشه."); setBusy(false); return; }
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        setFailed(true);
        setStatus(/not confirmed/i.test(error.message)
          ? "ایمیل این حساب هنوز تأیید نشده. لینک تأیید رو از صندوق ایمیل (یا Spam) باز کن، بعد دوباره همین‌جا وارد شو."
          : "ورود ناموفق بود. ایمیل و رمز عبور رو بررسی کن.");
        setBusy(false); return;
      }
    }
    setAuthenticated(true);
    await accept();
  }

  const closed = invite !== "valid" && invite !== "checking";
  return <div className="auth-wrap"><section className="auth-card">
    <div className="logo"><Brand /></div>
    <h1>{coachName ? `دعوت از طرف ${coachName}` : "دعوت به برنامه مربی"}</h1>
    {invite === "checking" ? <p className="muted" role="status">در حال بررسی دعوت‌نامه...</p>
      : closed ? <div className="stack tight"><p className={invite === "accepted_by_you" ? "success" : "error"} role="status">{STATE_TEXT[invite]}</p>
        {invite === "accepted_by_you" ? <button onClick={() => { router.replace("/student"); router.refresh(); }}>ورود به پنل شاگرد</button> : <a className="button" href="/login">ورود به حساب</a>}</div>
      : <>
        <p className="muted">{authenticated ? "برای اتصال حسابت به مربی، دعوت رو تأیید کن." : "برای شروع، حساب شاگرد بساز یا اگر حساب داری وارد شو. بعد از ورود، پرسشنامه کوتاه اولیه رو تکمیل می‌کنی."}</p>
        {status && <p className={failed ? "error" : "info"} role={failed ? "alert" : "status"}>{status}</p>}
        {authenticated ? <div className="stack tight">
          {signedInEmail && <p className="note">الان با <b dir="ltr">{signedInEmail}</b> وارد شدی. می‌تونی با همین حساب دعوت رو بپذیری؛ اگر حساب مربی باشه، دسترسی مربی هم سر جاش می‌مونه و بین «پنل مربی» و «پنل شاگرد» جابه‌جا می‌شی.</p>}
          <button disabled={busy} onClick={accept}>{busy ? "در حال اتصال..." : "پذیرش دعوت با همین حساب"}</button>
          <button type="button" className="secondary" disabled={busy} onClick={switchAccount}>خروج و ورود با حساب دیگر</button>
        </div> : <>
          <div className="tabs" role="tablist"><button type="button" role="tab" aria-selected={mode === "register"} className={mode === "register" ? "selected" : "quiet"} onClick={() => setMode("register")}>حساب جدید</button><button type="button" role="tab" aria-selected={mode === "login"} className={mode === "login" ? "selected" : "quiet"} onClick={() => setMode("login")}>ورود</button></div>
          <form onSubmit={submit} className="stack">
            {mode === "register" && <label>نام و نام خانوادگی<input name="full_name" required autoComplete="name" /></label>}
            <label>ایمیل<input name="email" type="email" required autoComplete="email" dir="ltr" /></label>
            <label>رمز عبور<input name="password" type="password" minLength={8} required autoComplete={mode === "register" ? "new-password" : "current-password"} dir="ltr" /><span className="muted tiny">حداقل ۸ کاراکتر</span></label>
            <button disabled={busy}>{busy ? "در حال پردازش..." : mode === "register" ? "ساخت حساب و پذیرش دعوت" : "ورود و پذیرش دعوت"}</button>
          </form>
        </>}
      </>}
    {status && closed && <p className="error" role="alert">{status}</p>}
  </section></div>;
}
