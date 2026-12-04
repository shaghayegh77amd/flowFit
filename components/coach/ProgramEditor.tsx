'use client';
import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/browser';
import { FitIcon } from '@/components/ui/FitIcon';
import { Toast } from '@/components/ui/Toast';
import { NutritionBuilder, type BuilderView } from '@/components/coach/builder/NutritionBuilder';
import { WorkoutBuilder } from '@/components/coach/builder/WorkoutBuilder';
import { useProgramDraft } from '@/components/coach/builder/useProgramDraft';
import { WIDE_QUERY, useMediaQuery } from '@/components/coach/builder/Workspace';
import { byStudentOrder, fa } from '@/components/coach/builder/model';
import { MascotContext } from '@/components/coach/builder/AnimationPicker';
import { DEFAULT_CHARACTER, type MascotCharacter } from '@/lib/exerciseDemo';
import {
 MEALS, DAYS,
 type MealOption, type MealType, type WorkoutExercise, type WorkoutDay, type LibraryFood, type LibraryExercise,
} from '@/lib/catalog';

type Tab = 'food'|'exercise'|'preview'|'details';
type Step = 'nav'|'items';

function SaveControl({count,saving,compact=false,onSave,onDiscard}:{count:number;saving:boolean;compact?:boolean;onSave:()=>void;onDiscard:()=>void}){
 if(compact&&!count&&!saving)return null;
 return <div className={`pb-save ${compact?'compact':''} ${count?'is-dirty':''}`}>
  {!compact&&<span className="pb-save-status" aria-live="polite">{saving?'در حال ذخیره…':count?`${fa(count)} تغییر ذخیره‌نشده`:'همه تغییرات ذخیره شده'}</span>}
  {!compact&&count>0&&<button type="button" className="quiet small" disabled={saving} onClick={onDiscard}>لغو تغییرات</button>}
  <button type="button" className="small" disabled={!count||saving} onClick={onSave} aria-keyshortcuts="Control+S Meta+S"><FitIcon name="check" size={15}/>{saving?'ذخیره…':count?`ذخیره (${fa(count)})`:'ذخیره'}</button>
 </div>;
}

