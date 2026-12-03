'use client';
import {useMemo,useState} from 'react';
import {SEED_FOODS,SEED_EXERCISES} from '@/lib/seed-catalog';
import {MEALS, type LibraryExercise,type LibraryFood,exerciseCategoryName} from '@/lib/catalog';

type FoodSelection = {name:string;portion:string;instructions:string;recipe_url:string|null;instagram_url:string|null;meal_type?:string};
type ExerciseSelection = {name_fa:string;name_en:string;instructions:string;video_url:string|null;category:string;sets?:number;reps?:string;rest_seconds?:number|null};
type Props = {mode:'food'; owned:LibraryFood[];onPick:(food:FoodSelection)=>void} | {mode:'exercise';owned:LibraryExercise[];onPick:(exercise:ExerciseSelection)=>void};
export function CatalogPicker(props:Props){
 const [query,setQuery]=useState('');const [group,setGroup]=useState('all');const [source,setSource]=useState<'all'|'own'|'starter'>('all');
 const exercises=props.mode==='exercise';
 const rows=useMemo(()=>{
  const seeds=exercises?SEED_EXERCISES:SEED_FOODS;
  const custom=props.owned.map(x=>({...x,id:`own-${x.id}`,source:'own'}));
  const combined=[...(source==='own'?[]:seeds.map(x=>({...x,source:'starter'}))),...(source==='starter'?[]:custom)];
  return combined.filter(x=>{
   const row=x as Record<string,unknown>;
   const haystack=[row.name,row.name_fa,row.name_en,row.muscle,row.equipment,row.portion].filter(Boolean).join(' ').toLowerCase();
   return (!query||haystack.includes(query.toLowerCase().trim()))&&(group==='all'||(exercises?row.muscle===group:row.meal_type===group||row.meal_type===undefined));
  });
 },[props.owned,source,exercises,query,group]);
 const groups=exercises?[...new Set(SEED_EXERCISES.map(x=>x.muscle))]:MEALS.map(x=>x.key);
 function select(row:Record<string,unknown>){
  if(props.mode==='food')props.onPick({name:String(row.name),portion:String(row.portion||''),instructions:String(row.instructions||''),recipe_url:typeof row.recipe_url==='string'?row.recipe_url:null,instagram_url:typeof row.instagram_url==='string'?row.instagram_url:null,meal_type:typeof row.meal_type==='string'?row.meal_type:undefined});
  else props.onPick({name_fa:String(row.name_fa),name_en:String(row.name_en||''),instructions:String(row.instructions||''),video_url:typeof row.video_url==='string'?row.video_url:null,category:String(row.category||'main'),sets:typeof row.sets==='number'?row.sets:3,reps:typeof row.reps==='string'?row.reps:'۱۰–۱۲',rest_seconds:typeof row.rest_seconds==='number'?row.rest_seconds:null});
 }
 return <div className="catalog-picker"><div className="row between"><div><h3>انتخاب از کتابخانه {exercises?'تمرین‌ها':'غذاها'}</h3><p className="muted small-text">{exercises?'جست‌وجو بر اساس نام، عضله یا تجهیزات':'جست‌وجو و فیلتر وعده؛ مقدار را برای شاگرد تنظیم کن'}</p></div><span className="pill">{rows.length} مورد</span></div>
  <div className="catalog-filters"><label className="grow">جست‌وجو<input type="search" value={query} placeholder={exercises?'مثلاً اسکوات، Dumbbell، سینه':'مثلاً مرغ، عدسی، صبحانه'} onChange={e=>setQuery(e.target.value)}/></label><label>دسته<select value={group} onChange={e=>setGroup(e.target.value)}><option value="all">همه دسته‌ها</option>{groups.map(g=><option key={g} value={g}>{exercises?g:MEALS.find(x=>x.key===g)?.title||g}</option>)}</select></label><label>منبع<select value={source} onChange={e=>setSource(e.target.value as 'all'|'own'|'starter')}><option value="all">همه</option><option value="starter">آماده FitFlow</option><option value="own">کتابخانه من</option></select></label></div>
  <div className="catalog-results" aria-label="نتایج جست‌وجوی کتابخانه">{rows.map((row,i)=>{
   const r=row as Record<string,unknown>;
   return <div className="catalog-item" key={`${String(r.id)}-${i}`}><span className="catalog-icon" aria-hidden="true">{exercises?'🏋️':String(r.icon||'🥗')}</span><div className="grow"><b>{String(exercises?r.name_fa:r.name)}</b>{exercises?<><small dir="ltr">{String(r.name_en||'')}</small><small>{String(r.muscle||exerciseCategoryName(String(r.category||'main')))} · {String(r.equipment||'اختصاصی')}</small></>:<><small>{String(r.portion||'مقدار موردنظر مربی')}</small><small>{MEALS.find(x=>x.key===r.meal_type)?.title||'غذای اختصاصی'}</small></>}{r.source==='own'&&<span className="pill">شخصی</span>}</div><button type="button" className="secondary small" onClick={()=>select(r)} aria-label={`انتخاب ${String(exercises?r.name_fa:r.name)}`}>انتخاب +</button></div>;
  })}{!rows.length&&<div className="empty">موردی پیدا نشد. می‌تونی مورد اختصاصی بسازی و مشخص کنی به کتابخانه اضافه بشه یا نه.</div>}</div>
 </div>;
}
