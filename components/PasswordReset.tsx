'use client';
import {FormEvent,useState} from 'react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {createClient} from '@/lib/supabase/browser';
import {Brand} from '@/components/ui/Brand';
export function PasswordReset({mode}:{mode:'request'|'update'}){
 const router=useRouter(),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 async function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();setBusy(true);setError('');setNotice('');const f=new FormData(e.currentTarget);const db=createClient();
 if(mode==='request'){
  const email=String(f.get('email')??'').trim();const {error:err}=await db.auth.resetPasswordForEmail(email,{redirectTo:`${window.location.origin}/auth/callback?next=/reset-password`});
  if(err)setError(err.message);else setNotice('اگر این ایمیل حسابی داشته باشد، لینک بازیابی برای آن فرستاده می‌شود.');
 }else{
  const password=String(f.get('password')??''),confirm=String(f.get('confirm')??'');
  if(password.length<8||password!==confirm){setError('رمز حداقل ۸ کاراکتر و تکرارش یکسان باشد.');setBusy(false);return;}
  const {error:err}=await db.auth.updateUser({password});
  if(err)setError('لینک بازیابی منقضی شده یا ورود با لینک هنوز انجام نشده: '+err.message);else{setNotice('رمز عبور تغییر کرد.');router.push('/');router.refresh();}
 }setBusy(false);
 }
 return <div className="auth-wrap"><section className="auth-card"><div className="logo"><Brand/></div><h1>{mode==='request'?'بازیابی رمز عبور':'انتخاب رمز عبور جدید'}</h1><p className="muted">{mode==='request'?'ایمیلت رو وارد کن تا لینک بازیابی برات ارسال بشه.':'رمز جدید رو با دقت وارد کن.'}</p>
 <form className="stack" onSubmit={submit}>{mode==='request'?<label>ایمیل حساب<input type="email" name="email" required autoComplete="email" dir="ltr"/></label>:<><label>رمز جدید<input type="password" name="password" minLength={8} autoComplete="new-password" required dir="ltr"/><span className="sa-field-hint">حداقل ۸ کاراکتر</span></label><label>تکرار رمز جدید<input type="password" name="confirm" minLength={8} autoComplete="new-password" required dir="ltr"/></label></>}
 {error&&<p className="error" role="alert">{error}</p>}{notice&&<p className="success" role="status">{notice}</p>}
 <button type="submit" disabled={busy}>{busy?'در حال پردازش...':mode==='request'?'ارسال لینک بازیابی':'ذخیره رمز جدید'}</button></form><p className="center"><Link href="/login">بازگشت به ورود</Link></p></section></div>;
}
