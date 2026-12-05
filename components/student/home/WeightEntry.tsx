'use client';
import {useId,useState,type FormEvent} from 'react';
import {useRouter} from 'next/navigation';
import {createClient} from '@/lib/supabase/browser';
import {addDays,faNumber} from '@/lib/student/dates';
import {friendlyError} from '@/lib/student/errors';
import {zonedNow} from '@/lib/student/time';
import {FitIcon} from '@/components/ui/FitIcon';
import {useClock} from './LiveClock';

/** Accepts Persian/Arabic digits and the Persian decimal separator. */
export function parseWeight(raw:string){
 const latin=raw.trim().replace(/[۰-۹]/g,d=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/[٠-٩]/g,d=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[٫,]/g,'.');
 if(!/^\d{2,3}(\.\d)?$/.test(latin))return null;
 const n=Number(latin);
 return n>=20&&n<=400?n:null;
}

/** Inline weigh-in form. Saves the student's local date; one value per day (re-saving corrects it). */
export function WeightEntryForm({lastWeight,onDone,compact=false}:{lastWeight:number|null;onDone?:()=>void;compact?:boolean}){
 const {tz}=useClock();const router=useRouter();const id=useId();
 const [value,setValue]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[saved,setSaved]=useState<number|null>(null);
 async function submit(e:FormEvent){
  e.preventDefault();setError('');
  const w=parseWeight(value);
  if(w===null){setError('وزن رو بین ۲۰ تا ۴۰۰ کیلوگرم و حداکثر با یک رقم اعشار وارد کن.');return;}
  setBusy(true);
  const {error:err}=await createClient().rpc('record_weight',{p_weight:w,p_measured_on:zonedNow(Date.now(),tz).date});
  setBusy(false);
  if(err){setError(friendlyError(err,'ثبت وزن انجام نشد. دوباره تلاش کن.'));return;}
  setSaved(w);router.refresh();onDone?.();
 }
 if(saved!==null)return <p className="hm-weight-saved" role="status"><FitIcon name="check" size={16}/> وزن {faNumber(saved)} کیلوگرم ثبت شد.</p>;
 return <form className={`hm-weight-form ${compact?'compact':''}`} onSubmit={submit} noValidate>
  <label htmlFor={id}>وزن امروز <small>(کیلوگرم)</small></label>
  <div className="hm-weight-row">
   <input id={id} type="text" inputMode="decimal" autoComplete="off" dir="ltr" value={value} onChange={e=>setValue(e.target.value)} placeholder={lastWeight!==null?String(lastWeight):'72.5'} aria-invalid={Boolean(error)||undefined} aria-describedby={error?`${id}-err`:undefined} disabled={busy}/>
   <button type="submit" disabled={busy}>{busy?'در حال ثبت...':'ثبت وزن'}</button>
  </div>
  {error&&<span id={`${id}-err`} className="sa-field-error" role="alert">{error}</span>}
 </form>;
}

/**
 * Gentle weekly weigh-in reminder. Never blocks the app: the student can record, postpone
 * a couple of days, or skip it for this week. Snoozes are saved so they hold across devices.
 */
export function WeightReminder({lastWeight,weekStart,daysSince}:{lastWeight:number|null;weekStart:string;daysSince:number|null}){
 const {nowMs,tz}=useClock();const router=useRouter();
 const [open,setOpen]=useState(false),[hidden,setHidden]=useState(false),[error,setError]=useState('');
 if(hidden)return null;
 async function snooze(until:string){
  setError('');setHidden(true);
  const {error:err}=await createClient().rpc('snooze_weight_reminder',{p_until:until});
  if(err){setHidden(false);setError(friendlyError(err,'تغییر یادآوری ذخیره نشد.'));return;}
  router.refresh();
 }
 const today=zonedNow(nowMs,tz).date;
 return <section className="hm-reminder" aria-labelledby="hm-weight-reminder">
  <span className="hm-reminder-icon" aria-hidden="true"><FitIcon name="scale" size={19}/></span>
  <div className="hm-reminder-copy">
   <b id="hm-weight-reminder">وقت ثبت وزن این هفته‌ست</b>
   <p>{daysSince!==null?`آخرین ثبت ${faNumber(daysSince)} روز پیش بود. `:''}یک عدد کافیه؛ وزن فقط یکی از نشانه‌های پیشرفته.</p>
   {open?<WeightEntryForm lastWeight={lastWeight} compact/>
    :<div className="hm-reminder-actions"><button type="button" className="small" onClick={()=>setOpen(true)}>ثبت وزن</button><button type="button" className="quiet small" onClick={()=>snooze(addDays(today,2))}>بعداً</button></div>}
   {error&&<p className="error" role="alert">{error}</p>}
  </div>
  <button type="button" className="quiet hm-reminder-close" aria-label="این هفته یادآوری نکن" title="این هفته یادآوری نکن" onClick={()=>snooze(addDays(weekStart,7))}><FitIcon name="x" size={16}/></button>
 </section>;
}
