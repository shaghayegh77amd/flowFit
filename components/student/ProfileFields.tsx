'use client';
import {createClient} from '@/lib/supabase/browser';
import {toProfileColumns,type FieldSpec,type ProfileAnswers} from '@/lib/student/profile';

export function ProfileFieldInput({spec,value,error,onChange}:{spec:FieldSpec;value:string;error?:string;onChange:(v:string)=>void}){
 const id=`field-${spec.name}`,describedBy=[spec.hint?`${id}-hint`:'',error?`${id}-error`:''].filter(Boolean).join(' ')||undefined;
 const common={id,'aria-invalid':Boolean(error)||undefined,'aria-describedby':describedBy};
 return <div className={`sa-field ${spec.kind==='textarea'?'wide':''}`}>
  {spec.kind==='choice'?<fieldset className="sa-choice-group" aria-describedby={describedBy}><legend>{spec.label}{spec.required&&<span className="sa-required" aria-hidden="true"> *</span>}</legend>
   <div className="sa-choice-row">{spec.choices!.map(c=><label key={c.value} className={`sa-choice ${value===c.value?'selected':''}`}><input type="radio" name={spec.name} value={c.value} checked={value===c.value} onChange={()=>onChange(c.value)}/><span>{c.label}</span></label>)}</div></fieldset>
  :<><label htmlFor={id}>{spec.label}{spec.required&&<span className="sa-required" aria-hidden="true"> *</span>}</label>
   {spec.kind==='textarea'?<textarea {...common} rows={3} maxLength={spec.maxLength} value={value} placeholder={spec.placeholder} onChange={e=>onChange(e.target.value)}/>
   :<input {...common} type={spec.kind==='number'?'number':'text'} inputMode={spec.kind==='number'?(spec.step?'decimal':'numeric'):undefined} min={spec.min} max={spec.max} step={spec.step} maxLength={spec.maxLength} value={value} placeholder={spec.placeholder} required={spec.required} onChange={e=>onChange(e.target.value)} autoComplete={spec.name==='full_name'?'name':'off'}/>}
   {spec.suggestions&&<div className="sa-suggestions" aria-label="پیشنهادها">{spec.suggestions.map(s=><button type="button" key={s} className={`sa-suggestion ${value===s?'selected':''}`} onClick={()=>onChange(s)}>{s}</button>)}</div>}</>}
  {spec.hint&&<span className="sa-field-hint" id={`${id}-hint`}>{spec.hint}</span>}
  {error&&<span className="sa-field-error" id={`${id}-error`} role="alert">{error}</span>}
 </div>;
}

/**
 * Persists one group of answers. The first save inserts the student's row; later
 * saves update it (upsert would need UPDATE on student_id, which is not granted).
 */
export async function saveProfileAnswers({studentId,exists,fields,answers,step}:{studentId:string;exists:boolean;fields:FieldSpec[];answers:ProfileAnswers;step?:number}){
 const db=createClient();
 if(fields.some(f=>f.name==='full_name')){
  const {error}=await db.from('profiles').update({full_name:(answers.full_name??'').trim()}).eq('id',studentId);
  if(error)return error;
 }
 const columns={...toProfileColumns(fields,answers),updated_at:new Date().toISOString(),...(step!==undefined?{onboarding_step:step}:{})};
 const {error}=exists?await db.from('student_profiles').update(columns).eq('student_id',studentId)
  :await db.from('student_profiles').insert({...columns,student_id:studentId});
 return error;
}
