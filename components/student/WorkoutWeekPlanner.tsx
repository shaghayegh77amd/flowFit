'use client';
import {useCallback,useMemo} from 'react';
import Link from 'next/link';
import {createClient} from '@/lib/supabase/browser';
import {workoutDayTitle,type WorkoutDay,type WorkoutExercise} from '@/lib/catalog';
import {WEEK_DAYS,dateOfWeekDay,faNumber,isoDate,shortDate} from '@/lib/student/dates';
import {FitIcon} from '@/components/ui/FitIcon';
import {EmptyState,Skeleton} from '@/components/student/ui';
import {WeekSwitcher} from '@/components/student/WeekSwitcher';
import {useWeeklyPlan} from '@/components/student/useWeeklyPlan';
import {resolveWeek,type ScheduleSlot} from '@/lib/student/schedule';
import {clockLabel} from '@/lib/student/time';

/**
 * Choices map a calendar day ("0".."6", Saturday first) to a coach session index.
 * `template` is the recurring schedule (/student/workouts/schedule): it supplies each day's
 * start time and prefills an empty week. A saved week here takes precedence over it.
 */
export function WorkoutWeekPlanner({programId,studentId,exercises,days,template=[]}:{programId:string;studentId:string;exercises:WorkoutExercise[];days:WorkoutDay[];template?:ScheduleSlot[]}){
 const sessions=useMemo(()=>[...new Set(exercises.map(w=>w.day_index))].sort((a,b)=>a-b),[exercises]);
 const load=useCallback(async(week:string)=>{
  const {data,error}=await createClient().from('weekly_workout_selections').select('day_of_week,workout_day_index')
   .eq('student_id',studentId).eq('program_id',programId).eq('week_start',week);
  return {data:Object.fromEntries((data??[]).map(x=>[String(x.day_of_week),String(x.workout_day_index)])),error};
 },[studentId,programId]);
 const save=useCallback(async(week:string,choices:Record<string,string>)=>{
  const payload=Object.entries(choices).map(([day,session])=>({day_of_week:Number(day),workout_day_index:Number(session)}));
  const {error}=await createClient().rpc('set_weekly_workout_plan',{p_program_id:programId,p_week_start:week,p_choices:payload});
  return error;
 },[programId]);
 const plan=useWeeklyPlan({load,save});
 const {week,saved,draft,setDraft,editing,loading,loadFailed,saving,error,setError,notice,dirty,beginEdit,cancelEdit,saveWeek}=plan;
 const today=isoDate(new Date());
 const title=(s:number)=>workoutDayTitle(days,s);
 const summary=(s:number)=>{const list=exercises.filter(e=>e.day_index===s);return `${faNumber(list.length)} حرکت · ${faNumber(list.reduce((n,e)=>n+(e.sets??0),0))} ست`;};
 const unassigned=(choices:Record<string,string>)=>sessions.filter(s=>!Object.values(choices).includes(String(s)));
 const recurring=useMemo(()=>resolveWeek({weekStart:week,sessions,template,weekPlan:[]}),[week,sessions,template]);
 const timeFor=(day:number)=>template.find(t=>t.day_of_week===day)?.start_time??null;
 const startEdit=()=>{beginEdit();if(!Object.keys(saved).length&&recurring.length)setDraft(Object.fromEntries(recurring.map(o=>[String(o.dayOfWeek),String(o.session)])));};

 function choose(day:number,value:string){
  if(value&&!sessions.includes(Number(value))){setError('فقط جلسه‌های برنامه مربی قابل انتخاب‌اند.');return;}
  if(value&&Object.entries(draft).some(([k,v])=>k!==String(day)&&v===value)){setError(`«${title(Number(value))}» قبلاً برای روز دیگری از همین هفته انتخاب شده.`);return;}
  setError('');setDraft(old=>{const next={...old};if(value)next[String(day)]=value;else delete next[String(day)];return next;});
 }

 return <div className="sa-planner">
  <div className="sa-planner-bar"><WeekSwitcher week={week} onChange={plan.setWeek} disabled={saving||loading}/>
   {!loading&&!loadFailed&&<span className={`sa-plan-state ${editing?'editing':Object.keys(saved).length?'saved':'empty'}`}>{editing?'در حال ویرایش':Object.keys(saved).length?`برنامه ذخیره‌شده · ${faNumber(Object.keys(saved).length)} جلسه`:'بدون برنامه'}</span>}</div>
  {error&&<p className="error" role="alert">{error}</p>}{notice&&<p className="success" role="status">{notice}</p>}

  {loading?<div className="sa-stack"><Skeleton lines={2}/><Skeleton lines={5} tall/></div>
  :loadFailed?<EmptyState icon="refresh" title="دریافت برنامه انجام نشد" action={<button onClick={plan.retry}>تلاش دوباره</button>}>اتصال رو بررسی کن و دوباره تلاش کن.</EmptyState>
  :editing?<section className="sa-card sa-plan-editor" aria-label="ویرایش برنامه تمرینی هفته">
   <p className="sa-muted-small">برای هر روز یکی از جلسه‌های مربی رو انتخاب کن. هر جلسه فقط یک بار در هفته قابل انتخابه و روزهای بدون جلسه، روز استراحت حساب می‌شن.</p>
   <div className="sa-calendar-edit">{WEEK_DAYS.map((day,i)=>{const date=dateOfWeekDay(week,i),value=draft[String(i)]??'';
    return <div key={day} className={`sa-calendar-row ${date===today?'today':''} ${value?'filled':''}`}>
     <div className="sa-calendar-date"><b>{day}</b><small>{shortDate(date)}{value&&timeFor(i)?` · ساعت ${clockLabel(timeFor(i)!)}`:''}</small></div>
     <select aria-label={`جلسه تمرینی ${day}`} value={value} disabled={saving} onChange={e=>choose(i,e.target.value)}>
      <option value="">استراحت / بدون جلسه</option>
      {sessions.map(s=>{const taken=Object.entries(draft).some(([k,v])=>k!==String(i)&&v===String(s));return <option key={s} value={s} disabled={taken}>{title(s)}{taken?' (انتخاب‌شده)':''}</option>;})}
     </select></div>;})}</div>
   {unassigned(draft).length>0&&<p className="sa-unassigned"><FitIcon name="list" size={15}/> بدون روز: {unassigned(draft).map(title).join('، ')}</p>}
   <div className="sa-sticky-actions"><span>{faNumber(Object.keys(draft).length)} از {faNumber(sessions.length)} جلسه زمان‌بندی شده{dirty?' · ذخیره نشده':''}</span><div><button type="button" className="secondary" disabled={saving} onClick={cancelEdit}>انصراف</button><button type="button" disabled={saving} onClick={saveWeek}>{saving?'در حال ذخیره...':'ذخیره برنامه هفته'}</button></div></div>
  </section>
  :Object.keys(saved).length===0?<EmptyState icon="dumbbell" title="هنوز برنامه تمرینی این هفته رو نچیدی" action={<button onClick={startEdit}>چیدن برنامه تمرینی هفته</button>}>
   اگه دوست داری، مشخص کن هر جلسه مربی رو کدوم روز انجام می‌دی. بدون این کار هم همه جلسه‌ها از <Link href="/student/workouts">برنامه تمرینی اصلی</Link> در دسترس‌اند.
   {recurring.length>0&&<p className="sa-muted-small">فعلاً این هفته طبق <Link href="/student/workouts/schedule">زمان‌بندی ثابتت</Link> پیش می‌ره: {recurring.map(o=>`${WEEK_DAYS[o.dayOfWeek]}${o.time?` ${clockLabel(o.time)}`:''} (${title(o.session)})`).join('، ')}. با چیدن برنامه این هفته، همین پیش‌فرض‌ها پر می‌شن و قابل تغییرن.</p>}</EmptyState>
  :<section className="sa-saved-plan" aria-label="برنامه ذخیره‌شده">
   <div className="sa-row-between"><div><span className="sa-eyebrow">برنامه ذخیره‌شده</span><h2>تقویم تمرینی این هفته</h2></div><button className="secondary" onClick={beginEdit}><FitIcon name="edit" size={16}/> ویرایش برنامه</button></div>
   <div className="sa-week-calendar">{WEEK_DAYS.map((day,i)=>{const date=dateOfWeekDay(week,i),s=saved[String(i)];
    return <article key={day} className={`sa-cal-day ${date===today?'today':''} ${s!==undefined?'has-session':'rest'}`}><header><b>{day}</b><small>{shortDate(date)}{s!==undefined&&timeFor(i)?` · ${clockLabel(timeFor(i)!)}`:''}</small></header>
     {s!==undefined?<Link href={`/student/workouts/day/${s}`}><b>{title(Number(s))}</b><small>{summary(Number(s))}</small><span>جزئیات <FitIcon name="arrow-left" size={13}/></span></Link>:<p>استراحت</p>}</article>;})}</div>
   {unassigned(saved).length>0&&<p className="sa-unassigned"><FitIcon name="list" size={15}/> این جلسه‌ها روزی ندارن ولی همیشه از برنامه اصلی در دسترس‌اند: {unassigned(saved).map(s=><Link key={s} href={`/student/workouts/day/${s}`}>{title(s)}</Link>)}</p>}
  </section>}
 </div>;
}
