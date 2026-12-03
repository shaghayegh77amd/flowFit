import Link from 'next/link';
import {AppShell} from '@/components/AppShell';
import {requireRole} from '@/lib/auth';
import {MEALS,type MealOption} from '@/lib/catalog';
import {FoodArt} from '@/components/ui/FoodArt';
import {FitIcon} from '@/components/ui/FitIcon';
export default async function MealsPage(){
 const {supabase,profile}=await requireRole('student');
 const {data:program}=await supabase.from('programs').select('id,title').eq('student_id',profile.id).eq('status','published').order('published_at',{ascending:false}).limit(1).maybeSingle();
 const {data:options}=program?await supabase.from('meal_options').select('*').eq('program_id',program.id).order('created_at'):{data:[]};
 const meals=(options??[]) as MealOption[];
 return <AppShell role="student" name={profile.full_name}><main className="page v2-program-page">
  <header className="v2-page-head"><div><span className="eyebrow">NUTRITION / YOUR PLAN</span><h1>غذاهای مجاز من</h1><p>{program?.title||'هنوز برنامه‌ای منتشر نشده'}</p></div><Link href="/student/meals/week" className="button secondary"><FitIcon name="calendar" size={18}/> تقویم اختیاری هفته</Link></header>
  <div className="v2-program-intro v2-program-intro-food"><div><span className="v2-card-label">برنامه غذایی تو</span><h2>انتخاب با تو،<br/>مقدار با مربی.</h2><p>مربی گزینه‌های هر وعده رو مشخص کرده. می‌تونی هر روز انتخاب کنی یا اگر دوست داشتی، از قبل غذای هفته‌ات رو بچینی.</p><span className="pill">{meals.length} گزینه تأییدشده</span></div><div aria-hidden="true"><FoodArt size={170}/></div></div>
  {meals.length?<div className="v2-meal-grid">{MEALS.filter(m=>meals.some(x=>x.meal_type===m.key)).map(group=><section className="card v2-meal-section" key={group.key}><div className="v2-meal-section-head"><span className="v2-meal-icon" aria-hidden="true">{group.icon}</span><div><h2>{group.title}</h2><span className="muted small-text">{meals.filter(x=>x.meal_type===group.key).length} انتخاب مجاز</span></div></div><div className="stack tight">{meals.filter(x=>x.meal_type===group.key).map(food=><article key={food.id} className="food-option"><div className="row between"><h3>{food.name}</h3>{food.max_per_week&&<span className="pill orange">حداکثر {food.max_per_week} بار / هفته</span>}</div><p><b>مقدار:</b> {food.portion}</p>{food.instructions&&<div className="v2-food-tip"><FitIcon name="book" size={15}/><span>{food.instructions}</span></div>}<div className="row actions">{food.recipe_url&&<a href={food.recipe_url} target="_blank" rel="noopener noreferrer"><FitIcon name="book" size={15}/> دستور پخت</a>}{food.instagram_url&&<a href={food.instagram_url} target="_blank" rel="noopener noreferrer"><FitIcon name="play" size={15}/> ویدیوی مربی</a>}</div></article>)}</div></section>)}</div>:<section className="card empty">مربی هنوز برنامه غذایی منتشر نکرده.</section>}
  <div className="info v2-program-footer"><FitIcon name="shield" size={18}/> مقدار غذاها با انتخاب روز تغییر نمی‌کنه؛ فقط گزینه‌های مجاز مربی در دسترس تو هستن.</div>
 </main></AppShell>;
}
