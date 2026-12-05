'use client';
import {useState} from 'react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {createClient} from '@/lib/supabase/browser';
import {MEALS,type MealOption} from '@/lib/catalog';
import {addDays,faNumber} from '@/lib/student/dates';
import {friendlyError} from '@/lib/student/errors';
import {pickMeal} from '@/lib/student/meals';
import {clockLabel,minutesToTime,weekdayOf,zonedNow} from '@/lib/student/time';
import {FitIcon} from '@/components/ui/FitIcon';
import {FoodThumb} from '@/components/student/FoodCard';
import {useClock} from './LiveClock';

export type MealSelection={week_start:string;day_of_week:number;meal_type:string;meal_option_id:string};
type Food=Pick<MealOption,'id'|'meal_type'|'name'|'portion'|'image_url'|'recipe_steps'|'recipe_url'|'instructions'|'instagram_url'|'max_per_week'>;

const MAX_INLINE_OPTIONS=3;

/**
 * The meal section relevant to the student's local time, from the coach's program only.
 * With a weekly pick for that slot, shows the chosen food; otherwise the coach-approved
 * alternatives, any of which can be picked for the day (saved through the same weekly
 * selection RPC, so coach limits still apply). Portions are always the coach's.
 */
export function NextMealCard({programId,options,selections,mealTimes,workoutTimes,featured=false}:{
 featured?:boolean;programId:string;options:Food[];selections:MealSelection[];mealTimes:Record<string,string>;workoutTimes:Record<string,string|null>;
}){
 const {nowMs,tz}=useClock();const router=useRouter();
 const [busy,setBusy]=useState<string|null>(null),[error,setError]=useState('');
 const now=zonedNow(nowMs,tz);
 const types=MEALS.map(m=>m.key).filter(k=>options.some(o=>o.meal_type===k));
 const pick=pickMeal({nowMinutes:now.minutes,types,prefs:mealTimes,workoutTime:workoutTimes[now.date]??null,tomorrowWorkoutTime:workoutTimes[addDays(now.date,1)]??null});
 if(!pick)return null;
 const meal=MEALS.find(m=>m.key===pick.key)!;
 const date=pick.when==='tomorrow'?addDays(now.date,1):now.date;
 const day=weekdayOf(date),week=addDays(date,-day);
 const chosenId=selections.find(s=>s.week_start===week&&s.day_of_week===day&&s.meal_type===pick.key)?.meal_option_id;
 const chosen=options.find(o=>o.id===chosenId);
 const alternatives=options.filter(o=>o.meal_type===pick.key);
 const dayWord=pick.when==='tomorrow'?'فردا':'امروز';
 const label=pick.when==='now'?'الان وقت':pick.when==='next'?'وعده بعدی':pick.when==='tomorrow'?'فردا':'وعده';
 const time=pick.minutes!==null?`حدود ساعت ${clockLabel(minutesToTime(pick.minutes))}`:null;

 async function choose(id:string){
  setBusy(id);setError('');
  const {error:err}=await createClient().rpc('set_weekly_meal_choice',{p_program_id:programId,p_week_start:week,p_day_of_week:day,p_meal_type:pick!.key,p_meal_option_id:id});
  if(err){setError(friendlyError(err,'انتخاب غذا ذخیره نشد. دوباره تلاش کن.'));setBusy(null);return;}
  router.refresh();setBusy(null);
 }

 return <section className={`hm-meal sa-card${featured?' hm-meal--featured':''}`} aria-labelledby="hm-meal-title">
  <header className="hm-meal-head">
   <span className="hm-meal-emoji" aria-hidden="true">{meal.icon}</span>
   <div><span className="hm-label">{label}{time&&<> · {time}</>}</span><h3 id="hm-meal-title">{meal.title}</h3></div>
  </header>
  {chosen?<div className="hm-meal-chosen">
   <FoodThumb food={chosen} icon={meal.icon} size="lg"/>
   <div className="hm-meal-food"><span className="hm-label">انتخاب {dayWord} تو</span><b>{chosen.name}</b>
    <span className="hm-portion"><FitIcon name="target" size={13}/> {chosen.portion||'مقدار در جزئیات'}</span>
    <div className="hm-meal-links">
     <Link className="sa-text-link" href={`/student/meals/food/${chosen.id}`}><FitIcon name="book" size={14}/> {chosen.recipe_steps?.trim()||chosen.recipe_url||chosen.instructions?.trim()?'طرز تهیه':'جزئیات'}</Link>
     {chosen.instagram_url&&<a className="sa-text-link" href={chosen.instagram_url} target="_blank" rel="noopener noreferrer"><FitIcon name="video" size={14}/> ویدیوی اینستاگرام</a>}
    </div></div>
  </div>
  :<div className="hm-meal-options">
   <p className="sa-muted-small">{alternatives.length>1?`${faNumber(alternatives.length)} گزینه مجاز از طرف مربی؛ یکی رو برای ${dayWord} انتخاب کن.`:'گزینه مجاز از طرف مربی:'}</p>
   <ul>{alternatives.slice(0,MAX_INLINE_OPTIONS).map(f=><li key={f.id}>
    <Link href={`/student/meals/food/${f.id}`} className="hm-option-link"><FoodThumb food={f} icon={meal.icon}/><span><b>{f.name}</b><small>{f.portion}</small></span></Link>
    <button type="button" className="secondary small" disabled={busy!==null} onClick={()=>choose(f.id)} aria-label={`انتخاب ${f.name} برای ${meal.title} ${dayWord}`}>{busy===f.id?'...':'انتخاب'}</button>
   </li>)}</ul>
   {error&&<p className="error" role="alert">{error}</p>}
  </div>}
  <footer className="hm-meal-foot">
   {alternatives.length>MAX_INLINE_OPTIONS&&!chosen?<Link className="sa-card-link" href={`/student/meals#meal-${pick.key}`}>همه {faNumber(alternatives.length)} گزینه <FitIcon name="arrow-left" size={15}/></Link>
    :<Link className="sa-card-link" href="/student/meals">برنامه غذایی <FitIcon name="arrow-left" size={15}/></Link>}
   <Link className="sa-card-link quiet" href="/student/meals/week">برنامه هفته</Link>
  </footer>
 </section>;
}
