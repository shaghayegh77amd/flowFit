'use client';
import {useEffect,useMemo,useState} from 'react';
import {createClient} from '@/lib/supabase/browser';
import {currentSaturday,DAYS,MEALS,type MealOption} from '@/lib/catalog';

type Saved = {day_of_week:number;meal_type:string;meal_option_id:string};
type Choices = Record<string,string>;
const slot=(day:number,meal:string)=>`${day}|${meal}`;
const count=(choices:Choices)=>Object.values(choices).filter(Boolean).length;
function shiftWeek(s:string,delta:number){const d=new Date(`${s}T12:00:00Z`);d.setUTCDate(d.getUTCDate()+delta*7);return d.toISOString().slice(0,10);}
function weekLabel(start:string){const end=new Date(`${start}T12:00:00Z`);end.setUTCDate(end.getUTCDate()+6);return `${new Date(`${start}T12:00:00Z`).toLocaleDateString('fa-IR',{month:'short',day:'numeric',timeZone:'UTC'})} تا ${end.toLocaleDateString('fa-IR',{month:'short',day:'numeric',timeZone:'UTC'})}`;}

export function MealWeekPlanner({studentId,programId,options}:{studentId:string;programId:string;options:MealOption[]}){
 const [week,setWeek]=useState(currentSaturday);
 const [saved,setSaved]=useState<Choices>({}),[draft,setDraft]=useState<Choices>({});
 const [editing,setEditing]=useState(false),[activeDay,setActiveDay]=useState((new Date().getDay()+1)%7);
 const [loading,setLoading]=useState(true),[saving,setSaving]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const groups=useMemo(()=>MEALS.map(m=>({...m,options:options.filter(o=>o.meal_type===m.key)})).filter(m=>m.options.length>0),[options]);
 useEffect(()=>{
  let alive=true;
  setLoading(true);setError('');setNotice('');setEditing(false);
  void (async()=>{
   const {data,error:err}=await createClient().from('weekly_meal_selections').select('day_of_week,meal_type,meal_option_id')
    .eq('student_id',studentId).eq('program_id',programId).eq('week_start',week);
   if(!alive)return;
   if(err){setError('دریافت برنامه هفتگی ناموفق بود. دوباره تلاش کن.');setSaved({});setDraft({});}
   else {const choices=Object.fromEntries(((data??[]) as Saved[]).map(x=>[slot(x.day_of_week,x.meal_type),x.meal_option_id]));setSaved(choices);setDraft(choices);}
   setLoading(false);
  })();
  return()=>{alive=false};
 },[studentId,programId,week]);
 function beginEdit(){setDraft({...saved});setEditing(true);setError('');setNotice('');}
 function cancelEdit(){setDraft({...saved});setEditing(false);setError('');}
 function choose(day:number,meal:string,id:string){
  const key=slot(day,meal);
  if(id){
   const food=options.find(f=>f.id===id&&f.meal_type===meal);
   if(!food){setError('فقط غذاهای تأییدشده مربی قابل انتخاب‌اند.');return;}
   const used=Object.entries(draft).filter(([k,v])=>k!==key&&v===id).length;
   if(food.max_per_week!=null&&used>=food.max_per_week){setError('این غذا به سقف دفعات مجاز در هفته رسیده.');return;}
  }
  setError('');setDraft(old=>{const next={...old};if(id)next[key]=id;else delete next[key];return next;});
 }
 async function saveWeek(){
  if(saving)return;
  setSaving(true);setError('');setNotice('');
  const choices=Object.entries(draft).filter(([,id])=>Boolean(id)).map(([key,id])=>{
   const [day,meal]=key.split('|');return {day_of_week:Number(day),meal_type:meal,meal_option_id:id};
  });
  const {error:err}=await createClient().rpc('set_weekly_meal_plan',{p_program_id:programId,p_week_start:week,p_choices:choices});
  if(err){setError(err.message.includes('allowance')?'یکی از غذاها از سقف دفعات مجاز بیشتر شده.':'ذخیره برنامه انجام نشد. '+err.message);}
  else {setSaved({...draft});setEditing(false);setNotice(choices.length?'برنامه هفتگی ذخیره شد. هر زمان می‌تونی ویرایشش کنی.':'انتخاب‌های این هفته پاک شد.');}
  setSaving(false);
 }
 return <div className="stack">
  <div className="card"><div className="row between"><div><span className="eyebrow">برنامه‌ریزی کاملاً اختیاری</span><h2>غذاهای هفته من</h2><p className="muted">فقط از گزینه‌های مجاز مربی انتخاب کن. برنامه اصلی و مقدار وعده‌ها تغییری نمی‌کنن.</p></div><span className="pill">{options.length} گزینه مجاز</span></div>
   <div className="row between week-header"><button className="secondary small" disabled={saving} onClick={()=>setWeek(w=>shiftWeek(w,-1))}>هفته قبل →</button><strong>{weekLabel(week)}</strong><button className="secondary small" disabled={saving} onClick={()=>setWeek(w=>shiftWeek(w,1))}>← هفته بعد</button></div>
  </div>
  {error&&<p className="error" role="alert">{error}</p>}{notice&&<p className="success" role="status">{notice}</p>}
  {loading?<div className="card">در حال دریافت برنامه هفته...</div>:
   editing?<section className="card stack"><div className="row between"><div><h2>چیدن برنامه هفته</h2><p className="muted">لازم نیست همه وعده‌ها رو پر کنی.</p></div><span className="pill">{count(draft)} انتخاب</span></div>
    <div className="chip-row days">{DAYS.map((day,i)=><button key={day} className={activeDay===i?'chip active':'chip'} onClick={()=>setActiveDay(i)}>{day}</button>)}</div>
    <div className="meal-planner-day">{groups.map(group=>{const id=draft[slot(activeDay,group.key)]??'';const food=group.options.find(f=>f.id===id);return <div className="meal-choice" key={group.key}><div className="row"><span className="meal-emoji">{group.icon}</span><b>{group.title}</b></div><select aria-label={`غذای ${group.title} ${DAYS[activeDay]}`} disabled={saving} value={id} onChange={e=>choose(activeDay,group.key,e.target.value)}><option value="">برای این روز انتخاب نکرده‌ام</option>{group.options.map(f=><option key={f.id} value={f.id}>{f.name} · {f.portion}{f.max_per_week!=null?` · حداکثر ${f.max_per_week} بار`:''}</option>)}</select>{food&&<div className="meal-detail"><p><b>مقدار مربی:</b> {food.portion}</p>{food.instructions&&<p>{food.instructions}</p>}</div>}</div>})}</div>
    <div className="row weekly-actions"><button disabled={saving} onClick={saveWeek}>{saving?'در حال ذخیره...':'ذخیره برنامه هفته'}</button><button className="secondary" disabled={saving} onClick={cancelEdit}>انصراف</button></div>
   </section>:
   count(saved)===0?<section className="card weekly-empty"><span className="weekly-empty-icon">🗓️</span><h2>هنوز برای این هفته برنامه غذایی نچیدی</h2><p className="muted">اگه دوست داری غذاهای هفته رو از بین گزینه‌های مربی انتخاب کن؛ این کار اجباری نیست.</p><button onClick={beginEdit}>چیدن برنامه این هفته</button></section>:
   <section className="card stack"><div className="row between"><div><span className="eyebrow">برنامه ذخیره‌شده</span><h2>برنامه غذایی این هفته</h2><p className="muted">{count(saved)} وعده انتخاب شده · برای تغییر هر وعده «ویرایش برنامه» رو بزن.</p></div><button className="secondary" onClick={beginEdit}>✎ ویرایش برنامه</button></div>
    <div className="weekly-summary-grid">{DAYS.map((day,i)=>{const items=groups.map(g=>({group:g,food:g.options.find(f=>f.id===saved[slot(i,g.key)])})).filter((x):x is {group:typeof groups[number],food:MealOption}=>Boolean(x.food));return <div className="weekly-summary-day" key={day}><h3>{day}</h3>{items.length?items.map(({group,food})=><div className="weekly-summary-meal" key={group.key}><span>{group.icon} {group.title}</span><b>{food.name}</b><small>{food.portion}</small>{food.recipe_url&&<a href={food.recipe_url} target="_blank" rel="noopener noreferrer">دستور پخت ↗</a>}{food.instagram_url&&<a href={food.instagram_url} target="_blank" rel="noopener noreferrer">ویدیوی مربی ↗</a>}</div>):<p className="muted">هنوز وعده‌ای انتخاب نشده</p>}</div>})}</div>
   </section>}
  <p className="info">برای استفاده از برنامه مربی نیازی به چیدن هفته نیست؛ <a href="/student/meals">گزینه‌های کلی غذایی</a> همیشه در دسترس‌اند.</p>
 </div>;
}
