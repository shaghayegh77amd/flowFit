'use client';
import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {createClient} from '@/lib/supabase/browser';
import {EXERCISE_CATEGORIES,type LibraryFood,type LibraryExercise,validHttpUrl} from '@/lib/catalog';
export function LibraryManager({coachId,foods,exercises}:{coachId:string;foods:LibraryFood[];exercises:LibraryExercise[]}){
 const router=useRouter();const [tab,setTab]=useState<'food'|'exercise'>('food'),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const [food,setFood]=useState({name:'',portion:'',instructions:'',recipe_url:'',instagram_url:''});
 const [exercise,setExercise]=useState({name_fa:'',name_en:'',instructions:'',video_url:'',category:'main'});
 async function add(){setError('');setNotice('');setBusy(true);const db=createClient();let err;
  if(tab==='food'){
   if(food.name.trim().length<2){setError('نام غذا رو وارد کن.');setBusy(false);return;}
   if((food.recipe_url&&!validHttpUrl(food.recipe_url))||(food.instagram_url&&!validHttpUrl(food.instagram_url))){setError('لینک‌ها باید HTTPS باشند.');setBusy(false);return;}
   const result=await db.from('coach_food_library').insert({coach_id:coachId,name:food.name.trim(),portion:food.portion.trim(),instructions:food.instructions.trim(),recipe_url:validHttpUrl(food.recipe_url),instagram_url:validHttpUrl(food.instagram_url)});err=result.error;
   if(!err)setFood({name:'',portion:'',instructions:'',recipe_url:'',instagram_url:''});
  }else{
   if(exercise.name_fa.trim().length<2){setError('نام حرکت رو وارد کن.');setBusy(false);return;}
   if(exercise.video_url&&!validHttpUrl(exercise.video_url)){setError('لینک ویدیو باید HTTPS باشه.');setBusy(false);return;}
   const result=await db.from('coach_exercise_library').insert({coach_id:coachId,name_fa:exercise.name_fa.trim(),name_en:exercise.name_en.trim(),instructions:exercise.instructions.trim(),video_url:validHttpUrl(exercise.video_url),category:exercise.category});err=result.error;
   if(!err)setExercise({name_fa:'',name_en:'',instructions:'',video_url:'',category:'main'});
  }
  if(err)setError('ثبت ناموفق بود: '+err.message);else{setNotice('در کتابخانه ذخیره شد ✓');router.refresh();}setBusy(false);
 }
 async function remove(id:string){if(!window.confirm('از کتابخانه حذف شود؟ (روی برنامه‌های فعلی اثری ندارد)'))return;
  const {error:err}=await createClient().from(tab==='food'?'coach_food_library':'coach_exercise_library').delete().eq('id',id).eq('coach_id',coachId);
  if(err)setError(err.message);else router.refresh();
 }
 return <div className="stack"><div className="segmented"><button className={tab==='food'?'active':''} onClick={()=>setTab('food')}>🍽 غذاهای پرکاربرد ({foods.length})</button><button className={tab==='exercise'?'active':''} onClick={()=>setTab('exercise')}>🏋️ حرکات پرکاربرد ({exercises.length})</button></div>
  <div className="editor-columns"><section className="card"><h2>{tab==='food'?'غذاهای کتابخانه':'حرکات کتابخانه'}</h2><p className="muted">این موارد مستقل از برنامه شاگردها هستند و می‌تونی در هر برنامه دوباره استفاده‌شون کنی.</p>
  <div className="list section">{tab==='food'?foods.map(f=><div className="item" key={f.id}><div><b>{f.name}</b><small>{f.portion}</small></div><button className="danger small" onClick={()=>remove(f.id)}>حذف</button></div>):exercises.map(w=><div className="item" key={w.id}><div><b>{w.name_fa}</b><small>{w.name_en}</small></div><button className="danger small" onClick={()=>remove(w.id)}>حذف</button></div>)}{(tab==='food'?foods.length:exercises.length)===0&&<div className="empty">کتابخانه خالیه. اولین مورد رو از فرم کناری اضافه کن.</div>}</div></section>
  <section className="card"><h2>{tab==='food'?'غذای جدید':'حرکت جدید'}</h2><div className="stack tight">
   {tab==='food'?<><label>نام غذا<input value={food.name} onChange={e=>setFood(v=>({...v,name:e.target.value}))}/></label><label>مقدار پیشنهادی<input value={food.portion} onChange={e=>setFood(v=>({...v,portion:e.target.value}))}/></label><label>دستور پخت<textarea rows={3} value={food.instructions} onChange={e=>setFood(v=>({...v,instructions:e.target.value}))}/></label><label>لینک دستور پخت<input dir="ltr" placeholder="https://..." value={food.recipe_url} onChange={e=>setFood(v=>({...v,recipe_url:e.target.value}))}/></label><label>لینک اینستاگرام<input dir="ltr" placeholder="https://www.instagram.com/reel/..." value={food.instagram_url} onChange={e=>setFood(v=>({...v,instagram_url:e.target.value}))}/></label></>:<><label>نام فارسی حرکت<input value={exercise.name_fa} onChange={e=>setExercise(v=>({...v,name_fa:e.target.value}))}/></label><label>نام انگلیسی<input dir="ltr" value={exercise.name_en} onChange={e=>setExercise(v=>({...v,name_en:e.target.value}))}/></label><label>نوع حرکت<select value={exercise.category} onChange={e=>setExercise(v=>({...v,category:e.target.value}))}>{EXERCISE_CATEGORIES.map(x=><option key={x.key} value={x.key}>{x.title}</option>)}</select></label><label>نکات اجرای صحیح<textarea rows={3} value={exercise.instructions} onChange={e=>setExercise(v=>({...v,instructions:e.target.value}))}/></label><label>لینک ویدیو<input dir="ltr" placeholder="https://..." value={exercise.video_url} onChange={e=>setExercise(v=>({...v,video_url:e.target.value}))}/></label></>}
   {error&&<p className="error">{error}</p>}{notice&&<p className="success">{notice}</p>}<button disabled={busy} onClick={add}>{busy?'در حال ذخیره...':'ذخیره در کتابخانه'}</button>
  </div></section></div></div>;
}
