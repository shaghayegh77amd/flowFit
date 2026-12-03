'use client';
import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/browser';
import { CatalogPicker } from '@/components/coach/CatalogPicker';
import {
 MEALS, DAYS, EXERCISE_CATEGORIES, mealName, exerciseCategoryName,
 type MealOption, type WorkoutExercise, type LibraryFood, type LibraryExercise,
 validHttpUrl
} from '@/lib/catalog';

type FoodDraft = {meal_type:string;name:string;portion:string;instructions:string;recipe_url:string;instagram_url:string;max_per_week:string};
type ExerciseDraft = {day_index:number;name_fa:string;name_en:string;sets:number;reps:string;instructions:string;video_url:string;category:string;rest_seconds:string};
const emptyFood:FoodDraft={meal_type:'breakfast',name:'',portion:'',instructions:'',recipe_url:'',instagram_url:'',max_per_week:''};
const emptyExercise:ExerciseDraft={day_index:0,name_fa:'',name_en:'',sets:3,reps:'12',instructions:'',video_url:'',category:'main',rest_seconds:''};
export function ProgramEditor({programId,studentId,status,initialMeals,initialWorkouts,libraryFoods,libraryExercises}:{
 programId:string;studentId:string;status:string;initialMeals:MealOption[];initialWorkouts:WorkoutExercise[];
 libraryFoods:LibraryFood[];libraryExercises:LibraryExercise[];
}) {
 const router=useRouter(); const editable=status==='draft';
 const [tab,setTab]=useState<'food'|'exercise'|'preview'>('food');
 const [mealFilter,setMealFilter]=useState('breakfast'); const [day,setDay]=useState(0);
 const [openWorkoutDay,setOpenWorkoutDay]=useState<number|null>(null);
 const [food,setFood]=useState<FoodDraft>(emptyFood); const [exercise,setExercise]=useState<ExerciseDraft>(emptyExercise);
 const [editFood,setEditFood]=useState<string|null>(null); const [editExercise,setEditExercise]=useState<string|null>(null);
 const [saveToLibrary,setSaveToLibrary]=useState(false); const [catalogSelection,setCatalogSelection]=useState<'food'|'exercise'|null>(null); const [loading,setLoading]=useState(false);
 const [error,setError]=useState(''); const [message,setMessage]=useState('');
 const resetNotice=()=>{setError('');setMessage('');};
 const foodInTab=useMemo(()=>initialMeals.filter(x=>x.meal_type===mealFilter),[initialMeals,mealFilter]);
 const exerciseInTab=useMemo(()=>initialWorkouts.filter(x=>x.day_index===day).sort((a,b)=>a.sort_order-b.sort_order),[initialWorkouts,day]);
 const visibleWorkoutDays=Array.from({length:Math.min(DAYS.length,Math.max(1,...initialWorkouts.map(x=>x.day_index+2)))},(_,i)=>i);
 function editMealRow(row:MealOption){setTab('food');setEditFood(row.id);setMealFilter(row.meal_type);setFood({meal_type:row.meal_type,name:row.name,portion:row.portion,instructions:row.instructions,recipe_url:row.recipe_url??'',instagram_url:row.instagram_url??'',max_per_week:row.max_per_week?.toString()??''});resetNotice();}
 function editExerciseRow(row:WorkoutExercise){setTab('exercise');setOpenWorkoutDay(row.day_index);setEditExercise(row.id);setDay(row.day_index);setExercise({day_index:row.day_index,name_fa:row.name_fa,name_en:row.name_en,sets:row.sets,reps:row.reps,instructions:row.instructions,video_url:row.video_url??'',category:row.category??'main',rest_seconds:row.rest_seconds?.toString()??''});resetNotice();}
 function cancelEditFood(){setEditFood(null);setFood({...emptyFood,meal_type:mealFilter});}
 function cancelEditExercise(){setEditExercise(null);setExercise({...emptyExercise,day_index:day});}
 function openDay(index:number){
  if(index<0||index>=DAYS.length)return;
  if(editExercise&&!window.confirm('ویرایش ذخیره‌نشده این حرکت کنار گذاشته شود؟'))return;
  setOpenWorkoutDay(index);setDay(index);setEditExercise(null);setCatalogSelection(null);
  setExercise({...emptyExercise,day_index:index});setSaveToLibrary(false);resetNotice();
 }
 function finishDay(next:boolean){
  if(editExercise&&!window.confirm('ویرایش ذخیره‌نشده این حرکت کنار گذاشته شود؟'))return;
  if(next&&exerciseInTab.length===0){setError('برای رفتن به روز بعد، حداقل یک حرکت به این روز اضافه کن.');return;}
  setEditExercise(null);setCatalogSelection(null);setSaveToLibrary(false);
  setExercise({...emptyExercise,day_index:next?Math.min(day+1,DAYS.length-1):day});
  resetNotice();
  if(next&&day<DAYS.length-1){setDay(day+1);setOpenWorkoutDay(day+1);setMessage(`روز ${day+1} بسته شد. حالا حرکات روز ${day+2} را انتخاب کن.`);}
  else {setOpenWorkoutDay(null);setMessage(`روز ${day+1} بسته شد. حرکات ذخیره شده‌اند و هر زمان می‌توانی دوباره ویرایششان کنی.`);}
 }
 async function submitFood(){
  resetNotice();if(!food.name.trim()||!food.portion.trim()){setError('نام غذا و مقدار مجاز الزامی هستند.');return;}
  if((food.recipe_url&&!validHttpUrl(food.recipe_url))||(food.instagram_url&&!validHttpUrl(food.instagram_url))){setError('لینک‌ها باید با https:// شروع شوند.');return;}
  const cap=food.max_per_week.trim()?Number(food.max_per_week):null;
  if(cap!==null&&(!Number.isInteger(cap)||cap<1||cap>7)){setError('حداکثر تعداد در هفته باید بین ۱ تا ۷ باشد.');return;}
  setLoading(true);const db=createClient();const payload={program_id:programId,meal_type:food.meal_type,name:food.name.trim(),portion:food.portion.trim(),instructions:food.instructions.trim(),recipe_url:validHttpUrl(food.recipe_url),instagram_url:validHttpUrl(food.instagram_url),max_per_week:cap};
  const {error:err}=editFood?await db.from('meal_options').update({meal_type:payload.meal_type,name:payload.name,portion:payload.portion,instructions:payload.instructions,recipe_url:payload.recipe_url,instagram_url:payload.instagram_url,max_per_week:payload.max_per_week}).eq('id',editFood).eq('program_id',programId):await db.from('meal_options').insert(payload);
  if(err){setError(err.message);}else{
   if(saveToLibrary&&!editFood){await db.from('coach_food_library').insert({coach_id:(await db.auth.getUser()).data.user?.id,name:payload.name,portion:payload.portion,instructions:payload.instructions,recipe_url:payload.recipe_url,instagram_url:payload.instagram_url});}
   setMessage(editFood?'غذا ویرایش شد.':'غذای مجاز اضافه شد.');cancelEditFood();setSaveToLibrary(false);setCatalogSelection(null);router.refresh();
  }setLoading(false);
 }
 async function submitExercise(){
  resetNotice();if(openWorkoutDay===null){setError('ابتدا روز تمرینی را انتخاب کن.');return;}if(!exercise.name_fa.trim()||!exercise.reps.trim()||exercise.sets<1||exercise.sets>20){setError('نام حرکت، تعداد ست و تکرار معتبر الزامی‌اند.');return;}
  if(exercise.video_url&&!validHttpUrl(exercise.video_url)){setError('لینک ویدیو باید https:// باشد.');return;}
  const rest=exercise.rest_seconds.trim()?Number(exercise.rest_seconds):null;
  if(rest!==null&&(!Number.isInteger(rest)||rest<0||rest>900)){setError('استراحت باید بین ۰ تا ۹۰۰ ثانیه باشد.');return;}
  setLoading(true);const db=createClient();const payload={program_id:programId,day_index:openWorkoutDay??exercise.day_index,name_fa:exercise.name_fa.trim(),name_en:exercise.name_en.trim(),sets:exercise.sets,reps:exercise.reps.trim(),instructions:exercise.instructions.trim(),video_url:validHttpUrl(exercise.video_url),category:exercise.category,rest_seconds:rest,sort_order:editExercise?initialWorkouts.find(x=>x.id===editExercise)?.sort_order??0:Math.max(0,...initialWorkouts.filter(x=>x.day_index===(openWorkoutDay??exercise.day_index)).map(x=>x.sort_order))+1};
  const {error:err}=editExercise?await db.from('workout_exercises').update({day_index:payload.day_index,name_fa:payload.name_fa,name_en:payload.name_en,sets:payload.sets,reps:payload.reps,instructions:payload.instructions,video_url:payload.video_url,category:payload.category,rest_seconds:payload.rest_seconds,sort_order:payload.sort_order}).eq('id',editExercise).eq('program_id',programId):await db.from('workout_exercises').insert(payload);
  if(err){setError(err.message);}else{
   if(saveToLibrary&&!editExercise){await db.from('coach_exercise_library').insert({coach_id:(await db.auth.getUser()).data.user?.id,name_fa:payload.name_fa,name_en:payload.name_en,instructions:payload.instructions,video_url:payload.video_url,category:payload.category});}
   setMessage(editExercise?'حرکت ویرایش شد.':'حرکت اضافه شد.');cancelEditExercise();setSaveToLibrary(false);setCatalogSelection(null);router.refresh();
  }setLoading(false);
 }
 async function remove(table:'meal_options'|'workout_exercises',id:string){
  if(!window.confirm('این مورد از پیش‌نویس حذف شود؟'))return;
  resetNotice();setLoading(true);const {error:err}=await createClient().from(table).delete().eq('id',id).eq('program_id',programId);
  if(err)setError(err.message);else {setMessage('حذف شد.');router.refresh();}setLoading(false);
 }
 async function publish(){
  if(!window.confirm('این نسخه پس از انتشار قفل می‌شود. منتشر شود؟'))return;
  resetNotice();setLoading(true);const {error:err}=await createClient().rpc('publish_program',{p_program_id:programId});
  if(err)setError(err.message);else{router.push(`/coach/students/${studentId}`);router.refresh();}setLoading(false);
 }
 return <div className="stack">
  <div className="editor-progress card"><div><span className="eyebrow">برنامه‌ساز FitFlow</span><h2>برنامه‌ای که برای شاگرد قابل اجراست</h2><p className="muted">هر غذایی که اینجا تعریف کنی، یک گزینه مجاز است؛ تقویم هفتگی را خود شاگرد می‌چیند.</p></div>
   <div className="row"><span className="pill">{initialMeals.length} گزینه غذایی</span><span className="pill">{initialWorkouts.length} حرکت</span><span className={`pill ${editable?'orange':'green'}`}>{editable?'پیش‌نویس':'منتشرشده'}</span></div></div>
  {!editable&&<p className="info">این نسخه منتشر شده و برای حفظ سابقه قفل است. برای اصلاح برنامه، از صفحه شاگرد یک کپی جدید بساز.</p>}
  <div className="segmented" role="tablist" aria-label="بخش‌های برنامه‌ساز"><button role="tab" aria-selected={tab==='food'} className={tab==='food'?'active':''} onClick={()=>{setTab('food');setSaveToLibrary(false);setCatalogSelection(null);}}>🍽 برنامه غذایی</button><button role="tab" aria-selected={tab==='exercise'} className={tab==='exercise'?'active':''} onClick={()=>{setTab('exercise');setSaveToLibrary(false);setCatalogSelection(null);}}>🏋️ برنامه تمرینی</button><button role="tab" aria-selected={tab==='preview'} className={tab==='preview'?'active':''} onClick={()=>{setTab('preview');setSaveToLibrary(false);setCatalogSelection(null);}}>◉ پیش‌نمایش</button></div>
  {error&&<p className="error" role="alert">{error}</p>}{message&&<p className="success" role="status">{message}</p>}
  {tab==='food'&&<div className="editor-columns"><div className="card"><div className="row between"><h2>گزینه‌های تأییدشده مربی</h2><span className="pill">{initialMeals.length} گزینه</span></div><div className="chip-row" aria-label="انتخاب وعده">{MEALS.map(m=><button key={m.key} className={mealFilter===m.key?'chip active':'chip'} onClick={()=>{setMealFilter(m.key);if(!editFood)setFood(f=>({...f,meal_type:m.key}));}}>{m.icon} {m.title}</button>)}</div>
     <div className="list section">{foodInTab.map(option=><div key={option.id} className="food-option"><div className="row between"><h3>{option.name}</h3><span className="pill">{mealName(option.meal_type)}</span></div><p><b>مقدار دقیق:</b> {option.portion}</p>{option.instructions&&<p className="muted small-text">{option.instructions}</p>}{option.max_per_week&&<div className="pill orange">حداکثر {option.max_per_week} بار در هفته</div>}
        <div className="row actions">{option.recipe_url&&<a href={option.recipe_url} target="_blank" rel="noopener noreferrer">دستور پخت ↗</a>}{option.instagram_url&&<a href={option.instagram_url} target="_blank" rel="noopener noreferrer">اینستاگرام ↗</a>}{editable&&<><button className="secondary small" onClick={()=>editMealRow(option)}>ویرایش</button><button className="danger small" disabled={loading} onClick={()=>remove('meal_options',option.id)}>حذف</button></>}</div></div>)}{!foodInTab.length&&<div className="empty">برای این وعده هنوز غذایی ثبت نکرده‌ای.</div>}</div></div>
     <div className="card"><h2>{editFood?'ویرایش غذای مجاز':'انتخاب و تنظیم غذای مجاز'}</h2>{editable?<div className="stack tight">
       {!editFood&&<CatalogPicker mode="food" owned={libraryFoods} onPick={f=>{const targetMeal=MEALS.some(m=>m.key===f.meal_type)?f.meal_type!:mealFilter;setMealFilter(targetMeal);setFood(p=>({...p,...f,meal_type:targetMeal,recipe_url:f.recipe_url??'',instagram_url:f.instagram_url??'',max_per_week:''}));setSaveToLibrary(false);setCatalogSelection('food');}}/>}
       {catalogSelection==='food'&&<p className="success">غذا انتخاب شد؛ مقدار نمونه را طبق برنامه شاگرد تأیید یا اصلاح کن و سپس «افزودن» بزن.</p>}
      <label>وعده<select value={food.meal_type} onChange={e=>setFood(x=>({...x,meal_type:e.target.value}))}>{MEALS.map(m=><option key={m.key} value={m.key}>{m.title}</option>)}</select></label>
      <label>نام غذا<input value={food.name} onChange={e=>setFood(f=>({...f,name:e.target.value}))} placeholder="مرغ گریل و برنج"/></label>
      <label>مقدار تأییدشده<input value={food.portion} onChange={e=>setFood(f=>({...f,portion:e.target.value}))} placeholder="۱۵۰ گرم مرغ + ۱۲۰ گرم برنج پخته"/></label>
      <label>طرز تهیه و نکات<textarea rows={3} value={food.instructions} onChange={e=>setFood(f=>({...f,instructions:e.target.value}))} placeholder="نکات آماده‌سازی یا دستور پخت"/></label>
      <label>حداکثر دفعات مصرف در هفته (اختیاری)<input type="number" min={1} max={7} placeholder="بدون محدودیت" value={food.max_per_week} onChange={e=>setFood(f=>({...f,max_per_week:e.target.value}))}/></label>
      <label>لینک دستور پخت<input dir="ltr" value={food.recipe_url} onChange={e=>setFood(f=>({...f,recipe_url:e.target.value}))} placeholder="https://..."/></label>
      <label>لینک اینستاگرام مربی<input dir="ltr" value={food.instagram_url} onChange={e=>setFood(f=>({...f,instagram_url:e.target.value}))} placeholder="https://www.instagram.com/reel/..."/></label>
      {!editFood&&<label className="check-row"><input type="checkbox" checked={saveToLibrary} onChange={e=>setSaveToLibrary(e.target.checked)}/>این مورد اختصاصی را برای برنامه‌های بعدی در کتابخانه شخصی ذخیره کن</label>}
      <div className="row"><button disabled={loading} onClick={submitFood}>{loading?'در حال ذخیره...':editFood?'ذخیره تغییرات':'افزودن گزینه'}</button>{editFood&&<button className="secondary" onClick={cancelEditFood}>انصراف</button>}</div>
      </div>:<p className="muted">نسخه منتشرشده قابل ویرایش نیست.</p>}
     </div></div>}
  {tab==='exercise'&&<div className="stack">
    <section className="card workout-day-overview">
      <div className="row between"><div><h2>۱. انتخاب روز تمرینی</h2><p className="muted">هر روز را جدا بساز: حرکات را از کتابخانه انتخاب کن، ست و تکرار را تنظیم کن و بعد روز را ببند. روزهای قبلی هر زمان قابل ویرایش‌اند.</p></div><span className="pill">{new Set(initialWorkouts.map(x=>x.day_index)).size} روز دارای تمرین</span></div>
      <div className="workout-day-grid">{visibleWorkoutDays.map(i=>{
        const count=initialWorkouts.filter(w=>w.day_index===i).length;
        const selected=openWorkoutDay===i;
        return <button key={i} type="button" className={`workout-day-tile ${selected?'selected':''}`} aria-expanded={selected} aria-label={`باز کردن روز تمرینی ${i+1}`} onClick={()=>openDay(i)}>
          <span className="workout-day-number">{i+1}</span><span className="workout-day-description"><b>روز تمرینی {i+1}</b><small>{count?`${count} حرکت ثبت‌شده`:'روز جدید · بدون حرکت'}</small></span><span className="workout-day-chevron">{selected?'در حال ویرایش':'باز کردن ←'}</span>
        </button>;
      })}</div>
    </section>
    {openWorkoutDay===null?<div className="card workout-day-empty"><h3>ابتدا یکی از روزها را انتخاب کن</h3><p className="muted">برای هر روز، چند حرکت با ست و تکرار مستقل ثبت می‌کنی. با بستن روز اطلاعاتش از بین نمی‌رود.</p><button onClick={()=>openDay(visibleWorkoutDays[0])}>شروع روز تمرینی {visibleWorkoutDays[0]+1}</button></div>:
    <>
      <div className="card workout-day-header"><div><span className="eyebrow">۲. تنظیم حرکات</span><h2>روز تمرینی {day+1}</h2><p className="muted">{exerciseInTab.length} حرکت ثبت شده · هر حرکت هنگام افزودن یا ویرایش در دیتابیس ذخیره می‌شود.</p></div><div className="row"><button className="secondary" type="button" onClick={()=>finishDay(false)}>بستن روز</button>{day<DAYS.length-1&&<button type="button" onClick={()=>finishDay(true)}>بستن و شروع روز {day+2} ←</button>}</div></div>
      <div className="editor-columns"><div className="card"><div className="row between"><h2>حرکات روز {day+1}</h2><span className="pill">{exerciseInTab.length} حرکت</span></div>
        <div className="list section">{exerciseInTab.map((w,i)=><div className="food-option" key={w.id}><div className="row between"><div><b>{i+1}. {w.name_fa}</b><small className="muted" style={{display:'block'}} dir="ltr">{w.name_en}</small></div><span className="pill">{exerciseCategoryName(w.category||'main')}</span></div><div className="row section-sm"><b>{w.sets} ست × {w.reps}</b>{w.rest_seconds!==null&&<span className="muted small-text">استراحت {w.rest_seconds} ثانیه</span>}</div>{w.instructions&&<p className="muted">{w.instructions}</p>}{w.video_url&&<a href={w.video_url} target="_blank" rel="noopener noreferrer">مشاهده آموزش ↗</a>}
          {editable&&<div className="row actions"><button className="secondary small" onClick={()=>editExerciseRow(w)}>ویرایش</button><button className="danger small" disabled={loading} onClick={()=>remove('workout_exercises',w.id)}>حذف</button></div>}</div>)}{!exerciseInTab.length&&<div className="empty">هنوز حرکتی برای این روز ثبت نشده. از کتابخانه سمت مقابل انتخاب کن.</div>}</div>
      </div><div className="card"><h2>{editExercise?'ویرایش حرکت':'انتخاب و تنظیم حرکت برای روز '+(day+1)}</h2>{editable?<div className="stack tight">
        {!editExercise&&<CatalogPicker mode="exercise" owned={libraryExercises} onPick={w=>{setExercise(x=>({...x,...w,day_index:day,video_url:w.video_url??'',rest_seconds:w.rest_seconds?.toString()??''}));setSaveToLibrary(false);setCatalogSelection('exercise');}}/>}
        {catalogSelection==='exercise'&&<p className="success">حرکت انتخاب شد؛ ست، تکرار، استراحت و نکات اختصاصی را تنظیم کن.</p>}
        <div className="workout-day-context"><b>روز تمرینی {day+1}</b><span className="muted small-text">حرکت جدید فقط به همین روز اضافه می‌شود.</span></div>
        <label>بخش تمرین<select value={exercise.category} onChange={e=>setExercise(x=>({...x,category:e.target.value}))}>{EXERCISE_CATEGORIES.map(c=><option key={c.key} value={c.key}>{c.title}</option>)}</select></label>
        <label>نام فارسی<input value={exercise.name_fa} onChange={e=>setExercise(x=>({...x,name_fa:e.target.value}))} placeholder="پرس پا"/></label>
        <label>نام انگلیسی<input dir="ltr" value={exercise.name_en} onChange={e=>setExercise(x=>({...x,name_en:e.target.value}))} placeholder="Leg Press"/></label>
        <div className="form-grid"><label>تعداد ست<input type="number" min={1} max={20} value={exercise.sets} onChange={e=>setExercise(x=>({...x,sets:Number(e.target.value)}))}/></label><label>تکرار / زمان<input value={exercise.reps} onChange={e=>setExercise(x=>({...x,reps:e.target.value}))} placeholder="۱۲ یا ۴۵ ثانیه"/></label></div>
        <label>استراحت بین ست‌ها (ثانیه)<input type="number" min={0} max={900} placeholder="اختیاری" value={exercise.rest_seconds} onChange={e=>setExercise(x=>({...x,rest_seconds:e.target.value}))}/></label>
        <label>نکات فرم صحیح حرکت<textarea rows={3} value={exercise.instructions} onChange={e=>setExercise(x=>({...x,instructions:e.target.value}))}/></label>
        <label>لینک ویدیوی آموزشی<input dir="ltr" value={exercise.video_url} onChange={e=>setExercise(x=>({...x,video_url:e.target.value}))} placeholder="https://..."/></label>
        {!editExercise&&<label className="check-row"><input type="checkbox" checked={saveToLibrary} onChange={e=>setSaveToLibrary(e.target.checked)}/>این حرکت اختصاصی را برای برنامه‌های بعدی در کتابخانه شخصی ذخیره کن</label>}
        <div className="row"><button disabled={loading} onClick={submitExercise}>{loading?'در حال ذخیره...':editExercise?'ذخیره تغییرات':'افزودن به روز '+(day+1)}</button>{editExercise&&<button className="secondary" onClick={cancelEditExercise}>انصراف</button>}</div>
      </div>:<p className="muted">نسخه منتشرشده قابل ویرایش نیست.</p>}</div></div>
      <div className="card workout-day-footer"><div><b>حرکات روز {day+1} تمام شد؟</b><p className="muted">برای ذخیره جداگانه روز نیازی به کار اضافه نیست؛ هر حرکت با «افزودن» ذخیره شده است.</p></div><div className="row"><button className="secondary" type="button" onClick={()=>finishDay(false)}>بستن این روز</button>{day<DAYS.length-1&&<button type="button" onClick={()=>finishDay(true)}>بستن و رفتن به روز بعد ←</button>}</div></div>
    </>}
  </div>}
  {tab==='preview'&&<div className="grid two"><section className="card"><h2>پیش‌نمایش غذای شاگرد</h2>{MEALS.map(m=><div key={m.key} className="section-sm"><h3>{m.icon} {m.title}</h3>{initialMeals.filter(x=>x.meal_type===m.key).map(x=><div className="preview-line" key={x.id}><b>{x.name}</b><span>{x.portion}</span></div>)}</div>)}</section><section className="card"><h2>پیش‌نمایش تمرین شاگرد</h2>{DAYS.map((d,i)=>initialWorkouts.some(w=>w.day_index===i)&&<div className="section-sm" key={d}><h3>روز {i+1}</h3>{initialWorkouts.filter(w=>w.day_index===i).map(w=><div className="preview-line" key={w.id}><b>{w.name_fa}</b><span>{w.sets} × {w.reps}</span></div>)}</div>)}</section></div>}
  {editable&&<div className="publish-bar card"><div><b>آماده انتشار برای شاگرد؟</b><p className="muted">حداقل یک گزینه غذایی و یک حرکت لازم است. بعد از انتشار این نسخه قفل می‌شود.</p></div><button disabled={loading||initialMeals.length===0||initialWorkouts.length===0} onClick={publish}>انتشار برنامه ←</button></div>}
 </div>;
}
