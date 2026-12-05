'use client';
import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {createClient} from '@/lib/supabase/browser';
import {MEALS} from '@/lib/catalog';
import {friendlyError} from '@/lib/student/errors';
import {DEFAULT_MEAL_TIMES,cleanMealTimes} from '@/lib/student/meals';

/**
 * Optional usual time per meal section, used only to decide which meal the Home highlights.
 * Lists the sections that exist in the coach's program; never a nutritional rule.
 */
export function MealTimesEditor({types,initial,disabled=false}:{types:string[];initial:Record<string,string>;disabled?:boolean}){
 const router=useRouter();
 const [times,setTimes]=useState<Record<string,string>>(()=>({...initial}));
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const meals=MEALS.filter(m=>types.includes(m.key));
 async function save(next:Record<string,string>){
  setBusy(true);setError('');setNotice('');
  const {error:err}=await createClient().rpc('set_meal_times',{p_times:cleanMealTimes(next,types)});
  setBusy(false);
  if(err){setError(friendlyError(err,'ذخیره زمان وعده‌ها انجام نشد.'));return;}
  setTimes(cleanMealTimes(next,types));setNotice('زمان وعده‌ها ذخیره شد ✓');router.refresh();
 }
 return <details className="sa-card ws-meals">
  <summary><span><b>زمان معمول وعده‌ها</b><small>اختیاری · فقط برای اینکه خانه وعده درست رو نشون بده</small></span></summary>
  <ul className="ws-meal-rows">{meals.map(m=><li key={m.key}><label htmlFor={`mt-${m.key}`}><span aria-hidden="true">{m.icon}</span> {m.title}</label>
   <input id={`mt-${m.key}`} type="time" dir="ltr" value={times[m.key]??''} disabled={disabled||busy} placeholder={DEFAULT_MEAL_TIMES[m.key]??''} onChange={e=>setTimes(t=>({...t,[m.key]:e.target.value}))}/>
   <small>{times[m.key]?'':m.key==='preworkout'?'پیش‌فرض: یک ساعت قبل از تمرین':`پیش‌فرض ${DEFAULT_MEAL_TIMES[m.key]??'—'}`}</small></li>)}</ul>
  {error&&<p className="error" role="alert">{error}</p>}{notice&&<p className="success" role="status">{notice}</p>}
  <div className="ws-meal-actions"><button type="button" className="secondary small" disabled={disabled||busy} onClick={()=>save({})}>بازگشت به پیش‌فرض</button><button type="button" className="small" disabled={disabled||busy} onClick={()=>save(times)}>{busy?'در حال ذخیره...':'ذخیره زمان وعده‌ها'}</button></div>
 </details>;
}
