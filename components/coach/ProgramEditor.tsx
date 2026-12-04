'use client';
import { useCallback, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/browser';
import { CatalogPicker } from '@/components/coach/CatalogPicker';
import { ExerciseRow, FoodRow } from '@/components/coach/editor/rows';
import { FitIcon } from '@/components/ui/FitIcon';
import { Toast } from '@/components/ui/Toast';
import {
 MEALS, DAYS, EXERCISE_CATEGORIES,
 type MealOption, type WorkoutExercise, type WorkoutDay, type LibraryFood, type LibraryExercise,
 validHttpUrl
} from '@/lib/catalog';

type FoodDraft = {meal_type:string;name:string;portion:string;instructions:string;recipe_url:string;instagram_url:string;max_per_week:string;image_url:string;ingredients:string;recipe_steps:string};
type ExerciseDraft = {day_index:number;name_fa:string;name_en:string;sets:number;reps:string;instructions:string;video_url:string;category:string;rest_seconds:string};
type Tab = 'food'|'exercise'|'preview'|'details';
const emptyFood:FoodDraft={meal_type:'breakfast',name:'',portion:'',instructions:'',recipe_url:'',instagram_url:'',max_per_week:'',image_url:'',ingredients:'',recipe_steps:''};
const emptyExercise:ExerciseDraft={day_index:0,name_fa:'',name_en:'',sets:3,reps:'12',instructions:'',video_url:'',category:'main',rest_seconds:''};
const fa=(n:number)=>n.toLocaleString('fa-IR');
const hasFoodExtras=(f:FoodDraft)=>Boolean(f.ingredients||f.recipe_steps||f.image_url||f.max_per_week||f.recipe_url||f.instagram_url);

export function ProgramEditor({programId,studentId,status,initialMeals,initialWorkouts,initialDays=[],startsOn=null,endsOn=null,coachNotes='',sourceDate=null,libraryFoods,libraryExercises}:{
 programId:string;studentId:string;status:string;initialMeals:MealOption[];initialWorkouts:WorkoutExercise[];initialDays?:WorkoutDay[];startsOn?:string|null;endsOn?:string|null;coachNotes?:string;sourceDate?:string|null;
 libraryFoods:LibraryFood[];libraryExercises:LibraryExercise[];
}) {
 const router=useRouter(); const editable=status==='draft';
 const [tab,setTab]=useState<Tab>('food');
 const [mealFilter,setMealFilter]=useState<string>(()=>MEALS.find(m=>initialMeals.some(x=>x.meal_type===m.key))?.key??'breakfast'); const [day,setDay]=useState(0);
 const [openWorkoutDay,setOpenWorkoutDay]=useState<number|null>(null);
 const [food,setFood]=useState<FoodDraft>(emptyFood); const [exercise,setExercise]=useState<ExerciseDraft>(emptyExercise);
 const [editFood,setEditFood]=useState<string|null>(null); const [editExercise,setEditExercise]=useState<string|null>(null);
 const [foodExtras,setFoodExtras]=useState(false);
 const [saveToLibrary,setSaveToLibrary]=useState(false); const [catalogSelection,setCatalogSelection]=useState<'food'|'exercise'|null>(null); const [loading,setLoading]=useState(false);
 const [error,setError]=useState(''); const [message,setMessage]=useState('');
 const [dayInfo,setDayInfo]=useState({title:'',description:''}); const [period,setPeriod]=useState({starts_on:startsOn??'',ends_on:endsOn??''});
 const [notes,setNotes]=useState(coachNotes);
 const [extraDays,setExtraDays]=useState(0);
 const foodFormRef=useRef<HTMLDivElement>(null),exerciseFormRef=useRef<HTMLDivElement>(null);
 const pendingReview=initialMeals.filter(m=>m.review_status==='needs_review');
 const dayLabel=(i:number)=>initialDays.find(d=>d.day_index===i)?.title||`روز تمرینی ${fa(i+1)}`;
 const resetNotice=()=>{setError('');setMessage('');};
 const dismiss=useCallback(()=>{setError('');setMessage('');},[]);
 const foodInTab=useMemo(()=>initialMeals.filter(x=>x.meal_type===mealFilter),[initialMeals,mealFilter]);
 // Confirmed reorders apply immediately; the server refresh then returns the same values.
 const [orderPatch,setOrderPatch]=useState<Record<string,number>>({});
 const orderOf=useCallback((w:WorkoutExercise)=>orderPatch[w.id]??w.sort_order,[orderPatch]);
 const exerciseInTab=useMemo(()=>initialWorkouts.filter(x=>x.day_index===day).sort((a,b)=>orderOf(a)-orderOf(b)),[initialWorkouts,day,orderOf]);
 const usedDays=new Set(initialWorkouts.map(x=>x.day_index)).size;
 const visibleWorkoutDays=Array.from({length:Math.min(DAYS.length,Math.max(1,...initialWorkouts.map(x=>x.day_index+2))+extraDays)},(_,i)=>i);
 const canPublish=initialMeals.length>0&&initialWorkouts.length>0;
 const dirtyFood=Boolean(food.name.trim()||food.portion.trim());

 function reveal(ref:React.RefObject<HTMLDivElement|null>){requestAnimationFrame(()=>{ref.current?.scrollIntoView({behavior:'smooth',block:'start'});ref.current?.querySelector<HTMLInputElement>('input[data-autofocus]')?.focus({preventScroll:true});});}
 function switchTab(next:Tab){setTab(next);setSaveToLibrary(false);setCatalogSelection(null);}
 function editMealRow(row:MealOption){setTab('food');setEditFood(row.id);setMealFilter(row.meal_type);const draft={meal_type:row.meal_type,name:row.name,portion:row.portion,instructions:row.instructions,recipe_url:row.recipe_url??'',instagram_url:row.instagram_url??'',max_per_week:row.max_per_week?.toString()??'',image_url:row.image_url??'',ingredients:row.ingredients??'',recipe_steps:row.recipe_steps??''};setFood(draft);setFoodExtras(hasFoodExtras(draft));resetNotice();reveal(foodFormRef);}
 function editExerciseRow(row:WorkoutExercise){setTab('exercise');setOpenWorkoutDay(row.day_index);setEditExercise(row.id);setDay(row.day_index);setExercise({day_index:row.day_index,name_fa:row.name_fa,name_en:row.name_en,sets:row.sets??0,reps:row.reps,instructions:row.instructions,video_url:row.video_url??'',category:row.category??'main',rest_seconds:row.rest_seconds?.toString()??''});resetNotice();reveal(exerciseFormRef);}
 function cancelEditFood(){setEditFood(null);setFood({...emptyFood,meal_type:mealFilter});setFoodExtras(false);}
 function cancelEditExercise(){setEditExercise(null);setExercise({...emptyExercise,day_index:day});}
 function openDay(index:number){
  if(index<0||index>=DAYS.length)return;
  if(editExercise&&!window.confirm('ویرایش ذخیره‌نشده این حرکت کنار گذاشته شود؟'))return;
  setOpenWorkoutDay(index);setDay(index);setEditExercise(null);setCatalogSelection(null);
  const info=initialDays.find(d=>d.day_index===index);setDayInfo({title:info?.title??'',description:info?.description??''});
  setExercise({...emptyExercise,day_index:index});setSaveToLibrary(false);resetNotice();
 }
 function addDay(){const next=visibleWorkoutDays.length;if(next>=DAYS.length)return;setExtraDays(n=>n+1);openDay(next);}
 function finishDay(next:boolean){
  if(editExercise&&!window.confirm('ویرایش ذخیره‌نشده این حرکت کنار گذاشته شود؟'))return;
  if(next&&exerciseInTab.length===0){setError('برای رفتن به روز بعد، حداقل یک حرکت به این روز اضافه کن.');return;}
  setEditExercise(null);setCatalogSelection(null);setSaveToLibrary(false);
  setExercise({...emptyExercise,day_index:next?Math.min(day+1,DAYS.length-1):day});
  resetNotice();
  if(next&&day<DAYS.length-1){const info=initialDays.find(d=>d.day_index===day+1);setDayInfo({title:info?.title??'',description:info?.description??''});setDay(day+1);setOpenWorkoutDay(day+1);if(day+1>=visibleWorkoutDays.length)setExtraDays(n=>n+1);setMessage(`روز ${fa(day+1)} بسته شد. حالا حرکات روز ${fa(day+2)} را انتخاب کن.`);window.scrollTo({top:0,behavior:'smooth'});}
  else {setOpenWorkoutDay(null);setMessage(`روز ${fa(day+1)} بسته شد. حرکات ذخیره شده‌اند و هر زمان می‌توانی دوباره ویرایششان کنی.`);}
 }
 async function submitFood(){
  resetNotice();if(!food.name.trim()||!food.portion.trim()){setError('نام غذا و مقدار مجاز الزامی هستند.');return;}
  if((food.recipe_url&&!validHttpUrl(food.recipe_url))||(food.instagram_url&&!validHttpUrl(food.instagram_url))||(food.image_url&&!validHttpUrl(food.image_url))){setFoodExtras(true);setError('لینک‌ها باید با https:// شروع شوند.');return;}
  const cap=food.max_per_week.trim()?Number(food.max_per_week):null;
  if(cap!==null&&(!Number.isInteger(cap)||cap<1||cap>7)){setFoodExtras(true);setError('حداکثر تعداد در هفته باید بین ۱ تا ۷ باشد.');return;}
  setLoading(true);const db=createClient();const payload={program_id:programId,meal_type:food.meal_type,name:food.name.trim(),portion:food.portion.trim(),instructions:food.instructions.trim(),recipe_url:validHttpUrl(food.recipe_url),instagram_url:validHttpUrl(food.instagram_url),max_per_week:cap,image_url:validHttpUrl(food.image_url),ingredients:food.ingredients.trim(),recipe_steps:food.recipe_steps.trim()};
  const {error:err}=editFood?await db.from('meal_options').update({meal_type:payload.meal_type,name:payload.name,portion:payload.portion,instructions:payload.instructions,recipe_url:payload.recipe_url,instagram_url:payload.instagram_url,max_per_week:payload.max_per_week,image_url:payload.image_url,ingredients:payload.ingredients,recipe_steps:payload.recipe_steps}).eq('id',editFood).eq('program_id',programId):await db.from('meal_options').insert(payload);
  if(err){setError('ذخیره غذا انجام نشد: '+err.message);}else{
   let libraryNote='';
   if(saveToLibrary&&!editFood){const {error:libErr}=await db.from('coach_food_library').insert({coach_id:(await db.auth.getUser()).data.user?.id,name:payload.name,portion:payload.portion,instructions:payload.instructions,recipe_url:payload.recipe_url,instagram_url:payload.instagram_url});libraryNote=libErr?' (ذخیره در کتابخانه انجام نشد)':' و در کتابخانه ذخیره شد';}
   setMessage((editFood?'غذا ویرایش شد':`«${payload.name}» به ${MEALS.find(m=>m.key===payload.meal_type)?.title??'وعده'} اضافه شد`)+libraryNote+'.');setMealFilter(payload.meal_type);cancelEditFood();setSaveToLibrary(false);setCatalogSelection(null);router.refresh();
  }setLoading(false);
 }
 async function submitExercise(){
  resetNotice();if(openWorkoutDay===null){setError('ابتدا روز تمرینی را انتخاب کن.');return;}if(!exercise.name_fa.trim()||!exercise.reps.trim()||exercise.sets<0||exercise.sets>20){setError('نام حرکت و تکرار/مدت الزامی‌اند؛ تعداد ست بین ۰ (بدون ست، مثل تردمیل) تا ۲۰.');return;}
  if(exercise.video_url&&!validHttpUrl(exercise.video_url)){setError('لینک ویدیو باید https:// باشد.');return;}
  const rest=exercise.rest_seconds.trim()?Number(exercise.rest_seconds):null;
  if(rest!==null&&(!Number.isInteger(rest)||rest<0||rest>900)){setError('استراحت باید بین ۰ تا ۹۰۰ ثانیه باشد.');return;}
  setLoading(true);const db=createClient();const payload={program_id:programId,day_index:openWorkoutDay??exercise.day_index,name_fa:exercise.name_fa.trim(),name_en:exercise.name_en.trim(),sets:exercise.sets||null,reps:exercise.reps.trim(),instructions:exercise.instructions.trim(),video_url:validHttpUrl(exercise.video_url),category:exercise.category,rest_seconds:rest,sort_order:editExercise?(()=>{const w=initialWorkouts.find(x=>x.id===editExercise);return w?orderOf(w):0;})():Math.max(0,...initialWorkouts.filter(x=>x.day_index===(openWorkoutDay??exercise.day_index)).map(orderOf))+1};
  const {error:err}=editExercise?await db.from('workout_exercises').update({day_index:payload.day_index,name_fa:payload.name_fa,name_en:payload.name_en,sets:payload.sets,reps:payload.reps,instructions:payload.instructions,video_url:payload.video_url,category:payload.category,rest_seconds:payload.rest_seconds,sort_order:payload.sort_order}).eq('id',editExercise).eq('program_id',programId):await db.from('workout_exercises').insert(payload);
  if(err){setError('ذخیره حرکت انجام نشد: '+err.message);}else{
   let libraryNote='';
   if(saveToLibrary&&!editExercise){const {error:libErr}=await db.from('coach_exercise_library').insert({coach_id:(await db.auth.getUser()).data.user?.id,name_fa:payload.name_fa,name_en:payload.name_en,instructions:payload.instructions,video_url:payload.video_url,category:payload.category});libraryNote=libErr?' (ذخیره در کتابخانه انجام نشد)':' و در کتابخانه ذخیره شد';}
   setMessage((editExercise?'حرکت ویرایش شد':`«${payload.name_fa}» به روز ${fa(payload.day_index+1)} اضافه شد`)+libraryNote+'.');cancelEditExercise();setSaveToLibrary(false);setCatalogSelection(null);router.refresh();
  }setLoading(false);
 }
 async function remove(table:'meal_options'|'workout_exercises',id:string,name:string){
  if(!window.confirm(`«${name}» از این پیش‌نویس حذف شود؟`))return;
  resetNotice();setLoading(true);const {error:err}=await createClient().from(table).delete().eq('id',id).eq('program_id',programId);
  if(err)setError('حذف انجام نشد: '+err.message);else {if(id===editFood)cancelEditFood();if(id===editExercise)cancelEditExercise();setMessage(`«${name}» حذف شد.`);router.refresh();}setLoading(false);
 }
 /** Rewrites sort_order for the open day so the moved exercise swaps with its neighbour. */
 async function moveExercise(index:number,dir:-1|1){
  const target=index+dir;if(target<0||target>=exerciseInTab.length)return;
  const ordered=[...exerciseInTab];[ordered[index],ordered[target]]=[ordered[target],ordered[index]];
  resetNotice();setLoading(true);const db=createClient();
  const changes=ordered.map((w,i)=>({id:w.id,sort_order:i+1})).filter(c=>{const w=initialWorkouts.find(x=>x.id===c.id);return !w||orderOf(w)!==c.sort_order;});
  const results=await Promise.all(changes.map(c=>db.from('workout_exercises').update({sort_order:c.sort_order}).eq('id',c.id).eq('program_id',programId)));
  const failed=results.find(r=>r.error);
  if(failed?.error)setError('تغییر ترتیب انجام نشد: '+failed.error.message);else{setOrderPatch(p=>({...p,...Object.fromEntries(changes.map(c=>[c.id,c.sort_order]))}));setMessage('ترتیب حرکات ذخیره شد.');}
  router.refresh();setLoading(false);
 }
 async function saveDayInfo(){
  resetNotice();if(dayInfo.title.length>80||dayInfo.description.length>600){setError('عنوان حداکثر ۸۰ و توضیح حداکثر ۶۰۰ کاراکتر.');return;}
  setLoading(true);const {error:err}=await createClient().rpc('set_workout_day_details',{p_program_id:programId,p_day_index:day,p_title:dayInfo.title.trim(),p_description:dayInfo.description.trim()});
  if(err)setError('ذخیره عنوان روز انجام نشد: '+err.message);else{setMessage(`عنوان روز ${fa(day+1)} ذخیره شد.`);router.refresh();}setLoading(false);
 }
 async function savePeriod(){
  resetNotice();if(period.starts_on&&period.ends_on&&period.ends_on<period.starts_on){setError('تاریخ پایان باید بعد از تاریخ شروع باشد.');return;}
  setLoading(true);const {error:err}=await createClient().from('programs').update({starts_on:period.starts_on||null,ends_on:period.ends_on||null}).eq('id',programId);
  if(err)setError('ذخیره دوره انجام نشد: '+err.message);else{setMessage('دوره برنامه ذخیره شد.');router.refresh();}setLoading(false);
 }
 async function approveFoods(ids:string[]){
  if(!ids.length)return;
  if(ids.length>1&&!window.confirm(`${fa(ids.length)} گزینه غذایی به‌عنوان «بررسی و تأییدشده» علامت بخورد؟ فقط وقتی تأیید کن که همه را با منبع اصلی مقایسه کرده‌ای.`))return;
  resetNotice();setLoading(true);const {error:err}=await createClient().from('meal_options').update({review_status:'approved'}).in('id',ids).eq('program_id',programId);
  if(err)setError('تأیید انجام نشد: '+err.message);else{setMessage(ids.length>1?'همه گزینه‌ها تأیید شدند.':'گزینه تأیید شد.');router.refresh();}setLoading(false);
 }
 async function saveNotes(){
  resetNotice();setLoading(true);const {error:err}=await createClient().from('programs').update({coach_notes:notes}).eq('id',programId);
  if(err)setError('ذخیره نکات انجام نشد: '+err.message);else{setMessage('نکات برنامه ذخیره شد.');router.refresh();}setLoading(false);
 }
 async function publish(){
  if(!window.confirm('این نسخه پس از انتشار برای شاگرد نمایش داده می‌شود و قفل می‌شود. منتشر شود؟'))return;
  resetNotice();setLoading(true);const {error:err}=await createClient().rpc('publish_program',{p_program_id:programId});
  if(err){setError(/Review pending/.test(err.message)?`${fa(pendingReview.length)} گزینه غذایی هنوز «نیازمند بازبینی» است. قبل از انتشار، آن‌ها را با منبع مقایسه و تأیید کن.`:'انتشار انجام نشد: '+err.message);setLoading(false);}
  else{router.push(`/coach/students/${studentId}`);router.refresh();}
 }

 const publishBlocker=!canPublish?'برای انتشار حداقل یک گزینه غذایی و یک حرکت لازم است.':pendingReview.length?`${fa(pendingReview.length)} گزینه غذایی هنوز نیازمند بازبینی است.`:'';
 /** Arrow keys move between tabs (RTL: ArrowLeft goes to the next tab). */
 function onTabKey(e:React.KeyboardEvent){
  const order=tabs.map(t=>t[0]),i=order.indexOf(tab);
  const next=e.key==='ArrowLeft'?order[(i+1)%order.length]:e.key==='ArrowRight'?order[(i-1+order.length)%order.length]:e.key==='Home'?order[0]:e.key==='End'?order[order.length-1]:null;
  if(!next)return;e.preventDefault();switchTab(next);document.getElementById(`pe-tab-${next}`)?.focus();
 }
 const tabs:[Tab,string,string][]= [['food','برنامه غذایی',fa(initialMeals.length)],['exercise','برنامه تمرینی',fa(initialWorkouts.length)],['preview','پیش‌نمایش شاگرد',''],['details','دوره و نکات','']];

 return <div className="pe">
  <div className="pe-toolbar">
   <div className="pe-tabs" role="tablist" aria-label="بخش‌های برنامه‌ساز" onKeyDown={onTabKey}>{tabs.map(([key,label,count])=><button key={key} id={`pe-tab-${key}`} role="tab" type="button" tabIndex={tab===key?0:-1} aria-selected={tab===key} aria-controls="pe-panel" className={tab===key?'active':''} onClick={()=>switchTab(key)}>{label}{count&&<span className="pe-tab-count">{count}</span>}</button>)}</div>
   {editable?<div className="pe-publish"><button type="button" disabled={loading||Boolean(publishBlocker)} onClick={publish} aria-describedby={publishBlocker?'pe-publish-hint':undefined}><FitIcon name="check" size={16}/> انتشار برای شاگرد</button>{publishBlocker&&<span id="pe-publish-hint" className="pe-publish-hint">{publishBlocker}</span>}</div>
    :<span className="pill green"><FitIcon name="shield" size={13}/> منتشرشده و قفل</span>}
  </div>

  {!editable&&<p className="info">این نسخه منتشر شده و برای حفظ سابقه قفل است. برای اصلاح برنامه، از صفحه شاگرد یک کپی جدید بساز.</p>}
  {pendingReview.length>0&&tab==='food'&&<div className="review-summary sa-card"><div><b><FitIcon name="alert" size={16}/> {fa(pendingReview.length)} گزینه غذایی نیازمند بازبینی</b><p className="sa-muted-small">این مقادیر از تصویر منبع بازنویسی شده‌اند. هر کدام را با منبع مقایسه، در صورت نیاز ویرایش و سپس تأیید کن. تا وقتی موردی تأییدنشده باشد، برنامه منتشر نمی‌شود.</p></div>{editable&&<button className="secondary" disabled={loading} onClick={()=>approveFoods(pendingReview.map(m=>m.id))}>تأیید همه پس از مقایسه</button>}</div>}

  <div id="pe-panel" role="tabpanel" aria-labelledby={`pe-tab-${tab}`}>
  {tab==='food'&&<div className="pe-columns">
   <section className="sa-card pe-list-card" aria-labelledby="food-list-title">
    <div className="sa-row-between"><h2 id="food-list-title">گزینه‌های مجاز هر وعده</h2><span className="sa-muted-small">شاگرد از بین گزینه‌های هر وعده یکی رو انتخاب می‌کنه.</span></div>
    <div className="pe-chips" role="group" aria-label="انتخاب وعده">{MEALS.map(m=>{const n=initialMeals.filter(x=>x.meal_type===m.key).length;return <button key={m.key} type="button" aria-pressed={mealFilter===m.key} className={mealFilter===m.key?'chip active':'chip'} onClick={()=>{setMealFilter(m.key);if(!editFood)setFood(f=>({...f,meal_type:m.key}));}}>{m.title}{n>0&&<span className="cp-count">{fa(n)}</span>}</button>;})}</div>
    <div className="pe-rows">{foodInTab.map(option=><FoodRow key={option.id} option={option} editable={editable} busy={loading} active={editFood===option.id} onEdit={()=>editMealRow(option)} onRemove={()=>remove('meal_options',option.id,option.name)} onApprove={()=>approveFoods([option.id])}/>)}
     {!foodInTab.length&&<div className="cp-empty small">برای {MEALS.find(m=>m.key===mealFilter)?.title} هنوز گزینه‌ای ثبت نشده.{editable&&' از کتابخانه کنار انتخاب کن یا غذای اختصاصی بنویس.'}</div>}</div>
   </section>
   {editable?<section className="sa-card pe-form-card" ref={foodFormRef} aria-labelledby="food-form-title">
    <div className="sa-row-between"><h2 id="food-form-title">{editFood?'ویرایش گزینه غذایی':'افزودن گزینه غذایی'}</h2>{editFood&&<span className="sa-tag peach">در حال ویرایش</span>}</div>
    {!editFood&&<CatalogPicker mode="food" owned={libraryFoods} onPick={f=>{const targetMeal=MEALS.some(m=>m.key===f.meal_type)?f.meal_type!:mealFilter;setMealFilter(targetMeal);setFood(p=>({...p,...f,meal_type:targetMeal,recipe_url:f.recipe_url??'',instagram_url:f.instagram_url??'',max_per_week:''}));setSaveToLibrary(false);setCatalogSelection('food');reveal(foodFormRef);}}/>}
    {catalogSelection==='food'&&<p className="pe-picked"><FitIcon name="check" size={15}/> «{food.name}» انتخاب شد؛ مقدار را برای این شاگرد بررسی کن و «افزودن» را بزن.</p>}
    <div className="pe-form">
     <div className="pe-form-row"><label className="sa-field">وعده<select value={food.meal_type} onChange={e=>setFood(x=>({...x,meal_type:e.target.value}))}>{MEALS.map(m=><option key={m.key} value={m.key}>{m.title}</option>)}</select></label>
      <label className="sa-field grow"><span>نام غذا<span className="pe-required" aria-hidden="true"> *</span></span><input required data-autofocus value={food.name} onChange={e=>setFood(f=>({...f,name:e.target.value}))} placeholder="مرغ گریل و برنج"/></label></div>
     <label className="sa-field"><span>مقدار تأییدشده<span className="pe-required" aria-hidden="true"> *</span></span><input required value={food.portion} onChange={e=>setFood(f=>({...f,portion:e.target.value}))} placeholder="۱۵۰ گرم مرغ + ۱۲۰ گرم برنج پخته"/></label>
     <label className="sa-field">توضیح مربی<textarea rows={2} value={food.instructions} onChange={e=>setFood(f=>({...f,instructions:e.target.value}))} placeholder="نکات مصرف، جایگزین مجاز یا توضیح اختصاصی"/></label>
     <details className="pe-extras" open={foodExtras} onToggle={e=>setFoodExtras((e.target as HTMLDetailsElement).open)}>
      <summary>دستور پخت، لینک‌ها و محدودیت هفتگی <span className="sa-muted-small">(اختیاری)</span></summary>
      <div className="pe-form">
       <label className="sa-field">حداکثر دفعات مصرف در هفته<input type="number" inputMode="numeric" min={1} max={7} placeholder="بدون محدودیت" value={food.max_per_week} onChange={e=>setFood(f=>({...f,max_per_week:e.target.value}))}/></label>
       <label className="sa-field">مواد لازم (هر مورد در یک خط)<textarea rows={3} value={food.ingredients} onChange={e=>setFood(f=>({...f,ingredients:e.target.value}))} placeholder={"۱۵۰ گرم سینه مرغ\n۱۲۰ گرم برنج پخته"}/></label>
       <label className="sa-field">طرز تهیه (هر مرحله در یک خط)<textarea rows={3} value={food.recipe_steps} onChange={e=>setFood(f=>({...f,recipe_steps:e.target.value}))} placeholder={"مرغ را با ادویه مزه‌دار کن\nروی گریل ۱۲ دقیقه بپز"}/></label>
       <label className="sa-field">لینک تصویر غذا<input dir="ltr" inputMode="url" value={food.image_url} onChange={e=>setFood(f=>({...f,image_url:e.target.value}))} placeholder="https://..."/></label>
       <label className="sa-field">لینک دستور پخت<input dir="ltr" inputMode="url" value={food.recipe_url} onChange={e=>setFood(f=>({...f,recipe_url:e.target.value}))} placeholder="https://..."/></label>
       <label className="sa-field">لینک اینستاگرام مربی<input dir="ltr" inputMode="url" value={food.instagram_url} onChange={e=>setFood(f=>({...f,instagram_url:e.target.value}))} placeholder="https://www.instagram.com/reel/..."/></label>
      </div>
     </details>
     {!editFood&&<label className="check-row pe-check"><input type="checkbox" checked={saveToLibrary} onChange={e=>setSaveToLibrary(e.target.checked)}/>این غذا را برای برنامه‌های بعدی در کتابخانه من هم ذخیره کن</label>}
     <div className="sa-form-actions">{(editFood||dirtyFood)&&<button type="button" className="secondary" onClick={cancelEditFood}>{editFood?'انصراف':'پاک کردن فرم'}</button>}<button type="button" disabled={loading} onClick={submitFood}>{loading?'در حال ذخیره...':editFood?'ذخیره تغییرات':'افزودن به '+(MEALS.find(m=>m.key===food.meal_type)?.title??'وعده')}</button></div>
    </div>
   </section>:null}
  </div>}

  {tab==='exercise'&&<div className="pe-stack">
   <section className="sa-card workout-day-overview" aria-labelledby="days-title">
    <div className="sa-row-between"><div><h2 id="days-title">روزهای تمرینی</h2><p className="sa-muted-small">یک روز را باز کن، حرکاتش را اضافه و مرتب کن، بعد روز را ببند و سراغ روز بعد برو. هر حرکت همان لحظه ذخیره می‌شود.</p></div><span className="pill">{fa(usedDays)} روز دارای تمرین</span></div>
    <div className="workout-day-grid">{visibleWorkoutDays.map(i=>{
      const count=initialWorkouts.filter(w=>w.day_index===i).length;
      const selected=openWorkoutDay===i;
      return <button key={i} type="button" className={`workout-day-tile ${selected?'selected':''}`} aria-pressed={selected} onClick={()=>openDay(i)}>
        <span className="workout-day-number">{fa(i+1)}</span><span className="workout-day-description"><b>{dayLabel(i)}</b><small>{count?`${fa(count)} حرکت`:'بدون حرکت'}</small></span><span className="workout-day-chevron">{selected?'باز است':count?'ویرایش':'شروع'}</span>
      </button>;
    })}{editable&&visibleWorkoutDays.length<DAYS.length&&<button type="button" className="workout-day-tile add" onClick={addDay}><span className="workout-day-number"><FitIcon name="plus" size={18}/></span><span className="workout-day-description"><b>افزودن روز</b><small>روز {fa(visibleWorkoutDays.length+1)}</small></span></button>}</div>
   </section>
   {openWorkoutDay===null?<div className="sa-empty"><span className="sa-empty-icon" aria-hidden="true"><FitIcon name="dumbbell" size={26}/></span><h2>ابتدا یکی از روزها را انتخاب کن</h2><p className="sa-empty-text">برای هر روز چند حرکت با ست و تکرار مستقل ثبت می‌کنی. بستن روز چیزی را پاک نمی‌کند.</p><div className="sa-empty-action"><button onClick={()=>openDay(visibleWorkoutDays[0])}>باز کردن {dayLabel(visibleWorkoutDays[0])}</button></div></div>:
   <>
    <section className="sa-card workout-day-header" aria-labelledby="day-title">
     <div className="pe-day-head"><span className="workout-day-number">{fa(day+1)}</span><div><span className="sa-eyebrow">روز باز</span><h2 id="day-title">{dayLabel(day)}</h2><p className="sa-muted-small">{fa(exerciseInTab.length)} حرکت · {fa(exerciseInTab.reduce((n,w)=>n+(w.sets??0),0))} ست</p></div></div>
     <div className="row"><button className="secondary" type="button" onClick={()=>finishDay(false)}>بستن روز</button>{day<DAYS.length-1&&<button type="button" onClick={()=>finishDay(true)}>بستن و شروع روز {fa(day+2)} ←</button>}</div>
     {editable?<div className="pe-day-info"><label className="sa-field">عنوان روز<input maxLength={80} value={dayInfo.title} onChange={e=>setDayInfo(d=>({...d,title:e.target.value}))} placeholder={`مثلاً پایین‌تنه`}/></label><label className="sa-field grow">توضیح کوتاه برای شاگرد<input maxLength={600} value={dayInfo.description} onChange={e=>setDayInfo(d=>({...d,description:e.target.value}))} placeholder="تمرکز، شدت یا نکته کلی جلسه"/></label><button className="secondary" disabled={loading||(dayInfo.title===(initialDays.find(d=>d.day_index===day)?.title??'')&&dayInfo.description===(initialDays.find(d=>d.day_index===day)?.description??''))} onClick={saveDayInfo}>ذخیره عنوان</button></div>
      :initialDays.find(d=>d.day_index===day)?.description&&<p className="sa-muted-small">{initialDays.find(d=>d.day_index===day)?.description}</p>}
    </section>
    <div className="pe-columns">
     <section className="sa-card pe-list-card" aria-labelledby="day-list-title"><div className="sa-row-between"><h2 id="day-list-title">حرکات به ترتیب اجرا</h2>{editable&&exerciseInTab.length>1&&<span className="sa-muted-small">با ▲ ▼ ترتیب را تغییر بده.</span>}</div>
      <div className="pe-rows">{exerciseInTab.map((w,i)=><ExerciseRow key={w.id} exercise={w} index={i} count={exerciseInTab.length} editable={editable} busy={loading} active={editExercise===w.id} onEdit={()=>editExerciseRow(w)} onRemove={()=>remove('workout_exercises',w.id,w.name_fa)} onMove={dir=>moveExercise(i,dir)}/>)}
       {!exerciseInTab.length&&<div className="cp-empty small">هنوز حرکتی برای این روز ثبت نشده.{editable&&' از کتابخانه انتخاب کن.'}</div>}</div>
     </section>
     {editable?<section className="sa-card pe-form-card" ref={exerciseFormRef} aria-labelledby="exercise-form-title">
      <div className="sa-row-between"><h2 id="exercise-form-title">{editExercise?'ویرایش حرکت':`افزودن حرکت به روز ${fa(day+1)}`}</h2>{editExercise&&<span className="sa-tag peach">در حال ویرایش</span>}</div>
      {!editExercise&&<CatalogPicker mode="exercise" owned={libraryExercises} onPick={w=>{setExercise(x=>({...x,...w,day_index:day,video_url:w.video_url??'',rest_seconds:w.rest_seconds?.toString()??''}));setSaveToLibrary(false);setCatalogSelection('exercise');reveal(exerciseFormRef);}}/>}
      {catalogSelection==='exercise'&&<p className="pe-picked"><FitIcon name="check" size={15}/> «{exercise.name_fa}» انتخاب شد؛ ست، تکرار و استراحت را تنظیم کن.</p>}
      <div className="pe-form">
       <div className="pe-form-row"><label className="sa-field grow"><span>نام فارسی<span className="pe-required" aria-hidden="true"> *</span></span><input required data-autofocus value={exercise.name_fa} onChange={e=>setExercise(x=>({...x,name_fa:e.target.value}))} placeholder="پرس پا"/></label><label className="sa-field grow">نام انگلیسی<input dir="ltr" lang="en" value={exercise.name_en} onChange={e=>setExercise(x=>({...x,name_en:e.target.value}))} placeholder="Leg Press"/></label></div>
       <div className="pe-form-row dose"><label className="sa-field">ست<input type="number" inputMode="numeric" min={0} max={20} value={exercise.sets} onChange={e=>setExercise(x=>({...x,sets:Number(e.target.value)}))}/></label><label className="sa-field">تکرار / زمان<input value={exercise.reps} onChange={e=>setExercise(x=>({...x,reps:e.target.value}))} placeholder="۱۲ یا ۴۵ ثانیه"/></label><label className="sa-field">استراحت (ثانیه)<input type="number" inputMode="numeric" min={0} max={900} placeholder="—" value={exercise.rest_seconds} onChange={e=>setExercise(x=>({...x,rest_seconds:e.target.value}))}/></label></div>
       <label className="sa-field">بخش تمرین<select value={exercise.category} onChange={e=>setExercise(x=>({...x,category:e.target.value}))}>{EXERCISE_CATEGORIES.map(c=><option key={c.key} value={c.key}>{c.title}</option>)}</select></label>
       <label className="sa-field">نکات فرم صحیح<textarea rows={2} value={exercise.instructions} onChange={e=>setExercise(x=>({...x,instructions:e.target.value}))}/></label>
       <label className="sa-field">لینک ویدیوی آموزشی<input dir="ltr" inputMode="url" value={exercise.video_url} onChange={e=>setExercise(x=>({...x,video_url:e.target.value}))} placeholder="https://..."/></label>
       {!editExercise&&<label className="check-row pe-check"><input type="checkbox" checked={saveToLibrary} onChange={e=>setSaveToLibrary(e.target.checked)}/>این حرکت را برای برنامه‌های بعدی در کتابخانه من هم ذخیره کن</label>}
       <div className="sa-form-actions">{editExercise&&<button type="button" className="secondary" onClick={cancelEditExercise}>انصراف</button>}<button type="button" disabled={loading} onClick={submitExercise}>{loading?'در حال ذخیره...':editExercise?'ذخیره تغییرات':'افزودن به روز '+fa(day+1)}</button></div>
      </div>
     </section>:null}
    </div>
    <div className="workout-day-footer sa-card"><div><b>حرکات روز {fa(day+1)} تمام شد؟</b><p className="sa-muted-small">نیازی به ذخیره جداگانه نیست؛ هر حرکت با «افزودن» ذخیره شده است.</p></div><div className="row"><button className="secondary" type="button" onClick={()=>finishDay(false)}>بستن این روز</button>{day<DAYS.length-1&&<button type="button" onClick={()=>finishDay(true)}>بستن و شروع روز بعد ←</button>}</div></div>
   </>}
  </div>}

  {tab==='preview'&&<div className="sa-two-col pe-preview">
   <section className="sa-card"><h2>برنامه غذایی</h2>{MEALS.filter(m=>initialMeals.some(x=>x.meal_type===m.key)).map(m=><div key={m.key} className="pe-preview-group"><h3>{m.icon} {m.title} <small>{fa(initialMeals.filter(x=>x.meal_type===m.key).length)} گزینه</small></h3>{initialMeals.filter(x=>x.meal_type===m.key).map(x=><div className="preview-line" key={x.id}><b>{x.name}</b><span>{x.portion}</span></div>)}</div>)}{!initialMeals.length&&<p className="sa-muted-small">هنوز گزینه غذایی ثبت نشده.</p>}</section>
   <section className="sa-card"><h2>برنامه تمرینی</h2>{DAYS.map((d,i)=>initialWorkouts.some(w=>w.day_index===i)&&<div className="pe-preview-group" key={d}><h3>{dayLabel(i)}</h3>{initialWorkouts.filter(w=>w.day_index===i).sort((a,b)=>orderOf(a)-orderOf(b)).map(w=><div className="preview-line" key={w.id}><b>{w.name_fa}</b><span><bdi>{w.sets!==null?`${fa(w.sets)} × `:''}{w.reps}</bdi></span></div>)}</div>)}{!initialWorkouts.length&&<p className="sa-muted-small">هنوز حرکتی ثبت نشده.</p>}</section>
  </div>}

  {tab==='details'&&<div className="pe-stack">
   <section className="sa-card program-period-card"><div><h2>دوره برنامه</h2><p className="sa-muted-small">شاگرد بازه برنامه و زمان تمدید رو در خانه می‌بینه.</p></div>{editable?<div className="pe-day-info"><label className="sa-field">شروع<input type="date" dir="ltr" value={period.starts_on} onChange={e=>setPeriod(p=>({...p,starts_on:e.target.value}))}/></label><label className="sa-field">پایان<input type="date" dir="ltr" value={period.ends_on} min={period.starts_on||undefined} onChange={e=>setPeriod(p=>({...p,ends_on:e.target.value}))}/></label><button className="secondary" disabled={loading||(period.starts_on===(startsOn??'')&&period.ends_on===(endsOn??''))} onClick={savePeriod}>ذخیره دوره</button></div>:<b>{startsOn||endsOn?`${startsOn??'—'} تا ${endsOn??'—'}`:'دوره‌ای تعیین نشده'}</b>}</section>
   <section className="sa-card"><div className="sa-row-between"><h2>نکات کلی مربی</h2><span className="sa-muted-small">در صفحه تمرین‌های شاگرد نمایش داده می‌شود</span></div>{editable?<div className="pe-form"><textarea rows={7} maxLength={8000} value={notes} onChange={e=>setNotes(e.target.value)} placeholder="انگیزه، نکات اجرا، تمرینات تکمیلی، مکمل‌ها…" aria-label="نکات کلی مربی"/><div className="sa-form-actions">{notes!==coachNotes&&<span className="sa-muted-small">تغییرات ذخیره نشده</span>}<button className="secondary" disabled={loading||notes===coachNotes} onClick={saveNotes}>ذخیره نکات</button></div></div>:<p className="preserve-lines">{coachNotes||'نکته‌ای ثبت نشده.'}</p>}</section>
   {sourceDate&&<p className="sa-privacy"><FitIcon name="book" size={15}/> واردشده از سند منبع به تاریخ {sourceDate}. تغییر مقدارها در این برنامه روی کتابخانه مشترک اثری ندارد.</p>}
  </div>}
  </div>
  <Toast error={error} message={message} onDismiss={dismiss}/>
 </div>;
}
