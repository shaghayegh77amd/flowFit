'use client';
import {useState,type FormEvent} from 'react';
import {useRouter} from 'next/navigation';
import {createClient} from '@/lib/supabase/browser';
import {friendlyError} from '@/lib/student/errors';
import {ALL_FIELDS,activityLabel,locationLabel,validateFields,type FieldSpec,type ProfileAnswers,type ProfileField} from '@/lib/student/profile';
import {faNumber} from '@/lib/student/dates';
import {FitIcon} from '@/components/ui/FitIcon';
import {ProfileFieldInput} from '@/components/student/ProfileFields';

/** Fields a student confirms monthly; each is either "unchanged" or edited. */
const GROUPS:{title:string;fields:ProfileField[]}[] = [
 {title:'هدف و برنامه تمرینی',fields:['goal','weekly_sessions','training_location']},
 {title:'سلامت و محدودیت‌ها',fields:['injuries','medications']},
 {title:'تغذیه',fields:['allergies','food_restrictions','dietary_habits']},
 {title:'سبک زندگی',fields:['activity_level','sleep_hours','sleep_notes']},
];
const spec=(name:ProfileField)=>ALL_FIELDS.find(f=>f.name===name)!;
const display=(name:ProfileField,v:string)=>!v?'ثبت نشده':name==='training_location'?locationLabel(v):name==='activity_level'?activityLabel(v):name==='weekly_sessions'?`${faNumber(Number(v))} جلسه در هفته`:name==='sleep_hours'?`${faNumber(Number(v))} ساعت`:v;

