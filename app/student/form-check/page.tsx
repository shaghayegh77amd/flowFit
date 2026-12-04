import Link from 'next/link';
import {AppShell} from '@/components/AppShell';
import {VideoFeedbackList,type FormCheckRow} from '@/components/VideoFeedbackList';
import {EmptyState,PageHeader} from '@/components/student/ui';
import {FitIcon} from '@/components/ui/FitIcon';
import {requireStudent} from '@/lib/student/server';
import {faNumber} from '@/lib/student/dates';

export default async function FormCheckPage(){
 const {supabase,profile}=await requireStudent();
 const {data:checks}=await supabase.from('form_checks').select('*').eq('student_id',profile.id).order('created_at',{ascending:false}).limit(50);
 const rows=(checks??[]) as FormCheckRow[];
 const ids=[...new Set(rows.map(c=>c.exercise_id))];
 const {data:exercises}=ids.length?await supabase.from('workout_exercises').select('id,name_fa,day_index').in('id',ids):{data:[]};
 const names=Object.fromEntries((exercises??[]).map(x=>[x.id,`${x.name_fa} · جلسه ${faNumber(x.day_index+1)}`]));
 const pending=rows.filter(r=>r.status!=='reviewed').length;
 return <AppShell role="student" name={profile.full_name}><main className="page sa-page sa-narrow">
  <PageHeader eyebrow="ویدیوهای اجرای حرکت" title="ویدیوهای من" subtitle={rows.length?`${faNumber(rows.length)} ویدیو · ${faNumber(pending)} منتظر بررسی`:undefined}/>
  <p className="sa-privacy"><FitIcon name="shield" size={15}/> ویدیوها در فضای خصوصی ذخیره می‌شن و فقط با لینک موقت برای تو و مربی‌ات پخش می‌شن. برای ارسال ویدیوی جدید، از کارت همان حرکت در صفحه جلسه تمرینی استفاده کن.</p>
  {rows.length?<VideoFeedbackList role="student" rows={rows} names={names}/>
   :<EmptyState icon="video" title="هنوز ویدیویی نفرستادی" action={<Link className="button" href="/student/workouts">رفتن به جلسه‌های تمرینی</Link>}>داخل هر حرکت، دکمه «ارسال ویدیو» رو بزن تا مربی فرم اجرات رو بررسی کنه.</EmptyState>}
 </main></AppShell>;
}
