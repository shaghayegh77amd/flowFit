'use client';
import {useCallback,useEffect,useState} from 'react';
import {useRouter} from 'next/navigation';
import {createClient} from '@/lib/supabase/browser';
import {FitIcon} from '@/components/ui/FitIcon';
import {AnimationThumb} from '@/components/coach/builder/AnimationPicker';
import {animationKeyFor,animationKeyForCatalog} from '@/lib/exerciseAnimations';
import {Toast} from '@/components/ui/Toast';
import {LibraryEditor,type EditorTarget} from '@/components/coach/library/LibraryEditor';
import {SEED_EXERCISES,SEED_FOODS} from '@/lib/seed-catalog';
import {exerciseCategoryName,mealName,type LibraryFood,type LibraryExercise,type MealType,type ExerciseCategory} from '@/lib/catalog';

const starterKey=(id:string)=>`starter:${id}`;
const matches=(q:string,...parts:(string|null|undefined)[])=>!q||parts.filter(Boolean).join(' ').toLowerCase().includes(q);

export function LibraryManager({coachId,foods:initialFoods,exercises:initialExercises,extended}:{coachId:string;foods:LibraryFood[];exercises:LibraryExercise[];extended:{food:boolean;exercise:boolean}}){
 const router=useRouter();
 const [tab,setTab]=useState<'food'|'exercise'>('food'),[query,setQuery]=useState(''),[showStarter,setShowStarter]=useState(false);
 const [foods,setFoods]=useState(initialFoods),[exercises,setExercises]=useState(initialExercises);
 const [target,setTarget]=useState<EditorTarget|null>(null),[busy,setBusy]=useState(''),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const dismiss=useCallback(()=>{setError('');setNotice('');},[]);
 // Server data wins after a refresh (e.g. another tab edited the library).
 useEffect(()=>setFoods(initialFoods),[initialFoods]);
 useEffect(()=>setExercises(initialExercises),[initialExercises]);
 // Program editor links here as #food-<id> / #exercise-<id>: open that tab and bring the item into view.
 useEffect(()=>{const id=window.location.hash.slice(1);if(!id)return;setTab(id.startsWith('exercise-')?'exercise':'food');
  requestAnimationFrame(()=>{const el=document.getElementById(id);el?.scrollIntoView({block:'center'});el?.classList.add('library-target');});},[]);

 function saved(row:LibraryFood|LibraryExercise,verb:'created'|'updated'){
  const name='name' in row?row.name:row.name_fa;
  if(target?.kind==='food'){const f=row as LibraryFood;setFoods(list=>verb==='updated'?list.map(x=>x.id===f.id?f:x):[f,...list]);}
  else{const w=row as LibraryExercise;setExercises(list=>verb==='updated'?list.map(x=>x.id===w.id?w:x):[w,...list]);}
  setTarget(null);setError('');setNotice(verb==='updated'?`تغییرات «${name}» ذخیره شد.`:`«${name}» به کتابخانه من اضافه شد.`);
  router.refresh();
 }
 async function remove(id:string,name:string){
  if(!window.confirm(`«${name}» از کتابخانه حذف شود؟ روی برنامه‌های فعلی اثری ندارد.`))return;
  setError('');setNotice('');setBusy(id);
  const {error:err}=await createClient().from(tab==='food'?'coach_food_library':'coach_exercise_library').delete().eq('id',id).eq('coach_id',coachId);
  setBusy('');
  if(err){setError('حذف انجام نشد: '+err.message);return;}
  if(tab==='food')setFoods(l=>l.filter(x=>x.id!==id));else setExercises(l=>l.filter(x=>x.id!==id));
  setNotice(`«${name}» حذف شد.`);router.refresh();
 }

 const q=query.trim().toLowerCase();
 const shownFoods=foods.filter(f=>matches(q,f.name,f.portion,f.description,f.ingredients));
 const shownExercises=exercises.filter(w=>matches(q,w.name_fa,w.name_en,w.muscle,w.equipment));
 const copiedKeys=new Set([...foods,...exercises].map(x=>x.external_key).filter(Boolean));
 const starterFoods=SEED_FOODS.filter(f=>matches(q,f.name,f.portion));
 const starterExercises=SEED_EXERCISES.filter(w=>matches(q,w.name_fa,w.name_en,w.muscle,w.equipment));
 const total=tab==='food'?foods.length:exercises.length,shown=tab==='food'?shownFoods.length:shownExercises.length;
 const starterCount=tab==='food'?starterFoods.length:starterExercises.length;
 const fa=(n:number)=>n.toLocaleString('fa-IR');

 return <div className="pe-stack">
  <div className="lib-toolbar">
   <div className="pe-tabs standalone" role="tablist" aria-label="نوع مورد"><button role="tab" type="button" aria-selected={tab==='food'} className={tab==='food'?'active':''} onClick={()=>setTab('food')}><FitIcon name="food" size={17}/> غذاها <span className="pe-tab-count">{fa(foods.length)}</span></button><button role="tab" type="button" aria-selected={tab==='exercise'} className={tab==='exercise'?'active':''} onClick={()=>setTab('exercise')}><FitIcon name="dumbbell" size={17}/> حرکات <span className="pe-tab-count">{fa(exercises.length)}</span></button></div>
   <label className="cp-search"><FitIcon name="search" size={18}/><span className="sr-only">جستجو در کتابخانه</span><input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder={tab==='food'?'جستجوی غذا، مواد یا مقدار…':'جستجوی حرکت، عضله یا تجهیزات…'}/></label>
   <button type="button" onClick={()=>setTarget({kind:tab,mode:'new'})}><FitIcon name="plus" size={17}/> {tab==='food'?'غذای جدید':'حرکت جدید'}</button>
  </div>

  <section className="sa-card pe-list-card" aria-labelledby="lib-list-title"><div className="sa-row-between"><div><h2 id="lib-list-title">{tab==='food'?'غذاهای من':'حرکات من'}</h2><p className="sa-muted-small">ویرایش هر مورد فقط کتابخانه رو تغییر می‌ده؛ برنامه‌های ساخته‌شده مقدارهای خودشون رو نگه می‌دارن.</p></div></div>
   <div className="pe-rows">{tab==='food'?shownFoods.map(f=><article className="pe-row lib-row" id={`food-${f.id}`} key={f.id}>
     {f.image_url?/* eslint-disable-next-line @next/next/no-img-element -- coach-supplied HTTPS image */<img className="lib-thumb" src={f.image_url} alt="" referrerPolicy="no-referrer" loading="lazy"/>:<span className="lib-thumb placeholder" aria-hidden="true"><FitIcon name="food" size={20}/></span>}
     <div className="pe-row-main"><div className="pe-row-title"><b>{f.name}</b>{f.meal_type&&<span className="sa-tag">{mealName(f.meal_type)}</span>}{f.external_key?.startsWith('starter:')&&<span className="sa-tag peach">کپی از آماده</span>}</div>
      {(f.portion||f.source_text)&&<p className="pe-row-portion"><FitIcon name="target" size={13}/> {f.portion||f.source_text}</p>}
      {(f.description||f.instructions)&&<p className="pe-row-note">{f.description||f.instructions}</p>}
      <div className="pe-row-meta">{f.ingredients?.trim()&&<span className="sa-tag">مواد لازم</span>}{f.recipe_url&&<span className="sa-tag">دستور پخت</span>}{f.instagram_url&&<span className="sa-tag">اینستاگرام</span>}</div></div>
     <div className="pe-row-actions"><button type="button" className="secondary small lib-edit" onClick={()=>setTarget({kind:'food',mode:'edit',item:f})} aria-label={`ویرایش ${f.name}`}><FitIcon name="edit" size={15}/><span>ویرایش</span></button><button type="button" className="danger small" disabled={busy===f.id} onClick={()=>remove(f.id,f.name)} aria-label={`حذف ${f.name}`}><FitIcon name="x" size={15}/></button></div>
    </article>)
    :shownExercises.map(w=><article className="pe-row lib-row" id={`exercise-${w.id}`} key={w.id}>
     {w.image_url?/* eslint-disable-next-line @next/next/no-img-element -- coach-supplied HTTPS image */<img className="lib-thumb" src={w.image_url} alt="" referrerPolicy="no-referrer" loading="lazy"/>:<AnimationThumb animationKey={w.animation_key} nameEn={w.name_en} size={52}/>}
     <div className="pe-row-main"><div className="pe-row-title"><b>{w.name_fa}</b><span className="sa-tag">{exerciseCategoryName(w.category)}</span>{w.external_key?.startsWith('starter:')&&<span className="sa-tag peach">کپی از آماده</span>}</div>
      {w.name_en&&<p className="pe-row-en" dir="ltr" lang="en">{w.name_en}</p>}
      {(w.muscle||w.equipment)&&<p className="pe-row-dose"><span>{[w.muscle,w.equipment].filter(Boolean).join(' · ')}</span></p>}
      {(w.description||w.instructions)&&<p className="pe-row-note">{w.description||w.instructions}</p>}
      <div className="pe-row-meta">{animationKeyFor(w)?<span className="sa-tag"><FitIcon name="sparkles" size={12}/> انیمیشن فیت‌فلو</span>:<span className="pe-muted">بدون انیمیشن</span>}</div></div>
     <div className="pe-row-actions"><button type="button" className="secondary small lib-edit" onClick={()=>setTarget({kind:'exercise',mode:'edit',item:w})} aria-label={`ویرایش ${w.name_fa}`}><FitIcon name="edit" size={15}/><span>ویرایش</span></button><button type="button" className="danger small" disabled={busy===w.id} onClick={()=>remove(w.id,w.name_fa)} aria-label={`حذف ${w.name_fa}`}><FitIcon name="x" size={15}/></button></div>
    </article>)}
    {total===0?<div className="cp-empty small">کتابخانه {tab==='food'?'غذاهای':'حرکات'} شما خالیه. با «{tab==='food'?'غذای جدید':'حرکت جدید'}» شروع کن یا از کتابخانه آماده پایین یک نسخه شخصی بساز.</div>:shown===0&&<div className="cp-empty small">موردی با «{query}» در کتابخانه شما پیدا نشد.</div>}</div>
  </section>

  <section className="sa-card pe-list-card" aria-labelledby="starter-title">
   <div className="sa-row-between"><div><h2 id="starter-title">کتابخانه آماده FitFlow</h2><p className="sa-muted-small">مشترک و فقط‌خواندنی. برای تغییر، یک نسخه شخصی در کتابخانه خودت بساز.</p></div>
    <button type="button" className="secondary small" aria-expanded={showStarter} aria-controls="starter-list" onClick={()=>setShowStarter(v=>!v)}>{showStarter?'بستن':`نمایش ${fa(starterCount)} مورد`}</button></div>
   {showStarter&&<div className="pe-rows lib-starter" id="starter-list">{tab==='food'?starterFoods.map(f=>{const copied=copiedKeys.has(starterKey(f.id));return <article className="pe-row lib-row" key={f.id}>
     <span className="lib-thumb placeholder" aria-hidden="true">{f.icon}</span>
     <div className="pe-row-main"><div className="pe-row-title"><b>{f.name}</b><span className="sa-tag">{mealName(f.meal_type)}</span></div><p className="pe-row-portion"><FitIcon name="target" size={13}/> {f.portion}</p></div>
     <div className="pe-row-actions">{copied?<span className="sa-tag mint"><FitIcon name="check" size={12}/> در کتابخانه من</span>:<button type="button" className="secondary small" aria-label={`کپی و ویرایش ${f.name}`} onClick={()=>setTarget({kind:'food',mode:'copy',seedKey:starterKey(f.id),item:{name:f.name,portion:f.portion,instructions:f.instructions,recipe_url:f.recipe_url,instagram_url:f.instagram_url,meal_type:f.meal_type as MealType}})}><FitIcon name="layers" size={15}/><span>کپی و ویرایش</span></button>}</div>
    </article>;})
    :starterExercises.map(w=>{const copied=copiedKeys.has(starterKey(w.id));return <article className="pe-row lib-row" key={w.id}>
     <AnimationThumb animationKey={animationKeyForCatalog(w.id)} size={52}/>
     <div className="pe-row-main"><div className="pe-row-title"><b>{w.name_fa}</b><span className="sa-tag">{exerciseCategoryName(w.category)}</span></div><p className="pe-row-en" dir="ltr" lang="en">{w.name_en}</p><p className="pe-row-dose"><span>{w.muscle} · {w.equipment}</span></p></div>
     <div className="pe-row-actions">{copied?<span className="sa-tag mint"><FitIcon name="check" size={12}/> در کتابخانه من</span>:<button type="button" className="secondary small" aria-label={`کپی و ویرایش ${w.name_fa}`} onClick={()=>setTarget({kind:'exercise',mode:'copy',seedKey:starterKey(w.id),item:{name_fa:w.name_fa,name_en:w.name_en,instructions:w.instructions,animation_key:animationKeyForCatalog(w.id),category:w.category as ExerciseCategory,muscle:w.muscle,equipment:w.equipment}})}><FitIcon name="layers" size={15}/><span>کپی و ویرایش</span></button>}</div>
    </article>;})}
    {starterCount===0&&<div className="cp-empty small">موردی با «{query}» در کتابخانه آماده نیست.</div>}</div>}
  </section>

  {target&&<LibraryEditor key={target.mode+('item' in target&&'id' in target.item?String(target.item.id):'')} target={target} extended={extended[target.kind]} coachId={coachId} onClose={()=>setTarget(null)} onSaved={saved}/>}
  <Toast error={error} message={notice} onDismiss={dismiss}/>
 </div>;
}
