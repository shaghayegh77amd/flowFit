import Link from 'next/link';
import {AppShell} from '@/components/AppShell';
import {InviteButton} from '@/components/coach/InviteButton';
import {StudentList} from '@/components/coach/StudentList';
import {requireRole} from '@/lib/auth';
import {FitIcon} from '@/components/ui/FitIcon';
import {Notice,PageHeader,StatTile} from '@/components/ui/Page';
import {faNumber} from '@/lib/student/dates';
export default async function CoachHome(){const {supabase,profile}=await requireRole('coach');
 const {data:memberships,error}=await supabase.from('coach_students').select('student_id,assigned_at').eq('coach_id',profile.id).order('assigned_at',{ascending:false});
 const ids=(memberships??[]).map(m=>m.student_id);
 const [{data:people},{data:programs},{data:checks},{data:reviews}]=await Promise.all([
  ids.length?supabase.from('profiles').select('id,full_name').in('id',ids):{data:[]},
  supabase.from('programs').select('id,student_id,title,status,created_at').eq('coach_id',profile.id).order('created_at',{ascending:false}),
  ids.length?supabase.from('check_ins').select('student_id,created_at').in('student_id',ids).order('created_at',{ascending:false}):{data:[]},
  supabase.from('form_checks').select('id,status').eq('coach_id',profile.id).eq('status','pending'),
 ]);
 const current=new Map<string,{id:string;title:string;status:'draft'|'published'}>();for(const p of programs??[])if(!current.has(p.student_id))current.set(p.student_id,{id:p.id,title:p.title,status:p.status});
 const recent=new Map<string,string>();for(const c of checks??[])if(!recent.has(c.student_id))recent.set(c.student_id,new Date(c.created_at).toLocaleDateString('fa-IR'));
 const students=(people??[]).map(p=>({id:p.id,full_name:p.full_name||'شاگرد بدون نام',program_title:current.get(p.id)?.title??'بدون برنامه',program_id:current.get(p.id)?.id,status:current.get(p.id)?.status??'new' as const,last_check_in:recent.get(p.id)}));
 const published=(programs??[]).filter(p=>p.status==='published').length,drafts=(programs??[]).filter(p=>p.status==='draft').length,pending=reviews?.length??0;
 const withoutProgram=students.filter(s=>s.status==='new'),inDraft=students.filter(s=>s.status==='draft');
 const firstName=profile.full_name?.trim().split(/\s+/)[0]||'مربی';
 const todo=[
  pending>0&&{href:'/coach/reviews',icon:'video' as const,title:`${faNumber(pending)} ویدیوی اجرای حرکت منتظر بازخورد`,hint:'ویدیو رو ببین و نکته اصلاحی بنویس.'},
  ...inDraft.slice(0,3).map(s=>({href:s.program_id?`/coach/students/${s.id}/programs/${s.program_id}`:`/coach/students/${s.id}`,icon:'edit' as const,title:`پیش‌نویس «${s.program_title}» برای ${s.full_name}`,hint:'هنوز منتشر نشده؛ شاگرد تا انتشار برنامه جدید رو نمی‌بینه.'})),
  ...withoutProgram.slice(0,3).map(s=>({href:`/coach/students/${s.id}`,icon:'plus' as const,title:`${s.full_name} هنوز برنامه‌ای نداره`,hint:'یک برنامه خالی بساز یا از برنامه شاگرد دیگری شروع کن.'})),
 ].filter(Boolean) as {href:string;icon:'video'|'edit'|'plus';title:string;hint:string}[];

 return <AppShell role="coach" name={profile.full_name}><main className="page sa-page coach-page">
  <PageHeader eyebrow="پنل مربی" title={`سلام ${firstName}`} subtitle="شاگردها، پیش‌نویس‌ها و ویدیوهای منتظر بررسی در یک نگاه." action={<InviteButton/>}/>
  {error&&<Notice tone="warn" icon="alert" title="دریافت فهرست شاگردها انجام نشد">صفحه رو تازه کن. اگر مشکل ادامه داشت، چند دقیقه بعد دوباره سر بزن.</Notice>}
  <section className="sa-stat-grid" aria-label="خلاصه وضعیت">
   <StatTile icon="users" label="شاگرد متصل" value={faNumber(ids.length)}/>
   <StatTile icon="check" label="برنامه منتشرشده" value={faNumber(published)}/>
   <StatTile icon="layers" label="پیش‌نویس" value={faNumber(drafts)}/>
   <StatTile icon="video" label="ویدیوی منتظر بررسی" value={faNumber(pending)}/>
  </section>
  {todo.length>0&&<section className="sa-card cp-todo" aria-labelledby="todo-title"><h2 id="todo-title">کارهای باز</h2>
   <ul>{todo.map(t=><li key={t.href+t.title}><Link href={t.href}><span className="sa-icon-tile violet"><FitIcon name={t.icon} size={18}/></span><span><b>{t.title}</b><small>{t.hint}</small></span><FitIcon name="chevron" size={16}/></Link></li>)}</ul></section>}
  <StudentList students={students}/>
 </main></AppShell>;
}
