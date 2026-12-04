'use client';
import {useEffect,useMemo,useRef,useState} from 'react';
import {FitIcon} from '@/components/ui/FitIcon';
import {SEED_EXERCISES,SEED_FOODS} from '@/lib/seed-catalog';
import {EXERCISE_CATEGORIES,MEALS,exerciseCategoryName,type ExerciseCategory,type LibraryExercise,type LibraryFood,type MealType} from '@/lib/catalog';
import {emptyExercise,emptyFood,exercisePayload,fa,foodPayload,type ExerciseForm,type FieldErrors,type FoodForm} from './model';
import {animationKeyForCatalog,animationKeyFor} from '@/lib/exerciseAnimations';
import {AnimationPicker,AnimationThumb} from './AnimationPicker';

type Source='all'|'own';
type Row={key:string;source:'starter'|'own';title:string;subtitle:string;detail:string;icon:string;haystack:string;meal?:string|null;muscle?:string;equipment?:string;category?:string;animation?:string|null};
type FoodRow=Row&{pick:Partial<FoodForm>};
type ExerciseRow=Row&{pick:Partial<ExerciseForm>};
type Target={label:string;names:Set<string>}|null;

const norm=(s:string)=>s.toLowerCase().replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/‌/g,' ').trim();

function foodRows(owned:LibraryFood[]):FoodRow[]{
 const seeds=SEED_FOODS.map(x=>({key:x.id,source:'starter' as const,title:x.name,subtitle:x.portion||'مقدار موردنظر مربی',detail:MEALS.find(m=>m.key===x.meal_type)?.title??'',icon:x.icon||'🥗',meal:x.meal_type,
  haystack:norm([x.name,x.portion].join(' ')),pick:{name:x.name,portion:x.portion??'',instructions:x.instructions??'',recipe_url:x.recipe_url??'',instagram_url:x.instagram_url??''}}));
 const own=owned.map(x=>({key:`own-${x.id}`,source:'own' as const,title:x.name,subtitle:x.portion||'مقدار موردنظر مربی',detail:(x.meal_type&&MEALS.find(m=>m.key===x.meal_type)?.title)||'غذای اختصاصی',icon:'🥗',meal:x.meal_type??null,
  haystack:norm([x.name,x.portion,x.ingredients??''].join(' ')),pick:{name:x.name,portion:x.portion??'',instructions:x.instructions??'',recipe_url:x.recipe_url??'',instagram_url:x.instagram_url??'',ingredients:x.ingredients??'',image_url:x.image_url??''}}));
 return [...own,...seeds];
}
function exerciseRows(owned:LibraryExercise[]):ExerciseRow[]{
 const seeds=SEED_EXERCISES.map(x=>({key:x.id,source:'starter' as const,title:x.name_fa,subtitle:x.name_en,detail:`${x.muscle} · ${x.equipment}`,icon:'🏋️',muscle:x.muscle,equipment:x.equipment,category:x.category,
  haystack:norm([x.name_fa,x.name_en,x.muscle,x.equipment].join(' ')),animation:animationKeyForCatalog(x.id),
  pick:{name_fa:x.name_fa,name_en:x.name_en??'',instructions:x.instructions??'',animation_key:animationKeyForCatalog(x.id)??'',category:x.category as ExerciseCategory,sets:String(x.sets??3),reps:x.reps??'۱۰–۱۲',rest_seconds:x.rest_seconds!=null?String(x.rest_seconds):''}}));
 const own=owned.map(x=>({key:`own-${x.id}`,source:'own' as const,title:x.name_fa,subtitle:x.name_en,detail:[x.muscle||exerciseCategoryName(x.category||'main'),x.equipment||'اختصاصی'].join(' · '),icon:'🏋️',muscle:x.muscle||undefined,equipment:x.equipment||undefined,category:x.category,
  haystack:norm([x.name_fa,x.name_en,x.muscle??'',x.equipment??''].join(' ')),animation:animationKeyFor(x),
  pick:{name_fa:x.name_fa,name_en:x.name_en??'',instructions:x.instructions??'',animation_key:animationKeyFor(x)??'',category:x.category||'main',sets:'3',reps:'۱۰–۱۲',rest_seconds:''}}));
 return [...own,...seeds];
}
const unique=(xs:(string|undefined)[])=>[...new Set(xs.filter((x):x is string=>Boolean(x)))];

