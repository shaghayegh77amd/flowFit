'use client';
import {useState} from 'react';
import {createClient} from '@/lib/supabase/browser';
import {FitIcon} from '@/components/ui/FitIcon';
import {DEFAULT_CHARACTER,MASCOT_CHARACTERS,characterLabel,type MascotCharacter} from '@/lib/exerciseDemo';

/**
 * Coach-only: which FitFlow mascot demonstrates exercises for this student. Saved through the
 * set_student_exercise_mascot RPC (coach check in the database); every program the student sees,
 * including already published ones, uses it on their next page load.
 */
export function MascotSetting({studentId,initial,chosen:initiallyChosen}:{studentId:string;initial:MascotCharacter;chosen:boolean}){
 const [value,setValue]=useState(initial),[chosen,setChosen]=useState(initiallyChosen);
 const [status,setStatus]=useState<'idle'|'saving'|'saved'|'error'|'missing'>('idle');
 async function pick(next:MascotCharacter){
  if(status==='saving'||(next===value&&chosen))return;
  const prev={value,chosen};setValue(next);setChosen(true);setStatus('saving');
  const {error}=await createClient().rpc('set_student_exercise_mascot',{p_student_id:studentId,p_mascot:next});
  // PGRST202: the RPC does not exist yet, i.e. migration 0011 has not been applied to this database.
  if(error){setValue(prev.value);setChosen(prev.chosen);setStatus(error.code==='PGRST202'?'missing':'error');}else setStatus('saved');
 }
 return <section className="sa-card cp-mascot" aria-labelledby="mascot-title">
  <div><h2 id="mascot-title">کاراکتر نمایش حرکات</h2>
   <p className="sa-muted-small">انیمیشن همه حرکت‌های این شاگرد با این کاراکتر نمایش داده می‌شه؛ شاگرد نمی‌تونه عوضش کنه. تغییر روی برنامه‌های منتشرشده هم بدون انتشار دوباره اعمال می‌شه.</p></div>
  <div className="cp-mascot-options" role="radiogroup" aria-labelledby="mascot-title">
   {MASCOT_CHARACTERS.map(c=><button key={c.key} type="button" role="radio" aria-checked={value===c.key} className={`cp-mascot-option ${value===c.key?'active':''}`} disabled={status==='saving'} onClick={()=>pick(c.key)}>
    {/* eslint-disable-next-line @next/next/no-img-element -- static pre-sized poster */}
    <img src={`/exercise-animations/barbell-squat/poster-${c.key}.webp`} alt="" width={72} height={72}/>
    <span>{c.label}</span>{value===c.key&&<FitIcon name="check" size={15}/>}
   </button>)}
  </div>
  <p className="sa-muted-small" role="status">{status==='saving'?'در حال ذخیره…':status==='saved'?`ذخیره شد: ${characterLabel(value)}`:status==='error'?'ذخیره نشد؛ اتصال رو بررسی کن و دوباره انتخاب کن.':status==='missing'?'ذخیره نشد؛ دیتابیس هنوز به‌روز نشده (migration 20261205090011_coach_exercise_mascot.sql اجرا نشده).':chosen?'':`هنوز انتخاب نشده؛ فعلاً ${characterLabel(DEFAULT_CHARACTER)} (پیش‌فرض) نمایش داده می‌شه.`}</p>
 </section>;
}