export function ProgramEditor({programId,coachId,studentId,status,initialMeals,initialWorkouts,initialDays=[],startsOn=null,endsOn=null,coachNotes='',sourceDate=null,libraryFoods,libraryExercises,mascot=DEFAULT_CHARACTER}:{
 programId:string;coachId:string;studentId:string;status:string;initialMeals:MealOption[];initialWorkouts:WorkoutExercise[];initialDays?:WorkoutDay[];startsOn?:string|null;endsOn?:string|null;coachNotes?:string;sourceDate?:string|null;
 libraryFoods:LibraryFood[];libraryExercises:LibraryExercise[];mascot?:MascotCharacter;
}) {
 const router=useRouter(); const editable=status==='draft';
 const draft=useProgramDraft({programId,coachId,initialMeals,initialWorkouts,initialDays});
 const wide=useMediaQuery(WIDE_QUERY);
 const [tab,setTab]=useState<Tab>('food');
 // Builder navigation lives here so it survives tab switches and save-error jumps.
 const [meal,setMeal]=useState<MealType>(()=>MEALS.find(m=>initialMeals.some(x=>x.meal_type===m.key))?.key??'breakfast');
 const [openWorkoutDay,setOpenWorkoutDay]=useState<number|null>(null);
 const [steps,setSteps]=useState<Record<'food'|'exercise',Step>>({food:'nav',exercise:'nav'});
 const [expanded,setExpanded]=useState<string[]>([]);
 const [shownDays,setShownDays]=useState(0);
 const [loading,setLoading]=useState(false);
 const [error,setError]=useState(''); const [message,setMessage]=useState('');
 const [period,setPeriod]=useState({starts_on:startsOn??'',ends_on:endsOn??''});
 const [notes,setNotes]=useState(coachNotes);
 const resetNotice=()=>{setError('');setMessage('');};
 const dismiss=useCallback(()=>{setError('');setMessage('');},[]);
 const detailsDirty=notes!==coachNotes||period.starts_on!==(startsOn??'')||period.ends_on!==(endsOn??'');
 const dirty=editable&&(draft.count>0||detailsDirty);
 const liveMeals=draft.foods.items.filter(i=>!i.removed),liveWorkouts=draft.exercises.items.filter(i=>!i.removed);
 const dayLabel=(i:number)=>draft.dayInfo(i).title.trim()||`روز تمرینی ${fa(i+1)}`;

 // Unsaved-change protection: reloads, closing the tab, and in-app links.
 useEffect(()=>{
  if(!dirty)return;
  const warn=(e:BeforeUnloadEvent)=>e.preventDefault();
  const guard=(e:MouseEvent)=>{
   const a=(e.target as Element|null)?.closest?.('a[href]') as HTMLAnchorElement|null;
   if(!a||a.target==='_blank'||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||(a.getAttribute('href')??'#').startsWith('#'))return;
   if(!window.confirm('تغییرات ذخیره‌نشده داری. بدون ذخیره از این صفحه خارج شوی؟')){e.preventDefault();e.stopPropagation();}
  };
  window.addEventListener('beforeunload',warn);document.addEventListener('click',guard,true);
  return()=>{window.removeEventListener('beforeunload',warn);document.removeEventListener('click',guard,true);};
 },[dirty]);

 async function save(successMessage?:string){
  resetNotice();
  const result=await draft.save();
  if(result.ok){setMessage(successMessage??`${fa(result.saved)} تغییر ذخیره شد.`);router.refresh();return true;}
  setError(result.message);
  const bad=result.invalid;
  if(bad){
   // Jump to the first invalid item, wherever it is, and focus the field to fix.
   if(bad.kind==='food'){const it=draft.foods.items.find(i=>i.id===bad.id);if(it)setMeal(it.form.meal_type);setTab('food');setSteps(s=>({...s,food:'items'}));}
   else{const d=bad.kind==='day'?Number(bad.id):draft.exercises.items.find(i=>i.id===bad.id)?.form.day_index??null;setOpenWorkoutDay(d);setTab('exercise');setSteps(s=>({...s,exercise:'items'}));}
   if(bad.kind!=='day')setExpanded(x=>x.includes(bad.id)?x:[...x,bad.id]);
   const scope=bad.kind==='day'?'#pb-day-info':`#pb-item-${bad.id}`;
   setTimeout(()=>{const el=document.querySelector<HTMLElement>(`${scope} [aria-invalid="true"]`);el?.scrollIntoView({block:'center'});el?.focus({preventScroll:true});},60);
  }else router.refresh();
  return false;
 }
 function discard(){if(window.confirm(`${fa(draft.count)} تغییر ذخیره‌نشده کنار گذاشته شود؟`))draft.reset();}

 useEffect(()=>{
  const onKey=(e:KeyboardEvent)=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='s'){e.preventDefault();if(editable&&draft.count&&!draft.saving)void save();}};
  window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey);
 });

 async function savePeriod(){
  resetNotice();if(period.starts_on&&period.ends_on&&period.ends_on<period.starts_on){setError('تاریخ پایان باید بعد از تاریخ شروع باشد.');return;}
  setLoading(true);const {error:err}=await createClient().from('programs').update({starts_on:period.starts_on||null,ends_on:period.ends_on||null}).eq('id',programId);
  if(err)setError('ذخیره دوره انجام نشد: '+err.message);else{setMessage('دوره برنامه ذخیره شد.');router.refresh();}setLoading(false);
 }
 async function saveNotes(){
  resetNotice();setLoading(true);const {error:err}=await createClient().from('programs').update({coach_notes:notes}).eq('id',programId);
  if(err)setError('ذخیره نکات انجام نشد: '+err.message);else{setMessage('نکات برنامه ذخیره شد.');router.refresh();}setLoading(false);
 }
 async function publish(){
  if(!window.confirm('این نسخه پس از انتشار برای شاگرد نمایش داده می‌شود و قفل می‌شود. منتشر شود؟'))return;
  resetNotice();setLoading(true);const db=createClient();
  // Until migration 0009 reaches the database, publish_program still rejects legacy
  // "needs_review" flags left by older imports; clear them on this draft first.
  const {error:flagErr}=await db.from('meal_options').update({review_status:'approved'}).eq('program_id',programId).eq('review_status','needs_review');
  if(flagErr){setError('انتشار انجام نشد: '+flagErr.message);setLoading(false);return;}
  const {error:err}=await db.rpc('publish_program',{p_program_id:programId});
  if(err){setError('انتشار انجام نشد: '+err.message);setLoading(false);}
  else{router.push(`/coach/students/${studentId}`);router.refresh();}
 }

 const canPublish=draft.server.meals.length>0&&draft.server.workouts.length>0;
 const publishBlocker=draft.count?'ابتدا تغییرات ذخیره‌نشده را ذخیره کن.':!canPublish?'برای انتشار حداقل یک گزینه غذایی و یک حرکت لازم است.':'';
 /** Arrow keys move between tabs (RTL: ArrowLeft goes to the next tab). */
 function onTabKey(e:React.KeyboardEvent){
  const order=tabs.map(t=>t[0]),i=order.indexOf(tab);
  const next=e.key==='ArrowLeft'?order[(i+1)%order.length]:e.key==='ArrowRight'?order[(i-1+order.length)%order.length]:e.key==='Home'?order[0]:e.key==='End'?order[order.length-1]:null;
  if(!next)return;e.preventDefault();setTab(next);document.getElementById(`pe-tab-${next}`)?.focus();
 }
 const tabs:[Tab,string,string][]= [['food','برنامه غذایی',fa(liveMeals.length)],['exercise','برنامه تمرینی',fa(liveWorkouts.length)],['preview','پیش‌نمایش شاگرد',''],['details','دوره و نکات','']];
 const saveProps={count:draft.count,saving:draft.saving,onSave:()=>void save(),onDiscard:discard};
 const view=(kind:'food'|'exercise'):BuilderView=>({step:steps[kind],onStep:s=>setSteps(x=>({...x,[kind]:s})),expanded,onToggle:id=>setExpanded(x=>x.includes(id)?x.filter(y=>y!==id):[...x,id]),wide,editable,
  saveControl:editable?<SaveControl compact {...saveProps}/>:null});
 const builder=tab==='food'||tab==='exercise';

 return <MascotContext.Provider value={mascot}><div className={`pe ${builder?'is-builder':''}`}>
  <div className="pe-toolbar">
   <div className="pe-tabs" role="tablist" aria-label="بخش‌های برنامه‌ساز" onKeyDown={onTabKey}>{tabs.map(([key,label,count])=><button key={key} id={`pe-tab-${key}`} role="tab" type="button" tabIndex={tab===key?0:-1} aria-selected={tab===key} aria-controls="pe-panel" className={tab===key?'active':''} onClick={()=>setTab(key)}>{label}{count&&<span className="pe-tab-count">{count}</span>}</button>)}</div>
   {editable?<div className="pe-actions"><SaveControl {...saveProps}/>
    <div className="pe-publish"><button type="button" className={draft.count?'secondary':''} disabled={loading||draft.saving||Boolean(publishBlocker)} onClick={publish} aria-describedby={publishBlocker?'pe-publish-hint':undefined}><FitIcon name="shield" size={16}/> انتشار برای شاگرد</button>{publishBlocker&&<span id="pe-publish-hint" className="pe-publish-hint">{publishBlocker}</span>}</div></div>
    :<span className="pill green"><FitIcon name="shield" size={13}/> منتشرشده و قفل</span>}
  </div>

  {!editable&&<p className="info">این نسخه منتشر شده و برای حفظ سابقه قفل است. برای اصلاح برنامه، از صفحه شاگرد یک کپی جدید بساز.</p>}

  <div id="pe-panel" className="pe-panel" role="tabpanel" aria-labelledby={`pe-tab-${tab}`}>
  {tab==='food'&&<NutritionBuilder draft={draft} libraryFoods={libraryFoods} meal={meal} onMeal={setMeal} view={view('food')}/>}

  {tab==='exercise'&&<WorkoutBuilder draft={draft} libraryExercises={libraryExercises} openWorkoutDay={openWorkoutDay} onOpenDay={setOpenWorkoutDay} shownDays={shownDays} onShownDays={setShownDays}
   onSave={save} onError={m=>{setMessage('');setError(m);}} view={view('exercise')}/>}

  {tab==='preview'&&<div className="pe-stack">
   {draft.count>0&&<p className="info">این پیش‌نمایش شامل {fa(draft.count)} تغییر ذخیره‌نشده است؛ شاگرد فقط نسخه ذخیره و منتشرشده را می‌بیند.</p>}
   <div className="sa-two-col pe-preview">
   <section className="sa-card"><h2>برنامه غذایی</h2>{MEALS.filter(m=>liveMeals.some(x=>x.form.meal_type===m.key)).map(m=><div key={m.key} className="pe-preview-group"><h3>{m.icon} {m.title} <small>{fa(liveMeals.filter(x=>x.form.meal_type===m.key).length)} گزینه</small></h3>{liveMeals.filter(x=>x.form.meal_type===m.key).map(x=><div className="preview-line" key={x.id}><b>{x.form.name}</b><span>{x.form.portion}</span></div>)}</div>)}{!liveMeals.length&&<p className="sa-muted-small">هنوز گزینه غذایی ثبت نشده.</p>}</section>
   <section className="sa-card"><h2>برنامه تمرینی</h2>{DAYS.map((d,i)=>liveWorkouts.some(w=>w.form.day_index===i)&&<div className="pe-preview-group" key={d}><h3>{dayLabel(i)}</h3>{liveWorkouts.filter(w=>w.form.day_index===i).sort(byStudentOrder).map(w=><div className="preview-line" key={w.id}><b>{w.form.name_fa}</b><span><bdi>{w.form.sets?`${w.form.sets} × `:''}{w.form.reps}</bdi></span></div>)}</div>)}{!liveWorkouts.length&&<p className="sa-muted-small">هنوز حرکتی ثبت نشده.</p>}</section>
   </div>
  </div>}

  {tab==='details'&&<div className="pe-stack">
   <section className="sa-card program-period-card"><div><h2>دوره برنامه</h2><p className="sa-muted-small">شاگرد بازه برنامه و زمان تمدید رو در خانه می‌بینه.</p></div>{editable?<div className="pe-day-info"><label className="sa-field">شروع<input type="date" dir="ltr" value={period.starts_on} onChange={e=>setPeriod(p=>({...p,starts_on:e.target.value}))}/></label><label className="sa-field">پایان<input type="date" dir="ltr" value={period.ends_on} min={period.starts_on||undefined} onChange={e=>setPeriod(p=>({...p,ends_on:e.target.value}))}/></label><button className="secondary" disabled={loading||(period.starts_on===(startsOn??'')&&period.ends_on===(endsOn??''))} onClick={savePeriod}>ذخیره دوره</button></div>:<b>{startsOn||endsOn?`${startsOn??'—'} تا ${endsOn??'—'}`:'دوره‌ای تعیین نشده'}</b>}</section>
   <section className="sa-card"><div className="sa-row-between"><h2>نکات کلی مربی</h2><span className="sa-muted-small">در صفحه تمرین‌های شاگرد نمایش داده می‌شود</span></div>{editable?<div className="pe-form"><textarea rows={7} maxLength={8000} value={notes} onChange={e=>setNotes(e.target.value)} placeholder="انگیزه، نکات اجرا، تمرینات تکمیلی، مکمل‌ها…" aria-label="نکات کلی مربی"/><div className="sa-form-actions">{notes!==coachNotes&&<span className="sa-muted-small">تغییرات ذخیره نشده</span>}<button className="secondary" disabled={loading||notes===coachNotes} onClick={saveNotes}>ذخیره نکات</button></div></div>:<p className="preserve-lines">{coachNotes||'نکته‌ای ثبت نشده.'}</p>}</section>
   {sourceDate&&<p className="sa-privacy"><FitIcon name="book" size={15}/> واردشده از سند منبع به تاریخ {sourceDate}. تغییر مقدارها در این برنامه روی کتابخانه مشترک اثری ندارد.</p>}
  </div>}
  </div>
  <Toast error={error} message={message} onDismiss={dismiss}/>
 </div></MascotContext.Provider>;
}
