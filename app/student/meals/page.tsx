import Link from 'next/link';
import {AppShell} from '@/components/AppShell';
import {FitIcon} from '@/components/ui/FitIcon';
import {EmptyState,PageHeader} from '@/components/student/ui';
import {FoodCard} from '@/components/student/FoodCard';
import {ProgramPeriodBadge} from '@/components/student/ProgramPeriodBadge';
import {requireStudent,getActiveProgram,getMealOptions} from '@/lib/student/server';
import {MEALS} from '@/lib/catalog';
import {faNumber,weekStart} from '@/lib/student/dates';

export default async function MealsPage(){
 const {supabase,profile}=await requireStudent();
 const program=await getActiveProgram(supabase,profile.id);
 const meals=program?await getMealOptions(supabase,program.id):[];
 const {count:plannedThisWeek}=program?await supabase.from('weekly_meal_selections').select('meal_option_id',{count:'exact',head:true})
  .eq('student_id',profile.id).eq('program_id',program.id).eq('week_start',weekStart()):{count:0};
 const sections=MEALS.map(m=>({...m,options:meals.filter(f=>f.meal_type===m.key)})).filter(m=>m.options.length);

 return <AppShell role="student" name={profile.full_name}><main className="page sa-page">
  <PageHeader eyebrow="برنامه غذایی" title="غذاهای مجاز من" subtitle={program?<>{program.title} <ProgramPeriodBadge startsOn={program.starts_on} endsOn={program.ends_on}/></>:undefined}/>
  {!program||!meals.length?<EmptyState icon="food" tone="peach" title="هنوز برنامه غذایی منتشر نشده">وقتی مربی برنامه رو منتشر کنه، وعده‌ها و گزینه‌های مجاز اینجا نمایش داده می‌شن.</EmptyState>:<>
   <section className="sa-rule-card"><span className="sa-icon-tile peach"><FitIcon name="shield" size={20}/></span><div><b>انتخاب گزینه با تو، مقدار با مربی</b><p>برای هر وعده چند گزینه جایگزین تعریف شده. هر گزینه مقدار مخصوص خودش رو داره؛ همون مقداری رو رعایت کن که مربی برای اون گزینه نوشته.</p></div></section>
   <Link href="/student/meals/week" className="sa-planner-cta"><span className="sa-icon-tile violet"><FitIcon name="calendar" size={20}/></span><span><b>برنامه غذایی هفته <em className="sa-optional">اختیاری</em></b><small>{plannedThisWeek?`${faNumber(plannedThisWeek)} وعده برای این هفته چیدی · مشاهده و ویرایش`:'اگه دوست داری، غذاهای هر روز این هفته رو از قبل انتخاب کن.'}</small></span><FitIcon name="chevron" size={16}/></Link>
   <nav className="sa-meal-jump" aria-label="پرش به وعده">{sections.map(s=><a key={s.key} href={`#meal-${s.key}`}>{s.icon} {s.title}</a>)}</nav>
   <div className="sa-meal-sections">{sections.map(s=><section key={s.key} id={`meal-${s.key}`} className="sa-meal-section" aria-labelledby={`meal-title-${s.key}`}>
    <div className="sa-meal-head"><span className="sa-meal-emoji" aria-hidden="true">{s.icon}</span><div><h2 id={`meal-title-${s.key}`}>{s.title}</h2><small>{s.options.length>1?`${faNumber(s.options.length)} گزینه جایگزین · یکی رو انتخاب کن`:'۱ گزینه'}</small></div></div>
    <div className="sa-food-list">{s.options.map((f,i)=><FoodCard key={f.id} food={f} icon={s.icon} index={i}/>)}</div>
   </section>)}</div>
  </>}
 </main></AppShell>;
}