type Props=
 |{mode:'food';owned:LibraryFood[];target:Target;activeMeal:MealType;onAdd:(pick:Partial<FoodForm>)=>void;onCreate:(form:FoodForm,saveToLibrary:boolean)=>void}
 |{mode:'exercise';owned:LibraryExercise[];target:Target;onAdd:(pick:Partial<ExerciseForm>)=>void;onCreate:(form:ExerciseForm,saveToLibrary:boolean)=>void};

/** Searchable starter + coach library. Adding never leaves the panel, so several items go in quickly. */
export function LibraryPanel(props:Props){
 const exercises=props.mode==='exercise';
 const [query,setQuery]=useState(''),[source,setSource]=useState<Source>('all'),[forMeal,setForMeal]=useState(false);
 const [muscle,setMuscle]=useState(''),[equipment,setEquipment]=useState(''),[category,setCategory]=useState('');
 const [creating,setCreating]=useState(false),[justAdded,setJustAdded]=useState<string[]>([]);
 const rows:Row[]=useMemo(()=>props.mode==='food'?foodRows(props.owned):exerciseRows(props.owned),[props.mode,props.owned]);
 const muscles=useMemo(()=>unique(rows.map(r=>r.muscle)),[rows]),equipments=useMemo(()=>unique(rows.map(r=>r.equipment)),[rows]);
 const activeMeal=props.mode==='food'?props.activeMeal:null;
 const q=norm(query);
 const results=rows.filter(r=>(!q||r.haystack.includes(q))&&(source==='all'||r.source==='own')
  &&(!forMeal||!activeMeal||r.meal===activeMeal||r.meal==null)
  &&(!muscle||r.muscle===muscle)&&(!equipment||r.equipment===equipment)&&(!category||r.category===category));
 const filtered=Boolean(q||source!=='all'||forMeal||muscle||equipment||category);
 const target=props.target,noun=exercises?'حرکت':'غذا';

 function add(row:Row){
  if(!target)return;
  if(props.mode==='food')props.onAdd((row as FoodRow).pick);else props.onAdd((row as ExerciseRow).pick);
  // Each add confirms on its own button for a moment, so quick multi-adds stay legible.
  setJustAdded(k=>[...k,row.key]);setTimeout(()=>setJustAdded(k=>k.filter(x=>x!==row.key)),1600);
 }
 function clearFilters(){setQuery('');setSource('all');setForMeal(false);setMuscle('');setEquipment('');setCategory('');}

 if(creating&&target)return <div className="pb-lib">
  <CustomItemForm {...(props.mode==='food'?{mode:'food',meal:props.activeMeal,onSubmit:props.onCreate}:{mode:'exercise',onSubmit:props.onCreate})} initialName={query} targetLabel={target.label} onDone={()=>{setCreating(false);setQuery('');}}/>
 </div>;

 return <div className="pb-lib">
  <div className="pb-lib-head">
   <div className="pb-lib-title"><b>کتابخانه {exercises?'تمرین‌ها':'غذاها'}</b>{target?<span className="pb-lib-target">افزودن به: <b>{target.label}</b></span>:<span className="pb-lib-target muted">{exercises?'ابتدا یک روز را باز کن':'ابتدا یک وعده را انتخاب کن'}</span>}</div>
   <label className="cp-search pb-lib-search"><FitIcon name="search" size={16}/><span className="sr-only">جست‌وجو در کتابخانه</span>
    <input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder={exercises?'نام، عضله یا تجهیزات…':'نام غذا یا ماده اصلی…'} enterKeyHint="search"/></label>
   <div className="pb-lib-filters" role="group" aria-label="فیلترها">
    <button type="button" className={`chip ${source==='all'&&!forMeal?'active':''}`} aria-pressed={source==='all'&&!forMeal} onClick={()=>{setSource('all');setForMeal(false);}}>همه</button>
    {props.mode==='food'&&<button type="button" className={`chip ${forMeal?'active':''}`} aria-pressed={forMeal} onClick={()=>setForMeal(v=>!v)}>مناسب {MEALS.find(m=>m.key===props.activeMeal)?.title}</button>}
    <button type="button" className={`chip ${source==='own'?'active':''}`} aria-pressed={source==='own'} onClick={()=>setSource(s=>s==='own'?'all':'own')}>کتابخانه من{props.owned.length>0&&<span className="cp-count">{fa(props.owned.length)}</span>}</button>
   </div>
   {exercises&&<div className="pb-lib-selects">
    <label><span className="sr-only">عضله</span><select value={muscle} onChange={e=>setMuscle(e.target.value)} aria-label="فیلتر عضله"><option value="">همه عضلات</option>{muscles.map(m=><option key={m}>{m}</option>)}</select></label>
    <label><span className="sr-only">تجهیزات</span><select value={equipment} onChange={e=>setEquipment(e.target.value)} aria-label="فیلتر تجهیزات"><option value="">همه تجهیزات</option>{equipments.map(m=><option key={m}>{m}</option>)}</select></label>
    <label><span className="sr-only">بخش</span><select value={category} onChange={e=>setCategory(e.target.value)} aria-label="فیلتر بخش تمرین"><option value="">همه بخش‌ها</option>{EXERCISE_CATEGORIES.map(c=><option key={c.key} value={c.key}>{c.title}</option>)}</select></label>
   </div>}
   <div className="pb-lib-meta"><span>{fa(results.length)} مورد</span>{filtered&&<button type="button" className="pb-link" onClick={clearFilters}>پاک کردن فیلترها</button>}
    <button type="button" className="pb-link strong" disabled={!target} onClick={()=>setCreating(true)}><FitIcon name="plus" size={14}/> {noun} اختصاصی</button></div>
  </div>
  <ul className="pb-lib-results" aria-label="نتایج کتابخانه">{results.map(r=>{
   const inTarget=target?.names.has(r.title);
   return <li key={r.key} className="pb-lib-item">
    {exercises?<AnimationThumb animationKey={r.animation} size={40}/>:<span className="catalog-icon" aria-hidden="true">{r.icon}</span>}
    <span className="pb-lib-copy"><b>{r.title}</b>{r.subtitle&&<small dir={exercises?'ltr':undefined}>{r.subtitle}</small>}<small>{r.detail}{r.source==='own'&&<span className="pill">شخصی</span>}{inTarget&&<span className="pb-in-target"><FitIcon name="check" size={11}/> در برنامه</span>}</small></span>
    <button type="button" className={`pb-add ${justAdded.includes(r.key)?'done':''}`} disabled={!target} onClick={()=>add(r)} aria-label={target?`افزودن ${r.title} به ${target.label}`:`افزودن ${r.title}`}>
     {justAdded.includes(r.key)?<><FitIcon name="check" size={15}/><span>اضافه شد</span></>:<><FitIcon name="plus" size={15}/><span>افزودن</span></>}</button>
   </li>;})}
   {!results.length&&<li className="cp-empty small">موردی پیدا نشد.{target&&<button type="button" className="secondary small" onClick={()=>setCreating(true)}><FitIcon name="plus" size={14}/> {query.trim()?`ساخت «${query.trim()}»`:`ساخت ${noun} اختصاصی`}</button>}</li>}
  </ul>
 </div>;
}

