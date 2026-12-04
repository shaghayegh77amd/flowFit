'use client';
import {useCallback,useEffect,useState} from 'react';
import {useRouter} from 'next/navigation';
import {createClient} from '@/lib/supabase/browser';
import {FitIcon} from '@/components/ui/FitIcon';
import {Toast} from '@/components/ui/Toast';
import {EXERCISE_CATEGORIES,exerciseCategoryName,type LibraryFood,type LibraryExercise,validHttpUrl} from '@/lib/catalog';
export function LibraryManager({coachId,foods,exercises}:{coachId:string;foods:LibraryFood[];exercises:LibraryExercise[]}){
 const router=useRouter();const [tab,setTab]=useState<'food'|'exercise'>('food'),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState(''),[query,setQuery]=useState('');
 const [food,setFood]=useState({name:'',portion:'',instructions:'',recipe_url:'',instagram_url:''});
 const [exercise,setExercise]=useState({name_fa:'',name_en:'',instructions:'',video_url:'',category:'main'});
 const dismiss=useCallback(()=>{setError('');setNotice('');},[]);
 // Program editor links here as #food-<id> / #exercise-<id>: open that tab and bring the item into view.
 useEffect(()=>{const id=window.location.hash.slice(1);if(!id)return;setTab(id.startsWith('exercise-')?'exercise':'food');
  requestAnimationFrame(()=>{const el=document.getElementById(id);el?.scrollIntoView({block:'center'});el?.classList.add('library-target');});},[]);
 async function add(e:React.FormEvent){e.preventDefault();setError('');setNotice('');setBusy(true);const db=createClient();let err;let name='';
  if(tab==='food'){
   if(food.name.trim().length<2){setError('نام غذا رو وارد کن.');setBusy(false);return;}
   if((food.recipe_url&&!validHttpUrl(food.recipe_url))||(food.instagram_url&&!validHttpUrl(food.instagram_url))){setError('لینک‌ها باید HTTPS باشند.');setBusy(false);return;}
   name=food.name.trim();
   const result=await db.from('coach_food_library').insert({coach_id:coachId,name,portion:food.portion.trim(),instructions:food.instructions.trim(),recipe_url:validHttpUrl(food.recipe_url),instagram_url:validHttpUrl(food.instagram_url)});err=result.error;
   if(!err)setFood({name:'',portion:'',instructions:'',recipe_url:'',instagram_url:''});
  }else{
   if(exercise.name_fa.trim().length<2){setError('نام حرکت رو وارد کن.');setBusy(false);return;}
   if(exercise.video_url&&!validHttpUrl(exercise.video_url)){setError('لینک ویدیو باید HTTPS باشه.');setBusy(false);return;}
   name=exercise.name_fa.trim();
   const result=await db.from('coach_exercise_library').insert({coach_id:coachId,name_fa:name,name_en:exercise.name_en.trim(),instructions:exercise.instructions.trim(),video_url:validHttpUrl(exercise.video_url),category:exercise.category});err=result.error;
   if(!err)setExercise({name_fa:'',name_en:'',instructions:'',video_url:'',category:'main'});
  }
  if(err)setError('ثبت ناموفق بود: '+err.message);else{setNotice(`«${name}» در کتابخانه ذخیره شد.`);router.refresh();}setBusy(false);
 }
 async function remove(id:string,name:string){if(!window.confirm(`«${name}» از کتابخانه حذف شود؟ روی برنامه‌های فعلی اثری ندارد.`))return;
  setError('');setNotice('');
  const {error:err}=await createClient().from(tab==='food'?'coach_food_library':'coach_exercise_library').delete().eq('id',id).eq('coach_id',coachId);
  if(err)setError('حذف انجام نشد: '+err.message);else{setNotice(`«${name}» حذف شد.`);router.refresh();}
 }
 const q=query.trim().toLowerCase();
 const shownFoods=foods.filter(f=>[f.name,f.portion].join(' ').toLowerCase().includes(q));
 const shownExercises=exercises.filter(w=>[w.name_fa,w.name_en].join(' ').toLowerCase().includes(q));
 const total=tab==='food'?foods.length:exercises.length,shown=tab==='food'?shownFoods.length:shownExercises.length;
 return <div className="pe-stack">
  <div className="pe-tabs standalone" role="tablist" aria-label="نوع مورد"><button role="tab" type="button" aria-selected={tab==='food'} className={tab==='food'?'active':''} onClick={()=>setTab('food')}><FitIcon name="food" size={17}/> غذاها <span className="pe-tab-count">{foods.length.toLocaleString('fa-IR')}</span></button><button role="tab" type="button" aria-selected={tab==='exercise'} className={tab==='exercise'?'active':''} onClick={()=>setTab('exercise')}><FitIcon name="dumbbell" size={17}/> حرکات <span className="pe-tab-count">{exercises.length.toLocaleString('fa-IR')}</span></button></div>
  <div className="pe-columns">
   <section className="sa-card pe-list-card" aria-labelledby="lib-list-title"><div className="sa-row-between"><div><h2 id="lib-list-title">{tab==='food'?'غذاهای من':'حرکات من'}</h2><p className="sa-muted-small">در برنامه‌ساز، این موارد کنار کتابخانه آماده FitFlow نمایش داده می‌شن.</p></div></div>
    {total>0&&<label className="cp-search"><FitIcon name="search" size={18}/><span className="sr-only">جستجو در کتابخانه</span><input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder={tab==='food'?'جستجوی غذا…':'جستجوی حرکت (فارسی یا انگلیسی)…'}/></label>}
    <div className="pe-rows">{tab==='food'?shownFoods.map(f=><article className="pe-row" id={`food-${f.id}`} key={f.id}><div className="pe-row-main"><div className="pe-row-title"><b>{f.name}</b>{f.review_status==='needs_review'&&<span className="pill orange">نیازمند بازبینی</span>}</div>{(f.portion||f.source_text)&&<p className="pe-row-portion"><FitIcon name="target" size={13}/> {f.portion||f.source_text}</p>}{f.instructions&&<p className="pe-row-note">{f.instructions}</p>}</div><div className="pe-row-actions"><button className="danger small" onClick={()=>remove(f.id,f.name)} aria-label={`حذف ${f.name}`}><FitIcon name="x" size={15}/><span>حذف</span></button></div></article>)
     :shownExercises.map(w=><article className="pe-row" id={`exercise-${w.id}`} key={w.id}><div className="pe-row-main"><div className="pe-row-title"><b>{w.name_fa}</b><span className="sa-tag">{exerciseCategoryName(w.category)}</span></div>{w.name_en&&<p className="pe-row-en" dir="ltr" lang="en">{w.name_en}</p>}<div className="pe-row-meta">{w.video_url?<a href={w.video_url} target="_blank" rel="noopener noreferrer"><FitIcon name="play" size={13}/> ویدیوی آموزشی</a>:<span className="pe-muted">بدون ویدیو</span>}</div></div><div className="pe-row-actions"><button className="danger small" onClick={()=>remove(w.id,w.name_fa)} aria-label={`حذف ${w.name_fa}`}><FitIcon name="x" size={15}/><span>حذف</span></button></div></article>)}
     {total===0?<div className="cp-empty small">کتابخانه {tab==='food'?'غذاهای':'حرکات'} شما خالیه. اولین مورد رو از فرم کناری اضافه کن، یا در برنامه‌ساز گزینه «در کتابخانه من هم ذخیره کن» رو بزن.</div>:shown===0&&<div className="cp-empty small">موردی با «{query}» پیدا نشد.</div>}</div></section>
   <form className="sa-card pe-form-card" onSubmit={add} noValidate aria-labelledby="lib-form-title"><h2 id="lib-form-title">{tab==='food'?'غذای جدید':'حرکت جدید'}</h2><div className="pe-form">
    {tab==='food'?<><label className="sa-field">نام غذا<input value={food.name} onChange={e=>setFood(v=>({...v,name:e.target.value}))}/></label><label className="sa-field">مقدار پیشنهادی<input value={food.portion} onChange={e=>setFood(v=>({...v,portion:e.target.value}))} placeholder="در هر برنامه قابل تغییره"/></label><label className="sa-field">دستور پخت<textarea rows={3} value={food.instructions} onChange={e=>setFood(v=>({...v,instructions:e.target.value}))}/></label><label className="sa-field">لینک دستور پخت<input dir="ltr" inputMode="url" placeholder="https://..." value={food.recipe_url} onChange={e=>setFood(v=>({...v,recipe_url:e.target.value}))}/></label><label className="sa-field">لینک اینستاگرام<input dir="ltr" inputMode="url" placeholder="https://www.instagram.com/reel/..." value={food.instagram_url} onChange={e=>setFood(v=>({...v,instagram_url:e.target.value}))}/></label></>
    :<><div className="pe-form-row"><label className="sa-field grow">نام فارسی حرکت<input value={exercise.name_fa} onChange={e=>setExercise(v=>({...v,name_fa:e.target.value}))}/></label><label className="sa-field grow">نام انگلیسی<input dir="ltr" lang="en" value={exercise.name_en} onChange={e=>setExercise(v=>({...v,name_en:e.target.value}))}/></label></div><label className="sa-field">نوع حرکت<select value={exercise.category} onChange={e=>setExercise(v=>({...v,category:e.target.value}))}>{EXERCISE_CATEGORIES.map(x=><option key={x.key} value={x.key}>{x.title}</option>)}</select></label><label className="sa-field">نکات اجرای صحیح<textarea rows={3} value={exercise.instructions} onChange={e=>setExercise(v=>({...v,instructions:e.target.value}))}/></label><label className="sa-field">لینک ویدیو<input dir="ltr" inputMode="url" placeholder="https://..." value={exercise.video_url} onChange={e=>setExercise(v=>({...v,video_url:e.target.value}))}/></label></>}
    <div className="sa-form-actions"><button type="submit" disabled={busy}>{busy?'در حال ذخیره...':'ذخیره در کتابخانه'}</button></div>
   </div></form>
  </div>
  <Toast error={error} message={notice} onDismiss={dismiss}/>
 </div>;
}