export function CheckInForm({current,lastWeight}:{current:ProfileAnswers;lastWeight:number|null}){
 const router=useRouter();
 const [weight,setWeight]=useState(''),[changed,setChanged]=useState<Set<ProfileField>>(new Set()),[answers,setAnswers]=useState<ProfileAnswers>(current);
 const [adherence,setAdherence]=useState(''),[energy,setEnergy]=useState(''),[notes,setNotes]=useState('');
 const [errors,setErrors]=useState<Record<string,string>>({}),[busy,setBusy]=useState(false),[error,setError]=useState(''),[done,setDone]=useState<string[]|null>(null);

 function toggle(name:ProfileField){
  setChanged(prev=>{const next=new Set(prev);if(next.has(name)){next.delete(name);setAnswers(a=>({...a,[name]:current[name]??''}));}else next.add(name);return next;});
 }
 async function submit(e:FormEvent){
  e.preventDefault();setError('');
  const fields:FieldSpec[]=[...changed].map(spec);
  const found=validateFields(fields,answers);
  const w=Number(weight);
  if(!weight.trim()||!Number.isFinite(w)||w<20||w>400)found.weight_kg='وزن فعلی رو بین ۲۰ تا ۴۰۰ کیلوگرم وارد کن.';
  setErrors(found);if(Object.keys(found).length){document.getElementById(found.weight_kg?'checkin-weight':`field-${Object.keys(found)[0]}`)?.focus();return;}
  setBusy(true);
  const payload:Record<string,string>={weight_kg:weight.trim(),notes:notes.trim(),adherence_score:adherence,energy_score:energy};
  for(const f of changed)payload[f]=(answers[f]??'').trim();
  const {error:err}=await createClient().rpc('submit_monthly_check_in',{p_answers:payload});
  if(err){setError(friendlyError(err,'ثبت چک‌این انجام نشد. پاسخ‌هات هنوز اینجاست؛ دوباره تلاش کن.'));setBusy(false);return;}
  setDone([...changed].map(f=>spec(f).label));setBusy(false);router.refresh();window.scrollTo({top:0,behavior:'smooth'});
 }

 if(done)return <section className="sa-card sa-checkin-done" role="status"><span className="sa-icon-tile mint"><FitIcon name="check" size={22}/></span><h2>چک‌این ثبت شد</h2>
  <p>وزن {faNumber(Number(weight))} کیلوگرم{done.length?` و تغییرات «${done.join('، ')}»`:' بدون تغییر در اطلاعات دیگر'} برای مربی ثبت شد. پروفایلت هم به‌روز شد.</p>
  <div className="sa-form-actions"><a className="button secondary" href="/student/progress">مشاهده پیشرفت</a><a className="button" href="/student">بازگشت به خانه</a></div></section>;

 return <form className="sa-checkin" onSubmit={submit} noValidate>
  <section className="sa-card"><h2>۱. وزن امروز</h2>
   <div className="sa-field"><label htmlFor="checkin-weight">وزن فعلی (کیلوگرم)<span className="sa-required" aria-hidden="true"> *</span></label>
    <input id="checkin-weight" type="number" inputMode="decimal" step={0.1} min={20} max={400} value={weight} onChange={e=>setWeight(e.target.value)} aria-invalid={Boolean(errors.weight_kg)||undefined} placeholder={lastWeight!==null?`ثبت قبلی: ${faNumber(lastWeight)}`:'مثلاً ۷۲.۵'}/>
    {lastWeight!==null&&<span className="sa-field-hint">آخرین وزن ثبت‌شده: {faNumber(lastWeight)} کیلوگرم</span>}
    {errors.weight_kg&&<span className="sa-field-error" role="alert">{errors.weight_kg}</span>}</div>
  </section>
  <section className="sa-card"><h2>۲. چیزی تغییر کرده؟</h2><p className="sa-muted-small">اطلاعات قبلی‌ات رو ببین. فقط کنار مواردی که تغییر کرده «تغییر کرده» رو بزن.</p>
   {GROUPS.map(g=><div key={g.title} className="sa-confirm-group"><h3>{g.title}</h3>{g.fields.map(name=>{const s=spec(name),on=changed.has(name);
    return <div key={name} className={`sa-confirm-row ${on?'editing':''}`}>
     <div className="sa-confirm-head"><div><span>{s.label}</span><b>{display(name,current[name]??'')}</b></div>
      <button type="button" className={on?'secondary small':'sa-chip-button'} aria-pressed={on} onClick={()=>toggle(name)}>{on?'بدون تغییر':'تغییر کرده'}</button></div>
     {on&&<ProfileFieldInput spec={{...s,label:`مقدار جدید ${s.label}`}} value={answers[name]??''} error={errors[name]} onChange={v=>setAnswers(a=>({...a,[name]:v}))}/>}
    </div>;})}</div>)}
  </section>
  <section className="sa-card"><h2>۳. بازخورد برنامه قبلی</h2>
   <div className="sa-form-grid">
    <Score label="پایبندی به برنامه" value={adherence} onChange={setAdherence}/>
    <Score label="سطح انرژی عمومی" value={energy} onChange={setEnergy}/>
    <label className="sa-field wide">چه چیزی خوب بود یا سخت بود؟<textarea rows={3} maxLength={2000} value={notes} onChange={e=>setNotes(e.target.value)} placeholder="مثلاً ناهارها رو راحت رعایت کردم ولی تمرین پا خیلی سنگین بود"/></label>
   </div>
   <p className="sa-privacy"><FitIcon name="shield" size={15}/> این گزارش فقط برای تو و مربی‌ات قابل مشاهده‌ست و جایگزین توصیه پزشکی نیست.</p>
  </section>
  {error&&<p className="error" role="alert">{error}</p>}
  <div className="sa-sticky-actions"><span>{changed.size?`${faNumber(changed.size)} مورد تغییر`:'بدون تغییر در اطلاعات'}</span><div><button type="submit" disabled={busy}>{busy?'در حال ثبت...':'ثبت چک‌این ماهانه'}</button></div></div>
 </form>;
}

function Score({label,value,onChange}:{label:string;value:string;onChange:(v:string)=>void}){
 return <fieldset className="sa-score"><legend>{label} <small>(اختیاری)</small></legend><div>{[1,2,3,4,5].map(n=><label key={n} className={value===String(n)?'selected':''}><input type="radio" name={label} checked={value===String(n)} onChange={()=>onChange(value===String(n)?'':String(n))} onClick={()=>value===String(n)&&onChange('')}/>{faNumber(n)}</label>)}</div><small className="sa-score-scale"><span>کم</span><span>عالی</span></small></fieldset>;
}