type CustomProps={initialName:string;targetLabel:string;onDone:()=>void}&(
 |{mode:'food';meal:MealType;onSubmit:(form:FoodForm,saveToLibrary:boolean)=>void}
 |{mode:'exercise';onSubmit:(form:ExerciseForm,saveToLibrary:boolean)=>void});

/** A custom item for this program only, optionally also kept in the coach's library. */
function CustomItemForm(props:CustomProps){
 const food=props.mode==='food';
 const [form,setForm]=useState<Record<string,string>>(():Record<string,string>=>food?{name:props.initialName,portion:'',instructions:''}:{name_fa:props.initialName,name_en:'',category:'main',sets:'3',reps:'',rest_seconds:'',animation_key:''});
 const [save,setSave]=useState(false),[errors,setErrors]=useState<FieldErrors>({});
 const first=useRef<HTMLInputElement>(null);
 useEffect(()=>{first.current?.focus({preventScroll:true});},[]);
 const set=(k:string)=>(e:React.ChangeEvent<HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement>)=>{const v=e.target.value;setForm(f=>({...f,[k]:v}));setErrors(x=>{if(!x[k])return x;const n={...x};delete n[k];return n;});};
 function submit(e:React.FormEvent){
  e.preventDefault();
  if(props.mode==='food'){
   const full:FoodForm={...emptyFood(props.meal),name:form.name,portion:form.portion,instructions:form.instructions};
   const {errors:found}=foodPayload(full);setErrors(found);if(Object.keys(found).length)return;
   props.onSubmit(full,save);
  }else{
   // Day and position are assigned by the builder when the item lands in the open day.
   const full:ExerciseForm={...emptyExercise(0,0),name_fa:form.name_fa,name_en:form.name_en,category:form.category as ExerciseCategory,sets:form.sets,reps:form.reps,rest_seconds:form.rest_seconds,animation_key:form.animation_key};
   const {errors:found}=exercisePayload(full);setErrors(found);if(Object.keys(found).length)return;
   props.onSubmit(full,save);
  }
  props.onDone();
 }
 const err=(k:string)=>errors[k]&&<span className="sa-field-error" id={`pb-custom-${k}-err`}>{errors[k]}</span>;
 const aria=(k:string)=>({id:`pb-custom-${k}`,'aria-invalid':errors[k]?true:undefined,'aria-describedby':errors[k]?`pb-custom-${k}-err`:undefined});
 return <form className="pb-custom" onSubmit={submit} noValidate aria-labelledby="pb-custom-title">
  <div className="pb-custom-head"><button type="button" className="sa-icon-button" aria-label="بازگشت به کتابخانه" onClick={props.onDone}><FitIcon name="arrow" size={17}/></button>
   <div><b id="pb-custom-title">{food?'غذای اختصاصی':'حرکت اختصاصی'}</b><small>افزودن به {props.targetLabel}</small></div></div>
  <div className="pb-custom-body">
  {food?<>
   <div className="sa-field"><label htmlFor="pb-custom-name">نام غذا<span className="pe-required" aria-hidden="true"> *</span></label><input ref={first} {...aria('name')} value={form.name} maxLength={120} onChange={set('name')} placeholder="مثلاً مرغ گریل و برنج"/>{err('name')}</div>
   <div className="sa-field"><label htmlFor="pb-custom-portion">مقدار تأییدشده<span className="pe-required" aria-hidden="true"> *</span></label><input {...aria('portion')} value={form.portion} maxLength={300} onChange={set('portion')} placeholder="۱۵۰ گرم مرغ + ۱۲۰ گرم برنج پخته"/>{err('portion')}</div>
   <div className="sa-field"><label htmlFor="pb-custom-instructions">توضیح مربی</label><textarea {...aria('instructions')} rows={2} maxLength={4000} value={form.instructions} onChange={set('instructions')}/></div>
  </>:<>
   <div className="pb-grid">
    <div className="sa-field"><label htmlFor="pb-custom-name_fa">نام فارسی<span className="pe-required" aria-hidden="true"> *</span></label><input ref={first} {...aria('name_fa')} value={form.name_fa} maxLength={120} onChange={set('name_fa')} placeholder="پرس پا"/>{err('name_fa')}</div>
    <div className="sa-field"><label htmlFor="pb-custom-name_en">نام انگلیسی</label><input {...aria('name_en')} dir="ltr" lang="en" value={form.name_en} maxLength={120} onChange={set('name_en')} placeholder="Leg Press"/></div>
   </div>
   <div className="sa-field"><label htmlFor="pb-custom-category">بخش تمرین</label><select {...aria('category')} value={form.category} onChange={set('category')}>{EXERCISE_CATEGORIES.map(c=><option key={c.key} value={c.key}>{c.title}</option>)}</select></div>
   <div className="pb-dose">
    <div className="sa-field pb-field"><label htmlFor="pb-custom-sets">ست</label><input {...aria('sets')} inputMode="numeric" value={form.sets} onChange={set('sets')}/>{err('sets')}</div>
    <div className="sa-field pb-field"><label htmlFor="pb-custom-reps">تکرار / زمان<span className="pe-required" aria-hidden="true"> *</span></label><input {...aria('reps')} value={form.reps} maxLength={60} onChange={set('reps')} placeholder="۱۲"/>{err('reps')}</div>
    <div className="sa-field pb-field"><label htmlFor="pb-custom-rest_seconds">استراحت (ث)</label><input {...aria('rest_seconds')} inputMode="numeric" value={form.rest_seconds} onChange={set('rest_seconds')} placeholder="—"/>{err('rest_seconds')}</div>
   </div>
   <AnimationPicker id="pb-custom-animation" value={form.animation_key} nameFa={form.name_fa} nameEn={form.name_en} onChange={k=>setForm(f=>({...f,animation_key:k}))}/>
  </>}
  <label className="check-row pb-save-lib"><input type="checkbox" checked={save} onChange={e=>setSave(e.target.checked)}/><span>در کتابخانه من هم ذخیره شود<small>برای برنامه‌های بعدی؛ تغییرات این برنامه روی نسخه کتابخانه اثری ندارد.</small></span></label>
  </div>
  <div className="pb-custom-foot"><button type="button" className="secondary" onClick={props.onDone}>انصراف</button><button type="submit"><FitIcon name="plus" size={15}/> افزودن به {props.targetLabel}</button></div>
 </form>;
}
