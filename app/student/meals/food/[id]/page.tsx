import Link from 'next/link';
import {notFound} from 'next/navigation';
import {AppShell} from '@/components/AppShell';
import {FitIcon} from '@/components/ui/FitIcon';
import {Notice,PageHeader,splitLines} from '@/components/student/ui';
import {FoodThumb} from '@/components/student/FoodCard';
import {requireStudent,getActiveProgram} from '@/lib/student/server';
import {MEALS,type MealOption} from '@/lib/catalog';
import {faNumber} from '@/lib/student/dates';

const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function FoodDetailPage({params}:{params:Promise<{id:string}>}){
 const {id}=await params;if(!UUID.test(id))notFound();
 const {supabase,profile}=await requireStudent();
 // RLS only returns options of the student's own published programs.
 const {data}=await supabase.from('meal_options').select('*').eq('id',id).maybeSingle();
 const food=data as MealOption|null;if(!food)notFound();
 const [active,{data:alternatives}]=await Promise.all([
  getActiveProgram(supabase,profile.id),
  supabase.from('meal_options').select('id,name,portion').eq('program_id',food.program_id).eq('meal_type',food.meal_type).neq('id',food.id).order('created_at'),
 ]);
 const meal=MEALS.find(m=>m.key===food.meal_type);
 const ingredients=splitLines(food.ingredients.replace(/[،,]\s*/g,'\n'));
 const steps=splitLines(food.recipe_steps);

 return <AppShell role="student" name={profile.full_name}><main className="page sa-page sa-narrow">
  <PageHeader back={{href:`/student/meals#meal-${food.meal_type}`,label:'برنامه غذایی'}} eyebrow={`${meal?.icon??''} ${meal?.title??'وعده'}`} title={food.name}/>
  {active&&active.id!==food.program_id&&<Notice tone="warn" icon="alert" title="این غذا مربوط به نسخه قبلی برنامه‌ست">برنامه فعالت تغییر کرده. <Link href="/student/meals">برنامه غذایی فعلی</Link> رو ببین.</Notice>}
  <article className="sa-food-detail">
   <div className="sa-food-hero"><FoodThumb food={food} icon={meal?.icon??'🍽'} size="lg"/>
    <div className="sa-portion-box"><span><FitIcon name="target" size={15}/> مقدار تأییدشده مربی</span><strong>{food.portion||'مقدار مشخص نشده؛ از مربی بپرس.'}</strong>
     {food.max_per_week&&<em>حداکثر {faNumber(food.max_per_week)} بار در هفته</em>}</div></div>

   <section className="sa-card"><h2>مواد لازم</h2>{ingredients.length?<ul className="sa-ingredients">{ingredients.map((x,i)=><li key={i}>{x}</li>)}</ul>:<p className="sa-muted-small">مربی فهرست مواد لازم رو جدا ثبت نکرده؛ مقدار بالا ملاک است.</p>}</section>
   {food.instructions.trim()&&<section className="sa-card sa-coach-note"><h2><FitIcon name="book" size={18}/> توضیح مربی</h2>{splitLines(food.instructions).map((p,i)=><p key={i}>{p}</p>)}</section>}
   <section className="sa-card"><h2>طرز تهیه</h2>{steps.length?<ol className="sa-steps-list">{steps.map((x,i)=><li key={i}><span>{faNumber(i+1)}</span><p>{x}</p></li>)}</ol>:<p className="sa-muted-small">برای این غذا دستور پخت مرحله‌به‌مرحله ثبت نشده.</p>}
    {(food.recipe_url||food.instagram_url)&&<div className="sa-link-row">
     {food.recipe_url&&<a className="button secondary" href={food.recipe_url} target="_blank" rel="noopener noreferrer"><FitIcon name="link" size={16}/> دستور پخت کامل</a>}
     {food.instagram_url&&<a className="button secondary" href={food.instagram_url} target="_blank" rel="noopener noreferrer"><FitIcon name="play" size={16}/> ویدیوی اینستاگرام</a>}
    </div>}
   </section>
   {!!alternatives?.length&&<section className="sa-card"><h2>گزینه‌های دیگر همین وعده</h2><p className="sa-muted-small">هر گزینه مقدار مخصوص خودش رو داره؛ جایگزین کردن یعنی رعایت مقدار همون گزینه.</p>
    <ul className="sa-alt-list">{alternatives.map(a=><li key={a.id}><Link href={`/student/meals/food/${a.id}`}><b>{a.name}</b><small>{a.portion}</small><FitIcon name="chevron" size={15}/></Link></li>)}</ul></section>}
  </article>
 </main></AppShell>;
}
