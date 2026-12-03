import Link from 'next/link';
import {AppShell} from '@/components/AppShell';
import {InviteButton} from '@/components/coach/InviteButton';
import {StudentList} from '@/components/coach/StudentList';
import {requireRole} from '@/lib/auth';
import {FitIcon} from '@/components/ui/FitIcon';
export default async function CoachHome(){const {supabase,profile}=await requireRole('coach');
 const {data:memberships,error}=await supabase.from('coach_students').select('student_id,assigned_at').eq('coach_id',profile.id).order('assigned_at',{ascending:false});
 const ids=(memberships??[]).map(m=>m.student_id);
 const [{data:people},{data:programs},{data:checks},{data:reviews}]=await Promise.all([
  ids.length?supabase.from('profiles').select('id,full_name').in('id',ids):{data:[]},
  supabase.from('programs').select('id,student_id,title,status,created_at').eq('coach_id',profile.id).order('created_at',{ascending:false}),
  ids.length?supabase.from('check_ins').select('student_id,created_at').in('student_id',ids).order('created_at',{ascending:false}):{data:[]},
  supabase.from('form_checks').select('id,status').eq('coach_id',profile.id).eq('status','pending'),
 ]);
 const current=new Map<string,{title:string;status:'draft'|'published'}>();for(const p of programs??[])if(!current.has(p.student_id))current.set(p.student_id,{title:p.title,status:p.status});
 const recent=new Map<string,string>();for(const c of checks??[])if(!recent.has(c.student_id))recent.set(c.student_id,new Date(c.created_at).toLocaleDateString('fa-IR'));
 const students=(people??[]).map(p=>({id:p.id,full_name:p.full_name||'شاگرد بدون نام',program_title:current.get(p.id)?.title??'بدون برنامه',status:current.get(p.id)?.status??'new' as const,last_check_in:recent.get(p.id)}));
 const stats=[{label:'شاگرد فعال در پنل',value:ids.length,icon:'users' as const},{label:'برنامه منتشرشده',value:(programs??[]).filter(p=>p.status==='published').length,icon:'check' as const},{label:'پیش‌نویس',value:(programs??[]).filter(p=>p.status==='draft').length,icon:'layers' as const},{label:'ویدیوی در انتظار',value:reviews?.length??0,icon:'video' as const}];
 return <AppShell role="coach" name={profile.full_name}><main className="page v2-coach-page">
  <header className="v2-page-head"><div><span className="eyebrow">COACH STUDIO / FITFLOW</span><h1>صبح بخیر، {profile.full_name?.split(' ')[0]||'مربی'} ✳</h1><p>شاگردها، نسخه‌های برنامه و کارهای روزت در یک نمای مرتب.</p></div><InviteButton/></header>
  <section className="v2-hero"><div className="v2-hero-content"><span className="v2-hero-kicker"><FitIcon name="sparkles" size={17}/> FITFLOW STUDIO</span><h2>زمانت برای مربیگریه،<br/>نه ساختن فایل تکراری.</h2><p>از کتابخانه انتخاب کن، مقادیر رو شخصی کن، برنامه ماه قبل رو کپی کن و در چند مرحله منتشرش کن.</p><div className="v2-hero-actions"><Link className="button light" href="/coach/library">بازکردن کتابخانه <FitIcon name="arrow-left" size={16}/></Link><a className="button outline-white" href="#students">شاگردهای من <FitIcon name="arrow-left" size={16}/></a></div></div><div className="v2-hero-art" aria-hidden="true"><div className="v2-orbit-food" style={{color:'#fff',background:'#ffffff20',borderRadius:25,padding:35}}><FitIcon name="book" size={65}/></div><span className="v2-orbit-weight"><FitIcon name="dumbbell" size={42}/></span></div></section>
  <section className="v2-stat-grid" aria-label="وضعیت مربی">{stats.map(x=><div className="v2-stat" key={x.label}><span className="v2-stat-symbol"><FitIcon name={x.icon} size={21}/></span><div><span className="v2-stat-caption">{x.label}</span><strong className="v2-stat-value">{x.value}</strong></div></div>)}</section>
  <section id="students"><div className="v2-section-label"><h2>شاگردهای من</h2><Link href="/coach/reviews">بررسی ویدیوهای جدید</Link></div>{error&&<p className="error">خطا در دریافت شاگردها: {error.message}</p>}<StudentList students={students}/></section>
 </main></AppShell>;
}
