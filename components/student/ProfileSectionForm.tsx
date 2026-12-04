'use client';
import {useState,type FormEvent} from 'react';
import {useRouter} from 'next/navigation';
import Link from 'next/link';
import {ONBOARDING_STEPS,validateFields,type ProfileAnswers} from '@/lib/student/profile';
import {friendlyError} from '@/lib/student/errors';
import {ProfileFieldInput,saveProfileAnswers} from '@/components/student/ProfileFields';

export function ProfileSectionForm({studentId,section,initialAnswers}:{studentId:string;section:string;initialAnswers:ProfileAnswers}){
 const router=useRouter();
 const step=ONBOARDING_STEPS.find(s=>s.key===section)??ONBOARDING_STEPS[0];
 const [answers,setAnswers]=useState(initialAnswers),[errors,setErrors]=useState<Record<string,string>>({});
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 async function submit(e:FormEvent){
  e.preventDefault();setError('');
  const found=validateFields(step.fields,answers);setErrors(found);if(Object.keys(found).length)return;
  setBusy(true);
  const err=await saveProfileAnswers({studentId,exists:true,fields:step.fields,answers});
  if(err){setError(friendlyError(err,'ذخیره انجام نشد. دوباره تلاش کن.'));setBusy(false);return;}
  router.push('/student/profile?saved=1');router.refresh();
 }
 return <form className="sa-card" onSubmit={submit} noValidate><h2>{step.title}</h2><p className="sa-muted-small">{step.subtitle}</p>
  <div className="sa-form-grid">{step.fields.map(f=><ProfileFieldInput key={f.name} spec={f} value={answers[f.name]??''} error={errors[f.name]} onChange={v=>setAnswers(a=>({...a,[f.name]:v}))}/>)}</div>
  {error&&<p className="error" role="alert">{error}</p>}
  <div className="sa-form-actions"><Link className="button secondary" href="/student/profile">انصراف</Link><button type="submit" disabled={busy}>{busy?'در حال ذخیره...':'ذخیره تغییرات'}</button></div></form>;
}
