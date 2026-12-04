'use client';
import {useState,type FormEvent} from 'react';
import {useRouter} from 'next/navigation';
import {createClient} from '@/lib/supabase/browser';
import {ONBOARDING_STEPS,validateFields,type ProfileAnswers} from '@/lib/student/profile';
import {friendlyError} from '@/lib/student/errors';
import {FitIcon} from '@/components/ui/FitIcon';
import {ProfileFieldInput,saveProfileAnswers} from '@/components/student/ProfileFields';

export function OnboardingWizard({studentId,coachName,initialAnswers,initialStep,hasRow}:{studentId:string;coachName:string|null;initialAnswers:ProfileAnswers;initialStep:number;hasRow:boolean}){
 const router=useRouter();
 const [step,setStep]=useState(initialStep),[answers,setAnswers]=useState(initialAnswers),[exists,setExists]=useState(hasRow);
 const [errors,setErrors]=useState<Record<string,string>>({}),[busy,setBusy]=useState(false),[error,setError]=useState(''),[savedAt,setSavedAt]=useState('');
 const current=ONBOARDING_STEPS[step],last=step===ONBOARDING_STEPS.length-1;

 async function persist(nextStep:number){
  const err=await saveProfileAnswers({studentId,exists,fields:current.fields,answers,step:nextStep});
  if(err){setError(friendlyError(err,'ذخیره پاسخ‌ها انجام نشد. دوباره تلاش کن.'));return false;}
  setExists(true);setSavedAt(new Date().toLocaleTimeString('fa-IR',{hour:'2-digit',minute:'2-digit'}));return true;
 }
 async function next(e:FormEvent){
  e.preventDefault();setError('');
  const found=validateFields(current.fields,answers);setErrors(found);
  if(Object.keys(found).length){document.getElementById(`field-${Object.keys(found)[0]}`)?.focus();return;}
  setBusy(true);
  if(!await persist(last?step:step+1)){setBusy(false);return;}
  if(!last){setStep(step+1);setBusy(false);window.scrollTo({top:0,behavior:'smooth'});return;}
  const {error:err}=await createClient().rpc('complete_student_onboarding');
  if(err){setError(friendlyError(err,'تکمیل پرسشنامه انجام نشد.'));setBusy(false);return;}
  router.replace('/student?welcome=1');router.refresh();
 }
 async function back(){if(step===0||busy)return;setErrors({});setError('');setStep(step-1);window.scrollTo({top:0,behavior:'smooth'});}

 return <div className="sa-onboarding">
  <div className="sa-onboarding-intro"><span className="sa-eyebrow">پرسشنامه اولیه · فقط یک بار</span><h1>{step===0?'خوش اومدی!':current.title}</h1>
   <p>{step===0?`${coachName?`${coachName} `:'مربی‌ات '}با این اطلاعات برنامه‌ات رو دقیق‌تر می‌نویسه. پاسخ‌ها در هر مرحله ذخیره می‌شن و هر وقت برگردی، از همین‌جا ادامه می‌دی.`:current.subtitle}</p></div>
  <ol className="sa-steps" aria-label="مراحل پرسشنامه">{ONBOARDING_STEPS.map((s,i)=><li key={s.key} className={i<step?'done':i===step?'current':''} aria-current={i===step?'step':undefined}><span>{i<step?<FitIcon name="check" size={13}/>:(i+1).toLocaleString('fa-IR')}</span><em>{s.title}</em></li>)}</ol>
  <form className="sa-card sa-onboarding-card" onSubmit={next} noValidate>
   <div className="sa-row-between"><div><span className="sa-muted-small">مرحله {(step+1).toLocaleString('fa-IR')} از {ONBOARDING_STEPS.length.toLocaleString('fa-IR')}</span><h2>{current.title}</h2></div>{savedAt&&<span className="sa-saved-chip"><FitIcon name="check" size={13}/> ذخیره شد {savedAt}</span>}</div>
   <div className="sa-form-grid">{current.fields.map(f=><ProfileFieldInput key={f.name} spec={f} value={answers[f.name]??''} error={errors[f.name]} onChange={v=>{setAnswers(a=>({...a,[f.name]:v}));if(errors[f.name])setErrors(x=>{const n={...x};delete n[f.name];return n;});}}/>)}</div>
   {last&&<p className="sa-privacy"><FitIcon name="shield" size={16}/> این اطلاعات سلامت شخصی است و فقط خودت و مربی متصل به حسابت به آن دسترسی دارید.</p>}
   {error&&<p className="error" role="alert">{error}</p>}
   <div className="sa-form-actions">{step>0&&<button type="button" className="secondary" onClick={back} disabled={busy}>مرحله قبل</button>}<button type="submit" disabled={busy}>{busy?'در حال ذخیره...':last?'ثبت و ورود به برنامه':'ذخیره و ادامه'}</button></div>
  </form>
 </div>;
}
