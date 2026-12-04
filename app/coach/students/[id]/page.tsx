import {notFound} from 'next/navigation';
import Link from 'next/link';
import {AppShell} from '@/components/AppShell';
import {ProgramCreator} from '@/components/coach/ProgramCreator';
import {requireRole} from '@/lib/auth';
import {persianDate} from '@/lib/catalog';
import {CheckInChanges,type CheckInRow} from '@/components/student/CheckInHistory';
import {EmptyState,PageHeader,StatTile} from '@/components/ui/Page';
import {FitIcon} from '@/components/ui/FitIcon';
import {faNumber} from '@/lib/student/dates';
import {activityLabel} from '@/lib/student/profile';
function Row({label,value}:{label:string;value:React.ReactNode}){return <div><dt>{label}</dt><dd>{value||'—'}</dd></div>;}
const LOCATION:Record<string,string>={gym:'باشگاه',home:'خانه',both:'هر دو'};
const NOTES:[string,string][]=[['injuries','آسیب و محدودیت‌ها'],['medications','داروها'],['allergies','حساسیت غذایی'],['food_restrictions','غذاهایی که نمی‌خورد'],['dietary_habits','عادت‌های غذایی'],['sleep_notes','وضعیت خواب'],['equipment','وسایل در دسترس'],['notes','توضیحات']];
export default async function CoachStudentDetail({params}:{params:Promise<{id:string}>}){
 const {id}=await params;const {supabase,profile}=await requireRole('coach');
 const {data:membership}=await supabase.from('coach_students').select('student_id').eq('coach_id',profile.id).eq('student_id',id).maybeSingle();
 if(!membership)notFound();
 const [{data:student},{data:base},{data:checks},{data:programs},{data:logs}]=await Promise.all([
  supabase.from('profiles').select('full_name').eq('id',id).single(),
  supabase.from('student_profiles').select('*').eq('student_id',id).maybeSingle(),
  supabase.from('check_ins').select('*').eq('student_id',id).order('created_at',{ascending:false}).limit(12),
  supabase.from('programs').select('id,title,status,copied_from,created_at,published_at,source_document_date').eq('student_id',id).eq('coach_id',profile.id).order('created_at',{ascending:false}),
  supabase.from('workout_logs').select('completed,performed_on').eq('student_id',id).order('performed_on',{ascending:false}).limit(100)
 ]);
 const {data:pending}=programs?.length?await supabase.from('meal_options').select('program_id').in('program_id',programs.map(p=>p.id)).eq('review_status','needs_review'):{data:[]};
 const pendingBy=new Map<string,number>();for(const m of pending??[])pendingBy.set(m.program_id,(pendingBy.get(m.program_id)??0)+1);
 const current=checks?.[0],previous=checks?.[1];
 // Profiles are updated by each check-in, so the prior weight comes from the recorded change summary.
 const priorWeight=current?.changes?.weight_kg?.from??previous?.weight_kg??(current?null:base?.weight_kg);
 const difference=current?.weight_kg!=null&&priorWeight!=null?Number(current.weight_kg)-Number(priorWeight):null;
 const done=(logs??[]).filter(x=>x.completed).length;
 const activeProgram=(programs??[]).find(p=>p.status==='published');
 const filledNotes=base?NOTES.filter(([k])=>String(base[k]??'').trim()):[];
 const emptyNotes=base?NOTES.filter(([k])=>!String(base[k]??'').trim()).map(([,l])=>l):[];
 const name=student?.full_name||'پروفایل شاگرد';
 return <AppShell role="coach" name={profile.full_name}><main className="page sa-page coach-page">
  <PageHeader back={{href:'/coach',label:'همه شاگردها'}} title={name} subtitle={<>{activeProgram?<span className="pill green">برنامه فعال: {activeProgram.title}</span>:<span className="pill">برنامه منتشرشده‌ای نداره</span>}{base?.onboarding_completed_at?<span>پرسشنامه اولیه: {persianDate(base.onboarding_completed_at)}</span>:<span className="pill orange">پرسشنامه اولیه تکمیل نشده</span>}</>}/>
  <section className="sa-stat-grid" aria-label="خلاصه شاگرد">
   <StatTile icon="scale" label="آخرین وزن ثبت‌شده" value={current?.weight_kg??base?.weight_kg?faNumber(Number(current?.weight_kg??base?.weight_kg)):'—'} unit="کیلوگرم"/>
   <StatTile icon="chart" label="تغییر نسبت به قبل" value={difference!==null?`${difference>0?'+':''}${faNumber(difference)}`:'—'} unit={difference!==null?'کیلوگرم':undefined} hint={difference===null?'با دومین ثبت وزن محاسبه می‌شه':undefined}/>
   <StatTile icon="layers" label="نسخه‌های برنامه" value={faNumber(programs?.length??0)}/>
   <StatTile icon="check" label="حرکت انجام‌شده (۱۰۰ ثبت اخیر)" value={faNumber(done)}/>
  </section>

  <section className="sa-card cp-programs" aria-labelledby="programs-title"><div className="sa-row-between"><div><h2 id="programs-title">برنامه‌ها</h2><p className="sa-muted-small">نسخه منتشرشده قفل می‌مونه؛ برای ماه جدید از نسخه قبلی کپی بگیر و فقط تفاوت‌ها رو تغییر بده.</p></div></div>
   {programs?.length?<ul className="cp-program-list">{programs.map(p=><li key={p.id}><Link href={`/coach/students/${id}/programs/${p.id}`}>
    <span className={`cp-program-dot ${p.status}`} aria-hidden="true"/>
    <span className="cp-program-copy"><b>{p.title}</b><small>{p.published_at?`منتشرشده ${persianDate(p.published_at)}`:`ساخته‌شده ${persianDate(p.created_at)}`}{p.copied_from?' · کپی از نسخه قبل':''}{p.source_document_date?` · سند ${p.source_document_date}`:''}</small></span>
    <span className="cp-program-tags">{pendingBy.get(p.id)?<span className="pill orange">{faNumber(pendingBy.get(p.id)!)} مورد نیازمند بازبینی</span>:null}<span className={`pill ${p.status==='published'?'green':'orange'}`}>{p.status==='published'?'منتشرشده':'پیش‌نویس'}</span></span>
    <span className="cp-program-open">{p.status==='draft'?'ادامه ویرایش':'مشاهده'} <FitIcon name="arrow-left" size={14}/></span>
   </Link></li>)}</ul>:<p className="sa-muted-small">هنوز برنامه‌ای ساخته نشده. اولین برنامه رو از فرم زیر بساز.</p>}
   <ProgramCreator studentId={id} programs={programs??[]}/>
  </section>

  <div className="sa-two-col">
   <section className="sa-card" aria-labelledby="checkin-title"><h2 id="checkin-title">آخرین چک‌این</h2>{current?<>
    <div className="cp-compare"><div><span>قبل</span><strong>{priorWeight!=null?faNumber(Number(priorWeight)):'—'} <small>کیلوگرم</small></strong></div><FitIcon name="arrow-left" size={18}/><div className="now"><span>{persianDate(current.created_at)}</span><strong>{current.weight_kg!=null?faNumber(Number(current.weight_kg)):'—'} <small>کیلوگرم</small></strong></div></div>
    <h3 className="cp-subtitle">تغییرات نسبت به دوره قبل</h3><CheckInChanges row={current as CheckInRow}/>
    <dl className="sa-profile-list"><Row label="جلسات هفتگی" value={current.weekly_sessions!=null?faNumber(current.weekly_sessions):null}/><Row label="خواب" value={current.sleep_hours?`${faNumber(current.sleep_hours)} ساعت`:null}/><Row label="پایبندی به برنامه" value={current.adherence_score?`${faNumber(current.adherence_score)} از ۵`:null}/><Row label="سطح انرژی" value={current.energy_score?`${faNumber(current.energy_score)} از ۵`:null}/></dl>
    {current.notes&&<p className="sa-quote">«{current.notes}»</p>}
    {(checks?.length??0)>1&&<details className="cp-details"><summary>چک‌این‌های قبلی ({faNumber((checks?.length??1)-1)})</summary><ul className="sa-history-list">{checks!.slice(1).map(c=><li key={c.id}><span>{persianDate(c.created_at)}</span>{Object.keys(c.changes??{}).length>0&&<small>{faNumber(Object.keys(c.changes).length)} تغییر</small>}<b>{c.weight_kg!=null?`${faNumber(Number(c.weight_kg))} kg`:'—'}</b></li>)}</ul></details>}
   </>:<EmptyState icon="calendar" title="هنوز چک‌اینی ثبت نشده">شاگرد ماهی یک بار وزن و تغییراتش رو ثبت می‌کنه؛ مقایسه همین‌جا نمایش داده می‌شه.</EmptyState>}</section>

   <section className="sa-card" aria-labelledby="profile-title"><h2 id="profile-title">پرسشنامه و مشخصات</h2>{base?<>
    <dl className="sa-profile-list"><Row label="سن" value={base.age?`${faNumber(base.age)} سال`:null}/><Row label="قد" value={base.height_cm?`${faNumber(Number(base.height_cm))} سانتی‌متر`:null}/><Row label="هدف" value={base.goal}/><Row label="جلسات در هفته" value={base.weekly_sessions!=null?faNumber(base.weekly_sessions):null}/><Row label="محل تمرین" value={LOCATION[base.training_location]}/><Row label="سابقه تمرین" value={base.training_experience}/><Row label="فعالیت روزانه" value={activityLabel(base.activity_level??'')}/><Row label="خواب معمول" value={base.sleep_hours?`${faNumber(Number(base.sleep_hours))} ساعت`:null}/><Row label="تعداد وعده" value={base.meals_per_day?faNumber(base.meals_per_day):null}/><Row label="شغل" value={base.occupation}/></dl>
    {filledNotes.length>0&&<div className="cp-notes">{filledNotes.map(([k,l])=><div key={k}><b>{l}</b><p>{String(base[k])}</p></div>)}</div>}
    {emptyNotes.length>0&&<p className="sa-muted-small">ثبت نشده: {emptyNotes.join('، ')}</p>}
   </>:<EmptyState icon="user" title="پرسشنامه اولیه تکمیل نشده">بعد از اینکه شاگرد پرسشنامه رو کامل کنه، مشخصات و محدودیت‌هاش اینجا نمایش داده می‌شه.</EmptyState>}</section>
  </div>
 </main></AppShell>;
}
