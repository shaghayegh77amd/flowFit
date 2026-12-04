'use client';
import {useCallback,useMemo,useState} from 'react';
import Link from 'next/link';
import {createClient} from '@/lib/supabase/browser';
import {MEALS,type MealOption} from '@/lib/catalog';
import {WEEK_DAYS,dateOfWeekDay,dayOfMonth,faNumber,isoDate,shortDate} from '@/lib/student/dates';
import {FitIcon} from '@/components/ui/FitIcon';
import {EmptyState,Skeleton} from '@/components/student/ui';
import {WeekSwitcher} from '@/components/student/WeekSwitcher';
import {useWeeklyPlan} from '@/components/student/useWeeklyPlan';

const slot=(day:number,meal:string)=>`${day}|${meal}`;

export function MealWeekPlanner({studentId,programId,options}:{studentId:string;programId:string;options:MealOption[]}){
 const groups=useMemo(()=>MEALS.map(m=>({...m,options:options.filter(o=>o.meal_type===m.key)})).filter(m=>m.options.length>0),[options]);
 const load=useCallback(async(week:string)=>{
  const {data,error}=await createClient().from('weekly_meal_selections').select('day_of_week,meal_type,meal_option_id')
   .eq('student_id',studentId).eq('program_id',programId).eq('week_start',week);
  return {data:Object.fromEntries((data??[]).map(x=>[slot(x.day_of_week,x.meal_type),x.meal_option_id as string])),error};
 },[studentId,programId]);
 const save=useCallback(async(week:string,choices:Record<string,string>)=>{
  const payload=Object.entries(choices).map(([key,id])=>{const [day,meal]=key.split('|');return {day_of_week:Number(day),meal_type:meal,meal_option_id:id};});
  // One RPC replaces the whole week atomically and re-checks coach limits server-side.
  const {error}=await createClient().rpc('set_weekly_meal_plan',{p_program_id:programId,p_week_start:week,p_choices:payload});
  return error;
 },[programId]);
 const plan=useWeeklyPlan({load,save});
 const {week,saved,draft,setDraft,editing,loading,loadFailed,saving,error,setError,notice,dirty,beginEdit,cancelEdit,saveWeek}=plan;
 const today=isoDate(new Date());
 const [activeDay,setActiveDay]=useState(()=>Math.max(0,Math.min(6,Math.round((Date.parse(today)-Date.parse(week))/86400000))));
 const uses=(id:string,except?:string)=>Object.entries(draft).filter(([k,v])=>v===id&&k!==except).length;

 function choose(day:number,meal:string,id:string){
  const key=slot(day,meal);
  if(id){
   const food=options.find(f=>f.id===id&&f.meal_type===meal);
   if(!food){setError('فقط غذاهای تأییدشده مربی قابل انتخاب‌اند.');return;}
   if(food.max_per_week!=null&&uses(id,key)>=food.max_per_week){setError(`«${food.name}» به سقف ${faNumber(food.max_per_week)} بار در هفته رسیده.`);return;}
  }
  setError('');setDraft(old=>{const next={...old};if(id)next[key]=id;else delete next[key];return next;});
 }

 return <div className="sa-planner">
  <div className="sa-planner-bar"><WeekSwitcher week={week} onChange={plan.setWeek} disabled={saving||loading}/>
   {!loading&&!loadFailed&&<span className={`sa-plan-state ${editing?'editing':Object.keys(saved).length?'saved':'empty'}`}>{editing?'در حال ویرایش':Object.keys(saved).length?`برنامه ذخیره‌شده · ${faNumber(Object.keys(saved).length)} وعده`:'بدون برنامه'}</span>}</div>
  {error&&<p className="error" role="alert">{error}</p>}{notice&&<p className="success" role="status">{notice}</p>}

  {loading?<div className="sa-stack"><Skeleton lines={2}/><Skeleton lines={4} tall/></div>
  :loadFailed?<EmptyState icon="refresh" title="دریافت برنامه انجام نشد" action={<button onClick={plan.retry}>تلاش دوباره</button>}>اتصال رو بررسی کن و دوباره تلاش کن.</EmptyState>
  :editing?<section className="sa-card sa-plan-editor" aria-label="ویرایش برنامه غذایی هفته">
   <div className="sa-day-tabs" role="tablist" aria-label="روزهای هفته">{WEEK_DAYS.map((day,i)=>{const date=dateOfWeekDay(week,i),filled=groups.filter(g=>draft[slot(i,g.key)]).length;
    return <button key={day} type="button" role="tab" aria-selected={activeDay===i} className={`sa-day-tab ${activeDay===i?'active':''} ${date===today?'today':''}`} onClick={()=>setActiveDay(i)}>
     <span>{day}</span><b>{dayOfMonth(date)}</b><small>{filled?`${faNumber(filled)}/${faNumber(groups.length)}`:'—'}</small></button>;})}</div>
   <div className="sa-slot-list">{groups.map(group=>{const key=slot(activeDay,group.key),current=draft[key]??'';
    return <fieldset key={group.key} className="sa-slot"><legend><span aria-hidden="true">{group.icon}</span> {group.title} <small>{WEEK_DAYS[activeDay]}</small></legend>
     <div className="sa-option-grid">
      {group.options.map(food=>{const used=uses(food.id,key),full=food.max_per_week!=null&&used>=food.max_per_week&&current!==food.id;
       return <label key={food.id} className={`sa-option ${current===food.id?'selected':''} ${full?'full':''}`}>
        <input type="radio" name={key} checked={current===food.id} disabled={saving||full} onChange={()=>choose(activeDay,group.key,food.id)}/>
        <span className="sa-option-copy"><b>{food.name}</b><small>{food.portion}</small>
         {food.max_per_week!=null&&<em>{full?'سقف هفتگی پر شده':`${faNumber(used+(current===food.id?1:0))} از ${faNumber(food.max_per_week)} بار این هفته`}</em>}</span></label>;})}
      <label className={`sa-option none ${!current?'selected':''}`}><input type="radio" name={key} checked={!current} disabled={saving} onChange={()=>choose(activeDay,group.key,'')}/><span className="sa-option-copy"><b>انتخاب نمی‌کنم</b><small>روز خودش تصمیم می‌گیرم</small></span></label>
     </div></fieldset>;})}</div>
   <div className="sa-day-nav"><button type="button" className="secondary small" disabled={activeDay===0} onClick={()=>setActiveDay(d=>d-1)}><FitIcon name="arrow" size={15}/> {activeDay>0?WEEK_DAYS[activeDay-1]:''}</button><button type="button" className="secondary small" disabled={activeDay===6} onClick={()=>setActiveDay(d=>d+1)}>{activeDay<6?WEEK_DAYS[activeDay+1]:''} <FitIcon name="arrow-left" size={15}/></button></div>
   <div className="sa-sticky-actions"><span>{faNumber(Object.keys(draft).length)} وعده انتخاب شده{dirty?' · ذخیره نشده':''}</span><div><button type="button" className="secondary" disabled={saving} onClick={cancelEdit}>انصراف</button><button type="button" disabled={saving} onClick={saveWeek}>{saving?'در حال ذخیره...':'ذخیره برنامه هفته'}</button></div></div>
  </section>
  :Object.keys(saved).length===0?<EmptyState icon="calendar" tone="peach" title="هنوز برای این هفته برنامه غذایی نچیدی" action={<button onClick={beginEdit}>چیدن برنامه این هفته</button>}>
   اگه دوست داری، غذای هر وعده رو از بین گزینه‌های مجاز مربی برای روزهای این هفته انتخاب کن. این کار اختیاریه و <Link href="/student/meals">برنامه غذایی اصلی</Link> همیشه در دسترسه.</EmptyState>
  :<section className="sa-saved-plan" aria-label="برنامه ذخیره‌شده">
   <div className="sa-row-between"><div><span className="sa-eyebrow">برنامه ذخیره‌شده</span><h2>غذاهای این هفته من</h2></div><button className="secondary" onClick={beginEdit}><FitIcon name="edit" size={16}/> ویرایش برنامه</button></div>
   <div className="sa-week-days">{WEEK_DAYS.map((day,i)=>{const date=dateOfWeekDay(week,i);const items=groups.map(g=>({group:g,food:g.options.find(f=>f.id===saved[slot(i,g.key)])})).filter(x=>x.food);
    return <article key={day} className={`sa-week-day ${date===today?'today':''}`}><header><b>{day}</b><small>{shortDate(date)}</small>{date===today&&<span className="sa-tag">امروز</span>}</header>
     {items.length?<ul>{items.map(({group,food})=><li key={group.key}><Link href={`/student/meals/food/${food!.id}`}><span>{group.icon} {group.title}</span><b>{food!.name}</b><small>{food!.portion}</small></Link></li>)}</ul>:<p className="sa-muted-small">وعده‌ای انتخاب نشده</p>}</article>;})}</div>
  </section>}
 </div>;
}
