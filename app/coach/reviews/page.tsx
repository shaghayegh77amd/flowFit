import {AppShell} from '@/components/AppShell';
import {VideoFeedbackList} from '@/components/VideoFeedbackList';
import {PageHeader} from '@/components/ui/Page';
import {requireRole} from '@/lib/auth';
export default async function ReviewsPage(){const {supabase,profile}=await requireRole('coach');
 const {data:checks}=await supabase.from('form_checks').select('*').eq('coach_id',profile.id).order('created_at',{ascending:false}).limit(60);
 const students=Array.from(new Set((checks??[]).map(x=>x.student_id))),exercises=Array.from(new Set((checks??[]).map(x=>x.exercise_id)));
 const [{data:people},{data:moves}]=await Promise.all([students.length?supabase.from('profiles').select('id,full_name').in('id',students):{data:[]},exercises.length?supabase.from('workout_exercises').select('id,name_fa').in('id',exercises):{data:[]}]);
 const names:Record<string,string>={};for(const p of people??[])names[p.id]=p.full_name;for(const m of moves??[])names[m.id]=m.name_fa;
 const pending=(checks??[]).filter(x=>x.status==='pending').length;
 return <AppShell role="coach" name={profile.full_name}><main className="page sa-page sa-narrow coach-page">
  <PageHeader eyebrow="بازخورد تصویری" title="ویدیوهای شاگردها" subtitle={`${pending?`${pending.toLocaleString('fa-IR')} ویدیو منتظر بازخورد توست.`:checks?.length?'همه ویدیوها بررسی شده‌اند.':'ویدیوهای اجرای حرکت شاگردها اینجا می‌رسن.'} ویدیوها خصوصی‌اند و فقط با لینک موقت پخش می‌شن.`}/>
  <VideoFeedbackList role="coach" rows={checks??[]} names={names}/>
 </main></AppShell>;
}
