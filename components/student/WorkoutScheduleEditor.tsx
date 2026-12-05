'use client';
import {useEffect,useMemo,useState} from 'react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {createClient} from '@/lib/supabase/browser';
import {WEEK_DAYS,faNumber} from '@/lib/student/dates';
import {friendlyError} from '@/lib/student/errors';
import {resolveWeek,suggestSession,validateSchedule,type ScheduleSlot} from '@/lib/student/schedule';
import {clockLabel} from '@/lib/student/time';
import {FitIcon} from '@/components/ui/FitIcon';

const DEFAULT_TIME='09:00';
const same=(a:ScheduleSlot[],b:ScheduleSlot[])=>JSON.stringify(a)===JSON.stringify(b);
const sortSlots=(s:ScheduleSlot[])=>[...s].sort((a,b)=>a.day_of_week-b.day_of_week);

/**
 * Recurring workout times: pick weekdays → set a start time (and optionally which coach
 * session) for each → preview the week → save. Only WHEN sessions happen is stored; the
 * coach's exercises, sets and reps are never editable here. Weekday patterns only.
 */
export function WorkoutScheduleEditor({initial,sessions,titles,disabled=false}:{initial:ScheduleSlot[];sessions:number[];titles:Record<number,string>;disabled?:boolean}){
 const router=useRouter();
 const [slots,setSlots]=useState<ScheduleSlot[]>(()=>sortSlots(initial));
 const [bulkTime,setBulkTime]=useState(initial[0]?.start_time??DEFAULT_TIME);
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const dirty=!same(sortSlots(initial),slots);
 const errors=useMemo(()=>validateSchedule(slots,sessions),[slots,sessions]);
 const cap=sessions.length||7;
 const title=(s:number)=>titles[s]??`جلسه ${faNumber(s+1)}`;
 // Same resolution the Home uses, so the preview shows exactly what will happen.
 const preview=useMemo(()=>new Map(resolveWeek({weekStart:'2026-01-03',sessions,template:slots,weekPlan:[]}).map(o=>[o.dayOfWeek,o.session])),[slots,sessions]);

 useEffect(()=>{
  if(!dirty)return;
  const warn=(e:BeforeUnloadEvent)=>{e.preventDefault();};
  window.addEventListener('beforeunload',warn);return()=>window.removeEventListener('beforeunload',warn);
 },[dirty]);

 function toggleDay(day:number){
  setError('');setNotice('');
  setSlots(old=>{
   if(old.some(s=>s.day_of_week===day))return old.filter(s=>s.day_of_week!==day);
   if(old.length>=cap){setError(`برنامه مربی ${faNumber(cap)} جلسه داره؛ برای هر روز بیشتر، جلسه‌ای باقی نمی‌مونه.`);return old;}
   const time=old.at(-1)?.start_time??bulkTime;
   return sortSlots([...old,{day_of_week:day,start_time:time,workout_day_index:suggestSession(old,sessions)}]);
  });
 }
 const update=(day:number,patch:Partial<ScheduleSlot>)=>{setNotice('');setSlots(old=>old.map(s=>s.day_of_week===day?{...s,...patch}:s));};
 const applyAll=()=>{if(/^\d\d:\d\d$/.test(bulkTime))setSlots(old=>old.map(s=>({...s,start_time:bulkTime})));};

 async function save(next:ScheduleSlot[]){
  if(Object.keys(validateSchedule(next,sessions)).length){setError('چند مورد نیاز به اصلاح داره.');return;}
  setBusy(true);setError('');
  const tz=Intl.DateTimeFormat().resolvedOptions().timeZone;
  const {error:err}=await createClient().rpc('set_workout_schedule',{p_slots:next,p_timezone:tz||null});
  setBusy(false);
  if(err){setError(friendlyError(err,'ذخیره زمان‌بندی انجام نشد. انتخاب‌هات هنوز اینجاست؛ دوباره تلاش کن.'));return;}
  if(!next.length){setSlots([]);setNotice('زمان‌بندی حذف شد. جلسه‌ها همچنان از برنامه تمرینی در دسترس‌اند.');router.refresh();return;}
  router.push('/student?scheduled=1');router.refresh();
 }

 const off=disabled||busy;
 return <div className="ws-editor">
  <section className="sa-card ws-step" aria-labelledby="ws-days">
   <h2 id="ws-days"><span className="ws-num">۱</span> روزهای تمرین</h2>
   <p className="sa-muted-small">روزهای هفته‌ای که معمولاً تمرین می‌کنی. الگو هر هفته تکرار می‌شه (روز هفته، نه روزهای زوج و فرد تقویم).</p>
   <div className="ws-days" role="group" aria-label="روزهای تمرین">{WEEK_DAYS.map((d,i)=>{const on=slots.some(s=>s.day_of_week===i);
    return <button key={d} type="button" className={`ws-day ${on?'on':''}`} aria-pressed={on} disabled={off} onClick={()=>toggleDay(i)}>{on&&<FitIcon name="check" size={14}/>}{d}</button>;})}</div>
  </section>

  {slots.length>0&&<section className="sa-card ws-step" aria-labelledby="ws-times">
   <h2 id="ws-times"><span className="ws-num">۲</span> ساعت شروع</h2>
   {slots.length>1&&<div className="ws-bulk"><label htmlFor="ws-bulk">یک ساعت برای همه</label><input id="ws-bulk" type="time" dir="ltr" value={bulkTime} disabled={off} onChange={e=>setBulkTime(e.target.value)}/><button type="button" className="secondary small" disabled={off} onClick={applyAll}>اعمال</button></div>}
   <ul className="ws-rows">{slots.map(s=>{const err=errors[String(s.day_of_week)];
    return <li key={s.day_of_week} className={err?'invalid':''}>
     <b className="ws-row-day">{WEEK_DAYS[s.day_of_week]}</b>
     <label className="ws-field"><span>ساعت</span><input type="time" dir="ltr" required value={s.start_time} disabled={off} aria-label={`ساعت شروع ${WEEK_DAYS[s.day_of_week]}`} onChange={e=>update(s.day_of_week,{start_time:e.target.value})}/></label>
     {sessions.length>0&&<label className="ws-field grow"><span>جلسه</span><select value={s.workout_day_index??''} disabled={off} aria-label={`جلسه ${WEEK_DAYS[s.day_of_week]}`} onChange={e=>update(s.day_of_week,{workout_day_index:e.target.value===''?null:Number(e.target.value)})}>
      <option value="">خودکار (به ترتیب مربی)</option>
      {sessions.map(x=>{const taken=slots.some(o=>o.day_of_week!==s.day_of_week&&o.workout_day_index===x);return <option key={x} value={x} disabled={taken}>{title(x)}{taken?' (روز دیگه)':''}</option>;})}
     </select></label>}
     <button type="button" className="quiet ws-remove" disabled={off} aria-label={`حذف ${WEEK_DAYS[s.day_of_week]}`} onClick={()=>toggleDay(s.day_of_week)}><FitIcon name="x" size={16}/></button>
     {err&&<span className="sa-field-error" role="alert">{err}</span>}
    </li>;})}</ul>
   {!sessions.length&&<p className="sa-muted-small">بعد از انتشار برنامه، جلسه‌های مربی به ترتیب روی همین روزها قرار می‌گیرن.</p>}
  </section>}

  <section className="sa-card ws-step" aria-labelledby="ws-preview">
   <h2 id="ws-preview"><span className="ws-num">{slots.length?'۳':'۲'}</span> پیش‌نمایش هفته</h2>
   <ol className="ws-week">{WEEK_DAYS.map((d,i)=>{const s=slots.find(x=>x.day_of_week===i),session=preview.get(i);
    return <li key={d} className={s?'on':''}><b>{d}</b>{s?<><span dir="ltr">{clockLabel(s.start_time||DEFAULT_TIME)}</span><small>{session!==undefined&&session!==null?title(session):'تمرین'}</small></>:<small>استراحت</small>}</li>;})}</ol>
   <p className="ws-precedence"><FitIcon name="layers" size={15}/><span>اگر برای هفته‌ای <Link href="/student/workouts/week">برنامه تمرینی هفته</Link> رو چیده باشی، اون هفته روزهای همون برنامه ملاکه و ساعت هر روز از همین‌جا خونده می‌شه.</span></p>
  </section>

  {error&&<p className="error" role="alert">{error}</p>}{notice&&<p className="success" role="status">{notice}</p>}
  <div className="sa-sticky-actions"><span>{slots.length?`${faNumber(slots.length)} روز در هفته`:'بدون زمان‌بندی'}{dirty?' · ذخیره نشده':''}</span><div>
   {initial.length>0&&<button type="button" className="secondary" disabled={off} onClick={()=>save([])}>حذف زمان‌بندی</button>}
   <button type="button" disabled={off||!dirty||!slots.length} onClick={()=>save(slots)}>{busy?'در حال ذخیره...':'ذخیره زمان‌بندی'}</button></div></div>
 </div>;
}
