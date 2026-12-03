'use client';
import {FormEvent,useState} from 'react';
import {useRouter} from 'next/navigation';
import {createClient} from '@/lib/supabase/browser';
export function CheckInForm({studentId,baselineWeight,goal,limits}:{studentId:string;baselineWeight:number|null;goal:string;limits:string}){
 const router=useRouter();const [weight,setWeight]=useState(String(baselineWeight??'')),[goalChanged,setGoalChanged]=useState(false),[limitsChanged,setLimitsChanged]=useState(false);
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[done,setDone]=useState(false);
 async function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();setBusy(true);setError('');setDone(false);const f=new FormData(e.currentTarget);
 const {error:err}=await createClient().from('check_ins').insert({
  student_id:studentId,weight_kg:weight?Number(weight):null,goal_changed:goalChanged,goal_note:goalChanged?String(f.get('goal_note')??''):'',
  limits_changed:limitsChanged,limits_note:limitsChanged?String(f.get('limits_note')??''):'',notes:String(f.get('notes')??''),
  sleep_hours:f.get('sleep_hours')?Number(f.get('sleep_hours')):null,weekly_sessions:f.get('weekly_sessions')?Number(f.get('weekly_sessions')):null,
  adherence_score:f.get('adherence_score')?Number(f.get('adherence_score')):null,
  activity_level:String(f.get('activity_level')??''),energy_score:f.get('energy_score')?Number(f.get('energy_score')):null,
 });
 if(err)setError('ثبت چک‌این ناموفق بود: '+err.message);else{setDone(true);router.refresh();}setBusy(false);
 }
 return <form className="card stack" onSubmit={submit}><div className="info">✓ اطلاعات قبلی محفوظ هستند. این بار فقط وضعیت فعلی و تغییرات رو ثبت می‌کنی.</div>
 <div className="form-grid"><label>وزن فعلی (کیلوگرم)<input type="number" step="0.1" min={20} max={400} value={weight} onChange={e=>setWeight(e.target.value)} placeholder="مثلاً ۷۶.۵"/>{baselineWeight!==null&&<span className="muted tiny">وزن قبلی: {baselineWeight} کیلوگرم</span>}</label>
 <label>چند جلسه در هفته گذشته تمرین کردی؟<input type="number" name="weekly_sessions" min={0} max={14} placeholder="مثلاً ۳"/></label>
 <label>ساعت خواب متوسط<input type="number" name="sleep_hours" min={0} max={24} step="0.5" placeholder="مثلاً ۷"/></label>
 <label>سطح فعالیت این ماه<select name="activity_level" defaultValue=""><option value="">بدون ثبت</option><option value="low">کم‌تحرک</option><option value="normal">معمولی</option><option value="active">فعال</option></select></label>
 <label>میزان پایبندی به برنامه<select name="adherence_score" defaultValue=""><option value="">ثبت نمی‌کنم</option>{[1,2,3,4,5].map(i=><option value={i} key={i}>{i} از ۵</option>)}</select></label>
 <label>سطح انرژی عمومی<select name="energy_score" defaultValue=""><option value="">ثبت نمی‌کنم</option>{[1,2,3,4,5].map(i=><option value={i} key={i}>{i} از ۵</option>)}</select></label></div>
 <div className="divider"/><label className="check-row"><input type="checkbox" checked={goalChanged} onChange={e=>setGoalChanged(e.target.checked)}/>هدفم تغییر کرده</label>{!goalChanged?<div className="note">هدف قبلی: {goal||'ثبت نشده'}</div>:<label>هدف جدید<input name="goal_note" required maxLength={300} placeholder="هدف جدیدت رو بنویس"/></label>}
 <label className="check-row"><input type="checkbox" checked={limitsChanged} onChange={e=>setLimitsChanged(e.target.checked)}/>آسیب، دارو، حساسیت یا محدودیت من تغییر کرده</label>{!limitsChanged?<div className="note">محدودیت ثبت‌شده: {limits||'ثبت نشده'} — در صورت وجود تغییر، حتماً علامت بزن.</div>:<label>شرح تغییرات<textarea required name="limits_note" rows={3} maxLength={1500} placeholder="چه چیزی تغییر کرده؟"/></label>}
 <label>بازخورد درباره برنامه قبلی<textarea name="notes" maxLength={2000} rows={3} placeholder="کدوم بخش سخت‌تر بود؟ نیاز به تغییر خاصی داری؟"/></label>
 <p className="muted small-text">این گزارش برای مربی نمایش داده می‌شود و به‌تنهایی توصیه پزشکی محسوب نمی‌شود.</p>
 {error&&<p className="error" role="alert">{error}</p>}{done&&<p className="success" role="status">چک‌این با موفقیت ثبت شد ✓</p>}
 <button disabled={busy}>{busy?'در حال ذخیره...':'ثبت چک‌این ماهانه'}</button></form>;
}
