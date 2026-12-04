'use client';
import {createContext,useContext,useState} from 'react';
import {createClient} from '@/lib/supabase/browser';
import {FitIcon} from '@/components/ui/FitIcon';
import {ANIMATIONS,NO_ANIMATION,animationById,animationKeyFor} from '@/lib/exerciseAnimations';
import {DEFAULT_CHARACTER,demoSources,type MascotCharacter} from '@/lib/exerciseDemo';

const SORTED=[...ANIMATIONS].sort((a,b)=>a.name_fa.localeCompare(b.name_fa,'fa'));
/** The mascot the coach assigned to the student whose program is open, so previews match what they see. */
export const MascotContext=createContext<MascotCharacter>(DEFAULT_CHARACTER);

/** Small still of the mascot animation a row will show students (or a neutral placeholder). */
export function AnimationThumb({animationKey,nameEn,size=40}:{animationKey:string|null|undefined;nameEn?:string;size?:number}){
 const preferred=useContext(MascotContext),other:MascotCharacter=preferred==='female'?'male':'female';
 const anim=animationById(animationKeyFor({animation_key:animationKey||null,name_en:nameEn}));
 const character=anim?.variants[preferred]?preferred:anim?.variants[other]?other:null;
 if(!anim||!character)return <span className="pb-anim-thumb empty" style={{width:size,height:size}} title="بدون انیمیشن" aria-hidden="true"><FitIcon name="image" size={Math.round(size*0.42)}/></span>;
 // eslint-disable-next-line @next/next/no-img-element -- static poster
 return <img className="pb-anim-thumb" src={demoSources(anim.id,character).poster} alt="" width={size} height={size} loading="lazy" decoding="async" title={anim.name_fa}/>;
}

/**
 * Which mascot animation students see for this exercise. Library picks fill it automatically; custom
 * exercises can link an existing animation, go without one, or request a new asset.
 */
export function AnimationPicker({id,value,nameFa,nameEn,onChange}:{id:string;value:string;nameFa:string;nameEn:string;onChange:(key:string)=>void}){
 const shown=animationKeyFor({animation_key:value||null,name_en:nameEn});
 const linkedByName=!value&&Boolean(shown);
 const [asking,setAsking]=useState(false),[note,setNote]=useState(''),[state,setState]=useState<'idle'|'sending'|'sent'|'error'>('idle');
 async function request(){
  setState('sending');
  const db=createClient();const {data:{user}}=await db.auth.getUser();
  const {error}=user?await db.from('exercise_animation_requests').insert({coach_id:user.id,name_fa:nameFa.trim()||'حرکت بدون نام',name_en:nameEn.trim(),notes:note.trim()}):{error:new Error('signed out')};
  setState(error?'error':'sent');if(!error)setAsking(false);
 }
 return <div className="pb-anim">
  <AnimationThumb animationKey={value} nameEn={nameEn} size={56}/>
  <div className="pb-anim-body">
   <label htmlFor={id}>انیمیشن آموزشی برای شاگرد</label>
   <select id={id} value={shown??NO_ANIMATION} onChange={e=>onChange(e.target.value)}>
    <option value={NO_ANIMATION}>— بدون انیمیشن —</option>
    {SORTED.map(a=><option key={a.id} value={a.id}>{a.name_fa} · {a.name_en}</option>)}
   </select>
   <span className="sa-field-hint">{linkedByName?'با نام انگلیسی حرکت پیدا شد.':shown?'شاگرد این انیمیشن را کنار نکات تو می‌بیند.':'شاگرد فقط نکات تو را می‌بیند؛ ساخت حرکت منتظر انیمیشن نمی‌ماند.'}</span>
   {!shown&&state!=='sent'&&(asking?<div className="pb-anim-request">
     <label htmlFor={`${id}-note`} className="sr-only">توضیح درخواست</label>
     <textarea id={`${id}-note`} rows={2} maxLength={1000} value={note} onChange={e=>setNote(e.target.value)} placeholder="مثلاً نسخه دستگاهی، دامنه حرکت یا نکته خاص"/>
     <div className="pb-anim-actions"><button type="button" className="secondary small" onClick={()=>setAsking(false)}>انصراف</button><button type="button" className="small" disabled={state==='sending'} onClick={request}>{state==='sending'?'در حال ارسال…':'ثبت درخواست'}</button></div>
    </div>:<button type="button" className="pb-link" onClick={()=>{setAsking(true);setState('idle');}}><FitIcon name="sparkles" size={13}/> درخواست ساخت انیمیشن برای این حرکت</button>)}
   {state==='sent'&&<span className="sa-field-hint" role="status"><FitIcon name="check" size={12}/> درخواست ثبت شد؛ پس از ساخت و بررسی، در فهرست اضافه می‌شود.</span>}
   {state==='error'&&<span className="sa-field-error" role="alert">درخواست ثبت نشد؛ دوباره تلاش کن.</span>}
  </div>
 </div>;
}
